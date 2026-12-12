namespace PacsViewer.Domain.Catalogs;

public sealed record PermissionInfo(string Code, string Label, string Group);

/// <summary>Danh sách mã quyền của hệ thống (lưu ở HT_VAI_TRO_QUYEN dạng chuỗi).</summary>
public static class Permissions
{
    public static readonly IReadOnlyList<PermissionInfo> All =
    [
        new("BENHNHAN.XEM", "Xem người bệnh", "Người bệnh"),
        new("BENHNHAN.SUA", "Thêm, sửa người bệnh", "Người bệnh"),
        new("CHIDINH.XEM", "Xem chỉ định", "Chỉ định và worklist"),
        new("CHIDINH.TAO", "Tạo chỉ định, đẩy worklist", "Chỉ định và worklist"),
        new("CHIDINH.HUY", "Huỷ chỉ định", "Chỉ định và worklist"),
        new("CACHUP.XEM", "Xem ca chụp và ảnh", "Ca chụp"),
        new("CACHUP.TAI", "Tải, xuất ảnh DICOM", "Ca chụp"),
        new("KETQUA.NHAP", "Nhập, sửa kết quả", "Kết quả"),
        new("KETQUA.DUYET", "Duyệt kết quả", "Kết quả"),
        new("KETQUA.IN", "In kết quả", "Kết quả"),
        new("DANHMUC.XEM", "Xem danh mục", "Danh mục"),
        new("DANHMUC.SUA", "Thêm, sửa, xoá danh mục", "Danh mục"),
        new("HETHONG.QUANTRI", "Quản trị hệ thống (người dùng, nhóm quyền, tham số)", "Hệ thống"),
        new("NHATKY.XEM", "Xem nhật ký truy cập", "Hệ thống"),
    ];
}
