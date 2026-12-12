using Dapper;
using Microsoft.Data.SqlClient;
using PacsViewer.Application.Catalogs;
using PacsViewer.Contracts.Catalogs;
using PacsViewer.Domain.Catalogs;
using PacsViewer.Domain.Errors;

namespace PacsViewer.Infrastructure.Persistence;

/// <summary>DM_THIET_BI + DM_MODALITY trên CSDL PACS_RIS. Chỉ dùng câu lệnh có tham số.</summary>
public sealed class DeviceRepository(ISqlConnectionFactory db) : IDeviceRepository, IModalityRepository
{
    // Thiết bị thuộc cơ sở đầu tiên (hiện hệ thống chạy một cơ sở); sẽ lấy theo người dùng khi có phân quyền cơ sở.
    private const string CoSo = "(SELECT TOP (1) IdCoSo FROM dbo.DM_CO_SO ORDER BY IdCoSo)";

    private const string Columns = """
        t.IdThietBi AS Id, t.MaThietBi AS Code, t.TenThietBi AS Name, t.AETitle AS AeTitle, t.MaModality AS ModalityCode, m.TenModality AS ModalityName,
        t.StationName, t.Manufacturer, t.ManufacturerModelName AS ModelName, t.DeviceSerialNumber AS SerialNumber, t.IPAddress AS IpAddress, t.Port,
        CAST(t.CoWorklist AS bit) AS HasWorklist, CAST(t.CoMpps AS bit) AS HasMpps, CAST(t.ChoPhepGuiAnh AS bit) AS AllowStore,
        CAST(CASE WHEN t.TrangThai = 1 THEN 1 ELSE 0 END AS bit) AS Active, t.GhiChu AS Note
        """;

    public async Task<IReadOnlyList<DeviceDto>> ListAsync(DeviceListQuery q, CancellationToken ct)
    {
        await using var conn = db.CreatePacs();
        var sql = $"""
            SELECT {Columns}
            FROM dbo.DM_THIET_BI t JOIN dbo.DM_MODALITY m ON m.MaModality = t.MaModality
            WHERE (@kw IS NULL OR t.MaThietBi LIKE @kw OR t.TenThietBi LIKE @kw OR t.AETitle LIKE @kw OR t.Manufacturer LIKE @kw OR t.ManufacturerModelName LIKE @kw)
              AND (@mod IS NULL OR t.MaModality = @mod)
              AND (@active IS NULL OR t.TrangThai = @active)
            ORDER BY t.MaModality, t.TenThietBi
            """;
        var kw = string.IsNullOrWhiteSpace(q.Keyword) ? null : "%" + q.Keyword.Trim().Replace("[", "[[]").Replace("%", "[%]").Replace("_", "[_]") + "%";
        var rows = await conn.QueryAsync<DeviceDto>(new CommandDefinition(sql,
            new { kw, mod = string.IsNullOrWhiteSpace(q.Modality) ? null : q.Modality.Trim(), active = q.Active is null ? (int?)null : q.Active.Value ? 1 : 0 }, cancellationToken: ct));
        return rows.AsList();
    }

    public async Task<Device?> GetAsync(int id, CancellationToken ct)
    {
        await using var conn = db.CreatePacs();
        var d = await conn.QueryFirstOrDefaultAsync<DeviceDto>(new CommandDefinition(
            $"SELECT {Columns} FROM dbo.DM_THIET_BI t JOIN dbo.DM_MODALITY m ON m.MaModality = t.MaModality WHERE t.IdThietBi = @id", new { id }, cancellationToken: ct));
        return d is null ? null : new Device(d.Id, d.Code, d.Name, d.AeTitle, d.ModalityCode, d.StationName, d.Manufacturer, d.ModelName, d.SerialNumber,
            d.IpAddress, d.Port, d.HasWorklist, d.HasMpps, d.AllowStore, d.Active, d.Note);
    }

    public async Task<string?> FindConflictAsync(string code, string? aeTitle, int? excludeId, CancellationToken ct)
    {
        await using var conn = db.CreatePacs();
        var r = await conn.QueryFirstOrDefaultAsync<(int ByCode, int ByAe)>(new CommandDefinition($"""
            SELECT ByCode = (SELECT COUNT(*) FROM dbo.DM_THIET_BI WHERE MaThietBi = @code AND IdThietBi <> ISNULL(@ex, -1)),
                   ByAe   = (SELECT COUNT(*) FROM dbo.DM_THIET_BI WHERE @ae IS NOT NULL AND AETitle = @ae AND IdCoSo = {CoSo} AND IdThietBi <> ISNULL(@ex, -1))
            """, new { code, ae = aeTitle, ex = excludeId }, cancellationToken: ct));
        return r.ByCode > 0 ? $"Mã thiết bị {code} đã tồn tại" : r.ByAe > 0 ? $"AE Title {aeTitle} đã được thiết bị khác sử dụng" : null;
    }

    public async Task<bool> ModalityExistsAsync(string code, CancellationToken ct)
    {
        await using var conn = db.CreatePacs();
        return await conn.ExecuteScalarAsync<int>(new CommandDefinition("SELECT COUNT(*) FROM dbo.DM_MODALITY WHERE MaModality = @code AND TrangThai = 1", new { code }, cancellationToken: ct)) > 0;
    }

    public async Task<int> CreateAsync(Device d, CancellationToken ct)
    {
        await using var conn = db.CreatePacs();
        try
        {
            return await conn.ExecuteScalarAsync<int>(new CommandDefinition($"""
                INSERT dbo.DM_THIET_BI(IdCoSo, MaThietBi, TenThietBi, AETitle, MaModality, StationName, Manufacturer, ManufacturerModelName, DeviceSerialNumber,
                                       IPAddress, Port, CoWorklist, CoMpps, ChoPhepGuiAnh, TrangThai, GhiChu)
                OUTPUT inserted.IdThietBi
                VALUES({CoSo}, @Code, @Name, @AeTitle, @ModalityCode, @StationName, @Manufacturer, @ModelName, @SerialNumber, @IpAddress, @Port,
                       @HasWorklist, @HasMpps, @AllowStore, @Status, @Note)
                """, Params(d), cancellationToken: ct));
        }
        catch (SqlException ex) when (ex.Number is 2601 or 2627) { throw new AppException("Mã thiết bị hoặc AE Title đã tồn tại", 409); }
    }

    public async Task UpdateAsync(Device d, CancellationToken ct)
    {
        await using var conn = db.CreatePacs();
        try
        {
            await conn.ExecuteAsync(new CommandDefinition("""
                UPDATE dbo.DM_THIET_BI SET MaThietBi=@Code, TenThietBi=@Name, AETitle=@AeTitle, MaModality=@ModalityCode, StationName=@StationName, Manufacturer=@Manufacturer,
                       ManufacturerModelName=@ModelName, DeviceSerialNumber=@SerialNumber, IPAddress=@IpAddress, Port=@Port, CoWorklist=@HasWorklist, CoMpps=@HasMpps,
                       ChoPhepGuiAnh=@AllowStore, TrangThai=@Status, GhiChu=@Note, NgaySua=SYSDATETIME()
                WHERE IdThietBi=@Id
                """, Params(d), cancellationToken: ct));
        }
        catch (SqlException ex) when (ex.Number is 2601 or 2627) { throw new AppException("Mã thiết bị hoặc AE Title đã tồn tại", 409); }
    }

    public async Task DeleteAsync(int id, CancellationToken ct)
    {
        await using var conn = db.CreatePacs();
        await conn.OpenAsync(ct);
        try
        {
            // Một giao dịch: nếu thiết bị còn được tham chiếu thì không mất cả danh sách dịch vụ gắn kèm
            await using var tx = await conn.BeginTransactionAsync(ct);
            await conn.ExecuteAsync(new CommandDefinition("DELETE FROM dbo.DM_THIET_BI_DICH_VU WHERE IdThietBi=@id; DELETE FROM dbo.DM_THIET_BI WHERE IdThietBi=@id", new { id }, tx, cancellationToken: ct));
            await tx.CommitAsync(ct);
        }
        catch (SqlException ex) when (ex.Number == 547) // vi phạm khoá ngoại: đã có ca chụp/worklist/kết quả tham chiếu
        {
            throw new AppException("Thiết bị đã có dữ liệu liên quan (ca chụp, worklist, kết quả) nên không xoá được. Hãy chuyển sang Ngưng sử dụng.", 409);
        }
    }

    public async Task<IReadOnlyList<ModalityDto>> ListAsync(CancellationToken ct)
    {
        await using var conn = db.CreatePacs();
        var rows = await conn.QueryAsync<ModalityDto>(new CommandDefinition(
            "SELECT MaModality AS Code, TenModality AS Name, CAST(NguonAnh AS int) AS Source FROM dbo.DM_MODALITY WHERE TrangThai = 1 ORDER BY Stt, MaModality", cancellationToken: ct));
        return rows.AsList();
    }

    private static object Params(Device d) => new
    {
        d.Id, d.Code, d.Name, d.AeTitle, d.ModalityCode, d.StationName, d.Manufacturer, d.ModelName, d.SerialNumber, d.IpAddress, d.Port,
        d.HasWorklist, d.HasMpps, d.AllowStore, Status = d.Active ? 1 : 0, d.Note,
    };
}
