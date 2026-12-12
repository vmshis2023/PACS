using Dapper;
using Microsoft.Data.SqlClient;
using PacsViewer.Application.Catalogs;
using PacsViewer.Contracts.Catalogs;
using PacsViewer.Domain.Catalogs;
using PacsViewer.Domain.Errors;

namespace PacsViewer.Infrastructure.Persistence;

/// <summary>DM_MAU_IN_KET_QUA trên CSDL PACS_RIS.</summary>
public sealed class PrintTemplateRepository(ISqlConnectionFactory db) : IPrintTemplateRepository
{
    private sealed record Row(int Id, string Code, string Name, int Order, string? ExtraInfo, bool Active);

    public async Task<IReadOnlyList<PrintTemplateDto>> ListAsync(PrintTemplateListQuery q, CancellationToken ct)
    {
        await using var conn = db.CreatePacs();
        var kw = string.IsNullOrWhiteSpace(q.Keyword) ? null : "%" + q.Keyword.Trim().Replace("[", "[[]").Replace("%", "[%]").Replace("_", "[_]") + "%";
        var rows = await conn.QueryAsync<Row>(new CommandDefinition("""
            SELECT IdMauIn AS Id, MaMau AS Code, TenMau AS Name, Stt AS [Order], MoTaThem AS ExtraInfo, CAST(CASE WHEN TrangThai = 1 THEN 1 ELSE 0 END AS bit) AS Active
            FROM dbo.DM_MAU_IN_KET_QUA
            WHERE (@kw IS NULL OR MaMau LIKE @kw OR TenMau LIKE @kw OR MoTaThem LIKE @kw) AND (@active IS NULL OR TrangThai = @active)
            ORDER BY Stt, MaMau
            """, new { kw, active = q.Active is null ? (int?)null : q.Active.Value ? 1 : 0 }, cancellationToken: ct));
        return rows.Select(r => new PrintTemplateDto(r.Id, r.Code, r.Name, r.Order, r.ExtraInfo, PrintTemplate.ParseImageSizes(r.ExtraInfo).Count, r.Active)).ToList();
    }

    public async Task<int?> FindIdByCodeAsync(string code, CancellationToken ct)
    {
        await using var conn = db.CreatePacs();
        return await conn.ExecuteScalarAsync<int?>(new CommandDefinition("SELECT IdMauIn FROM dbo.DM_MAU_IN_KET_QUA WHERE MaMau = @code", new { code }, cancellationToken: ct));
    }

    public async Task<bool> ExistsAsync(int id, CancellationToken ct)
    {
        await using var conn = db.CreatePacs();
        return await conn.ExecuteScalarAsync<int>(new CommandDefinition("SELECT COUNT(*) FROM dbo.DM_MAU_IN_KET_QUA WHERE IdMauIn = @id", new { id }, cancellationToken: ct)) > 0;
    }

    public async Task<bool> CodeTakenAsync(string code, int? excludeId, CancellationToken ct)
    {
        await using var conn = db.CreatePacs();
        return await conn.ExecuteScalarAsync<int>(new CommandDefinition(
            "SELECT COUNT(*) FROM dbo.DM_MAU_IN_KET_QUA WHERE MaMau = @code AND IdMauIn <> ISNULL(@excludeId, -1)", new { code, excludeId }, cancellationToken: ct)) > 0;
    }

    public async Task<int> CreateAsync(PrintTemplate t, CancellationToken ct)
    {
        await using var conn = db.CreatePacs();
        try
        {
            return await conn.ExecuteScalarAsync<int>(new CommandDefinition("""
                INSERT dbo.DM_MAU_IN_KET_QUA(MaMau, TenMau, Stt, MoTaThem, TrangThai) OUTPUT inserted.IdMauIn VALUES(@Code, @Name, @Order, @ExtraInfo, @Status)
                """, new { t.Code, t.Name, t.Order, t.ExtraInfo, Status = t.Active ? 1 : 0 }, cancellationToken: ct));
        }
        catch (SqlException ex) when (ex.Number is 2601 or 2627) { throw new AppException($"Mã mẫu {t.Code} đã tồn tại", 409); }
    }

    public async Task UpdateAsync(PrintTemplate t, CancellationToken ct)
    {
        await using var conn = db.CreatePacs();
        try
        {
            await conn.ExecuteAsync(new CommandDefinition("""
                UPDATE dbo.DM_MAU_IN_KET_QUA SET MaMau=@Code, TenMau=@Name, Stt=@Order, MoTaThem=@ExtraInfo, TrangThai=@Status, NgaySua=SYSDATETIME() WHERE IdMauIn=@Id
                """, new { t.Id, t.Code, t.Name, t.Order, t.ExtraInfo, Status = t.Active ? 1 : 0 }, cancellationToken: ct));
        }
        catch (SqlException ex) when (ex.Number is 2601 or 2627) { throw new AppException($"Mã mẫu {t.Code} đã tồn tại", 409); }
    }

    public async Task DeleteAsync(int id, CancellationToken ct)
    {
        await using var conn = db.CreatePacs();
        try
        {
            await conn.ExecuteAsync(new CommandDefinition("DELETE FROM dbo.DM_MAU_IN_KET_QUA WHERE IdMauIn = @id", new { id }, cancellationToken: ct));
        }
        catch (SqlException ex) when (ex.Number == 547)
        {
            throw new AppException("Mẫu in đang được gắn với vùng khảo sát nên không xoá được. Hãy bỏ gắn trước hoặc chuyển sang Ngưng.", 409);
        }
    }
}
