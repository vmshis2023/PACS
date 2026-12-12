using PacsViewer.Contracts.Studies;
using PacsViewer.Domain.Entities;

namespace PacsViewer.Application.Common.Interfaces;

public interface IUserRepository
{
    /// <summary>Có thể có nhiều dòng (mỗi chi nhánh 1 dòng) cho cùng 1 mã admin.</summary>
    Task<IReadOnlyList<AdministratorAccount>> GetAdministratorsAsync(string adminId, CancellationToken ct);

    Task<UserAccount?> GetUserAsync(string userId, CancellationToken ct);
}

/// <summary>Tài khoản PACS (HT_NGUOI_DUNG). Trả null khi chưa cấu hình CSDL PACS_RIS hoặc không có tài khoản.</summary>
public interface IPacsAccountRepository
{
    Task<PacsAccount?> FindAsync(string username, CancellationToken ct);
    /// <summary>Tăng số lần sai; đủ maxFailures thì khoá lockFor rồi đặt lại bộ đếm.</summary>
    Task RecordFailureAsync(int id, int maxFailures, TimeSpan lockFor, CancellationToken ct);
    Task RecordSuccessAsync(int id, CancellationToken ct);
    Task WriteAuditAsync(int? accountId, string action, string? detail, CancellationToken ct);
}

public interface IPasswordHasher
{
    /// <summary>So mật khẩu người dùng nhập với mật khẩu mã hoá lưu trong DB (thuật toán HIS).</summary>
    bool VerifyLegacyPassword(string password, string? encryptedPassword);

    /// <summary>Mã hoá mật khẩu theo thuật toán HIS (Rijndael) để lưu vào HT_NGUOI_DUNG.MatKhauHash.</summary>
    string EncryptLegacyPassword(string password);
}

public sealed record AccessToken(string Value, DateTime ExpiresAt);

public interface IJwtTokenGenerator
{
    AccessToken Generate(User user);
}

public interface IViewerRepository
{
    Task<ViewerStudy?> GetViewerStudyAsync(int studyId, CancellationToken ct);

    /// <summary>Thư mục + tên file .dcm lưu trong RIS_IMAGES theo SOP Instance UID (đường dẫn trên máy PACS).</summary>
    Task<(string Directory, string FileName)?> GetImageLocationAsync(string sopUid, CancellationToken ct);
}

/// <summary>Luồng nội dung file ảnh; Length null nếu nguồn không báo trước dung lượng.</summary>
public sealed record ImageContent(Stream Stream, long? Length);

/// <summary>Mở file .dcm từ kho lưu trữ (đọc trực tiếp share hoặc gọi VMS.FileApi, chọn bằng appsettings ImageStorage:Mode).</summary>
public interface IImageFileProvider
{
    Task<ImageContent> OpenAsync(string directory, string fileName, CancellationToken ct);
}

public interface IStudyRepository
{
    /// <summary>Gọi thủ tục Web_GetStudyList trên DB RIS.</summary>
    Task<IReadOnlyList<StudyListItem>> GetStudyListAsync(StudyListQuery query, CancellationToken ct);
}
