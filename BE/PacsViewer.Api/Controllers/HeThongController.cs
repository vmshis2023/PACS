using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using PacsViewer.Application.Catalogs;
using PacsViewer.Contracts.Catalogs;
using PacsViewer.Contracts.Common;

namespace PacsViewer.Api.Controllers;

/// <summary>Quản trị hệ thống: tài khoản, nhóm người dùng, phân quyền. Chỉ tài khoản quản trị.</summary>
[ApiController]
[Route("api/he-thong")]
[Authorize(Policy = "Admin")]
public sealed class HeThongController(AdminService service) : ControllerBase
{
    [HttpGet("users")]
    public async Task<ApiResponse<IReadOnlyList<UserDto>>> Users([FromQuery] string? keyword, CancellationToken ct) => new(await service.ListUsersAsync(keyword, ct));

    [HttpPost("users")]
    public async Task<ApiResponse<int>> CreateUser([FromBody] UserSaveRequest r, CancellationToken ct) => new(await service.CreateUserAsync(r, ct), "Đã tạo tài khoản");

    [HttpPut("users/{id:int}")]
    public async Task<ApiResponse<int>> UpdateUser(int id, [FromBody] UserSaveRequest r, CancellationToken ct)
    {
        await service.UpdateUserAsync(id, r, ct);
        return new(id, "Đã lưu tài khoản");
    }

    [HttpPost("users/{id:int}/unlock")]
    public async Task<ApiResponse<int>> Unlock(int id, CancellationToken ct)
    {
        await service.UnlockAsync(id, ct);
        return new(id, "Đã mở khoá");
    }

    [HttpDelete("users/{id:int}")]
    public async Task<ApiResponse<int>> DeleteUser(int id, CancellationToken ct)
    {
        await service.DeleteUserAsync(id, ct);
        return new(id, "Đã xoá tài khoản");
    }

    [HttpGet("permissions")]
    public ApiResponse<IReadOnlyList<PermissionDto>> Permissions() => new(AdminService.Permissions());

    [HttpGet("roles/{id:int}/permissions")]
    public async Task<ApiResponse<IReadOnlyList<string>>> RolePermissions(int id, CancellationToken ct) => new(await service.RolePermissionsAsync(id, ct));

    [HttpPut("roles/{id:int}/permissions")]
    public async Task<ApiResponse<int>> SetRolePermissions(int id, [FromBody] RolePermissionsRequest r, CancellationToken ct)
    {
        await service.SetRolePermissionsAsync(id, r, ct);
        return new(id, "Đã lưu phân quyền");
    }
}
