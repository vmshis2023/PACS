using PacsViewer.Domain.Errors;

namespace PacsViewer.Domain.Catalogs;

/// <summary>
/// Thiết bị chụp/thu nhận hình ảnh (bảng DM_THIET_BI). AE Title là khoá để nhận biết ca chụp thuộc thiết bị nào;
/// thiết bị không phải DICOM thì AE Title để trống.
/// </summary>
public sealed record Device(
    int Id, string Code, string Name, string? AeTitle, string ModalityCode, string? StationName,
    string? Manufacturer, string? ModelName, string? SerialNumber, string? IpAddress, int? Port,
    bool HasWorklist, bool HasMpps, bool AllowStore, bool Active, string? Note)
{
    /// <summary>Quy tắc nghiệp vụ của thiết bị; ném AppException 400 nếu sai.</summary>
    public void EnsureValid()
    {
        if (string.IsNullOrWhiteSpace(Code)) throw new AppException("Mã thiết bị là bắt buộc");
        if (Code.Trim().Length > 50) throw new AppException("Mã thiết bị tối đa 50 ký tự");
        if (string.IsNullOrWhiteSpace(Name)) throw new AppException("Tên thiết bị là bắt buộc");
        if (Name.Trim().Length > 200) throw new AppException("Tên thiết bị tối đa 200 ký tự");
        if (string.IsNullOrWhiteSpace(ModalityCode)) throw new AppException("Phải chọn loại thiết bị (modality)");

        if (!string.IsNullOrWhiteSpace(AeTitle))
        {
            var ae = AeTitle.Trim();
            if (ae.Length > 16) throw new AppException("AE Title tối đa 16 ký tự");
            if (ae.Any(c => c < 0x20 || c > 0x7E || c == '\\')) throw new AppException("AE Title chỉ gồm ký tự ASCII hiển thị, không có dấu gạch chéo ngược");
        }
        else if (HasWorklist || HasMpps)
            throw new AppException("Thiết bị dùng worklist/MPPS phải có AE Title");

        if (Port is < 1 or > 65535) throw new AppException("Cổng phải từ 1 đến 65535");
        if (!string.IsNullOrWhiteSpace(IpAddress) && !System.Net.IPAddress.TryParse(IpAddress.Trim(), out _))
            throw new AppException("Địa chỉ IP không hợp lệ");
    }
}

/// <summary>Loại thiết bị theo mã DICOM (DM_MODALITY). Nguồn: 1 DICOM, 2 không phải DICOM (bắt hình, tệp), 3 dạng sóng.</summary>
public sealed record Modality(string Code, string Name, int Source);
