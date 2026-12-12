using System.Globalization;
using System.Text.Json;
using PacsViewer.Contracts.Catalogs;
using PacsViewer.Domain.Catalogs;
using PacsViewer.Domain.Errors;

namespace PacsViewer.Application.Catalogs;

/// <summary>Nghiệp vụ chung của các danh mục khai báo trong CatalogRegistry: kiểm tra dữ liệu, tìm, lưu, xoá, import.</summary>
public sealed class GenericCatalogService(IGenericCatalogRepository repo)
{
    public static CatalogDefinition Def(string name) => CatalogRegistry.Find(name) ?? throw new AppException("Không có danh mục " + name, 404);

    private static CatalogDefinition Writable(string name)
    {
        var d = Def(name);
        if (d.ReadOnly) throw new AppException("Danh mục này chỉ để xem", 403);
        return d;
    }

    public static IReadOnlyList<CatalogSummaryDto> Summaries() =>
        CatalogRegistry.All.Where(d => !d.Hidden).Select(d => new CatalogSummaryDto(d.Name, d.Title, d.Group, d.ReadOnly)).ToList();

    public static CatalogMetaDto Meta(string name)
    {
        var d = Def(name);
        return new CatalogMetaDto(d.Name, d.Title, d.Group, d.Key, d.KeyIsIdentity, d.KeyIsText, d.ReadOnly, d.StatusColumn is not null, d.CodeColumn, d.LabelColumn,
            d.Fields.Select(f => new CatalogFieldDto(f.Column, f.Label, f.Type.ToString(), f.Required, f.MaxLength, f.InList, f.Lookup,
                f.Options?.Select(o => new CatalogOptionDto(o.Value, o.Label)).ToList(), f.Default, f.ReadOnlyOnEdit)).ToList());
    }

    public Task<IReadOnlyList<Dictionary<string, object?>>> ListAsync(string name, CatalogListQuery q, CancellationToken ct)
    {
        var d = Def(name);
        var filters = new Dictionary<string, object?>();
        foreach (var (col, raw) in q.Filters ?? new Dictionary<string, string>())
            if (d.Field(col) is { Type: CatalogFieldType.Lookup or CatalogFieldType.Select } f && !string.IsNullOrWhiteSpace(raw))
                filters[f.Column] = ConvertValue(f, raw);
        return repo.ListAsync(d, string.IsNullOrWhiteSpace(q.Keyword) ? null : q.Keyword.Trim(), q.Active, filters, ct);
    }

    public Task<IReadOnlyList<CatalogLookupDto>> LookupsAsync(string name, CancellationToken ct) => repo.LookupsAsync(Def(name), ct);

    public async Task<string> CreateAsync(string name, Dictionary<string, JsonElement> body, CancellationToken ct)
    {
        var d = Writable(name);
        var values = await BuildAsync(d, body, creating: true, lookupByCode: false, ct);
        await EnsureUniqueAsync(d, values, null, ct);
        return await repo.CreateAsync(d, values, ct);
    }

    public async Task UpdateAsync(string name, string key, Dictionary<string, JsonElement> body, CancellationToken ct)
    {
        var d = Writable(name);
        var k = ParseKey(d, key);
        if (!await repo.ExistsAsync(d, k, ct)) throw new AppException("Không tìm thấy bản ghi", 404);
        var values = await BuildAsync(d, body, creating: false, lookupByCode: false, ct);
        await EnsureUniqueAsync(d, values, k, ct);
        await repo.UpdateAsync(d, k, values, ct);
    }

    public async Task DeleteAsync(string name, string key, CancellationToken ct)
    {
        var d = Writable(name);
        var k = ParseKey(d, key);
        if (!await repo.ExistsAsync(d, k, ct)) throw new AppException("Không tìm thấy bản ghi", 404);
        await repo.DeleteAsync(d, k, ct);
    }

    /// <summary>Import theo cột duy nhất: có rồi thì cập nhật, chưa có thì thêm. Dòng lỗi được báo lại, dòng đúng vẫn được lưu.</summary>
    public async Task<ImportResult> ImportAsync(string name, CatalogImportRequest request, CancellationToken ct)
    {
        var d = Writable(name);
        int created = 0, updated = 0, line = 0;
        var errors = new List<ImportError>();
        foreach (var row in request.Rows.Take(5000))
        {
            line++;
            try
            {
                var values = await BuildAsync(d, row, creating: true, lookupByCode: true, ct);
                var existing = d.UniqueColumns.Count > 0 ? await repo.FindKeyByUniqueAsync(d, values, ct) : null;
                if (existing is not null)
                {
                    var upd = values.Where(kv => d.Field(kv.Key) is not { ReadOnlyOnEdit: true }).ToDictionary(kv => kv.Key, kv => kv.Value);
                    await repo.UpdateAsync(d, existing, upd, ct);
                    updated++;
                }
                else { await repo.CreateAsync(d, values, ct); created++; }
            }
            catch (AppException ex) { errors.Add(new ImportError(line, ex.Message)); }
        }
        return new ImportResult(created, updated, errors);
    }

    private async Task EnsureUniqueAsync(CatalogDefinition d, Dictionary<string, object?> values, object? selfKey, CancellationToken ct)
    {
        if (d.UniqueColumns.Count == 0 || !d.UniqueColumns.All(c => values.ContainsKey(c))) return;
        var found = await repo.FindKeyByUniqueAsync(d, values, ct);
        if (found is not null && (selfKey is null || !found.ToString()!.Equals(selfKey.ToString(), StringComparison.OrdinalIgnoreCase)))
            throw new AppException($"{string.Join(", ", d.UniqueColumns.Select(c => d.Field(c)?.Label ?? c))} đã tồn tại", 409);
    }

    private static object ParseKey(CatalogDefinition d, string key) =>
        d.KeyIsText ? key : long.TryParse(key, out var n) ? n : throw new AppException("Khoá không hợp lệ");

    private async Task<Dictionary<string, object?>> BuildAsync(CatalogDefinition d, Dictionary<string, JsonElement> body, bool creating, bool lookupByCode, CancellationToken ct)
    {
        var result = new Dictionary<string, object?>(StringComparer.OrdinalIgnoreCase);
        var errors = new List<string>();
        foreach (var f in d.Fields)
        {
            if (!creating && f.ReadOnlyOnEdit) continue;
            var present = body.TryGetValue(f.Column, out var el);
            var raw = el.ValueKind is JsonValueKind.Undefined or JsonValueKind.Null ? null : el.ValueKind == JsonValueKind.String ? el.GetString() : el.ToString();
            raw = string.IsNullOrWhiteSpace(raw) ? null : raw.Trim();
            if (raw is null && creating && !present && f.Default is not null) raw = f.Default;
            if (raw is null)
            {
                if (f.Required) errors.Add($"{f.Label} là bắt buộc");
                result[f.Column] = null;
                continue;
            }
            try
            {
                if (f.MaxLength > 0 && raw.Length > f.MaxLength) throw new AppException($"{f.Label} tối đa {f.MaxLength} ký tự");
                if (lookupByCode && f.Type == CatalogFieldType.Lookup)
                {
                    var target = Def(f.Lookup!);
                    var key = target.CodeColumn is null ? null : await repo.FindKeyByCodeAsync(target, raw, ct);
                    result[f.Column] = key ?? throw new AppException($"{f.Label}: không có mã {raw}");
                }
                else result[f.Column] = ConvertValue(f, raw);
            }
            catch (AppException ex) { errors.Add(ex.Message); }
        }
        if (errors.Count > 0) throw new AppException(string.Join("; ", errors));
        return result;
    }

    private static object ConvertValue(CatalogField f, string raw)
    {
        switch (f.Type)
        {
            case CatalogFieldType.Int:
            case CatalogFieldType.Select:
                if (!long.TryParse(raw, NumberStyles.Integer, CultureInfo.InvariantCulture, out var n)) throw new AppException($"{f.Label} phải là số nguyên");
                if (f.Options is { Count: > 0 } && f.Options.All(o => o.Value != raw)) throw new AppException($"{f.Label}: giá trị {raw} không hợp lệ");
                return n;
            case CatalogFieldType.Decimal:
                if (!decimal.TryParse(raw.Replace(',', '.'), NumberStyles.Number, CultureInfo.InvariantCulture, out var m)) throw new AppException($"{f.Label} phải là số");
                return m;
            case CatalogFieldType.Lookup:
                if (CatalogRegistry.Find(f.Lookup!)!.KeyIsText) return raw;
                return long.TryParse(raw, out var k) ? k : throw new AppException($"{f.Label} không hợp lệ");
            default:
                return raw;
        }
    }
}
