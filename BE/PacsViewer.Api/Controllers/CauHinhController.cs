using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using PacsViewer.Application.Settings;
using PacsViewer.Contracts.Common;
using PacsViewer.Contracts.Settings;

namespace PacsViewer.Api.Controllers;

/// <summary>Cấu hình viewer: cá nhân (theo tài khoản đăng nhập, dùng chung mọi máy) và mặc định hệ thống (chỉ quản trị sửa).</summary>
[ApiController]
[Route("api/cau-hinh/viewer")]
[Authorize]
public sealed class CauHinhController(ViewerSettingsService service) : ControllerBase
{
    private string User_ => User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub") ?? User.Identity?.Name ?? "";

    [HttpGet]
    public async Task<ApiResponse<ViewerSettingsDto>> Get(CancellationToken ct) => new(await service.GetAsync(User_, ct));

    [HttpPut("user")]
    public async Task<ApiResponse<bool>> SaveUser([FromBody] ViewerUserSettingsRequest r, CancellationToken ct)
    {
        await service.SaveUserAsync(User_, r, ct);
        return new(true, "Đã lưu cấu hình cá nhân");
    }

    [HttpDelete("user")]
    public async Task<ApiResponse<bool>> ResetUser(CancellationToken ct)
    {
        await service.ResetUserAsync(User_, ct);
        return new(true, "Đã xoá cấu hình cá nhân");
    }

    [Authorize(Policy = "Admin")]
    [HttpPut("system")]
    public async Task<ApiResponse<bool>> SaveSystem([FromBody] ViewerSystemSettingsRequest r, CancellationToken ct)
    {
        await service.SaveSystemAsync(r, ct);
        return new(true, "Đã lưu cấu hình mặc định hệ thống");
    }
}
