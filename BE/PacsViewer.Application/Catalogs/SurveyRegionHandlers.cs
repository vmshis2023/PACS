using PacsViewer.Contracts.Catalogs;
using PacsViewer.Domain.Catalogs;
using PacsViewer.Domain.Errors;

namespace PacsViewer.Application.Catalogs;

public sealed class ListSurveyRegionsHandler(ISurveyRegionRepository repo)
{
    public Task<IReadOnlyList<SurveyRegionDto>> HandleAsync(SurveyRegionListQuery q, CancellationToken ct) => repo.ListAsync(q, ct);
}

public sealed class ListServiceGroupsHandler(ISurveyRegionRepository repo)
{
    public Task<IReadOnlyList<ServiceGroupDto>> HandleAsync(CancellationToken ct) => repo.ListServiceGroupsAsync(ct);
}

public sealed class SaveSurveyRegionHandler(ISurveyRegionRepository repo, IPrintTemplateRepository templates)
{
    private static string? N(string? s) => string.IsNullOrWhiteSpace(s) ? null : s.Trim();

    private async Task<SurveyRegion> PrepareAsync(int id, SurveyRegionSaveRequest r, CancellationToken ct)
    {
        var templates = (r.Templates ?? []).Select(t => new SurveyRegionTemplate(t.PrintTemplateId, t.IsDefault)).ToList();
        var region = new SurveyRegion(id, r.Code?.Trim() ?? "", r.Name?.Trim() ?? "", r.ServiceGroupId, N(r.ImageSize), N(r.Technique),
            string.IsNullOrWhiteSpace(r.Description) ? null : r.Description, N(r.Conclusion), N(r.Recommendation), r.AllowContinuous, r.ShowConclusion, r.Order, r.Active, templates, N(r.HisCode));
        region.EnsureValid();
        if (region.ServiceGroupId is { } g && !await repo.ServiceGroupExistsAsync(g, ct)) throw new AppException("Loại dịch vụ không tồn tại");
        if ((await repo.MissingPrintTemplatesAsync(templates.Select(t => t.PrintTemplateId), ct)).Count > 0) throw new AppException("Có mẫu in không tồn tại");
        if (await repo.CodeTakenAsync(region.Code, id == 0 ? null : id, ct)) throw new AppException($"Mã vùng khảo sát {region.Code} đã tồn tại", 409);
        return region;
    }

    public async Task<int> CreateAsync(SurveyRegionSaveRequest r, CancellationToken ct) => await repo.CreateAsync(await PrepareAsync(0, r, ct), ct);

    public async Task UpdateAsync(int id, SurveyRegionSaveRequest r, CancellationToken ct)
    {
        if (!await repo.ExistsAsync(id, ct)) throw new AppException("Không tìm thấy vùng khảo sát", 404);
        await repo.UpdateAsync(await PrepareAsync(id, r, ct), ct);
    }

    /// <summary>Import theo mã vùng; nhóm dịch vụ và mẫu in tra theo mã, mã không có trong danh mục thì báo lỗi dòng đó.</summary>
    public async Task<ImportResult> ImportAsync(SurveyRegionImportRequest request, CancellationToken ct)
    {
        int created = 0, updated = 0; var errors = new List<ImportError>();
        var line = 0;
        foreach (var row in request.Rows.Take(5000))
        {
            line++;
            try
            {
                int? groupId = null;
                if (!string.IsNullOrWhiteSpace(row.ServiceGroupCode))
                    groupId = await repo.FindServiceGroupIdByCodeAsync(row.ServiceGroupCode.Trim(), ct) ?? throw new AppException($"Không có loại dịch vụ mã {row.ServiceGroupCode.Trim()}");
                var links = new List<SurveyRegionTemplateDto>();
                foreach (var code in (row.TemplateCodes ?? "").Split(';', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries))
                {
                    var tid = await templates.FindIdByCodeAsync(code, ct) ?? throw new AppException($"Không có mẫu in mã {code}");
                    links.Add(new SurveyRegionTemplateDto(tid, links.Count == 0));
                }
                var save = new SurveyRegionSaveRequest(row.Code, row.Name, groupId, row.ImageSize, row.Technique, row.Description, row.Conclusion, row.Recommendation,
                    row.AllowContinuous, row.ShowConclusion, row.Order, row.Active, links, row.HisCode);
                if (await repo.FindIdByCodeAsync(row.Code?.Trim() ?? "", ct) is { } id) { await UpdateAsync(id, save, ct); updated++; }
                else { await CreateAsync(save, ct); created++; }
            }
            catch (AppException ex) { errors.Add(new ImportError(line, ex.Message)); }
        }
        return new ImportResult(created, updated, errors);
    }
}

public sealed class DeleteSurveyRegionHandler(ISurveyRegionRepository repo)
{
    public async Task HandleAsync(int id, CancellationToken ct)
    {
        if (!await repo.ExistsAsync(id, ct)) throw new AppException("Không tìm thấy vùng khảo sát", 404);
        await repo.DeleteAsync(id, ct);
    }
}
