using PacsViewer.Domain.Errors;

namespace PacsViewer.Domain.Catalogs;

/// <summary>Mẫu in được gắn với một vùng khảo sát; IsDefault: mẫu mặc định của vùng.</summary>
public sealed record SurveyRegionTemplate(int PrintTemplateId, bool IsDefault);

/// <summary>
/// Vùng khảo sát (bảng DM_VUNG_KHAO_SAT): mẫu nội dung kỹ thuật, mô tả, kết luận, đề nghị có sẵn. Khi gắn vào dịch vụ,
/// màn hình nhập kết quả hiện sẵn nội dung này để bác sĩ chỉ sửa lại rồi lưu.
/// </summary>
public sealed record SurveyRegion(
    int Id, string Code, string Name, int? ServiceGroupId, string? ImageSize, string? Technique, string? Description, string? Conclusion,
    string? Recommendation, bool AllowContinuous, bool ShowConclusion, int Order, bool Active, IReadOnlyList<SurveyRegionTemplate> Templates, string? HisCode = null)
{
    public void EnsureValid()
    {
        if (string.IsNullOrWhiteSpace(Code)) throw new AppException("Mã vùng khảo sát là bắt buộc");
        if (Code.Trim().Length > 30) throw new AppException("Mã vùng khảo sát tối đa 30 ký tự");
        if (string.IsNullOrWhiteSpace(Name)) throw new AppException("Tên vùng khảo sát là bắt buộc");
        if (Name.Trim().Length > 200) throw new AppException("Tên vùng khảo sát tối đa 200 ký tự");
        if (HisCode is { Length: > 50 }) throw new AppException("Mã HIS tối đa 50 ký tự");
        if (ImageSize is { Length: > 200 }) throw new AppException("Kích thước ảnh tối đa 200 ký tự");
        if (Technique is { Length: > 2000 }) throw new AppException("Kỹ thuật tối đa 2000 ký tự");
        if (Conclusion is { Length: > 2000 }) throw new AppException("Kết luận tối đa 2000 ký tự");
        if (Recommendation is { Length: > 1000 }) throw new AppException("Đề nghị tối đa 1000 ký tự");
        if (Description is { Length: > 200_000 }) throw new AppException("Mô tả quá dài");
        if (Description is not null && Description.Contains("<script", StringComparison.OrdinalIgnoreCase))
            throw new AppException("Mô tả không được chứa mã script");
        if (Templates.Count(t => t.IsDefault) > 1) throw new AppException("Mỗi vùng khảo sát chỉ có một mẫu in mặc định");
        if (Templates.Select(t => t.PrintTemplateId).Distinct().Count() != Templates.Count) throw new AppException("Mẫu in bị chọn trùng");
    }
}
