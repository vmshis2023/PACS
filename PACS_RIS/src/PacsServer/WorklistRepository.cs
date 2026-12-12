using System.Data;
using FellowOakDicom;
using FellowOakDicom.Network;
using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Options;

namespace PacsServer;

/// <summary>Truy cập CSDL cho Modality Worklist (C-FIND) và MPPS (N-CREATE, N-SET).</summary>
public sealed class WorklistRepository(IOptions<ServerOptions> options, ILogger<WorklistRepository> log)
{
    private readonly string _cs = options.Value.ConnectionString;

    private static string Like(string v) => v.Replace("[", "[[]").Replace("%", "[%]").Replace("_", "[_]").Replace('*', '%').Replace('?', '_');

    public async Task<List<DicomDataset>> QueryWorklistAsync(DicomDataset q, string callingAe, string ip)
    {
        var sw = System.Diagnostics.Stopwatch.StartNew();
        var sps = q.TryGetSequence(DicomTag.ScheduledProcedureStepSequence, out var seq) ? seq.Items.FirstOrDefault() : null;
        string Q(DicomDataset? d, DicomTag t) => d?.GetSingleValueOrDefault(t, "")?.Trim() ?? "";
        var modality = Q(sps, DicomTag.Modality);
        var stationAe = Q(sps, DicomTag.ScheduledStationAETitle);
        var date = Q(sps, DicomTag.ScheduledProcedureStepStartDate);
        var pid = Q(q, DicomTag.PatientID);
        var name = Q(q, DicomTag.PatientName).Replace('^', ' ');
        var acc = Q(q, DicomTag.AccessionNumber);

        var sql = new System.Text.StringBuilder("""
            SELECT TOP 500 w.StudyInstanceUID, w.AccessionNumber, w.RequestedProcedureId, w.RequestedProcedureDescription, w.ScheduledProcedureStepId,
                   w.ScheduledStationAET, w.MaModality, w.ScheduledDateTime, w.ScheduledPerformingPhysician, w.ReferringPhysicianName,
                   bn.PatientId, ISNULL(bn.HoTenKhongDau, w.PatientIdentification) AS Ten, bn.NgaySinh, bn.GioiTinh
            FROM WORKLIST w JOIN BENH_NHAN bn ON bn.IdBenhNhan = w.IdBenhNhan
            WHERE w.TrangThaiWL IN (1,2)
            """);
        var cmdParams = new List<SqlParameter>();
        void Add(string cond, string p, object v, SqlDbType t = SqlDbType.NVarChar) { sql.Append(" AND ").Append(cond); cmdParams.Add(new SqlParameter(p, t) { Value = v }); }
        if (modality != "") Add("w.MaModality = @mod", "@mod", modality);
        if (stationAe != "") Add("(w.ScheduledStationAET IS NULL OR w.ScheduledStationAET = @ae)", "@ae", stationAe);
        if (pid != "") Add("bn.PatientId LIKE @pid", "@pid", Like(pid));
        if (name != "") Add("(bn.HoTenKhongDau LIKE @name OR w.PatientIdentification LIKE @name)", "@name", Like(name));
        if (acc != "") Add("w.AccessionNumber LIKE @acc", "@acc", Like(acc));
        if (date.Length >= 8)
        {
            var parts = date.Split('-');
            if (DateTime.TryParseExact(parts[0].Trim(), "yyyyMMdd", null, System.Globalization.DateTimeStyles.None, out var from))
            {
                var to = from;
                if (parts.Length > 1 && DateTime.TryParseExact(parts[1].Trim(), "yyyyMMdd", null, System.Globalization.DateTimeStyles.None, out var t2)) to = t2;
                Add("w.ScheduledDateTime >= @d1", "@d1", from, SqlDbType.DateTime2);
                Add("w.ScheduledDateTime < @d2", "@d2", to.AddDays(1), SqlDbType.DateTime2);
            }
        }
        sql.Append(" ORDER BY w.ScheduledDateTime");

        var result = new List<DicomDataset>();
        await using var c = new SqlConnection(_cs); await c.OpenAsync();
        await using (var cmd = new SqlCommand(sql.ToString(), c))
        {
            cmd.Parameters.AddRange(cmdParams.ToArray());
            await using var r = await cmd.ExecuteReaderAsync();
            while (await r.ReadAsync())
            {
                string Sv(string col) => r[col] is DBNull ? "" : (string)r[col];
                var dt = (DateTime)r["ScheduledDateTime"];
                var full = Sv("Ten").Trim();
                var sp = full.IndexOf(' ');
                var dicomName = sp > 0 ? full[..sp] + "^" + full[(sp + 1)..] : full;
                var sex = Sv("GioiTinh");
                var item = new DicomDataset
                {
                    { DicomTag.Modality, Sv("MaModality") },
                    { DicomTag.ScheduledStationAETitle, Sv("ScheduledStationAET") },
                    { DicomTag.ScheduledProcedureStepStartDate, dt.ToString("yyyyMMdd") },
                    { DicomTag.ScheduledProcedureStepStartTime, dt.ToString("HHmmss") },
                    { DicomTag.ScheduledProcedureStepID, Sv("ScheduledProcedureStepId") },
                    { DicomTag.ScheduledProcedureStepDescription, Sv("RequestedProcedureDescription") },
                    { DicomTag.ScheduledPerformingPhysicianName, Sv("ScheduledPerformingPhysician") },
                };
                var ds = new DicomDataset
                {
                    { DicomTag.SpecificCharacterSet, "ISO_IR 100" },
                    { DicomTag.PatientName, dicomName },
                    { DicomTag.PatientID, Sv("PatientId") },
                    { DicomTag.PatientBirthDate, r["NgaySinh"] is DateTime bd ? bd.ToString("yyyyMMdd") : "" },
                    { DicomTag.PatientSex, sex },
                    { DicomTag.AccessionNumber, Sv("AccessionNumber") },
                    { DicomTag.StudyInstanceUID, Sv("StudyInstanceUID") },
                    { DicomTag.RequestedProcedureID, Sv("RequestedProcedureId") },
                    { DicomTag.RequestedProcedureDescription, Sv("RequestedProcedureDescription") },
                    { DicomTag.ReferringPhysicianName, Sv("ReferringPhysicianName") },
                    new DicomSequence(DicomTag.ScheduledProcedureStepSequence, item),
                };
                result.Add(ds);
            }
        }
        try
        {
            await using var lg = new SqlCommand("INSERT WORKLIST_TRUY_VAN_LOG(CallingAE,IPNguon,BoLoc,SoKetQua,ThoiGianXuLyMs,KetQua) VALUES(LEFT(@ae,16),LEFT(@ip,45),@f,@n,@ms,1)", c);
            lg.Parameters.AddWithValue("@ae", callingAe); lg.Parameters.AddWithValue("@ip", ip);
            lg.Parameters.AddWithValue("@f", $"Modality={modality}; AE={stationAe}; Date={date}; PID={pid}; Name={name}; Acc={acc}");
            lg.Parameters.AddWithValue("@n", result.Count); lg.Parameters.AddWithValue("@ms", (int)sw.ElapsedMilliseconds);
            await lg.ExecuteNonQueryAsync();
        }
        catch (Exception ex) { log.LogWarning("Không ghi được nhật ký worklist: {Msg}", ex.Message); }
        return result;
    }

    public async Task<DicomStatus> MppsCreateAsync(string mppsUid, DicomDataset ds, string callingAe)
    {
        var sched = ds.TryGetSequence(DicomTag.ScheduledStepAttributesSequence, out var seq) ? seq.Items.FirstOrDefault() : null;
        var studyUid = sched?.GetSingleValueOrDefault(DicomTag.StudyInstanceUID, "") ?? "";
        var spsId = sched?.GetSingleValueOrDefault(DicomTag.ScheduledProcedureStepID, "") ?? "";
        var acc = sched?.GetSingleValueOrDefault(DicomTag.AccessionNumber, "") ?? "";
        var station = ds.GetSingleValueOrDefault(DicomTag.PerformedStationAETitle, callingAe);
        var status = ds.GetSingleValueOrDefault(DicomTag.PerformedProcedureStepStatus, "IN PROGRESS");
        var start = StoreScp.ParseDate(ds.GetSingleValueOrDefault(DicomTag.PerformedProcedureStepStartDate, ""), ds.GetSingleValueOrDefault(DicomTag.PerformedProcedureStepStartTime, ""));

        await using var c = new SqlConnection(_cs); await c.OpenAsync();
        await using var cmd = c.CreateCommand();
        cmd.CommandText = """
            IF EXISTS (SELECT 1 FROM MPPS WHERE MppsSopInstanceUID=@uid) BEGIN SELECT 1; RETURN; END
            DECLARE @w bigint = (SELECT TOP 1 IdWorklist FROM WORKLIST WHERE (@sps<>'' AND ScheduledProcedureStepId=@sps) OR (@sps='' AND @acc<>'' AND AccessionNumber=LEFT(@acc,16))
                                 OR (@sps='' AND @acc='' AND @study<>'' AND StudyInstanceUID=@study) ORDER BY IdWorklist);
            DECLARE @study2 varchar(64) = NULLIF(@study,'');
            IF @study2 IS NULL SET @study2 = (SELECT StudyInstanceUID FROM WORKLIST WHERE IdWorklist=@w);
            INSERT MPPS(MppsSopInstanceUID,IdWorklist,IdCaChup,StudyInstanceUID,PerformedStationAET,IdThietBi,TrangThaiMpps,BatDau,NoiDungGoc)
            VALUES(@uid,@w,(SELECT IdCaChup FROM CA_CHUP WHERE StudyInstanceUID=@study2),@study2,LEFT(@st,16),
                   (SELECT TOP 1 IdThietBi FROM DM_THIET_BI WHERE AETitle=LEFT(@st,16)),LEFT(@status,16),@start,@raw);
            UPDATE WORKLIST SET TrangThaiWL=3, NgaySua=SYSDATETIME() WHERE IdWorklist=@w AND TrangThaiWL<3;
            UPDATE CHI_DINH SET TrangThai=3, NgaySua=SYSDATETIME() WHERE TrangThai<3 AND IdChiDinh=(SELECT IdChiDinh FROM WORKLIST WHERE IdWorklist=@w);
            SELECT 0;
            """;
        cmd.Parameters.AddWithValue("@uid", mppsUid); cmd.Parameters.AddWithValue("@sps", spsId); cmd.Parameters.AddWithValue("@acc", acc);
        cmd.Parameters.AddWithValue("@study", studyUid); cmd.Parameters.AddWithValue("@st", station); cmd.Parameters.AddWithValue("@status", status);
        cmd.Parameters.AddWithValue("@start", (object?)start ?? DBNull.Value);
        cmd.Parameters.AddWithValue("@raw", DicomJson(ds));
        var dup = (int)(await cmd.ExecuteScalarAsync())! == 1;
        return dup ? DicomStatus.DuplicateSOPInstance : DicomStatus.Success;
    }

    public async Task<DicomStatus> MppsSetAsync(string mppsUid, DicomDataset ds)
    {
        var status = ds.GetSingleValueOrDefault(DicomTag.PerformedProcedureStepStatus, "");
        var end = StoreScp.ParseDate(ds.GetSingleValueOrDefault(DicomTag.PerformedProcedureStepEndDate, ""), ds.GetSingleValueOrDefault(DicomTag.PerformedProcedureStepEndTime, ""));
        var images = 0;
        if (ds.TryGetSequence(DicomTag.PerformedSeriesSequence, out var ps))
            foreach (var s in ps.Items) if (s.TryGetSequence(DicomTag.ReferencedImageSequence, out var ri)) images += ri.Items.Count;

        await using var c = new SqlConnection(_cs); await c.OpenAsync();
        await using var cmd = c.CreateCommand();
        cmd.CommandText = """
            DECLARE @w bigint, @study varchar(64);
            SELECT @w = IdWorklist, @study = StudyInstanceUID FROM MPPS WHERE MppsSopInstanceUID=@uid;
            IF @@ROWCOUNT = 0 BEGIN SELECT 1; RETURN; END
            UPDATE MPPS SET TrangThaiMpps = CASE WHEN @status<>'' THEN LEFT(@status,16) ELSE TrangThaiMpps END, KetThuc = ISNULL(@end, KetThuc),
                            SoAnhBaoCao = CASE WHEN @n>0 THEN @n ELSE SoAnhBaoCao END, NgaySua=SYSDATETIME() WHERE MppsSopInstanceUID=@uid;
            IF @status = 'COMPLETED' BEGIN
                UPDATE WORKLIST SET TrangThaiWL=4, NgaySua=SYSDATETIME() WHERE IdWorklist=@w;
                UPDATE CHI_DINH SET TrangThai=4, NgaySua=SYSDATETIME() WHERE TrangThai<4 AND IdChiDinh=(SELECT IdChiDinh FROM WORKLIST WHERE IdWorklist=@w);
                UPDATE CA_CHUP SET TrangThaiCa=2, NgaySua=SYSDATETIME() WHERE StudyInstanceUID=@study AND TrangThaiCa=1;
            END
            ELSE IF @status = 'DISCONTINUED' UPDATE WORKLIST SET TrangThaiWL=5, NgaySua=SYSDATETIME() WHERE IdWorklist=@w;
            SELECT 0;
            """;
        cmd.Parameters.AddWithValue("@uid", mppsUid); cmd.Parameters.AddWithValue("@status", status);
        cmd.Parameters.AddWithValue("@end", (object?)end ?? DBNull.Value); cmd.Parameters.AddWithValue("@n", images);
        return (int)(await cmd.ExecuteScalarAsync())! == 1 ? DicomStatus.NoSuchObjectInstance : DicomStatus.Success;
    }

    private static string DicomJson(DicomDataset ds)
    {
        try { return System.Text.Json.JsonSerializer.Serialize(ds.Select(i => i.Tag.ToString()).ToArray()); } catch { return ""; }
    }
}
