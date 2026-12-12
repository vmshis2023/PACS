namespace PacsViewer.Contracts.Catalogs;

// ---------- Mẫu in kết quả ----------
public sealed record PrintTemplateListQuery(string? Keyword = null, bool? Active = null);

/// <summary>ImageCount: số ảnh khai báo trong ExtraInfo (ví dụ 100x200;300x400 là 2 ảnh).</summary>
public sealed record PrintTemplateDto(int Id, string Code, string Name, int Order, string? ExtraInfo, int ImageCount, bool Active);

public sealed record PrintTemplateSaveRequest(string Code, string Name, int Order, string? ExtraInfo, bool Active);

// ---------- Vùng khảo sát ----------
public sealed record SurveyRegionListQuery(string? Keyword = null, int? ServiceGroupId = null, int? PrintTemplateId = null, bool? Active = null);

public sealed record SurveyRegionTemplateDto(int PrintTemplateId, bool IsDefault);

public sealed record SurveyRegionDto(
    int Id, string Code, string Name, int? ServiceGroupId, string? ServiceGroupName, string? ImageSize, string? Technique, string? Description,
    string? Conclusion, string? Recommendation, bool AllowContinuous, bool ShowConclusion, int Order, bool Active, IReadOnlyList<SurveyRegionTemplateDto> Templates, string? HisCode = null);

public sealed record SurveyRegionSaveRequest(
    string Code, string Name, int? ServiceGroupId, string? ImageSize, string? Technique, string? Description, string? Conclusion, string? Recommendation,
    bool AllowContinuous, bool ShowConclusion, int Order, bool Active, IReadOnlyList<SurveyRegionTemplateDto>? Templates, string? HisCode = null);

public sealed record ServiceGroupDto(int Id, string Code, string Name);

// ---------- Import ----------
public sealed record PrintTemplateImportRequest(IReadOnlyList<PrintTemplateSaveRequest> Rows);

/// <summary>Dòng import vùng khảo sát: nhóm dịch vụ theo mã, mẫu in theo danh sách mã cách nhau dấu chấm phẩy (mẫu đầu tiên là mặc định).</summary>
public sealed record SurveyRegionImportRow(
    string Code, string Name, string? ServiceGroupCode, string? ImageSize, string? Technique, string? Description, string? Conclusion, string? Recommendation,
    bool AllowContinuous, bool ShowConclusion, int Order, bool Active, string? TemplateCodes, string? HisCode = null);

public sealed record SurveyRegionImportRequest(IReadOnlyList<SurveyRegionImportRow> Rows);

public sealed record ImportError(int Row, string Message);

public sealed record ImportResult(int Created, int Updated, IReadOnlyList<ImportError> Errors);
