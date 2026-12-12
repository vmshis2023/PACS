namespace PacsViewer.Domain.Catalogs;

public enum CatalogFieldType { Text, TextArea, Int, Decimal, Select, Lookup, DateTime }

public sealed record CatalogOption(string Value, string Label);

/// <summary>Một cột nhập liệu của danh mục. Lookup trỏ tới danh mục khác (theo tên) để chọn khoá ngoại.</summary>
public sealed record CatalogField(
    string Column, string Label, CatalogFieldType Type = CatalogFieldType.Text, bool Required = false, int MaxLength = 0, bool InList = true,
    string? Lookup = null, IReadOnlyList<CatalogOption>? Options = null, string? Default = null, bool ReadOnlyOnEdit = false);

/// <summary>
/// Mô tả một danh mục (bảng DM_/HT_) để một bộ CRUD dùng chung phục vụ tìm kiếm, thêm, sửa, xoá, import, export.
/// Tên bảng/cột chỉ lấy từ định nghĩa tĩnh này nên an toàn khi ghép vào câu lệnh SQL.
/// </summary>
public sealed record CatalogDefinition(
    string Name, string Title, string Group, string Table, string Key, bool KeyIsIdentity, bool KeyIsText,
    IReadOnlyList<CatalogField> Fields, string? CodeColumn, string LabelColumn, string OrderBy,
    IReadOnlyList<string> UniqueColumns, bool TouchNgaySua = false, bool ReadOnly = false, bool Hidden = false, int MaxRows = 0, string? StatusColumn = "TrangThai")
{
    public CatalogField? Field(string column) => Fields.FirstOrDefault(f => f.Column.Equals(column, StringComparison.OrdinalIgnoreCase));
}
