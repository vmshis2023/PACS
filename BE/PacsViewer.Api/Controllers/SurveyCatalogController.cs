using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using PacsViewer.Application.Catalogs;
using PacsViewer.Contracts.Catalogs;
using PacsViewer.Contracts.Common;

namespace PacsViewer.Api.Controllers;

/// <summary>Danh mục mẫu in kết quả, vùng khảo sát và loại dịch vụ (chỉ đọc).</summary>
[ApiController]
[Route("api/catalog")]
[Authorize]
public sealed class SurveyCatalogController(
    ListPrintTemplatesHandler listTemplates, SavePrintTemplateHandler saveTemplate, DeletePrintTemplateHandler deleteTemplate,
    ListSurveyRegionsHandler listRegions, SaveSurveyRegionHandler saveRegion, DeleteSurveyRegionHandler deleteRegion, ListServiceGroupsHandler groups) : ControllerBase
{
    // ----- Mẫu in kết quả -----
    [Authorize(Policy = "DANHMUC.XEM")]
    [HttpGet("print-templates")]
    public async Task<ApiResponse<IReadOnlyList<PrintTemplateDto>>> ListTemplates([FromQuery] PrintTemplateListQuery q, CancellationToken ct) => new(await listTemplates.HandleAsync(q, ct));

    [Authorize(Policy = "DANHMUC.SUA")]

    [HttpPost("print-templates")]
    public async Task<ApiResponse<int>> CreateTemplate([FromBody] PrintTemplateSaveRequest r, CancellationToken ct) => new(await saveTemplate.CreateAsync(r, ct), "Đã thêm mẫu in");

    [Authorize(Policy = "DANHMUC.SUA")]

    [HttpPut("print-templates/{id:int}")]
    public async Task<ApiResponse<int>> UpdateTemplate(int id, [FromBody] PrintTemplateSaveRequest r, CancellationToken ct)
    {
        await saveTemplate.UpdateAsync(id, r, ct);
        return new(id, "Đã lưu mẫu in");
    }

    [Authorize(Policy = "DANHMUC.SUA")]

    [HttpDelete("print-templates/{id:int}")]
    public async Task<ApiResponse<int>> DeleteTemplate(int id, CancellationToken ct)
    {
        await deleteTemplate.HandleAsync(id, ct);
        return new(id, "Đã xoá mẫu in");
    }

    [Authorize(Policy = "DANHMUC.SUA")]

    [HttpPost("print-templates/import")]
    public async Task<ApiResponse<ImportResult>> ImportTemplates([FromBody] PrintTemplateImportRequest r, CancellationToken ct) => new(await saveTemplate.ImportAsync(r, ct));

    // ----- Vùng khảo sát -----
    [Authorize(Policy = "DANHMUC.XEM")]
    [HttpGet("survey-regions")]
    public async Task<ApiResponse<IReadOnlyList<SurveyRegionDto>>> ListRegions([FromQuery] SurveyRegionListQuery q, CancellationToken ct) => new(await listRegions.HandleAsync(q, ct));

    [Authorize(Policy = "DANHMUC.SUA")]

    [HttpPost("survey-regions")]
    public async Task<ApiResponse<int>> CreateRegion([FromBody] SurveyRegionSaveRequest r, CancellationToken ct) => new(await saveRegion.CreateAsync(r, ct), "Đã thêm vùng khảo sát");

    [Authorize(Policy = "DANHMUC.SUA")]

    [HttpPut("survey-regions/{id:int}")]
    public async Task<ApiResponse<int>> UpdateRegion(int id, [FromBody] SurveyRegionSaveRequest r, CancellationToken ct)
    {
        await saveRegion.UpdateAsync(id, r, ct);
        return new(id, "Đã lưu vùng khảo sát");
    }

    [Authorize(Policy = "DANHMUC.SUA")]

    [HttpDelete("survey-regions/{id:int}")]
    public async Task<ApiResponse<int>> DeleteRegion(int id, CancellationToken ct)
    {
        await deleteRegion.HandleAsync(id, ct);
        return new(id, "Đã xoá vùng khảo sát");
    }

    [Authorize(Policy = "DANHMUC.SUA")]

    [HttpPost("survey-regions/import")]
    public async Task<ApiResponse<ImportResult>> ImportRegions([FromBody] SurveyRegionImportRequest r, CancellationToken ct) => new(await saveRegion.ImportAsync(r, ct));

    [Authorize(Policy = "DANHMUC.XEM")]

    [HttpGet("service-groups")]
    public async Task<ApiResponse<IReadOnlyList<ServiceGroupDto>>> ServiceGroups(CancellationToken ct) => new(await groups.HandleAsync(ct));
}
