using PacsViewer.Contracts.Catalogs;
using PacsViewer.Domain.Catalogs;

namespace PacsViewer.Application.Catalogs;

public interface IPrintTemplateRepository
{
    Task<IReadOnlyList<PrintTemplateDto>> ListAsync(PrintTemplateListQuery query, CancellationToken ct);
    Task<int?> FindIdByCodeAsync(string code, CancellationToken ct);
    Task<bool> ExistsAsync(int id, CancellationToken ct);
    /// <summary>Trùng mã với mẫu khác (excludeId bỏ qua chính nó).</summary>
    Task<bool> CodeTakenAsync(string code, int? excludeId, CancellationToken ct);
    Task<int> CreateAsync(PrintTemplate t, CancellationToken ct);
    Task UpdateAsync(PrintTemplate t, CancellationToken ct);
    /// <summary>Ném AppException 409 nếu mẫu đang gắn với vùng khảo sát.</summary>
    Task DeleteAsync(int id, CancellationToken ct);
}

public interface ISurveyRegionRepository
{
    Task<IReadOnlyList<SurveyRegionDto>> ListAsync(SurveyRegionListQuery query, CancellationToken ct);
    Task<int?> FindIdByCodeAsync(string code, CancellationToken ct);
    Task<bool> ExistsAsync(int id, CancellationToken ct);
    Task<bool> CodeTakenAsync(string code, int? excludeId, CancellationToken ct);
    Task<bool> ServiceGroupExistsAsync(int id, CancellationToken ct);
    Task<int?> FindServiceGroupIdByCodeAsync(string code, CancellationToken ct);
    Task<IReadOnlyList<int>> MissingPrintTemplatesAsync(IEnumerable<int> ids, CancellationToken ct);
    Task<int> CreateAsync(SurveyRegion r, CancellationToken ct);
    Task UpdateAsync(SurveyRegion r, CancellationToken ct);
    /// <summary>Xoá vùng và các liên kết mẫu in; ném AppException 409 nếu đã được kết quả sử dụng.</summary>
    Task DeleteAsync(int id, CancellationToken ct);
    Task<IReadOnlyList<ServiceGroupDto>> ListServiceGroupsAsync(CancellationToken ct);
}
