namespace PacsViewer.Contracts.Catalogs;

public sealed record UserDto(
    int Id, string Username, int? EmployeeId, string? EmployeeName, int CoSoId, string? CoSoName, int Status, DateTime? LastLogin, DateTime? LockedUntil,
    int FailedCount, IReadOnlyList<int> RoleIds);

/// <summary>Password để trống khi sửa nghĩa là giữ mật khẩu cũ.</summary>
public sealed record UserSaveRequest(string Username, string? Password, int? EmployeeId, int CoSoId, int Status, IReadOnlyList<int>? RoleIds);

public sealed record PermissionDto(string Code, string Label, string Group);

public sealed record RolePermissionsRequest(IReadOnlyList<string> Codes);
