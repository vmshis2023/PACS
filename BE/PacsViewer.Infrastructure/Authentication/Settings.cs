namespace PacsViewer.Infrastructure.Authentication;

/// <summary>Section "HisAccess": mã hoá mật khẩu dùng chung với HIS (xvect.dll).</summary>
public sealed class HisAccessSettings
{
    public const string SectionName = "HisAccess";
    /// <summary>File 32 byte: 16 byte salt + 16 byte IV. Đường dẫn tương đối tính từ thư mục chạy app.</summary>
    public string LegacyDataFile { get; set; } = "data.dat";
    public string LegacyPassphrase { get; set; } = string.Empty;
}

public sealed class JwtSettings
{
    public const string SectionName = "JwtSettings";
    public string Secret { get; set; } = string.Empty;
    public int ExpiryMinutes { get; set; } = 60;
    public string Issuer { get; set; } = "PacsViewer";
    public string Audience { get; set; } = "PacsViewer";
}
