using System.Globalization;
using System.Numerics;
using System.Text;
using PacsViewer.Domain.Errors;

namespace PacsViewer.Domain.Catalogs;

public static class VietnameseText
{
    /// <summary>Bỏ dấu tiếng Việt (đ thành d) để gửi cho máy chụp, vì worklist DICOM dùng bảng mã Latin-1.</summary>
    public static string RemoveDiacritics(string? s)
    {
        if (string.IsNullOrEmpty(s)) return "";
        var sb = new StringBuilder(s.Length);
        foreach (var ch in s.Normalize(NormalizationForm.FormD))
        {
            if (CharUnicodeInfo.GetUnicodeCategory(ch) == UnicodeCategory.NonSpacingMark) continue;
            sb.Append(ch switch { 'đ' => 'd', 'Đ' => 'D', _ => ch });
        }
        return sb.ToString().Normalize(NormalizationForm.FormC);
    }
}

public static class DicomUid
{
    /// <summary>UID dạng 2.25.&lt;số nguyên từ GUID&gt; (không cần đăng ký root).</summary>
    public static string New() => "2.25." + new BigInteger(Guid.NewGuid().ToByteArray(), isUnsigned: true);
}

/// <summary>Người bệnh (bảng BENH_NHAN). Sex theo chuẩn DICOM: M nam, F nữ, O khác.</summary>
public sealed record Patient(
    long Id, string PatientId, string FullName, string Sex, DateOnly? BirthDate, int? BirthYear, string? Phone, string? Address, string? Cccd, string? Bhyt)
{
    public string FullNameAscii => VietnameseText.RemoveDiacritics(FullName);

    public void EnsureValid()
    {
        if (string.IsNullOrWhiteSpace(FullName)) throw new AppException("Họ tên là bắt buộc");
        if (FullName.Length > 250) throw new AppException("Họ tên tối đa 250 ký tự");
        if (Sex is not ("M" or "F" or "O")) throw new AppException("Giới tính không hợp lệ");
        if (PatientId.Length > 64) throw new AppException("Mã người bệnh tối đa 64 ký tự");
        if (BirthDate is { } d && (d > DateOnly.FromDateTime(DateTime.Today) || d.Year < 1890)) throw new AppException("Ngày sinh không hợp lệ");
        if (BirthYear is { } y && (y < 1890 || y > DateTime.Today.Year)) throw new AppException("Năm sinh không hợp lệ");
        if (BirthDate is null && BirthYear is null) throw new AppException("Nhập ngày sinh hoặc năm sinh");
        if (Phone is { Length: > 20 }) throw new AppException("Số điện thoại tối đa 20 ký tự");
        if (Cccd is { Length: > 20 }) throw new AppException("Số CCCD tối đa 20 ký tự");
        if (Bhyt is { Length: > 30 }) throw new AppException("Số BHYT tối đa 30 ký tự");
        if (Address is { Length: > 1000 }) throw new AppException("Địa chỉ tối đa 1000 ký tự");
    }
}

/// <summary>Một dòng chỉ định đã được kiểm tra và bổ sung thông tin dịch vụ/thiết bị, sẵn sàng ghi CHI_DINH và WORKLIST.</summary>
public sealed record OrderLine(
    int ServiceId, string ServiceNameAscii, string Modality, int Priority, string? ClinicalInfo, int? OrderingDepartmentId, int? PerformingDepartmentId,
    string? OrderingDoctorName, int? DeviceId, string? DeviceAe, DateTime ScheduledAt, string? Note);
