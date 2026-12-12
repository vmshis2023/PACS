namespace PacsViewer.Domain.Entities;

/// <summary>Người dùng đã xác thực. Đến từ Sys_Users hoặc (nếu là quản trị) Sys_Administrator.</summary>
public sealed record User(string UserId, string BranchId, string FullName, bool IsAdmin, IReadOnlyList<string> Permissions);

/// <summary>Tài khoản trong HT_NGUOI_DUNG (CSDL PACS_RIS) cùng các quyền gộp từ các nhóm đang hoạt động.</summary>
public sealed record PacsAccount(
    int Id, string Username, string PasswordHash, int Status, DateTime? LockedUntil, string FullName, string BranchCode, IReadOnlyList<string> Permissions);

/// <summary>Dòng trong Sys_Administrator (PK_sAdminID + FP_sBranchID; mật khẩu sPWD mã hoá theo HIS).</summary>
public sealed record AdministratorAccount(string AdminId, string BranchId, string? EncryptedPassword);

/// <summary>Dòng trong Sys_Users (PK_sUID; mật khẩu sPwd mã hoá theo HIS).</summary>
public sealed record UserAccount(string UserId, string BranchId, string? FullName, string? EncryptedPassword);
