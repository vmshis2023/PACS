using System.Text.Json;
using PacsViewer.Contracts.Settings;
using PacsViewer.Domain.Errors;

namespace PacsViewer.Application.Settings;

public interface IViewerSettingsRepository
{
    Task<ViewerSettingsDto> GetAsync(string username, CancellationToken ct);
    Task SaveUserAsync(string username, string code, string json, CancellationToken ct);
    Task DeleteUserAsync(string username, CancellationToken ct);
    /// <summary>json null = xoá mặc định hệ thống.</summary>
    Task SaveSystemAsync(string? json, CancellationToken ct);
}

/// <summary>Cấu hình viewer theo người dùng (dùng chung mọi máy) và mặc định hệ thống.</summary>
public sealed class ViewerSettingsService(IViewerSettingsRepository repo)
{
    public const string ConfigCode = "viewer.config";
    public const string HotkeysCode = "viewer.hotkeys";
    private const int MaxLength = 64 * 1024;

    public Task<ViewerSettingsDto> GetAsync(string username, CancellationToken ct) => repo.GetAsync(username, ct);

    public async Task SaveUserAsync(string username, ViewerUserSettingsRequest r, CancellationToken ct)
    {
        if (r.Config is not null) await repo.SaveUserAsync(username, ConfigCode, ValidJson(r.Config, "Cấu hình"), ct);
        if (r.Hotkeys is not null) await repo.SaveUserAsync(username, HotkeysCode, ValidJson(r.Hotkeys, "Phím tắt"), ct);
    }

    public Task ResetUserAsync(string username, CancellationToken ct) => repo.DeleteUserAsync(username, ct);

    public Task SaveSystemAsync(ViewerSystemSettingsRequest r, CancellationToken ct) =>
        repo.SaveSystemAsync(string.IsNullOrWhiteSpace(r.Config) ? null : ValidJson(r.Config, "Cấu hình hệ thống"), ct);

    /// <summary>Chỉ nhận JSON object hợp lệ, giới hạn dung lượng.</summary>
    private static string ValidJson(string json, string what)
    {
        if (json.Length > MaxLength) throw new AppException($"{what} quá lớn (tối đa 64 KB)");
        try
        {
            using var doc = JsonDocument.Parse(json);
            if (doc.RootElement.ValueKind != JsonValueKind.Object) throw new AppException($"{what} phải là đối tượng JSON");
        }
        catch (JsonException) { throw new AppException($"{what} không phải JSON hợp lệ"); }
        return json;
    }
}
