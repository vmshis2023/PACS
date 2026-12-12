namespace PacsViewer.Contracts.Catalogs;

/// <summary>Bộ lọc danh sách thiết bị. Active: true chỉ đang dùng, false chỉ đã ngưng, null tất cả.</summary>
public sealed record DeviceListQuery(string? Keyword = null, string? Modality = null, bool? Active = null);

public sealed record DeviceDto(
    int Id, string Code, string Name, string? AeTitle, string ModalityCode, string? ModalityName, string? StationName,
    string? Manufacturer, string? ModelName, string? SerialNumber, string? IpAddress, int? Port,
    bool HasWorklist, bool HasMpps, bool AllowStore, bool Active, string? Note);

/// <summary>Dữ liệu thêm/sửa thiết bị (không có Id; Id lấy từ đường dẫn khi sửa).</summary>
public sealed record DeviceSaveRequest(
    string Code, string Name, string? AeTitle, string ModalityCode, string? StationName,
    string? Manufacturer, string? ModelName, string? SerialNumber, string? IpAddress, int? Port,
    bool HasWorklist, bool HasMpps, bool AllowStore, bool Active, string? Note);

public sealed record ModalityDto(string Code, string Name, int Source);
