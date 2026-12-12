using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using PacsViewer.Application.Catalogs;
using PacsViewer.Contracts.Catalogs;
using PacsViewer.Contracts.Common;

namespace PacsViewer.Api.Controllers;

/// <summary>Tiếp đón độc lập HIS: người bệnh, chỉ định, worklist.</summary>
[ApiController]
[Route("api/tiep-don")]
[Authorize]
public sealed class TiepDonController(RegistrationService service) : ControllerBase
{
    [Authorize(Policy = "BENHNHAN.XEM")]
    [HttpGet("patients")]
    public async Task<ApiResponse<IReadOnlyList<PatientDto>>> Patients([FromQuery] string? keyword, CancellationToken ct) => new(await service.SearchPatientsAsync(keyword, ct));

    [Authorize(Policy = "BENHNHAN.SUA")]
    [HttpPost("patients")]
    public async Task<ApiResponse<long>> CreatePatient([FromBody] PatientSaveRequest r, CancellationToken ct) => new(await service.CreatePatientAsync(r, ct), "Đã thêm người bệnh");

    [Authorize(Policy = "BENHNHAN.SUA")]
    [HttpPut("patients/{id:long}")]
    public async Task<ApiResponse<long>> UpdatePatient(long id, [FromBody] PatientSaveRequest r, CancellationToken ct)
    {
        await service.UpdatePatientAsync(id, r, ct);
        return new(id, "Đã lưu người bệnh");
    }

    [Authorize(Policy = "BENHNHAN.SUA")]
    [HttpDelete("patients/{id:long}")]
    public async Task<ApiResponse<long>> DeletePatient(long id, CancellationToken ct)
    {
        await service.DeletePatientAsync(id, ct);
        return new(id, "Đã xoá người bệnh");
    }

    [Authorize(Policy = "CHIDINH.XEM")]
    [HttpGet("orders")]
    public async Task<ApiResponse<IReadOnlyList<OrderDto>>> Orders([FromQuery] OrderListQuery q, CancellationToken ct) => new(await service.ListOrdersAsync(q, ct));

    [Authorize(Policy = "CHIDINH.TAO")]
    [HttpPost("orders")]
    public async Task<ApiResponse<IReadOnlyList<OrderCreatedDto>>> CreateOrders([FromBody] OrderCreateRequest r, CancellationToken ct) =>
        new(await service.CreateOrdersAsync(r, ct), "Đã tạo chỉ định và đẩy worklist");

    [Authorize(Policy = "CHIDINH.HUY")]
    [HttpDelete("orders/{id:long}")]
    public async Task<ApiResponse<long>> Cancel(long id, CancellationToken ct)
    {
        await service.CancelOrderAsync(id, ct);
        return new(id, "Đã huỷ chỉ định");
    }
}
