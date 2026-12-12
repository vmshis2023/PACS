using PacsViewer.Contracts.Catalogs;
using PacsViewer.Domain.Catalogs;
using PacsViewer.Domain.Errors;

namespace PacsViewer.Application.Catalogs;

public sealed class ListDevicesHandler(IDeviceRepository devices)
{
    public Task<IReadOnlyList<DeviceDto>> HandleAsync(DeviceListQuery query, CancellationToken ct) => devices.ListAsync(query, ct);
}

public sealed class GetDeviceHandler(IDeviceRepository devices)
{
    public async Task<DeviceDto> HandleAsync(int id, CancellationToken ct)
    {
        var d = await devices.GetAsync(id, ct) ?? throw new AppException("Không tìm thấy thiết bị", 404);
        return new DeviceDto(d.Id, d.Code, d.Name, d.AeTitle, d.ModalityCode, null, d.StationName, d.Manufacturer, d.ModelName, d.SerialNumber,
            d.IpAddress, d.Port, d.HasWorklist, d.HasMpps, d.AllowStore, d.Active, d.Note);
    }
}

public sealed class SaveDeviceHandler(IDeviceRepository devices)
{
    public async Task<int> CreateAsync(DeviceSaveRequest r, CancellationToken ct)
    {
        var device = await PrepareAsync(0, r, ct);
        return await devices.CreateAsync(device, ct);
    }

    public async Task UpdateAsync(int id, DeviceSaveRequest r, CancellationToken ct)
    {
        _ = await devices.GetAsync(id, ct) ?? throw new AppException("Không tìm thấy thiết bị", 404);
        await devices.UpdateAsync(await PrepareAsync(id, r, ct), ct);
    }

    private async Task<Device> PrepareAsync(int id, DeviceSaveRequest r, CancellationToken ct)
    {
        string? T(string? s) => string.IsNullOrWhiteSpace(s) ? null : s.Trim();
        var device = new Device(id, r.Code.Trim(), r.Name.Trim(), T(r.AeTitle), r.ModalityCode.Trim().ToUpperInvariant(), T(r.StationName), T(r.Manufacturer),
            T(r.ModelName), T(r.SerialNumber), T(r.IpAddress), r.Port, r.HasWorklist, r.HasMpps, r.AllowStore, r.Active, T(r.Note));
        device.EnsureValid();
        if (!await devices.ModalityExistsAsync(device.ModalityCode, ct)) throw new AppException($"Loại thiết bị {device.ModalityCode} không có trong danh mục");
        if (await devices.FindConflictAsync(device.Code, device.AeTitle, id == 0 ? null : id, ct) is { } conflict) throw new AppException(conflict, 409);
        return device;
    }
}

public sealed class DeleteDeviceHandler(IDeviceRepository devices)
{
    public async Task HandleAsync(int id, CancellationToken ct)
    {
        _ = await devices.GetAsync(id, ct) ?? throw new AppException("Không tìm thấy thiết bị", 404);
        await devices.DeleteAsync(id, ct);
    }
}

public sealed class ListModalitiesHandler(IModalityRepository modalities)
{
    public Task<IReadOnlyList<ModalityDto>> HandleAsync(CancellationToken ct) => modalities.ListAsync(ct);
}
