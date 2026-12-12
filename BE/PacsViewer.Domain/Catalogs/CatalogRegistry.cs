using static PacsViewer.Domain.Catalogs.CatalogFieldType;

namespace PacsViewer.Domain.Catalogs;

/// <summary>Danh sách danh mục dùng bộ CRUD chung. Thêm danh mục mới chỉ cần khai báo thêm một dòng ở đây.</summary>
public static class CatalogRegistry
{
    private static readonly CatalogOption[] Status = [new("1", "Hoạt động"), new("0", "Ngưng")];
    private static readonly CatalogOption[] ServiceStatus = [new("1", "Cho phép chỉ định"), new("0", "Không")];

    private static CatalogField StatusField(CatalogOption[]? o = null) => new("TrangThai", "Trạng thái", Select, true, Options: o ?? Status, Default: "1");

    public static readonly IReadOnlyList<CatalogDefinition> All =
    [
        new("co-so", "Cơ sở", "danh-muc", "DM_CO_SO", "IdCoSo", true, false,
            [new("MaCoSo", "Mã cơ sở", Text, true, 20), new("TenCoSo", "Tên cơ sở", Text, true, 400), new("DiaChi", "Địa chỉ", TextArea, MaxLength: 1000),
             new("InstitutionName", "Tên cơ sở trong DICOM", Text, MaxLength: 128), StatusField()],
            "MaCoSo", "TenCoSo", "MaCoSo", ["MaCoSo"], TouchNgaySua: true),

        new("khoa-phong", "Khoa phòng", "danh-muc", "DM_KHOA_PHONG", "IdKhoaPhong", true, false,
            [new("IdCoSo", "Cơ sở", Lookup, true, Lookup: "co-so"), new("MaKhoaPhong", "Mã khoa phòng", Text, true, 20), new("TenKhoaPhong", "Tên khoa phòng", Text, true, 400),
             new("Loai", "Loại", Select, true, Options: [new("1", "Khoa lâm sàng"), new("2", "Khoa CĐHA"), new("3", "Phòng chụp"), new("4", "Buồng khám")], Default: "1"),
             new("IdCha", "Thuộc khoa/phòng", Lookup, Lookup: "khoa-phong", InList: false), new("MaHIS", "Mã HIS", Text, MaxLength: 50), StatusField()],
            "MaKhoaPhong", "TenKhoaPhong", "MaKhoaPhong", ["IdCoSo", "MaKhoaPhong"], TouchNgaySua: true),

        new("nhan-vien", "Nhân viên", "danh-muc", "DM_NHAN_VIEN", "IdNhanVien", true, false,
            [new("MaNhanVien", "Mã nhân viên", Text, true, 30), new("HoTen", "Họ tên", Text, true, 300), new("ChucDanh", "Chức danh", Text, MaxLength: 200),
             new("LoaiNhanVien", "Loại", Select, true, Options: [new("1", "Bác sĩ"), new("2", "Kỹ thuật viên"), new("3", "Điều dưỡng"), new("4", "Khác")], Default: "1"),
             new("SoChungChiHanhNghe", "Số chứng chỉ hành nghề", Text, MaxLength: 50, InList: false), new("IdKhoaPhong", "Khoa phòng", Lookup, Lookup: "khoa-phong"),
             new("ChuKySo", "Chữ ký số (đường dẫn/ảnh)", TextArea, MaxLength: 1000, InList: false), new("MaHIS", "Mã HIS", Text, MaxLength: 50), StatusField()],
            "MaNhanVien", "HoTen", "HoTen", ["MaNhanVien"], TouchNgaySua: true),

        new("modality", "Loại thiết bị (Modality)", "danh-muc", "DM_MODALITY", "MaModality", false, true,
            [new("MaModality", "Mã modality (DICOM)", Text, true, 16, ReadOnlyOnEdit: true), new("TenModality", "Tên", Text, true, 200),
             new("NguonAnh", "Nguồn ảnh", Select, true, Options: [new("1", "DICOM"), new("2", "Không phải DICOM (bắt hình, tệp)"), new("3", "Dạng sóng")], Default: "1"),
             new("Stt", "STT", Int, Default: "0"), StatusField()],
            "MaModality", "TenModality", "Stt, MaModality", ["MaModality"]),

        new("nhom-dich-vu", "Loại/nhóm dịch vụ", "danh-muc", "DM_NHOM_DICH_VU", "IdNhomDichVu", true, false,
            [new("MaNhom", "Mã nhóm", Text, true, 20), new("TenNhom", "Tên nhóm", Text, true, 400), new("TenNhomEn", "Tên tiếng Anh", Text, MaxLength: 400, InList: false),
             new("MaModalityMacDinh", "Modality mặc định", Lookup, Lookup: "modality"), new("MaHIS", "Mã HIS", Text, MaxLength: 50), new("Stt", "STT", Int, Default: "0"), StatusField(ServiceStatus)],
            "MaNhom", "TenNhom", "Stt, MaNhom", ["MaNhom"], TouchNgaySua: true),

        new("dich-vu", "Dịch vụ CĐHA", "danh-muc", "DM_DICH_VU", "IdDichVu", true, false,
            [new("MaDichVu", "Mã dịch vụ", Text, true, 30), new("TenDichVu", "Tên dịch vụ", Text, true, 1000), new("TenDichVuEn", "Tên tiếng Anh", Text, MaxLength: 1000, InList: false),
             new("IdNhomDichVu", "Loại dịch vụ", Lookup, true, Lookup: "nhom-dich-vu"), new("MaModality", "Modality", Lookup, Lookup: "modality"),
             new("BodyPart", "Bộ phận chụp (DICOM)", Text, MaxLength: 30, InList: false), new("ThoiGianDuKienPhut", "Thời gian dự kiến (phút)", Int, InList: false),
             new("SoAnhToiThieu", "Số ảnh tối thiểu", Int, InList: false), new("DonGia", "Đơn giá", CatalogFieldType.Decimal), new("MaDichVuHIS", "Mã HIS", Text, MaxLength: 50),
             new("Stt", "STT", Int, Default: "0", InList: false), StatusField(ServiceStatus)],
            "MaDichVu", "TenDichVu", "Stt, MaDichVu", ["MaDichVu"], TouchNgaySua: true),

        new("thiet-bi-dich-vu", "Thiết bị - dịch vụ", "danh-muc", "DM_THIET_BI_DICH_VU", "IdThietBiDichVu", true, false,
            [new("IdThietBi", "Thiết bị", Lookup, true, Lookup: "thiet-bi"), new("IdDichVu", "Dịch vụ", Lookup, true, Lookup: "dich-vu"),
             new("BodyPart", "Bộ phận chụp", Text, MaxLength: 30), new("ViewPosition", "Tư thế", Text, MaxLength: 30), new("UuTien", "Ưu tiên", Int, Default: "0"), StatusField()],
            null, "IdThietBi", "IdThietBi, UuTien", ["IdThietBi", "IdDichVu"]),

        new("loai-tai-lieu", "Loại tài liệu", "danh-muc", "DM_LOAI_TAI_LIEU", "IdLoaiTaiLieu", true, false,
            [new("MaLoai", "Mã loại", Text, true, 30), new("TenLoai", "Tên loại", Text, true, 400), new("ThoiHanLuuNam", "Thời hạn lưu (năm)", Int), StatusField()],
            "MaLoai", "TenLoai", "MaLoai", ["MaLoai"]),

        // Chỉ dùng để chọn khoá ngoại; thiết bị được quản lý ở trang riêng.
        new("thiet-bi", "Thiết bị", "danh-muc", "DM_THIET_BI", "IdThietBi", true, false, [], "MaThietBi", "TenThietBi", "MaThietBi", ["MaThietBi"], ReadOnly: true, Hidden: true),

        // ----- Hệ thống -----
        new("vai-tro", "Nhóm người dùng (vai trò)", "he-thong", "HT_VAI_TRO", "IdVaiTro", true, false,
            [new("MaVaiTro", "Mã nhóm", Text, true, 30), new("TenVaiTro", "Tên nhóm", Text, true, 200), StatusField()],
            "MaVaiTro", "TenVaiTro", "MaVaiTro", ["MaVaiTro"]),

        new("tham-so", "Tham số hệ thống", "he-thong", "HT_THAM_SO", "MaThamSo", false, true,
            [new("MaThamSo", "Mã tham số", Text, true, 100, ReadOnlyOnEdit: true), new("GiaTri", "Giá trị", TextArea, MaxLength: 2000), new("MoTa", "Mô tả", TextArea, MaxLength: 1000)],
            "MaThamSo", "MaThamSo", "MaThamSo", ["MaThamSo"], TouchNgaySua: true, StatusColumn: null),

        new("nhat-ky", "Nhật ký truy cập", "he-thong", "HT_NHAT_KY_TRUY_CAP", "IdNhatKy", true, false,
            [new("ThoiGian", "Thời gian", CatalogFieldType.DateTime), new("IdTaiKhoan", "Tài khoản", Int), new("HanhDong", "Hành động", Text), new("LoaiDoiTuong", "Đối tượng", Text),
             new("IdDoiTuong", "Mã đối tượng", Int), new("IPClient", "IP", Text), new("ChiTiet", "Chi tiết", TextArea)],
            null, "HanhDong", "ThoiGian DESC", [], ReadOnly: true, MaxRows: 500, StatusColumn: null),
    ];

    public static CatalogDefinition? Find(string name) => All.FirstOrDefault(c => c.Name.Equals(name, StringComparison.OrdinalIgnoreCase));
}
