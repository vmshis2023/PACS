using System.Diagnostics;
using System.Net;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using PacsViewer.Application.Common.Interfaces;
using PacsViewer.Domain.Errors;

namespace PacsViewer.Infrastructure.Storage;

public sealed class ImageStorageSettings
{
    public const string SectionName = "ImageStorage";

    /// <summary>"Direct" = BE đọc file trực tiếp (đường dẫn/UNC); "FileApi" = BE gọi VMS.FileApi để lấy file.</summary>
    public string Mode { get; set; } = "Direct";

    /// <summary>[Direct] Đổi tiền tố đường dẫn lưu trong DB sang đường dẫn BE truy cập được. Vd D:\VMS\ → \\192.168.10.2\VMS\</summary>
    public List<PathMapping> PathMappings { get; set; } = [];

    public FileApiSettings FileApi { get; set; } = new();
}

public sealed class PathMapping
{
    public string From { get; set; } = "";
    public string To { get; set; } = "";
}

public sealed class FileApiSettings
{
    /// <summary>Địa chỉ VMS.FileApi, vd http://192.168.10.2:5080</summary>
    public string BaseUrl { get; set; } = "";
    /// <summary>Gửi trong header X-Api-Key. Để trống nếu IP của máy chạy BE đã nằm trong IpChoPhep của FileApi.</summary>
    public string ApiKey { get; set; } = "";
    /// <summary>Tên nhóm file (FileGroup) của kho ảnh PACS trong FileApi.</summary>
    public string Group { get; set; } = "PACS";
    /// <summary>Phần đầu đường dẫn trong DB tương ứng thư mục gốc của nhóm; phần còn lại là đường dẫn tương đối gửi cho FileApi.</summary>
    public string PathPrefix { get; set; } = @"D:\VMS\PACS\Images\";
}

/// <summary>Đọc thẳng file qua đường dẫn (share). Dùng đệm lớn + đọc tuần tự: nhanh hơn nhiều so với đệm 4–64 KB trên share mạng.</summary>
public sealed class DirectImageFileProvider(IOptions<ImageStorageSettings> options, ILogger<DirectImageFileProvider> log) : IImageFileProvider
{
    public Task<ImageContent> OpenAsync(string directory, string fileName, CancellationToken ct)
    {
        var dir = directory.Trim();
        foreach (var m in options.Value.PathMappings)
        {
            if (!string.IsNullOrEmpty(m.From) && dir.StartsWith(m.From, StringComparison.OrdinalIgnoreCase))
            {
                dir = m.To + dir[m.From.Length..];
                break;
            }
        }
        // fileName chỉ được là tên file, không chứa đường dẫn (phòng dữ liệu DB lạ)
        var path = Path.Combine(dir, Path.GetFileName(fileName.Trim()));
        var sw = Stopwatch.StartNew();
        try
        {
            var fs = new FileStream(path, new FileStreamOptions
            {
                Mode = FileMode.Open,
                Access = FileAccess.Read,
                Share = FileShare.Read,
                BufferSize = 1 << 20,
                Options = FileOptions.Asynchronous | FileOptions.SequentialScan,
            });
            log.LogInformation("Mở file ảnh {Path} ({Bytes} byte) sau {Ms} ms", path, fs.Length, sw.ElapsedMilliseconds);
            return Task.FromResult(new ImageContent(fs, fs.Length));
        }
        catch (Exception ex) when (ex is IOException or UnauthorizedAccessException)
        {
            log.LogWarning(ex, "Không mở được file ảnh {Path}", path);
            throw new AppException("Không đọc được file ảnh trên máy chủ PACS", 404);
        }
    }
}

/// <summary>Lấy file qua VMS.FileApi (GET api/File/download). BE chỉ chuyển tiếp luồng, không giữ file trong bộ nhớ.</summary>
public sealed class FileApiImageFileProvider(IHttpClientFactory factory, IOptions<ImageStorageSettings> options, ILogger<FileApiImageFileProvider> log) : IImageFileProvider
{
    public const string ClientName = "VmsFileApi";

    public async Task<ImageContent> OpenAsync(string directory, string fileName, CancellationToken ct)
    {
        var cfg = options.Value.FileApi;
        var full = Path.Combine(directory.Trim(), Path.GetFileName(fileName.Trim()));
        var prefix = cfg.PathPrefix.Trim();
        if (!full.StartsWith(prefix, StringComparison.OrdinalIgnoreCase))
            throw new AppException("Đường dẫn ảnh nằm ngoài kho PACS đã cấu hình", 404);
        var rel = full[prefix.Length..].Replace('\\', '/');

        var url = $"api/File/download?nhom={Uri.EscapeDataString(cfg.Group)}&duongDan={Uri.EscapeDataString(rel)}";
        var sw = Stopwatch.StartNew();
        var res = await factory.CreateClient(ClientName).GetAsync(url, HttpCompletionOption.ResponseHeadersRead, ct);
        if (!res.IsSuccessStatusCode)
        {
            log.LogWarning("VMS.FileApi trả {Status} cho {Rel}", (int)res.StatusCode, rel);
            res.Dispose();
            throw res.StatusCode == HttpStatusCode.NotFound
                ? new AppException("Không tìm thấy file ảnh trên kho PACS", 404)
                : new AppException("Không lấy được ảnh từ VMS.FileApi", 502);
        }
        log.LogInformation("VMS.FileApi mở {Rel} sau {Ms} ms", rel, sw.ElapsedMilliseconds);
        return new ImageContent(await res.Content.ReadAsStreamAsync(ct), res.Content.Headers.ContentLength);
    }
}
