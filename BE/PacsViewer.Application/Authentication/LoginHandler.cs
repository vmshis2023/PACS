using PacsViewer.Application.Common.Interfaces;
using PacsViewer.Contracts.Authentication;
using PacsViewer.Domain.Catalogs;
using PacsViewer.Domain.Entities;
using PacsViewer.Domain.Errors;

namespace PacsViewer.Application.Authentication;

/// <summary>
/// Đăng nhập: kiểm tra tài khoản PACS (HT_NGUOI_DUNG, mật khẩu mã hoá Rijndael giống HIS, quyền theo nhóm) trước; không có tài khoản đó thì dùng tài khoản HIS
/// như cũ (Sys_Administrator rồi Sys_Users). Tài khoản HIS quản trị có đủ quyền, nhân viên HIS chỉ có quyền xem.
/// Báo lỗi chung "sai tên hoặc mật khẩu" để không lộ tài khoản có tồn tại hay không.
/// </summary>
public sealed class LoginHandler(IUserRepository users, IPasswordHasher hasher, IPacsAccountRepository pacs, IJwtTokenGenerator jwt)
{
    private const int MaxFailures = 5;
    private static readonly TimeSpan LockFor = TimeSpan.FromMinutes(15);

    /// <summary>Quyền mặc định của nhân viên đăng nhập bằng tài khoản HIS (chưa có tài khoản PACS): chỉ xem.</summary>
    private static readonly string[] LegacyStaffPermissions = ["BENHNHAN.XEM", "CHIDINH.XEM", "CACHUP.XEM", "CACHUP.TAI", "KETQUA.IN", "DANHMUC.XEM"];

    private static IReadOnlyList<string> AllPermissions => Domain.Catalogs.Permissions.All.Select(p => p.Code).ToList();

    public async Task<AuthenticationResponse> HandleAsync(LoginRequest request, CancellationToken ct)
    {
        var username = request.Username?.Trim();
        if (string.IsNullOrEmpty(username)) throw Errors.InvalidCredentials();
        var password = request.Password ?? string.Empty;

        var user = await TryPacsAsync(username, password, ct) ?? await TryLegacyAsync(username, password, ct) ?? throw Errors.InvalidCredentials();
        var token = jwt.Generate(user);
        return new AuthenticationResponse(user.UserId, user.FullName, user.IsAdmin, user.BranchId, token.Value, token.ExpiresAt, user.Permissions);
    }

    private async Task<User?> TryPacsAsync(string username, string password, CancellationToken ct)
    {
        var account = await pacs.FindAsync(username, ct);
        if (account is null) return null;

        if (account.LockedUntil is { } until && until > DateTime.Now)
            throw new AppException($"Tài khoản đang bị khoá đến {until:HH:mm}. Liên hệ quản trị viên để mở khoá.", 401);
        if (!hasher.VerifyLegacyPassword(password, account.PasswordHash))
        {
            await pacs.RecordFailureAsync(account.Id, MaxFailures, LockFor, ct);
            await pacs.WriteAuditAsync(account.Id, "LOGIN_FAIL", null, ct);
            throw Errors.InvalidCredentials();
        }
        if (account.Status != 1) throw new AppException("Tài khoản đã ngưng sử dụng", 401);

        await pacs.RecordSuccessAsync(account.Id, ct);
        await pacs.WriteAuditAsync(account.Id, "LOGIN", null, ct);
        var isAdmin = account.Permissions.Contains("HETHONG.QUANTRI");
        return new User(account.Username, account.BranchCode, account.FullName, isAdmin, isAdmin ? AllPermissions : account.Permissions);
    }

    private async Task<User?> TryLegacyAsync(string username, string password, CancellationToken ct)
    {
        var admins = await users.GetAdministratorsAsync(username, ct);
        var admin = admins.FirstOrDefault(a => hasher.VerifyLegacyPassword(password, a.EncryptedPassword));
        if (admin is not null)
            return new User(admin.AdminId.Trim(), admin.BranchId.Trim(), admin.AdminId.Trim(), IsAdmin: true, AllPermissions);

        var account = await users.GetUserAsync(username, ct);
        if (account is null || !hasher.VerifyLegacyPassword(password, account.EncryptedPassword)) return null;
        return new User(account.UserId.Trim(), account.BranchId.Trim(), account.FullName?.Trim() ?? account.UserId.Trim(), IsAdmin: false, LegacyStaffPermissions);
    }
}
