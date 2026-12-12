using Dapper;
using Microsoft.Data.SqlClient;
using PacsViewer.Application.Catalogs;
using PacsViewer.Contracts.Catalogs;
using PacsViewer.Domain.Catalogs;
using PacsViewer.Domain.Errors;

namespace PacsViewer.Infrastructure.Persistence;

/// <summary>BENH_NHAN, CHI_DINH, WORKLIST trên CSDL PACS_RIS. Số tiếp nhận và mã người bệnh lấy từ SEQUENCE (xem docs/migrations).</summary>
public sealed class RegistrationRepository(ISqlConnectionFactory db) : IRegistrationRepository
{
    private const string PatientColumns = """
        IdBenhNhan AS Id, PatientId, HoTen AS FullName, GioiTinh AS Sex, NgaySinh AS BirthDate, CAST(NamSinh AS int) AS BirthYear, SoDienThoai AS Phone, DiaChi AS Address,
        SoCCCD AS Cccd, SoBHYT AS Bhyt, IdBenhNhanHIS AS HisPatientId
        """;

    private sealed record PatientRow(long Id, string PatientId, string FullName, string Sex, DateTime? BirthDate, int? BirthYear, string? Phone, string? Address, string? Cccd, string? Bhyt, long? HisPatientId)
    {
        public PatientDto ToDto() => new(Id, PatientId, FullName, Sex.Trim(), BirthDate is { } d ? DateOnly.FromDateTime(d) : null, BirthYear, Phone, Address, Cccd, Bhyt, HisPatientId);
    }

    public async Task<IReadOnlyList<PatientDto>> SearchPatientsAsync(string? keyword, string? keywordAscii, CancellationToken ct)
    {
        await using var conn = db.CreatePacs();
        string? like(string? s) => s is null ? null : "%" + s.Replace("[", "[[]").Replace("%", "[%]").Replace("_", "[_]") + "%";
        var rows = await conn.QueryAsync<PatientRow>(new CommandDefinition($"""
            SELECT TOP 100 {PatientColumns} FROM dbo.BENH_NHAN
            WHERE DaXoa = 0 AND (@kw IS NULL OR PatientId = @raw OR HoTen LIKE @kw OR HoTenKhongDau LIKE @kwAscii OR SoDienThoai LIKE @kw OR SoCCCD = @raw OR SoBHYT = @raw)
            ORDER BY NgayTao DESC, IdBenhNhan DESC
            """, new { kw = like(keyword), kwAscii = like(keywordAscii), raw = keyword }, cancellationToken: ct));
        return rows.Select(r => r.ToDto()).ToList();
    }

    public async Task<PatientDto?> GetPatientAsync(long id, CancellationToken ct)
    {
        await using var conn = db.CreatePacs();
        var r = await conn.QueryFirstOrDefaultAsync<PatientRow>(new CommandDefinition($"SELECT {PatientColumns} FROM dbo.BENH_NHAN WHERE IdBenhNhan=@id AND DaXoa=0", new { id }, cancellationToken: ct));
        return r?.ToDto();
    }

    public async Task<bool> PatientCodeTakenAsync(string patientId, long? excludeId, CancellationToken ct)
    {
        await using var conn = db.CreatePacs();
        return await conn.ExecuteScalarAsync<int>(new CommandDefinition("SELECT COUNT(*) FROM dbo.BENH_NHAN WHERE PatientId=@patientId AND IdBenhNhan <> ISNULL(@excludeId,-1)", new { patientId, excludeId }, cancellationToken: ct)) > 0;
    }

    public async Task<long> CreatePatientAsync(Patient p, CancellationToken ct)
    {
        await using var conn = db.CreatePacs();
        var pid = p.PatientId != "" ? p.PatientId
            : await conn.ExecuteScalarAsync<string>(new CommandDefinition("SELECT 'NB' + RIGHT('00000000' + CAST(NEXT VALUE FOR dbo.SEQ_PATIENT_ID AS varchar(20)), 8)", cancellationToken: ct)) ?? "";
        try
        {
            return await conn.ExecuteScalarAsync<long>(new CommandDefinition("""
                INSERT dbo.BENH_NHAN(PatientId, HoTen, HoTenKhongDau, GioiTinh, NgaySinh, NamSinh, SoDienThoai, DiaChi, SoCCCD, SoBHYT)
                OUTPUT inserted.IdBenhNhan
                VALUES(@pid, @FullName, @Ascii, @Sex, @BirthDate, @BirthYear, @Phone, @Address, @Cccd, @Bhyt)
                """, new { pid, p.FullName, Ascii = p.FullNameAscii, p.Sex, BirthDate = p.BirthDate?.ToDateTime(TimeOnly.MinValue), p.BirthYear, p.Phone, p.Address, p.Cccd, p.Bhyt }, cancellationToken: ct));
        }
        catch (SqlException ex) when (ex.Number is 2601 or 2627) { throw new AppException("Mã người bệnh đã tồn tại", 409); }
    }

    public async Task UpdatePatientAsync(Patient p, CancellationToken ct)
    {
        await using var conn = db.CreatePacs();
        await conn.ExecuteAsync(new CommandDefinition("""
            UPDATE dbo.BENH_NHAN SET HoTen=@FullName, HoTenKhongDau=@Ascii, GioiTinh=@Sex, NgaySinh=@BirthDate, NamSinh=@BirthYear, SoDienThoai=@Phone, DiaChi=@Address,
                   SoCCCD=@Cccd, SoBHYT=@Bhyt, NgaySua=SYSDATETIME() WHERE IdBenhNhan=@Id
            """, new { p.Id, p.FullName, Ascii = p.FullNameAscii, p.Sex, BirthDate = p.BirthDate?.ToDateTime(TimeOnly.MinValue), p.BirthYear, p.Phone, p.Address, p.Cccd, p.Bhyt }, cancellationToken: ct));
    }

    public async Task DeletePatientAsync(long id, CancellationToken ct)
    {
        await using var conn = db.CreatePacs();
        if (await conn.ExecuteScalarAsync<int>(new CommandDefinition("SELECT COUNT(*) FROM dbo.CHI_DINH WHERE IdBenhNhan=@id AND DaXoa=0", new { id }, cancellationToken: ct)) > 0)
            throw new AppException("Người bệnh đã có chỉ định nên không xoá được", 409);
        await conn.ExecuteAsync(new CommandDefinition("UPDATE dbo.BENH_NHAN SET DaXoa=1, NgayXoa=SYSDATETIME() WHERE IdBenhNhan=@id", new { id }, cancellationToken: ct));
    }

    public async Task<ServiceInfo?> GetServiceAsync(int id, CancellationToken ct)
    {
        await using var conn = db.CreatePacs();
        return await conn.QueryFirstOrDefaultAsync<ServiceInfo>(new CommandDefinition("""
            SELECT d.IdDichVu AS Id, d.TenDichVu AS Name, ISNULL(d.MaModality, g.MaModalityMacDinh) AS Modality, CAST(CASE WHEN d.TrangThai = 1 AND g.TrangThai = 1 THEN 1 ELSE 0 END AS bit) AS Active
            FROM dbo.DM_DICH_VU d JOIN dbo.DM_NHOM_DICH_VU g ON g.IdNhomDichVu = d.IdNhomDichVu WHERE d.IdDichVu = @id
            """, new { id }, cancellationToken: ct));
    }

    public async Task<DeviceInfo?> GetDeviceAsync(int id, CancellationToken ct)
    {
        await using var conn = db.CreatePacs();
        return await conn.QueryFirstOrDefaultAsync<DeviceInfo>(new CommandDefinition(
            "SELECT IdThietBi AS Id, AETitle AS Ae, MaModality AS Modality, CAST(CASE WHEN TrangThai = 1 THEN 1 ELSE 0 END AS bit) AS Active FROM dbo.DM_THIET_BI WHERE IdThietBi = @id", new { id }, cancellationToken: ct));
    }

    public async Task<IReadOnlyList<OrderCreatedDto>> CreateOrdersAsync(Patient patient, IReadOnlyList<OrderLine> lines, CancellationToken ct)
    {
        await using var conn = db.CreatePacs();
        await conn.OpenAsync(ct);
        await using var tx = await conn.BeginTransactionAsync(ct);
        var result = new List<OrderCreatedDto>();
        try
        {
            foreach (var l in lines)
            {
                var acc = await conn.ExecuteScalarAsync<string>(new CommandDefinition(
                    "SELECT FORMAT(SYSDATETIME(), 'yyMMdd') + RIGHT('000000' + CAST(NEXT VALUE FOR dbo.SEQ_ACCESSION AS varchar(6)), 6)", transaction: tx, cancellationToken: ct)) ?? throw new AppException("Không cấp được số tiếp nhận");
                var orderId = await conn.ExecuteScalarAsync<long>(new CommandDefinition("""
                    INSERT dbo.CHI_DINH(AccessionNumber, IdBenhNhan, IdDichVu, IdKhoaChiDinh, TenBacSiChiDinh, IdKhoaThucHien, ThoiGianChiDinh, MucDoUuTien, LamSang, GhiChu, TrangThai, NguonChiDinh)
                    OUTPUT inserted.IdChiDinh
                    VALUES(@acc, @pid, @svc, @from, @doctor, @to, SYSDATETIME(), @priority, @clinical, @note, 1, 2)
                    """, new { acc, pid = patient.Id, svc = l.ServiceId, from = l.OrderingDepartmentId, doctor = l.OrderingDoctorName, to = l.PerformingDepartmentId, priority = l.Priority, clinical = l.ClinicalInfo, note = l.Note }, tx, cancellationToken: ct));
                var uid = DicomUid.New();
                await conn.ExecuteAsync(new CommandDefinition("""
                    INSERT dbo.WORKLIST(IdChiDinh, AccessionNumber, IdBenhNhan, StudyInstanceUID, RequestedProcedureId, RequestedProcedureDescription, ScheduledProcedureStepId, ScheduledStationAET,
                                        IdThietBi, MaModality, ScheduledDateTime, ReferringPhysicianName, PatientIdentification, TrangThaiWL)
                    VALUES(@orderId, @acc, @pid, @uid, @acc, @desc, 'S' + @acc, @ae, @device, @modality, @at, @doctor, @name, 1)
                    """, new
                {
                    orderId, acc, pid = patient.Id, uid, desc = l.ServiceNameAscii, ae = l.DeviceAe, device = l.DeviceId, modality = l.Modality, at = l.ScheduledAt,
                    doctor = l.OrderingDoctorName is null ? null : VietnameseText.RemoveDiacritics(l.OrderingDoctorName), name = patient.FullNameAscii,
                }, tx, cancellationToken: ct));
                result.Add(new OrderCreatedDto(orderId, acc, uid));
            }
            await tx.CommitAsync(ct);
            return result;
        }
        catch (SqlException ex) when (ex.Number == 547) { throw new AppException("Khoa phòng hoặc thiết bị chọn không còn tồn tại", 409); }
    }

    public async Task<IReadOnlyList<OrderDto>> ListOrdersAsync(OrderListQuery q, CancellationToken ct)
    {
        await using var conn = db.CreatePacs();
        var kw = q.Keyword is null ? null : "%" + q.Keyword.Replace("[", "[[]").Replace("%", "[%]").Replace("_", "[_]") + "%";
        var ascii = q.Keyword is null ? null : "%" + VietnameseText.RemoveDiacritics(q.Keyword).Replace("[", "[[]").Replace("%", "[%]").Replace("_", "[_]") + "%";
        return (await conn.QueryAsync<OrderDto>(new CommandDefinition("""
            SELECT TOP 500 c.IdChiDinh AS Id, c.AccessionNumber, b.IdBenhNhan AS PatientDbId, b.PatientId, b.HoTen AS PatientName, s.TenDichVu AS ServiceName,
                   ISNULL(w.MaModality, s.MaModality) AS ModalityCode, CAST(c.MucDoUuTien AS int) AS Priority, CAST(c.TrangThai AS int) AS Status, CAST(w.TrangThaiWL AS int) AS WorklistStatus,
                   c.ThoiGianChiDinh AS OrderedAt, w.ScheduledDateTime AS ScheduledAt, t.TenThietBi AS DeviceName, c.LamSang AS ClinicalInfo
            FROM dbo.CHI_DINH c
            JOIN dbo.BENH_NHAN b ON b.IdBenhNhan = c.IdBenhNhan
            JOIN dbo.DM_DICH_VU s ON s.IdDichVu = c.IdDichVu
            LEFT JOIN dbo.WORKLIST w ON w.IdChiDinh = c.IdChiDinh
            LEFT JOIN dbo.DM_THIET_BI t ON t.IdThietBi = w.IdThietBi
            WHERE c.DaXoa = 0
              AND (@from IS NULL OR c.ThoiGianChiDinh >= @from) AND (@to IS NULL OR c.ThoiGianChiDinh < @to)
              AND (@status IS NULL OR c.TrangThai = @status)
              AND (@kw IS NULL OR c.AccessionNumber LIKE @kw OR b.PatientId LIKE @kw OR b.HoTen LIKE @kw OR b.HoTenKhongDau LIKE @ascii OR s.TenDichVu LIKE @kw)
            ORDER BY c.ThoiGianChiDinh DESC, c.IdChiDinh DESC
            """, new { from = q.From?.ToDateTime(TimeOnly.MinValue), to = q.To?.AddDays(1).ToDateTime(TimeOnly.MinValue), status = q.Status, kw, ascii }, cancellationToken: ct))).AsList();
    }

    public async Task CancelOrderAsync(long id, CancellationToken ct)
    {
        await using var conn = db.CreatePacs();
        await conn.OpenAsync(ct);
        await using var tx = await conn.BeginTransactionAsync(ct);
        var status = await conn.ExecuteScalarAsync<int?>(new CommandDefinition("SELECT CAST(TrangThai AS int) FROM dbo.CHI_DINH WHERE IdChiDinh=@id AND DaXoa=0", new { id }, tx, cancellationToken: ct))
                     ?? throw new AppException("Không tìm thấy chỉ định", 404);
        if (status == 9) throw new AppException("Chỉ định đã được huỷ", 409);
        if (status > 2) throw new AppException("Ca đã chụp hoặc đang xử lý nên không huỷ được", 409);
        await conn.ExecuteAsync(new CommandDefinition("UPDATE dbo.CHI_DINH SET TrangThai=9, NgaySua=SYSDATETIME() WHERE IdChiDinh=@id; UPDATE dbo.WORKLIST SET TrangThaiWL=5, NgaySua=SYSDATETIME() WHERE IdChiDinh=@id", new { id }, tx, cancellationToken: ct));
        await tx.CommitAsync(ct);
    }
}
