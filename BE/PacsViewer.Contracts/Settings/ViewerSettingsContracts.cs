namespace PacsViewer.Contracts.Settings;

/// <summary>Cấu hình viewer: mặc định cấp hệ thống + cấu hình cá nhân của người đang đăng nhập (đều là chuỗi JSON, null nếu chưa có).</summary>
public sealed record ViewerSettingsDto(string? System, string? Config, string? Hotkeys);

/// <summary>Lưu cấu hình cá nhân; trường nào null thì giữ nguyên.</summary>
public sealed record ViewerUserSettingsRequest(string? Config, string? Hotkeys);

public sealed record ViewerSystemSettingsRequest(string? Config);
