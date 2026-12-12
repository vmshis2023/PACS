using Dapper;
using Microsoft.Data.SqlClient;
using PacsViewer.Application.Catalogs;
using PacsViewer.Contracts.Catalogs;
using PacsViewer.Domain.Catalogs;
using PacsViewer.Domain.Errors;

namespace PacsViewer.Infrastructure.Persistence;

/// <summary>CRUD chung cho các bảng khai báo trong CatalogRegistry. Tên bảng/cột lấy từ định nghĩa tĩnh, giá trị luôn đi qua tham số.</summary>
public sealed class GenericCatalogRepository(ISqlConnectionFactory db) : IGenericCatalogRepository
{
    private static string Q(string id) => "[" + id.Replace("]", "]]") + "]";

    public async Task<IReadOnlyList<Dictionary<string, object?>>> ListAsync(CatalogDefinition def, string? keyword, bool? active, IReadOnlyDictionary<string, object?> filters, CancellationToken ct)
    {
        var p = new DynamicParameters();
        var where = new List<string>();
        var text = def.Fields.Where(f => f.Type is CatalogFieldType.Text or CatalogFieldType.TextArea).Select(f => f.Column).ToList();
        if (keyword is not null && text.Count > 0)
        {
            p.Add("kw", "%" + keyword.Replace("[", "[[]").Replace("%", "[%]").Replace("_", "[_]") + "%");
            where.Add("(" + string.Join(" OR ", text.Select(c => $"{Q(c)} LIKE @kw")) + ")");
        }
        if (active is not null && def.StatusColumn is not null) { p.Add("act", active.Value ? 1 : 0); where.Add($"{Q(def.StatusColumn)} = @act"); }
        var i = 0;
        foreach (var (col, val) in filters) { p.Add("f" + i, val); where.Add($"{Q(col)} = @f{i}"); i++; }
        var cols = new[] { def.Key }.Concat(def.Fields.Select(f => f.Column)).Distinct(StringComparer.OrdinalIgnoreCase).Select(Q);
        var top = def.MaxRows > 0 ? $"TOP {def.MaxRows} " : "";
        var sql = $"SELECT {top}{string.Join(", ", cols)} FROM dbo.{Q(def.Table)}" + (where.Count > 0 ? " WHERE " + string.Join(" AND ", where) : "") + $" ORDER BY {def.OrderBy}";
        await using var conn = db.CreatePacs();
        var rows = await conn.QueryAsync(new CommandDefinition(sql, p, cancellationToken: ct));
        return rows.Select(r => ((IDictionary<string, object>)r).ToDictionary(kv => kv.Key, kv => (object?)kv.Value)).ToList();
    }

    public async Task<IReadOnlyList<CatalogLookupDto>> LookupsAsync(CatalogDefinition def, CancellationToken ct)
    {
        var code = def.CodeColumn is null ? "CAST(NULL AS nvarchar(100))" : $"CAST({Q(def.CodeColumn)} AS nvarchar(100))";
        var act = def.StatusColumn is null ? "CAST(1 AS bit)" : $"CAST(CASE WHEN {Q(def.StatusColumn)} = 1 THEN 1 ELSE 0 END AS bit)";
        var sql = $"SELECT CAST({Q(def.Key)} AS nvarchar(100)) AS Value, {code} AS Code, CAST({Q(def.LabelColumn)} AS nvarchar(1000)) AS Label, {act} AS Active FROM dbo.{Q(def.Table)} ORDER BY " +
                  (def.CodeColumn is null ? Q(def.LabelColumn) : Q(def.CodeColumn));
        await using var conn = db.CreatePacs();
        return (await conn.QueryAsync<CatalogLookupDto>(new CommandDefinition(sql, cancellationToken: ct))).AsList();
    }

    public async Task<object?> FindKeyByCodeAsync(CatalogDefinition def, string code, CancellationToken ct)
    {
        await using var conn = db.CreatePacs();
        return await conn.ExecuteScalarAsync<object?>(new CommandDefinition($"SELECT {Q(def.Key)} FROM dbo.{Q(def.Table)} WHERE {Q(def.CodeColumn!)} = @code", new { code }, cancellationToken: ct));
    }

    public async Task<object?> FindKeyByUniqueAsync(CatalogDefinition def, IReadOnlyDictionary<string, object?> values, CancellationToken ct)
    {
        var p = new DynamicParameters();
        var conds = new List<string>();
        var i = 0;
        foreach (var c in def.UniqueColumns)
        {
            if (!values.TryGetValue(c, out var v)) return null;
            p.Add("u" + i, v);
            conds.Add($"{Q(c)} = @u{i}");
            i++;
        }
        await using var conn = db.CreatePacs();
        return await conn.ExecuteScalarAsync<object?>(new CommandDefinition($"SELECT TOP 1 {Q(def.Key)} FROM dbo.{Q(def.Table)} WHERE {string.Join(" AND ", conds)}", p, cancellationToken: ct));
    }

    public async Task<bool> ExistsAsync(CatalogDefinition def, object key, CancellationToken ct)
    {
        await using var conn = db.CreatePacs();
        return await conn.ExecuteScalarAsync<int>(new CommandDefinition($"SELECT COUNT(*) FROM dbo.{Q(def.Table)} WHERE {Q(def.Key)} = @key", new { key }, cancellationToken: ct)) > 0;
    }

    public async Task<string> CreateAsync(CatalogDefinition def, IReadOnlyDictionary<string, object?> values, CancellationToken ct)
    {
        var cols = values.Where(kv => kv.Value is not null).ToList();
        var p = new DynamicParameters();
        for (var i = 0; i < cols.Count; i++) p.Add("v" + i, cols[i].Value);
        var sql = cols.Count == 0
            ? $"INSERT dbo.{Q(def.Table)} OUTPUT CAST(inserted.{Q(def.Key)} AS nvarchar(100)) DEFAULT VALUES"
            : $"INSERT dbo.{Q(def.Table)}({string.Join(", ", cols.Select(c => Q(c.Key)))}) OUTPUT CAST(inserted.{Q(def.Key)} AS nvarchar(100)) VALUES({string.Join(", ", cols.Select((_, i) => "@v" + i))})";
        await using var conn = db.CreatePacs();
        try { return await conn.ExecuteScalarAsync<string>(new CommandDefinition(sql, p, cancellationToken: ct)) ?? ""; }
        catch (SqlException ex) when (ex.Number is 2601 or 2627) { throw new AppException("Dữ liệu bị trùng với bản ghi đã có", 409); }
        catch (SqlException ex) when (ex.Number == 547) { throw new AppException("Giá trị chọn không còn tồn tại", 409); }
    }

    public async Task UpdateAsync(CatalogDefinition def, object key, IReadOnlyDictionary<string, object?> values, CancellationToken ct)
    {
        var sets = new List<string>();
        var p = new DynamicParameters();
        p.Add("key", key);
        var i = 0;
        foreach (var (col, val) in values)
        {
            if (col.Equals(def.Key, StringComparison.OrdinalIgnoreCase)) continue;
            p.Add("v" + i, val);
            sets.Add($"{Q(col)} = @v{i}");
            i++;
        }
        if (def.TouchNgaySua) sets.Add("[NgaySua] = SYSDATETIME()");
        if (sets.Count == 0) return;
        await using var conn = db.CreatePacs();
        try { await conn.ExecuteAsync(new CommandDefinition($"UPDATE dbo.{Q(def.Table)} SET {string.Join(", ", sets)} WHERE {Q(def.Key)} = @key", p, cancellationToken: ct)); }
        catch (SqlException ex) when (ex.Number is 2601 or 2627) { throw new AppException("Dữ liệu bị trùng với bản ghi đã có", 409); }
        catch (SqlException ex) when (ex.Number == 547) { throw new AppException("Giá trị chọn không còn tồn tại", 409); }
    }

    public async Task DeleteAsync(CatalogDefinition def, object key, CancellationToken ct)
    {
        await using var conn = db.CreatePacs();
        try { await conn.ExecuteAsync(new CommandDefinition($"DELETE FROM dbo.{Q(def.Table)} WHERE {Q(def.Key)} = @key", new { key }, cancellationToken: ct)); }
        catch (SqlException ex) when (ex.Number == 547)
        {
            throw new AppException("Bản ghi đang được dùng ở nơi khác nên không xoá được. Hãy chuyển sang Ngưng.", 409);
        }
    }
}
