using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using PacsViewer.Application.Catalogs;
using PacsViewer.Contracts.Catalogs;
using PacsViewer.Contracts.Common;

namespace PacsViewer.Api.Controllers;

/// <summary>Danh mục thiết bị chụp và loại thiết bị (modality).</summary>
[ApiController]
[Route("api/catalog")]
[Authorize]
public sealed class CatalogController(
    ListDevicesHandler list, GetDeviceHandler get, SaveDeviceHandler save, DeleteDeviceHandler delete, ListModalitiesHandler modalities) : ControllerBase
{
    [Authorize(Policy = "DANHMUC.XEM")]
    [HttpGet("devices")]
    public async Task<ApiResponse<IReadOnlyList<DeviceDto>>> List([FromQuery] DeviceListQuery query, CancellationToken ct) => new(await list.HandleAsync(query, ct));

    [Authorize(Policy = "DANHMUC.XEM")]

    [HttpGet("devices/{id:int}")]
    public async Task<ApiResponse<DeviceDto>> Get(int id, CancellationToken ct) => new(await get.HandleAsync(id, ct));

    [Authorize(Policy = "DANHMUC.SUA")]

    [HttpPost("devices")]
    public async Task<ApiResponse<int>> Create([FromBody] DeviceSaveRequest request, CancellationToken ct) => new(await save.CreateAsync(request, ct), "Đã thêm thiết bị");

    [Authorize(Policy = "DANHMUC.SUA")]

    [HttpPut("devices/{id:int}")]
    public async Task<ApiResponse<int>> Update(int id, [FromBody] DeviceSaveRequest request, CancellationToken ct)
    {
        await save.UpdateAsync(id, request, ct);
        return new(id, "Đã lưu thiết bị");
    }

    [Authorize(Policy = "DANHMUC.SUA")]

    [HttpDelete("devices/{id:int}")]
    public async Task<ApiResponse<int>> Delete(int id, CancellationToken ct)
    {
        await delete.HandleAsync(id, ct);
        return new(id, "Đã xoá thiết bị");
    }

    [Authorize(Policy = "DANHMUC.XEM")]

    [HttpGet("modalities")]
    public async Task<ApiResponse<IReadOnlyList<ModalityDto>>> Modalities(CancellationToken ct) => new(await modalities.HandleAsync(ct));
}
