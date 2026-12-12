using PacsViewer.Contracts.Catalogs;
using PacsViewer.Domain.Catalogs;

namespace PacsViewer.Application.Catalogs;

/// <summary>Truy cập dữ liệu cho bộ CRUD chung. Giá trị đã được kiểm tra/ép kiểu ở tầng Application.</summary>
public interface IGenericCatalogRepository
{
    Task<IReadOnlyList<Dictionary<string, object?>>> ListAsync(CatalogDefinition def, string? keyword, bool? active, IReadOnlyDictionary<string, object?> filters, CancellationToken ct);
    Task<IReadOnlyList<CatalogLookupDto>> LookupsAsync(CatalogDefinition def, CancellationToken ct);
    Task<object?> FindKeyByCodeAsync(CatalogDefinition def, string code, CancellationToken ct);
    /// <summary>Tìm bản ghi theo các cột duy nhất; trả về khoá (hoặc null).</summary>
    Task<object?> FindKeyByUniqueAsync(CatalogDefinition def, IReadOnlyDictionary<string, object?> values, CancellationToken ct);
    Task<bool> ExistsAsync(CatalogDefinition def, object key, CancellationToken ct);
    Task<string> CreateAsync(CatalogDefinition def, IReadOnlyDictionary<string, object?> values, CancellationToken ct);
    Task UpdateAsync(CatalogDefinition def, object key, IReadOnlyDictionary<string, object?> values, CancellationToken ct);
    Task DeleteAsync(CatalogDefinition def, object key, CancellationToken ct);
}
