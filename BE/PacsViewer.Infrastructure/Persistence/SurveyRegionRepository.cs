using Dapper;
using Microsoft.Data.SqlClient;
using PacsViewer.Application.Catalogs;
using PacsViewer.Contracts.Catalogs;
using PacsViewer.Domain.Catalogs;
using PacsViewer.Domain.Errors;

namespace PacsViewer.Infrastructure.Persistence;

/// <summary>DM_VUNG_KHAO_SAT, DM_VUNG_KHAO_SAT_MAU_IN và đọc DM_NHOM_DICH_VU trên CSDL PACS_RIS.</summary>
public sealed class SurveyRegionRepository(ISqlConnectionFactory db) : ISurveyRegionRepository
{
    private sealed record Row(int Id, string Code, string Name, int? ServiceGroupId, string? ServiceGroupName, string? ImageSize, string? Technique, string? Description,
        string? Conclusion, string? Recommendation, bool AllowContinuous, bool ShowConclusion, int Order, bool Active, string? HisCode);

    private sealed record Link(int RegionId, int PrintTemplateId, bool IsDefault);

    public async Task<IReadOnlyList<SurveyRegionDto>> ListAsync(SurveyRegionListQuery q, CancellationToken ct)
    {
        await using var conn = db.CreatePacs();
        var kw = string.IsNullOrWhiteSpace(q.Keyword) ? null : "%" + q.Keyword.Trim().Replace("[", "[[]").Replace("%", "[%]").Replace("_", "[_]") + "%";
        var rows = (await conn.QueryAsync<Row>(new CommandDefinition("""
            SELECT v.IdVung AS Id, v.MaVung AS Code, v.TenVung AS Name, v.IdNhomDichVu AS ServiceGroupId, g.TenNhom AS ServiceGroupName, v.KichThuocAnh AS ImageSize,
                   v.KyThuat AS Technique, v.MoTa AS Description, v.KetLuan AS Conclusion, v.DeNghi AS Recommendation,
                   v.ChoPhepNhapLienTuc AS AllowContinuous, v.HienKetLuanDeNghi AS ShowConclusion, v.Stt AS [Order], CAST(CASE WHEN v.TrangThai = 1 THEN 1 ELSE 0 END AS bit) AS Active, v.MaHIS AS HisCode
            FROM dbo.DM_VUNG_KHAO_SAT v LEFT JOIN dbo.DM_NHOM_DICH_VU g ON g.IdNhomDichVu = v.IdNhomDichVu
            WHERE (@kw IS NULL OR v.MaVung LIKE @kw OR v.TenVung LIKE @kw OR v.MoTa LIKE @kw OR v.KetLuan LIKE @kw)
              AND (@group IS NULL OR v.IdNhomDichVu = @group)
              AND (@tpl IS NULL OR EXISTS (SELECT 1 FROM dbo.DM_VUNG_KHAO_SAT_MAU_IN m WHERE m.IdVung = v.IdVung AND m.IdMauIn = @tpl))
              AND (@active IS NULL OR v.TrangThai = @active)
            ORDER BY v.Stt, v.MaVung
            """, new { kw, @group = q.ServiceGroupId, tpl = q.PrintTemplateId, active = q.Active is null ? (int?)null : q.Active.Value ? 1 : 0 }, cancellationToken: ct))).AsList();

        var links = (await conn.QueryAsync<Link>(new CommandDefinition(
            "SELECT IdVung AS RegionId, IdMauIn AS PrintTemplateId, MacDinh AS IsDefault FROM dbo.DM_VUNG_KHAO_SAT_MAU_IN", cancellationToken: ct))).ToLookup(l => l.RegionId);
        return rows.Select(r => new SurveyRegionDto(r.Id, r.Code, r.Name, r.ServiceGroupId, r.ServiceGroupName, r.ImageSize, r.Technique, r.Description, r.Conclusion, r.Recommendation,
            r.AllowContinuous, r.ShowConclusion, r.Order, r.Active, links[r.Id].Select(l => new SurveyRegionTemplateDto(l.PrintTemplateId, l.IsDefault)).ToList(), r.HisCode)).ToList();
    }

    public async Task<int?> FindIdByCodeAsync(string code, CancellationToken ct)
    {
        await using var conn = db.CreatePacs();
        return await conn.ExecuteScalarAsync<int?>(new CommandDefinition("SELECT IdVung FROM dbo.DM_VUNG_KHAO_SAT WHERE MaVung = @code", new { code }, cancellationToken: ct));
    }

    public async Task<bool> ExistsAsync(int id, CancellationToken ct)
    {
        await using var conn = db.CreatePacs();
        return await conn.ExecuteScalarAsync<int>(new CommandDefinition("SELECT COUNT(*) FROM dbo.DM_VUNG_KHAO_SAT WHERE IdVung = @id", new { id }, cancellationToken: ct)) > 0;
    }

    public async Task<bool> CodeTakenAsync(string code, int? excludeId, CancellationToken ct)
    {
        await using var conn = db.CreatePacs();
        return await conn.ExecuteScalarAsync<int>(new CommandDefinition(
            "SELECT COUNT(*) FROM dbo.DM_VUNG_KHAO_SAT WHERE MaVung = @code AND IdVung <> ISNULL(@excludeId, -1)", new { code, excludeId }, cancellationToken: ct)) > 0;
    }

    public async Task<bool> ServiceGroupExistsAsync(int id, CancellationToken ct)
    {
        await using var conn = db.CreatePacs();
        return await conn.ExecuteScalarAsync<int>(new CommandDefinition("SELECT COUNT(*) FROM dbo.DM_NHOM_DICH_VU WHERE IdNhomDichVu = @id", new { id }, cancellationToken: ct)) > 0;
    }

    public async Task<int?> FindServiceGroupIdByCodeAsync(string code, CancellationToken ct)
    {
        await using var conn = db.CreatePacs();
        return await conn.ExecuteScalarAsync<int?>(new CommandDefinition("SELECT IdNhomDichVu FROM dbo.DM_NHOM_DICH_VU WHERE MaNhom = @code", new { code }, cancellationToken: ct));
    }

    public async Task<IReadOnlyList<int>> MissingPrintTemplatesAsync(IEnumerable<int> ids, CancellationToken ct)
    {
        var list = ids.Distinct().ToArray();
        if (list.Length == 0) return [];
        await using var conn = db.CreatePacs();
        var found = (await conn.QueryAsync<int>(new CommandDefinition("SELECT IdMauIn FROM dbo.DM_MAU_IN_KET_QUA WHERE IdMauIn IN @list", new { list }, cancellationToken: ct))).ToHashSet();
        return list.Where(i => !found.Contains(i)).ToList();
    }

    public async Task<int> CreateAsync(SurveyRegion r, CancellationToken ct)
    {
        await using var conn = db.CreatePacs();
        await conn.OpenAsync(ct);
        await using var tx = await conn.BeginTransactionAsync(ct);
        try
        {
            var id = await conn.ExecuteScalarAsync<int>(new CommandDefinition("""
                INSERT dbo.DM_VUNG_KHAO_SAT(MaVung, TenVung, IdNhomDichVu, KichThuocAnh, KyThuat, MoTa, KetLuan, DeNghi, ChoPhepNhapLienTuc, HienKetLuanDeNghi, Stt, TrangThai, MaHIS)
                OUTPUT inserted.IdVung
                VALUES(@Code, @Name, @ServiceGroupId, @ImageSize, @Technique, @Description, @Conclusion, @Recommendation, @AllowContinuous, @ShowConclusion, @Order, @Status, @HisCode)
                """, Params(r), tx, cancellationToken: ct));
            await SaveLinksAsync(conn, tx, id, r.Templates, ct);
            await tx.CommitAsync(ct);
            return id;
        }
        catch (SqlException ex) when (ex.Number is 2601 or 2627) { throw new AppException($"Mã vùng khảo sát {r.Code} đã tồn tại", 409); }
    }

    public async Task UpdateAsync(SurveyRegion r, CancellationToken ct)
    {
        await using var conn = db.CreatePacs();
        await conn.OpenAsync(ct);
        await using var tx = await conn.BeginTransactionAsync(ct);
        try
        {
            await conn.ExecuteAsync(new CommandDefinition("""
                UPDATE dbo.DM_VUNG_KHAO_SAT SET MaVung=@Code, TenVung=@Name, IdNhomDichVu=@ServiceGroupId, KichThuocAnh=@ImageSize, KyThuat=@Technique, MoTa=@Description,
                       KetLuan=@Conclusion, DeNghi=@Recommendation, ChoPhepNhapLienTuc=@AllowContinuous, HienKetLuanDeNghi=@ShowConclusion, Stt=@Order, TrangThai=@Status, MaHIS=@HisCode, NgaySua=SYSDATETIME()
                WHERE IdVung=@Id
                """, Params(r), tx, cancellationToken: ct));
            await SaveLinksAsync(conn, tx, r.Id, r.Templates, ct);
            await tx.CommitAsync(ct);
        }
        catch (SqlException ex) when (ex.Number is 2601 or 2627) { throw new AppException($"Mã vùng khảo sát {r.Code} đã tồn tại", 409); }
    }

    public async Task DeleteAsync(int id, CancellationToken ct)
    {
        await using var conn = db.CreatePacs();
        await conn.OpenAsync(ct);
        try
        {
            await using var tx = await conn.BeginTransactionAsync(ct);
            await conn.ExecuteAsync(new CommandDefinition("DELETE FROM dbo.DM_VUNG_KHAO_SAT_MAU_IN WHERE IdVung=@id; DELETE FROM dbo.DM_VUNG_KHAO_SAT WHERE IdVung=@id", new { id }, tx, cancellationToken: ct));
            await tx.CommitAsync(ct);
        }
        catch (SqlException ex) when (ex.Number == 547)
        {
            throw new AppException("Vùng khảo sát đã được kết quả sử dụng nên không xoá được. Hãy chuyển sang Ngưng.", 409);
        }
    }

    public async Task<IReadOnlyList<ServiceGroupDto>> ListServiceGroupsAsync(CancellationToken ct)
    {
        await using var conn = db.CreatePacs();
        return (await conn.QueryAsync<ServiceGroupDto>(new CommandDefinition(
            "SELECT IdNhomDichVu AS Id, MaNhom AS Code, TenNhom AS Name FROM dbo.DM_NHOM_DICH_VU WHERE TrangThai = 1 ORDER BY Stt, TenNhom", cancellationToken: ct))).AsList();
    }

    private static async Task SaveLinksAsync(SqlConnection conn, System.Data.Common.DbTransaction tx, int id, IReadOnlyList<SurveyRegionTemplate> links, CancellationToken ct)
    {
        await conn.ExecuteAsync(new CommandDefinition("DELETE FROM dbo.DM_VUNG_KHAO_SAT_MAU_IN WHERE IdVung = @id", new { id }, tx, cancellationToken: ct));
        foreach (var l in links)
            await conn.ExecuteAsync(new CommandDefinition("INSERT dbo.DM_VUNG_KHAO_SAT_MAU_IN(IdVung, IdMauIn, MacDinh) VALUES(@id, @tpl, @def)",
                new { id, tpl = l.PrintTemplateId, def = l.IsDefault }, tx, cancellationToken: ct));
    }

    private static object Params(SurveyRegion r) => new
    {
        r.Id, r.Code, r.Name, r.ServiceGroupId, r.ImageSize, r.Technique, r.Description, r.Conclusion, r.Recommendation, r.AllowContinuous, r.ShowConclusion, r.Order, Status = r.Active ? 1 : 0, r.HisCode,
    };
}
