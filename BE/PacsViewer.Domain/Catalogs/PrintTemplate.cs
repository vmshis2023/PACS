using System.Text.RegularExpressions;
using PacsViewer.Domain.Errors;

namespace PacsViewer.Domain.Catalogs;

/// <summary>
/// Mẫu in kết quả (bảng DM_MAU_IN_KET_QUA): tệp Word mẫu kèm kích thước các ảnh đặt trên mẫu.
/// ExtraInfo dạng "100x200;300x400": ảnh 1 rộng 100 cao 200, ảnh 2 rộng 300 cao 400.
/// </summary>
public sealed record PrintTemplate(int Id, string Code, string Name, int Order, string? ExtraInfo, bool Active)
{
    private static readonly Regex ImageSizesPattern = new(@"^\s*\d{1,5}\s*[xX]\s*\d{1,5}\s*(;\s*\d{1,5}\s*[xX]\s*\d{1,5}\s*)*;?\s*$", RegexOptions.Compiled);

    /// <summary>Kích thước từng ảnh theo thứ tự (Rộng, Cao). Rỗng nếu chưa khai báo.</summary>
    public static IReadOnlyList<(int Width, int Height)> ParseImageSizes(string? text)
    {
        if (string.IsNullOrWhiteSpace(text)) return [];
        return text.Split(';', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
            .Select(p => p.Split(['x', 'X']))
            .Select(a => (int.Parse(a[0].Trim()), int.Parse(a[1].Trim())))
            .ToList();
    }

    public static bool IsValidImageSizes(string? text) => string.IsNullOrWhiteSpace(text) || ImageSizesPattern.IsMatch(text);

    public void EnsureValid()
    {
        if (string.IsNullOrWhiteSpace(Code)) throw new AppException("Mã mẫu là bắt buộc");
        if (Code.Trim().Length > 100) throw new AppException("Mã mẫu tối đa 100 ký tự");
        if (string.IsNullOrWhiteSpace(Name)) throw new AppException("Tên mẫu là bắt buộc");
        if (Name.Trim().Length > 200) throw new AppException("Tên mẫu tối đa 200 ký tự");
        if (!IsValidImageSizes(ExtraInfo)) throw new AppException("Mô tả thêm phải có dạng RộngxCao, nhiều ảnh cách nhau dấu chấm phẩy, ví dụ 100x200;300x400");
        if (ExtraInfo is { Length: > 500 }) throw new AppException("Mô tả thêm tối đa 500 ký tự");
    }
}
