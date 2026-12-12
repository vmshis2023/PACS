using PacsViewer.Application.Common.Interfaces;
using PacsViewer.Contracts.Catalogs;
using PacsViewer.Domain.Catalogs;
using PacsViewer.Domain.Errors;

namespace PacsViewer.Application.Catalogs;

public interface IUserAdminRepository
{
    Task<IReadOnlyList<UserDto>> ListAsync(string? keyword, CancellationToken ct);
    Task<bool> ExistsAsync(int id, CancellationToken ct);
    Task<bool> UsernameTakenAsync(string username, int? excludeId, CancellationToken ct);
    Task<int> CreateAsync(string username, string passwordHash, int? employeeId, int coSoId, int status, CancellationToken ct);
    Task UpdateAsync(int id, string username, int? employeeId, int coSoId, int status, CancellationToken ct);
    Task SetPasswordAsync(int id, string passwordHash, CancellationToken ct);
    Task UnlockAsync(int id, CancellationToken ct);
    Task SetRolesAsync(int id, IReadOnlyList<int> roleIds, CancellationToken ct);
    Task DeleteAsync(int id, CancellationToken ct);
    Task<IReadOnlyList<string>> RolePermissionsAsync(int roleId, CancellationToken ct);
    Task SetRolePermissionsAsync(int roleId, IReadOnlyList<string> codes, CancellationToken ct);
    Task<bool> RoleExistsAsync(int roleId, CancellationToken ct);
}

/// <summary>Quản trị người dùng, nhóm quyền (HT_NGUOI_DUNG, HT_VAI_TRO_QUYEN). Chỉ quản trị viên được gọi.</summary>
public sealed class AdminService(IUserAdminRepository repo, IPasswordHasher hasher)
{
    public static IReadOnlyList<PermissionDto> Permissions() => Domain.Catalogs.Permissions.All.Select(p => new PermissionDto(p.Code, p.Label, p.Group)).ToList();

    public Task<IReadOnlyList<UserDto>> ListUsersAsync(string? keyword, CancellationToken ct) => repo.ListAsync(string.IsNullOrWhiteSpace(keyword) ? null : keyword.Trim(), ct);

    private static void Check(UserSaveRequest r, bool creating)
    {
        var u = r.Username?.Trim() ?? "";
        if (u.Length is < 3 or > 50) throw new AppException("Tên đăng nhập từ 3 đến 50 ký tự");
        if (u.Any(char.IsWhiteSpace)) throw new AppException("Tên đăng nhập không được có khoảng trắng");
        if (creating && string.IsNullOrEmpty(r.Password)) throw new AppException("Mật khẩu là bắt buộc khi tạo tài khoản");
        if (!string.IsNullOrEmpty(r.Password) && r.Password.Length < 8) throw new AppException("Mật khẩu tối thiểu 8 ký tự");
        if (r.Status is not (0 or 1)) throw new AppException("Trạng thái không hợp lệ");
    }

    public async Task<int> CreateUserAsync(UserSaveRequest r, CancellationToken ct)
    {
        Check(r, true);
        var name = r.Username.Trim();
        if (await repo.UsernameTakenAsync(name, null, ct)) throw new AppException($"Tên đăng nhập {name} đã tồn tại", 409);
        var id = await repo.CreateAsync(name, hasher.EncryptLegacyPassword(r.Password!), r.EmployeeId, r.CoSoId, r.Status, ct);
        await repo.SetRolesAsync(id, r.RoleIds ?? [], ct);
        return id;
    }

    public async Task UpdateUserAsync(int id, UserSaveRequest r, CancellationToken ct)
    {
        Check(r, false);
        if (!await repo.ExistsAsync(id, ct)) throw new AppException("Không tìm thấy tài khoản", 404);
        var name = r.Username.Trim();
        if (await repo.UsernameTakenAsync(name, id, ct)) throw new AppException($"Tên đăng nhập {name} đã tồn tại", 409);
        await repo.UpdateAsync(id, name, r.EmployeeId, r.CoSoId, r.Status, ct);
        if (!string.IsNullOrEmpty(r.Password)) await repo.SetPasswordAsync(id, hasher.EncryptLegacyPassword(r.Password), ct);
        await repo.SetRolesAsync(id, r.RoleIds ?? [], ct);
    }

    public async Task UnlockAsync(int id, CancellationToken ct)
    {
        if (!await repo.ExistsAsync(id, ct)) throw new AppException("Không tìm thấy tài khoản", 404);
        await repo.UnlockAsync(id, ct);
    }

    public async Task DeleteUserAsync(int id, CancellationToken ct)
    {
        if (!await repo.ExistsAsync(id, ct)) throw new AppException("Không tìm thấy tài khoản", 404);
        await repo.DeleteAsync(id, ct);
    }

    public async Task<IReadOnlyList<string>> RolePermissionsAsync(int roleId, CancellationToken ct)
    {
        if (!await repo.RoleExistsAsync(roleId, ct)) throw new AppException("Không tìm thấy nhóm", 404);
        return await repo.RolePermissionsAsync(roleId, ct);
    }

    public async Task SetRolePermissionsAsync(int roleId, RolePermissionsRequest r, CancellationToken ct)
    {
        if (!await repo.RoleExistsAsync(roleId, ct)) throw new AppException("Không tìm thấy nhóm", 404);
        var valid = Domain.Catalogs.Permissions.All.Select(p => p.Code).ToHashSet();
        var codes = r.Codes.Distinct().ToList();
        if (codes.Any(c => !valid.Contains(c))) throw new AppException("Có mã quyền không hợp lệ");
        await repo.SetRolePermissionsAsync(roleId, codes, ct);
    }
}
