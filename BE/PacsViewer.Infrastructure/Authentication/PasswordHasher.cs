using System.Security.Cryptography;
using System.Text;
using Microsoft.Extensions.Options;
using PacsViewer.Application.Common.Interfaces;

namespace PacsViewer.Infrastructure.Authentication;

/// <summary>
/// Thuật toán mật khẩu của HIS (giống EMR): Rijndael/AES-CBC-PKCS7, khoá 32 byte từ
/// PasswordDeriveBytes(passphrase, salt, SHA1, 100); salt + IV đọc từ data.dat;
/// mật khẩu mã hoá dạng UTF-16 rồi Base64.
/// </summary>
public sealed class PasswordHasher(IOptions<HisAccessSettings> options) : IPasswordHasher
{
    private const int SaltIvLength = 32;
    private readonly HisAccessSettings _settings = options.Value;

    public bool VerifyLegacyPassword(string password, string? encryptedPassword)
    {
        var stored = encryptedPassword?.Trim();
        // Mật khẩu trong DB rỗng thì chỉ khớp khi người dùng cũng để trống (giữ như HIS)
        if (string.IsNullOrEmpty(stored)) return password.Length == 0;

        var actual = Encoding.UTF8.GetBytes(Convert.ToBase64String(Encrypt(password)));
        return CryptographicOperations.FixedTimeEquals(actual, Encoding.UTF8.GetBytes(stored));
    }

    public string EncryptLegacyPassword(string password) => Convert.ToBase64String(Encrypt(password));

    private byte[] Encrypt(string plainText)
    {
        if (string.IsNullOrEmpty(_settings.LegacyPassphrase))
            throw new InvalidOperationException("Thiếu cấu hình HisAccess:LegacyPassphrase.");
        var (salt, iv) = ReadSaltIv();

#pragma warning disable SYSLIB0041
        using var derivation = new PasswordDeriveBytes(_settings.LegacyPassphrase, salt, "SHA1", 100);
        var key = derivation.GetBytes(32);
#pragma warning restore SYSLIB0041

        var plainBytes = Encoding.Unicode.GetBytes(plainText);
        try
        {
            using var aes = Aes.Create();
            aes.Key = key;
            return aes.EncryptCbc(plainBytes, iv, PaddingMode.PKCS7);
        }
        finally
        {
            CryptographicOperations.ZeroMemory(plainBytes);
            CryptographicOperations.ZeroMemory(key);
        }
    }

    private (byte[] Salt, byte[] Iv) ReadSaltIv()
    {
        var file = _settings.LegacyDataFile;
        if (string.IsNullOrWhiteSpace(file)) throw new InvalidOperationException("Thiếu cấu hình HisAccess:LegacyDataFile.");
        var path = Path.IsPathRooted(file) ? file : Path.Combine(AppContext.BaseDirectory, file);
        if (!File.Exists(path)) throw new InvalidOperationException($"Không tìm thấy file HisAccess:LegacyDataFile: {path}");
        var bytes = File.ReadAllBytes(path);
        if (bytes.Length != SaltIvLength) throw new InvalidOperationException($"File HisAccess:LegacyDataFile phải đúng {SaltIvLength} byte.");
        return (bytes[..16], bytes[16..]);
    }
}
