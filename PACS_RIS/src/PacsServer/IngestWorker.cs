using System.Data;
using System.Diagnostics;
using System.Globalization;
using System.Text;
using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Options;

namespace PacsServer;

/// <summary>
/// Lấy ảnh từ hàng đợi theo lô, ghi vào PACS_RIS bằng một giao dịch:
/// bệnh nhân -> ca chụp -> series -> ảnh -> bộ đếm -> nhật ký. Ảnh trùng SOP UID được bỏ qua.
/// Chỉ một worker đọc hàng đợi (SingleReader) nên không có đua tạo trùng bản ghi.
/// </summary>
public sealed class IngestWorker(IngestQueue queue, AeRegistry ae, IOptions<ServerOptions> options, ILogger<IngestWorker> log) : BackgroundService
{
    private readonly ServerOptions _o = options.Value;
    private int _idCoSo, _idKho;
    private long _total, _dup, _bytes;

    protected override async Task ExecuteAsync(CancellationToken ct)
    {
        while (!ct.IsCancellationRequested)
        {
            try { await EnsureSeedAsync(ct); break; }
            catch (Exception ex) when (!ct.IsCancellationRequested)
            { log.LogError("Chưa kết nối được CSDL (thử lại sau 5s): {Msg}", ex.Message); await Task.Delay(5000, ct).ContinueWith(_ => { }); }
        }
        _ = ReportAsync(ct);
        var batch = new List<StoredInstance>(_o.BatchSize);
        try
        {
            while (await queue.Reader.WaitToReadAsync(ct))
            {
                batch.Clear();
                var deadline = Stopwatch.StartNew();
                while (batch.Count < _o.BatchSize)
                {
                    if (queue.Reader.TryRead(out var i)) { batch.Add(i); continue; }
                    var left = _o.BatchWaitMs - (int)deadline.ElapsedMilliseconds;
                    if (left <= 0 || batch.Count == 0) break;
                    using var cts = CancellationTokenSource.CreateLinkedTokenSource(ct); cts.CancelAfter(left);
                    try { if (!await queue.Reader.WaitToReadAsync(cts.Token)) break; } catch (OperationCanceledException) { if (ct.IsCancellationRequested) throw; break; }
                }
                await WriteBatchWithRetryAsync(batch, ct);
            }
        }
        catch (OperationCanceledException) { }
    }

    private async Task WriteBatchWithRetryAsync(List<StoredInstance> batch, CancellationToken ct)
    {
        for (var attempt = 1; ; attempt++)
        {
            try
            {
                var sw = Stopwatch.StartNew();
                var inserted = await WriteBatchAsync(batch, ct);
                Interlocked.Add(ref _total, inserted); Interlocked.Add(ref _dup, batch.Count - inserted);
                Interlocked.Add(ref _bytes, batch.Sum(b => b.Size));
                log.LogDebug("Lô {N} ảnh ({New} mới) ghi CSDL {Ms} ms", batch.Count, inserted, sw.ElapsedMilliseconds);
                return;
            }
            catch (Exception ex) when (!ct.IsCancellationRequested)
            {
                // Giữ lô trong bộ nhớ và thử lại; hàng đợi đầy sẽ làm chậm bên nhận chứ không mất ảnh (file đã ở kho).
                log.LogError("Ghi CSDL lỗi (lần {A}): {Msg}", attempt, ex.Message);
                await Task.Delay(Math.Min(30000, 2000 * attempt), ct);
            }
        }
    }

    private async Task EnsureSeedAsync(CancellationToken ct)
    {
        await using var c = new SqlConnection(_o.ConnectionString); await c.OpenAsync(ct);
        await using var cmd = c.CreateCommand();
        cmd.CommandText = """
            IF NOT EXISTS (SELECT 1 FROM DM_CO_SO WHERE MaCoSo=@cs) INSERT DM_CO_SO(MaCoSo,TenCoSo) VALUES(@cs,N'Cơ sở mặc định');
            SELECT @idCoSo = IdCoSo FROM DM_CO_SO WHERE MaCoSo=@cs;
            IF NOT EXISTS (SELECT 1 FROM KHO_LUU_TRU WHERE MaKho=@kho)
                INSERT KHO_LUU_TRU(MaKho,TenKho,IdCoSo,LoaiKho,DuongDanGoc,Tang,LaKhoMacDinh) VALUES(@kho,N'Kho mặc định',@idCoSo,1,@root,1,1);
            ELSE UPDATE KHO_LUU_TRU SET DuongDanGoc=@root WHERE MaKho=@kho AND DuongDanGoc<>@root;
            SELECT @idKho = IdKho FROM KHO_LUU_TRU WHERE MaKho=@kho;
            IF NOT EXISTS (SELECT 1 FROM DM_MODALITY WHERE MaModality='OT') INSERT DM_MODALITY(MaModality,TenModality,NguonAnh,Stt) VALUES('OT',N'Khác',1,99);
            """;
        cmd.Parameters.AddWithValue("@cs", _o.DefaultCoSo); cmd.Parameters.AddWithValue("@kho", _o.DefaultKho); cmd.Parameters.AddWithValue("@root", _o.StorageRoot);
        var p1 = cmd.Parameters.Add("@idCoSo", SqlDbType.Int); p1.Direction = ParameterDirection.Output;
        var p2 = cmd.Parameters.Add("@idKho", SqlDbType.Int); p2.Direction = ParameterDirection.Output;
        await cmd.ExecuteNonQueryAsync(ct);
        _idCoSo = (int)p1.Value; _idKho = (int)p2.Value;
        log.LogInformation("CSDL sẵn sàng: cơ sở {Cs} (Id {IdCs}), kho {Kho} (Id {IdKho})", _o.DefaultCoSo, _idCoSo, _o.DefaultKho, _idKho);
    }

    private static string NoAccent(string s)
    {
        var n = s.Replace('đ', 'd').Replace('Đ', 'D').Normalize(NormalizationForm.FormD);
        var sb = new StringBuilder(n.Length);
        foreach (var ch in n) if (CharUnicodeInfo.GetUnicodeCategory(ch) != UnicodeCategory.NonSpacingMark) sb.Append(ch);
        return sb.ToString().Normalize(NormalizationForm.FormC);
    }

    private DataTable ToTable(List<StoredInstance> batch)
    {
        var t = new DataTable();
        foreach (var (n, ty) in new (string, Type)[] {
            ("RowNo", typeof(int)), ("CallingAe", typeof(string)), ("Ip", typeof(string)), ("StudyUid", typeof(string)), ("SeriesUid", typeof(string)),
            ("SopUid", typeof(string)), ("SopClassUid", typeof(string)), ("Ts", typeof(string)), ("RelPath", typeof(string)), ("Size", typeof(long)),
            ("Received", typeof(DateTime)), ("Pid", typeof(string)), ("PName", typeof(string)), ("PNameNa", typeof(string)), ("Sex", typeof(string)),
            ("Birth", typeof(DateTime)), ("Accession", typeof(string)), ("StudyId", typeof(string)), ("StudyDt", typeof(DateTime)), ("StudyDesc", typeof(string)),
            ("Modality", typeof(string)), ("SeriesNo", typeof(int)), ("SeriesDesc", typeof(string)), ("BodyPart", typeof(string)), ("ViewPos", typeof(string)),
            ("Station", typeof(string)), ("InstNo", typeof(int)), ("Rows", typeof(int)), ("Cols", typeof(int)), ("Bits", typeof(int)), ("Photo", typeof(string)),
            ("Frames", typeof(int)), ("Ms", typeof(int)) })
            t.Columns.Add(n, ty);
        var row = 0;
        foreach (var b in batch)
        {
            var name = b.PatientName.Replace('^', ' ').Trim();
            t.Rows.Add(++row, b.CallingAe, b.Ip, b.StudyUid, b.SeriesUid, b.SopUid, b.SopClassUid, b.TransferSyntaxUid,
                Path.GetRelativePath(_o.StorageRoot, b.FilePath), b.Size, b.ReceivedUtc.ToLocalTime(),
                string.IsNullOrWhiteSpace(b.PatientId) ? "UNKNOWN" : b.PatientId.Trim(), name, NoAccent(name), b.Sex,
                (object?)b.BirthDate ?? DBNull.Value, b.Accession.Trim(), b.StudyId, (object?)b.StudyDateTime ?? DBNull.Value, b.StudyDescription,
                string.IsNullOrWhiteSpace(b.Modality) ? "OT" : b.Modality.Trim(), (object?)b.SeriesNumber ?? DBNull.Value, b.SeriesDescription, b.BodyPart, b.ViewPosition,
                b.StationName, (object?)b.InstanceNumber ?? DBNull.Value, (object?)b.Rows ?? DBNull.Value, (object?)b.Columns ?? DBNull.Value, (object?)b.Bits ?? DBNull.Value,
                b.Photometric, b.Frames, b.ProcessingMs);
        }
        return t;
    }

    private const string StageDdl = """
        CREATE TABLE #s(RowNo int, CallingAe nvarchar(64), Ip nvarchar(64), StudyUid varchar(64), SeriesUid varchar(64), SopUid varchar(64), SopClassUid varchar(64), Ts varchar(64),
          RelPath nvarchar(500), Size bigint, Received datetime2(3), Pid nvarchar(128), PName nvarchar(400), PNameNa nvarchar(400), Sex nvarchar(16), Birth datetime2(0),
          Accession nvarchar(64), StudyId nvarchar(64), StudyDt datetime2(0), StudyDesc nvarchar(400), Modality nvarchar(64), SeriesNo int, SeriesDesc nvarchar(400),
          BodyPart nvarchar(64), ViewPos nvarchar(64), Station nvarchar(64), InstNo int, Rows int, Cols int, Bits int, Photo nvarchar(32), Frames int, Ms int);
        """;

    private const string MergeSql = """
        SELECT * INTO #d FROM (SELECT *, rn = ROW_NUMBER() OVER (PARTITION BY SopUid ORDER BY RowNo) FROM #s) x WHERE rn = 1;

        INSERT DM_MODALITY(MaModality,TenModality,NguonAnh,Stt)
        SELECT DISTINCT LEFT(m,16), LEFT(m,16), 1, 99 FROM (SELECT Modality m FROM #d) x
        WHERE NOT EXISTS (SELECT 1 FROM DM_MODALITY WHERE MaModality = LEFT(x.m,16));

        INSERT BENH_NHAN(PatientId,HoTen,HoTenKhongDau,GioiTinh,NgaySinh)
        SELECT LEFT(d.Pid,64), ISNULL(NULLIF(LEFT(MAX(d.PName),255),''),N'Không rõ'), NULLIF(LEFT(MAX(d.PNameNa),255),''),
               ISNULL(MAX(CASE WHEN d.Sex IN ('M','F','O') THEN d.Sex END),'O'), CAST(MAX(d.Birth) AS date)
        FROM #d d WHERE NOT EXISTS (SELECT 1 FROM BENH_NHAN b WHERE b.PatientId = LEFT(d.Pid,64) AND b.IssuerOfPatientId IS NULL)
        GROUP BY LEFT(d.Pid,64);

        DECLARE @np int = 0;
        IF @updPatient = 1
        BEGIN
            -- Hành chính sửa trên máy chụp rồi gửi lại: lấy bản mới nhất theo mã bệnh nhân (PID không đổi). Bỏ qua nếu chỉ khác dấu tiếng Việt.
            UPDATE b SET HoTen = x.PName, HoTenKhongDau = NULLIF(LEFT(x.PNameNa,255),''), GioiTinh = CASE WHEN x.Sex IN ('M','F','O') THEN x.Sex ELSE b.GioiTinh END,
                         NgaySinh = ISNULL(CAST(x.Birth AS date), b.NgaySinh), NgaySua = SYSDATETIME()
            FROM BENH_NHAN b JOIN (SELECT *, rk = ROW_NUMBER() OVER (PARTITION BY LEFT(Pid,64) ORDER BY Received DESC, RowNo DESC) FROM #d) x
                 ON x.rk = 1 AND b.PatientId = LEFT(x.Pid,64) AND b.IssuerOfPatientId IS NULL
            WHERE x.PName <> '' AND (ISNULL(b.HoTenKhongDau,'') <> LEFT(x.PNameNa,255) OR (x.Birth IS NOT NULL AND ISNULL(b.NgaySinh,'19000101') <> CAST(x.Birth AS date))
                                     OR (x.Sex IN ('M','F','O') AND b.GioiTinh <> x.Sex));
            SET @np = @@ROWCOUNT;
        END

        SELECT StudyUid, MAX(LEFT(Pid,64)) Pid, MAX(Accession) Accession, MAX(StudyId) StudyId, MAX(StudyDt) StudyDt, MIN(Received) Received, MAX(StudyDesc) StudyDesc,
               MAX(Modality) Modality, MAX(CallingAe) CallingAe
        INTO #st FROM #d GROUP BY StudyUid;

        INSERT CA_CHUP(StudyInstanceUID,IdChiDinh,IdBenhNhan,AccessionNumber,StudyId,NgayGioChup,StudyDescription,ModalitiesInStudy,IdThietBi,IdCoSo)
        SELECT s.StudyUid,
               (SELECT TOP 1 c.IdChiDinh FROM CHI_DINH c WHERE c.AccessionNumber = LEFT(s.Accession,16) AND c.DaXoa = 0),
               bn.IdBenhNhan, NULLIF(LEFT(s.Accession,16),''), NULLIF(LEFT(s.StudyId,16),''), ISNULL(s.StudyDt, s.Received), NULLIF(LEFT(s.StudyDesc,255),''),
               LEFT(s.Modality,64), (SELECT TOP 1 t.IdThietBi FROM DM_THIET_BI t WHERE t.AETitle = s.CallingAe AND t.IdCoSo = @coso), @coso
        FROM #st s JOIN BENH_NHAN bn ON bn.PatientId = s.Pid AND bn.IssuerOfPatientId IS NULL
        WHERE NOT EXISTS (SELECT 1 FROM CA_CHUP cc WHERE cc.StudyInstanceUID = s.StudyUid);

        INSERT SERIES(IdCaChup,SeriesInstanceUID,SeriesNumber,MaModality,SeriesDescription,BodyPartExamined,ViewPosition,IdThietBi,StationName)
        SELECT cc.IdCaChup, d.SeriesUid, MAX(d.SeriesNo), LEFT(MAX(d.Modality),16), NULLIF(LEFT(MAX(d.SeriesDesc),255),''), NULLIF(LEFT(MAX(d.BodyPart),30),''),
               NULLIF(LEFT(MAX(d.ViewPos),30),''), cc.IdThietBi, NULLIF(LEFT(MAX(d.Station),16),'')
        FROM #d d JOIN CA_CHUP cc ON cc.StudyInstanceUID = d.StudyUid
        WHERE NOT EXISTS (SELECT 1 FROM SERIES s WHERE s.SeriesInstanceUID = d.SeriesUid)
        GROUP BY cc.IdCaChup, d.SeriesUid, cc.IdThietBi;

        -- Ảnh đã có (cùng SOP UID): khác dung lượng = bản đã sửa gửi lại -> thay thế; cùng dung lượng = gửi trùng -> bỏ qua
        CREATE TABLE #rep(IdAnh bigint, IdCaChup bigint, IdSeries bigint, OldSize bigint, NewSize bigint, SopUid varchar(64), Act tinyint);
        INSERT #rep SELECT a.IdAnh, a.IdCaChup, a.IdSeries, a.DungLuongByte, d.Size, d.SopUid, CASE WHEN a.DungLuongByte = d.Size THEN 2 ELSE 6 END
        FROM #d d JOIN ANH_DICOM a ON a.SopInstanceUID = d.SopUid;

        UPDATE a SET DungLuongByte = d.Size, DuongDanTuongDoi = d.RelPath, IdKho = @kho, NgayNhan = d.Received, TransferSyntaxUID = d.Ts, SopClassUID = d.SopClassUid,
                     InstanceNumber = d.InstNo, SoFrame = ISNULL(d.Frames,1), Hang = d.Rows, Cot = d.Cols, BitsAllocated = d.Bits, PhotometricInterpretation = NULLIF(LEFT(d.Photo,16),''),
                     TrangThaiAnh = 1, TinhTrangLuuTru = 1
        FROM ANH_DICOM a JOIN #rep r ON r.IdAnh = a.IdAnh AND r.Act = 6 JOIN #d d ON d.SopUid = r.SopUid;
        UPDATE cc SET DungLuongByte = cc.DungLuongByte + x.delta, NgaySua = SYSDATETIME()
        FROM CA_CHUP cc JOIN (SELECT IdCaChup, SUM(NewSize - OldSize) delta FROM #rep WHERE Act = 6 GROUP BY IdCaChup) x ON x.IdCaChup = cc.IdCaChup;

        CREATE TABLE #ins(IdAnh bigint, IdCaChup bigint, IdSeries bigint, Size bigint, SopUid varchar(64));
        INSERT ANH_DICOM(IdSeries,IdCaChup,SopInstanceUID,SopClassUID,TransferSyntaxUID,InstanceNumber,SoFrame,Hang,Cot,BitsAllocated,PhotometricInterpretation,
                         DungLuongByte,IdKho,DuongDanTuongDoi,NgayNhan,IdThietBiGui)
        OUTPUT inserted.IdAnh, inserted.IdCaChup, inserted.IdSeries, inserted.DungLuongByte, inserted.SopInstanceUID INTO #ins
        SELECT se.IdSeries, se.IdCaChup, d.SopUid, d.SopClassUid, d.Ts, d.InstNo, ISNULL(d.Frames,1), d.Rows, d.Cols, d.Bits, NULLIF(LEFT(d.Photo,16),''),
               d.Size, @kho, d.RelPath, d.Received, (SELECT TOP 1 t.IdThietBi FROM DM_THIET_BI t WHERE t.AETitle = d.CallingAe AND t.IdCoSo = @coso)
        FROM #d d JOIN SERIES se ON se.SeriesInstanceUID = d.SeriesUid
        WHERE NOT EXISTS (SELECT 1 FROM ANH_DICOM a WHERE a.SopInstanceUID = d.SopUid);

        UPDATE cc SET SoAnh = cc.SoAnh + x.n, DungLuongByte = cc.DungLuongByte + x.sz, NgayNhanAnhCuoi = SYSDATETIME(), NgaySua = SYSDATETIME(),
                      SoSeries = (SELECT COUNT(*) FROM SERIES s WHERE s.IdCaChup = cc.IdCaChup)
        FROM CA_CHUP cc JOIN (SELECT IdCaChup, COUNT(*) n, SUM(Size) sz FROM #ins GROUP BY IdCaChup) x ON x.IdCaChup = cc.IdCaChup;

        UPDATE s SET SoAnh = s.SoAnh + x.n
        FROM SERIES s JOIN (SELECT IdSeries, COUNT(*) n FROM #ins GROUP BY IdSeries) x ON x.IdSeries = s.IdSeries;

        UPDATE ci SET TrangThai = 3, NgaySua = SYSDATETIME()
        FROM CHI_DINH ci WHERE ci.TrangThai < 3 AND ci.IdChiDinh IN (SELECT cc.IdChiDinh FROM CA_CHUP cc WHERE cc.IdCaChup IN (SELECT IdCaChup FROM #ins) AND cc.IdChiDinh IS NOT NULL);

        INSERT NHAN_ANH_LOG(ThoiGian,CallingAE,IPNguon,SopInstanceUID,KetQua,KichThuocByte,ThoiGianXuLyMs)
        SELECT s.Received, LEFT(s.CallingAe,16), LEFT(s.Ip,45), s.SopUid, CASE WHEN i.SopUid IS NOT NULL THEN 1 ELSE ISNULL(r.Act, 2) END, s.Size, s.Ms
        FROM #s s LEFT JOIN #d d ON d.RowNo = s.RowNo LEFT JOIN #ins i ON i.SopUid = d.SopUid LEFT JOIN #rep r ON r.SopUid = d.SopUid;

        SELECT (SELECT COUNT(*) FROM #ins), (SELECT COUNT(*) FROM #rep WHERE Act = 6), @np;
        """;

    private async Task<int> WriteBatchAsync(List<StoredInstance> batch, CancellationToken ct)
    {
        await using var c = new SqlConnection(_o.ConnectionString); await c.OpenAsync(ct);
        await using var tx = (SqlTransaction)await c.BeginTransactionAsync(ct);
        await using (var ddl = new SqlCommand(StageDdl, c, tx)) await ddl.ExecuteNonQueryAsync(ct);
        using (var bulk = new SqlBulkCopy(c, SqlBulkCopyOptions.Default, tx) { DestinationTableName = "#s", BatchSize = 1000 })
        {
            var table = ToTable(batch);
            foreach (DataColumn col in table.Columns) bulk.ColumnMappings.Add(col.ColumnName, col.ColumnName);
            await bulk.WriteToServerAsync(table, ct);
        }
        await using var cmd = new SqlCommand(MergeSql, c, tx) { CommandTimeout = 120 };
        cmd.Parameters.AddWithValue("@coso", _idCoSo); cmd.Parameters.AddWithValue("@kho", _idKho);
        cmd.Parameters.AddWithValue("@updPatient", _o.UpdatePatientFromImages ? 1 : 0);
        int n, replaced, patients;
        await using (var rd = await cmd.ExecuteReaderAsync(ct)) { await rd.ReadAsync(ct); n = rd.GetInt32(0); replaced = rd.GetInt32(1); patients = rd.GetInt32(2); }
        await tx.CommitAsync(ct);
        if (replaced > 0) log.LogInformation("Thay thế {N} ảnh gửi lại (đã sửa)", replaced);
        if (patients > 0) log.LogInformation("Cập nhật hành chính {N} bệnh nhân từ ảnh gửi lại", patients);
        return n;
    }

    private async Task ReportAsync(CancellationToken ct)
    {
        long last = 0; using var timer = new PeriodicTimer(TimeSpan.FromSeconds(5));
        try
        {
            while (await timer.WaitForNextTickAsync(ct))
            {
                var t = Interlocked.Read(ref _total) + Interlocked.Read(ref _dup);
                if (t != last)
                    log.LogInformation("Đã ghi CSDL {New} ảnh mới, {Dup} trùng ({Mb:F1} MB), +{Delta}/5s, hàng đợi {Q}, kết nối {A}",
                        Interlocked.Read(ref _total), Interlocked.Read(ref _dup), Interlocked.Read(ref _bytes) / 1048576.0, t - last, queue.Count, ae.Active);
                last = t;
            }
        }
        catch (OperationCanceledException) { }
    }
}
