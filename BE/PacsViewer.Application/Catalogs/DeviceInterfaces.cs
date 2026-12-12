using PacsViewer.Contracts.Catalogs;
using PacsViewer.Domain.Catalogs;

namespace PacsViewer.Application.Catalogs;

public interface IDeviceRepository
{
    Task<IReadOnlyList<DeviceDto>> ListAsync(DeviceListQuery query, CancellationToken ct);
    Task<Device?> GetAsync(int id, CancellationToken ct);
    /// <summary>Kiểm tra trùng mã hoặc AE Title (cùng cơ sở); excludeId bỏ qua chính nó khi sửa. Trả thông báo lỗi hoặc null.</summary>
    Task<string?> FindConflictAsync(string code, string? aeTitle, int? excludeId, CancellationToken ct);
    Task<bool> ModalityExistsAsync(string code, CancellationToken ct);
    Task<int> CreateAsync(Device device, CancellationToken ct);
    Task UpdateAsync(Device device, CancellationToken ct);
    /// <summary>Xoá hẳn; ném AppException 409 nếu thiết bị đã có dữ liệu liên quan.</summary>
    Task DeleteAsync(int id, CancellationToken ct);
}

public interface IModalityRepository
{
    Task<IReadOnlyList<ModalityDto>> ListAsync(CancellationToken ct);
}
