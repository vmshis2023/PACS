using System.Text.Json;

namespace PacsViewer.Contracts.Catalogs;

public sealed record CatalogSummaryDto(string Name, string Title, string Group, bool ReadOnly);

public sealed record CatalogOptionDto(string Value, string Label);

public sealed record CatalogFieldDto(
    string Column, string Label, string Type, bool Required, int MaxLength, bool InList, string? Lookup, IReadOnlyList<CatalogOptionDto>? Options, string? Default, bool ReadOnlyOnEdit);

/// <summary>Mô tả danh mục để giao diện tự dựng bảng và form. KeyIsText: khoá là chuỗi (ví dụ MaModality).</summary>
public sealed record CatalogMetaDto(
    string Name, string Title, string Group, string Key, bool KeyIsIdentity, bool KeyIsText, bool ReadOnly, bool HasStatus, string? CodeColumn, string LabelColumn,
    IReadOnlyList<CatalogFieldDto> Fields);

/// <summary>Giá trị chọn khoá ngoại: Value là khoá, Code là mã (dùng cho import/export), Label là tên hiển thị.</summary>
public sealed record CatalogLookupDto(string Value, string? Code, string Label, bool Active);

public sealed record CatalogListQuery(string? Keyword = null, bool? Active = null, IReadOnlyDictionary<string, string>? Filters = null);

/// <summary>Hàng dữ liệu theo tên cột. Khi import, ô khoá ngoại chứa mã của bản ghi được trỏ tới.</summary>
public sealed record CatalogImportRequest(IReadOnlyList<Dictionary<string, JsonElement>> Rows);
