/*
  THIẾT KẾ CƠ SỞ DỮ LIỆU PACS/RIS MỚI - BẢN ĐỀ XUẤT, CHƯA CHẠY TRÊN MÁY CHỦ.
  Sinh tự động từ tài liệu PACS_RIS_Thiet_ke_CSDL_moi.docx. Chạy thử trên cơ sở dữ liệu rỗng.
  Gồm: tạo bảng + khoá chính, khoá ngoại, chỉ mục, mô tả (MS_Description).
*/
-- CREATE DATABASE PACS_RIS; GO
-- USE PACS_RIS; GO
SET NOCOUNT ON;

-- A. Danh mục và tổ chức: Cơ sở/đơn vị. Hỗ trợ nhiều cơ sở dùng chung một kho lưu trữ (VNA).
CREATE TABLE dbo.DM_CO_SO
(
    IdCoSo                         int IDENTITY(1,1) NOT NULL,
    MaCoSo                         varchar(20) NOT NULL,
    TenCoSo                        nvarchar(200) NOT NULL,
    DiaChi                         nvarchar(500) NULL,
    InstitutionName                nvarchar(64) NULL,
    TrangThai                      tinyint NOT NULL CONSTRAINT DF_DM_CO_SO_TrangThai DEFAULT (1),
    NgayTao                        datetime2(0) NOT NULL CONSTRAINT DF_DM_CO_SO_NgayTao DEFAULT (SYSDATETIME()),
    NguoiTao                       int NULL,
    NgaySua                        datetime2(0) NULL,
    NguoiSua                       int NULL,
    CONSTRAINT PK_DM_CO_SO PRIMARY KEY (IdCoSo)
);
GO

-- A. Danh mục và tổ chức: Khoa, phòng, buồng chụp.
CREATE TABLE dbo.DM_KHOA_PHONG
(
    IdKhoaPhong                    int IDENTITY(1,1) NOT NULL,
    IdCoSo                         int NOT NULL,
    MaKhoaPhong                    varchar(20) NOT NULL,
    TenKhoaPhong                   nvarchar(200) NOT NULL,
    Loai                           tinyint NOT NULL,
    IdCha                          int NULL,
    MaHIS                          varchar(50) NULL,
    TrangThai                      tinyint NOT NULL CONSTRAINT DF_DM_KHOA_PHONG_TrangThai DEFAULT (1),
    NgayTao                        datetime2(0) NOT NULL CONSTRAINT DF_DM_KHOA_PHONG_NgayTao DEFAULT (SYSDATETIME()),
    NguoiTao                       int NULL,
    NgaySua                        datetime2(0) NULL,
    NguoiSua                       int NULL,
    CONSTRAINT PK_DM_KHOA_PHONG PRIMARY KEY (IdKhoaPhong)
);
GO

-- A. Danh mục và tổ chức: Nhân viên: bác sĩ, kỹ thuật viên, điều dưỡng. Dùng cho mọi vai trò trong ca chụp và kết quả.
CREATE TABLE dbo.DM_NHAN_VIEN
(
    IdNhanVien                     int IDENTITY(1,1) NOT NULL,
    MaNhanVien                     varchar(30) NOT NULL,
    HoTen                          nvarchar(150) NOT NULL,
    ChucDanh                       nvarchar(100) NULL,
    LoaiNhanVien                   tinyint NOT NULL,
    SoChungChiHanhNghe             varchar(50) NULL,
    IdKhoaPhong                    int NULL,
    ChuKySo                        nvarchar(500) NULL,
    MaHIS                          varchar(50) NULL,
    TrangThai                      tinyint NOT NULL CONSTRAINT DF_DM_NHAN_VIEN_TrangThai DEFAULT (1),
    NgayTao                        datetime2(0) NOT NULL CONSTRAINT DF_DM_NHAN_VIEN_NgayTao DEFAULT (SYSDATETIME()),
    NguoiTao                       int NULL,
    NgaySua                        datetime2(0) NULL,
    NguoiSua                       int NULL,
    CONSTRAINT PK_DM_NHAN_VIEN PRIMARY KEY (IdNhanVien)
);
GO

-- A. Danh mục và tổ chức: Danh mục loại thiết bị/nguồn ảnh theo mã DICOM, gồm cả nguồn không phải DICOM.
CREATE TABLE dbo.DM_MODALITY
(
    MaModality                     varchar(16) NOT NULL,
    TenModality                    nvarchar(100) NOT NULL,
    NguonAnh                       tinyint NOT NULL,
    Stt                            int NOT NULL CONSTRAINT DF_DM_MODALITY_Stt DEFAULT (0),
    TrangThai                      tinyint NOT NULL CONSTRAINT DF_DM_MODALITY_TrangThai DEFAULT (1),
    CONSTRAINT PK_DM_MODALITY PRIMARY KEY (MaModality)
);
GO

-- A. Danh mục và tổ chức: Loại/nhóm dịch vụ CĐHA (X-quang, CT, MRI, siêu âm, nội soi, điện tim...).
CREATE TABLE dbo.DM_NHOM_DICH_VU
(
    IdNhomDichVu                   int IDENTITY(1,1) NOT NULL,
    MaNhom                         varchar(20) NOT NULL,
    TenNhom                        nvarchar(200) NOT NULL,
    TenNhomEn                      nvarchar(200) NULL,
    MaModalityMacDinh              varchar(16) NULL,
    Stt                            int NOT NULL CONSTRAINT DF_DM_NHOM_DICH_VU_Stt DEFAULT (0),
    TrangThai                      tinyint NOT NULL CONSTRAINT DF_DM_NHOM_DICH_VU_TrangThai DEFAULT (1),
    NgayTao                        datetime2(0) NOT NULL CONSTRAINT DF_DM_NHOM_DICH_VU_NgayTao DEFAULT (SYSDATETIME()),
    NguoiTao                       int NULL,
    NgaySua                        datetime2(0) NULL,
    NguoiSua                       int NULL,
    CONSTRAINT PK_DM_NHOM_DICH_VU PRIMARY KEY (IdNhomDichVu)
);
GO

-- A. Danh mục và tổ chức: Dịch vụ CĐHA có thể chỉ định (ví dụ X-quang ngực thẳng).
CREATE TABLE dbo.DM_DICH_VU
(
    IdDichVu                       int IDENTITY(1,1) NOT NULL,
    MaDichVu                       varchar(30) NOT NULL,
    TenDichVu                      nvarchar(500) NOT NULL,
    TenDichVuEn                    nvarchar(500) NULL,
    IdNhomDichVu                   int NOT NULL,
    MaModality                     varchar(16) NULL,
    BodyPart                       varchar(30) NULL,
    ThoiGianDuKienPhut             smallint NULL,
    SoAnhToiThieu                  smallint NULL,
    DonGia                         decimal(18,2) NULL,
    MaDichVuHIS                    varchar(50) NULL,
    Stt                            int NOT NULL CONSTRAINT DF_DM_DICH_VU_Stt DEFAULT (0),
    TrangThai                      tinyint NOT NULL CONSTRAINT DF_DM_DICH_VU_TrangThai DEFAULT (1),
    NgayTao                        datetime2(0) NOT NULL CONSTRAINT DF_DM_DICH_VU_NgayTao DEFAULT (SYSDATETIME()),
    NguoiTao                       int NULL,
    NgaySua                        datetime2(0) NULL,
    NguoiSua                       int NULL,
    CONSTRAINT PK_DM_DICH_VU PRIMARY KEY (IdDichVu)
);
GO

-- A. Danh mục và tổ chức: Thiết bị chụp/thu nhận hình ảnh. AE Title là khoá để nhận biết ca chụp thuộc thiết bị nào.
CREATE TABLE dbo.DM_THIET_BI
(
    IdThietBi                      int IDENTITY(1,1) NOT NULL,
    IdCoSo                         int NOT NULL,
    MaThietBi                      nvarchar(50) NOT NULL,
    TenThietBi                     nvarchar(200) NOT NULL,
    AETitle                        varchar(16) NULL,
    MaModality                     varchar(16) NOT NULL,
    StationName                    varchar(16) NULL,
    Manufacturer                   nvarchar(64) NULL,
    ManufacturerModelName          nvarchar(64) NULL,
    DeviceSerialNumber             nvarchar(64) NULL,
    IPAddress                      varchar(45) NULL,
    Port                           int NULL,
    IdKhoaPhong                    int NULL,
    CoWorklist                     bit NOT NULL CONSTRAINT DF_DM_THIET_BI_CoWorklist DEFAULT (0),
    CoMpps                         bit NOT NULL CONSTRAINT DF_DM_THIET_BI_CoMpps DEFAULT (0),
    ChoPhepGuiAnh                  bit NOT NULL CONSTRAINT DF_DM_THIET_BI_ChoPhepGuiAnh DEFAULT (1),
    IdKhoMacDinh                   int NULL,
    NgayLapDat                     date NULL,
    TrangThai                      tinyint NOT NULL CONSTRAINT DF_DM_THIET_BI_TrangThai DEFAULT (1),
    GhiChu                         nvarchar(500) NULL,
    NgayTao                        datetime2(0) NOT NULL CONSTRAINT DF_DM_THIET_BI_NgayTao DEFAULT (SYSDATETIME()),
    NguoiTao                       int NULL,
    NgaySua                        datetime2(0) NULL,
    NguoiSua                       int NULL,
    CONSTRAINT PK_DM_THIET_BI PRIMARY KEY (IdThietBi)
);
GO

-- A. Danh mục và tổ chức: Thiết bị nào thực hiện được dịch vụ nào, kèm bộ phận/tư thế chụp. Thay cho D_MaDieuKhienThietBi.
CREATE TABLE dbo.DM_THIET_BI_DICH_VU
(
    IdThietBiDichVu                int IDENTITY(1,1) NOT NULL,
    IdThietBi                      int NOT NULL,
    IdDichVu                       int NOT NULL,
    BodyPart                       varchar(30) NULL,
    ViewPosition                   varchar(30) NULL,
    UuTien                         tinyint NOT NULL CONSTRAINT DF_DM_THIET_BI_DICH_VU_UuTien DEFAULT (0),
    TrangThai                      tinyint NOT NULL CONSTRAINT DF_DM_THIET_BI_DICH_VU_TrangThai DEFAULT (1),
    CONSTRAINT PK_DM_THIET_BI_DICH_VU PRIMARY KEY (IdThietBiDichVu)
);
GO

-- A. Danh mục và tổ chức: Mẫu in kết quả: tệp Word mẫu dùng khi in kết quả, kèm kích thước các ảnh đặt trên mẫu.
CREATE TABLE dbo.DM_MAU_IN_KET_QUA
(
    IdMauIn                        int IDENTITY(1,1) NOT NULL,
    MaMau                          nvarchar(100) NOT NULL,
    TenMau                         nvarchar(200) NOT NULL,
    Stt                            int NOT NULL CONSTRAINT DF_DM_MAU_IN_KET_QUA_Stt DEFAULT (0),
    MoTaThem                       nvarchar(500) NULL,
    TrangThai                      tinyint NOT NULL CONSTRAINT DF_DM_MAU_IN_KET_QUA_TrangThai DEFAULT (1),
    NgayTao                        datetime2(0) NOT NULL CONSTRAINT DF_DM_MAU_IN_KET_QUA_NgayTao DEFAULT (SYSDATETIME()),
    NguoiTao                       int NULL,
    NgaySua                        datetime2(0) NULL,
    NguoiSua                       int NULL,
    CONSTRAINT PK_DM_MAU_IN_KET_QUA PRIMARY KEY (IdMauIn)
);
GO

-- A. Danh mục và tổ chức: Vùng khảo sát: mẫu nội dung mô tả, kết luận, đề nghị có sẵn để bác sĩ chọn rồi sửa lại khi nhập kết quả.
CREATE TABLE dbo.DM_VUNG_KHAO_SAT
(
    IdVung                         int IDENTITY(1,1) NOT NULL,
    MaVung                         varchar(30) NOT NULL,
    TenVung                        nvarchar(200) NOT NULL,
    IdNhomDichVu                   int NULL,
    KichThuocAnh                   nvarchar(200) NULL,
    KyThuat                        nvarchar(2000) NULL,
    MoTa                           nvarchar(max) NULL,
    KetLuan                        nvarchar(2000) NULL,
    DeNghi                         nvarchar(1000) NULL,
    ChoPhepNhapLienTuc             bit NOT NULL CONSTRAINT DF_DM_VUNG_KHAO_SAT_ChoPhepNhapLienTuc DEFAULT (0),
    HienKetLuanDeNghi              bit NOT NULL CONSTRAINT DF_DM_VUNG_KHAO_SAT_HienKetLuanDeNghi DEFAULT (1),
    Stt                            int NOT NULL CONSTRAINT DF_DM_VUNG_KHAO_SAT_Stt DEFAULT (0),
    TrangThai                      tinyint NOT NULL CONSTRAINT DF_DM_VUNG_KHAO_SAT_TrangThai DEFAULT (1),
    NgayTao                        datetime2(0) NOT NULL CONSTRAINT DF_DM_VUNG_KHAO_SAT_NgayTao DEFAULT (SYSDATETIME()),
    NguoiTao                       int NULL,
    NgaySua                        datetime2(0) NULL,
    NguoiSua                       int NULL,
    CONSTRAINT PK_DM_VUNG_KHAO_SAT PRIMARY KEY (IdVung)
);
GO

-- A. Danh mục và tổ chức: Gắn vùng khảo sát với các mẫu in kết quả được phép dùng.
CREATE TABLE dbo.DM_VUNG_KHAO_SAT_MAU_IN
(
    IdVung                         int NOT NULL,
    IdMauIn                        int NOT NULL,
    MacDinh                        bit NOT NULL CONSTRAINT DF_DM_VUNG_KHAO_SAT_MAU_IN_MacDinh DEFAULT (0),
    CONSTRAINT PK_DM_VUNG_KHAO_SAT_MAU_IN PRIMARY KEY (IdVung, IdMauIn)
);
GO

-- A. Danh mục và tổ chức: Kho lưu trữ vật lý. Tách đường dẫn khỏi dữ liệu ảnh để di chuyển, nhân bản, chuyển kho lạnh.
CREATE TABLE dbo.KHO_LUU_TRU
(
    IdKho                          int IDENTITY(1,1) NOT NULL,
    MaKho                          varchar(30) NOT NULL,
    TenKho                         nvarchar(200) NOT NULL,
    IdCoSo                         int NULL,
    LoaiKho                        tinyint NOT NULL,
    DuongDanGoc                    nvarchar(500) NOT NULL,
    Tang                           tinyint NOT NULL CONSTRAINT DF_KHO_LUU_TRU_Tang DEFAULT (1),
    NhomFileApi                    varchar(30) NULL,
    DungLuongToiDaGB               int NULL,
    LaKhoMacDinh                   bit NOT NULL CONSTRAINT DF_KHO_LUU_TRU_LaKhoMacDinh DEFAULT (0),
    ChiDoc                         bit NOT NULL CONSTRAINT DF_KHO_LUU_TRU_ChiDoc DEFAULT (0),
    TrangThai                      tinyint NOT NULL CONSTRAINT DF_KHO_LUU_TRU_TrangThai DEFAULT (1),
    NgayTao                        datetime2(0) NOT NULL CONSTRAINT DF_KHO_LUU_TRU_NgayTao DEFAULT (SYSDATETIME()),
    NguoiTao                       int NULL,
    NgaySua                        datetime2(0) NULL,
    NguoiSua                       int NULL,
    CONSTRAINT PK_KHO_LUU_TRU PRIMARY KEY (IdKho)
);
GO

-- B. Bệnh nhân và chỉ định: Bệnh nhân (DICOM Patient). Một người một dòng, định danh bằng mã bệnh nhân.
CREATE TABLE dbo.BENH_NHAN
(
    IdBenhNhan                     bigint IDENTITY(1,1) NOT NULL,
    PatientId                      varchar(64) NOT NULL,
    IssuerOfPatientId              varchar(64) NULL,
    HoTen                          nvarchar(255) NOT NULL,
    HoTenKhongDau                  varchar(255) NULL,
    GioiTinh                       char(1) NOT NULL CONSTRAINT DF_BENH_NHAN_GioiTinh DEFAULT ('O'),
    NgaySinh                       date NULL,
    NamSinh                        smallint NULL,
    SoDienThoai                    varchar(20) NULL,
    DiaChi                         nvarchar(500) NULL,
    SoCCCD                         varchar(20) NULL,
    SoBHYT                         varchar(30) NULL,
    IdBenhNhanHIS                  bigint NULL,
    GopVaoIdBenhNhan               bigint NULL,
    NgayTao                        datetime2(0) NOT NULL CONSTRAINT DF_BENH_NHAN_NgayTao DEFAULT (SYSDATETIME()),
    NguoiTao                       int NULL,
    NgaySua                        datetime2(0) NULL,
    NguoiSua                       int NULL,
    DaXoa                          bit NOT NULL CONSTRAINT DF_BENH_NHAN_DaXoa DEFAULT (0),
    NgayXoa                        datetime2(0) NULL,
    NguoiXoa                       int NULL,
    CONSTRAINT PK_BENH_NHAN PRIMARY KEY (IdBenhNhan)
);
GO

-- B. Bệnh nhân và chỉ định: Các mã khác của cùng một bệnh nhân (Other Patient IDs, mã ở LIS, HIS cũ, cơ sở khác).
CREATE TABLE dbo.BENH_NHAN_MA_LIEN_KET
(
    IdMa                           bigint IDENTITY(1,1) NOT NULL,
    IdBenhNhan                     bigint NOT NULL,
    HeThong                        varchar(30) NOT NULL,
    MaBenhNhan                     varchar(64) NOT NULL,
    NgayTao                        datetime2(0) NOT NULL CONSTRAINT DF_BENH_NHAN_MA_LIEN_KET_NgayTao DEFAULT (SYSDATETIME()),
    CONSTRAINT PK_BENH_NHAN_MA_LIEN_KET PRIMARY KEY (IdMa)
);
GO

-- B. Bệnh nhân và chỉ định: Đợt khám/điều trị (encounter) từ HIS, nơi gắn các chỉ định chụp.
CREATE TABLE dbo.LUOT_KHAM
(
    IdLuotKham                     bigint IDENTITY(1,1) NOT NULL,
    IdBenhNhan                     bigint NOT NULL,
    MaLuotKham                     varchar(50) NOT NULL,
    LoaiLuotKham                   tinyint NOT NULL,
    DoiTuong                       nvarchar(50) NULL,
    IdKhoaChiDinh                  int NULL,
    PhongBuong                     nvarchar(50) NULL,
    Giuong                         nvarchar(50) NULL,
    ChanDoan                       nvarchar(1000) NULL,
    MaICD                          varchar(20) NULL,
    NgayVao                        datetime2(0) NULL,
    NgayRa                         datetime2(0) NULL,
    NgayTao                        datetime2(0) NOT NULL CONSTRAINT DF_LUOT_KHAM_NgayTao DEFAULT (SYSDATETIME()),
    NguoiTao                       int NULL,
    NgaySua                        datetime2(0) NULL,
    NguoiSua                       int NULL,
    CONSTRAINT PK_LUOT_KHAM PRIMARY KEY (IdLuotKham)
);
GO

-- B. Bệnh nhân và chỉ định: Chỉ định chụp (order/service request). Một chỉ định ứng với một dịch vụ, là gốc của worklist, ca chụp và kết quả.
CREATE TABLE dbo.CHI_DINH
(
    IdChiDinh                      bigint IDENTITY(1,1) NOT NULL,
    AccessionNumber                varchar(16) NOT NULL,
    MaChiDinhHIS                   varchar(50) NULL,
    IdBenhNhan                     bigint NOT NULL,
    IdLuotKham                     bigint NULL,
    IdDichVu                       int NOT NULL,
    IdKhoaChiDinh                  int NULL,
    IdBacSiChiDinh                 int NULL,
    TenBacSiChiDinh                nvarchar(150) NULL,
    IdKhoaThucHien                 int NULL,
    ThoiGianChiDinh                datetime2(0) NOT NULL,
    MucDoUuTien                    tinyint NOT NULL CONSTRAINT DF_CHI_DINH_MucDoUuTien DEFAULT (0),
    LamSang                        nvarchar(1000) NULL,
    GhiChu                         nvarchar(500) NULL,
    TrangThai                      tinyint NOT NULL CONSTRAINT DF_CHI_DINH_TrangThai DEFAULT (1),
    NguonChiDinh                   tinyint NOT NULL CONSTRAINT DF_CHI_DINH_NguonChiDinh DEFAULT (1),
    NgayTao                        datetime2(0) NOT NULL CONSTRAINT DF_CHI_DINH_NgayTao DEFAULT (SYSDATETIME()),
    NguoiTao                       int NULL,
    NgaySua                        datetime2(0) NULL,
    NguoiSua                       int NULL,
    DaXoa                          bit NOT NULL CONSTRAINT DF_CHI_DINH_DaXoa DEFAULT (0),
    NgayXoa                        datetime2(0) NULL,
    NguoiXoa                       int NULL,
    CONSTRAINT PK_CHI_DINH PRIMARY KEY (IdChiDinh)
);
GO

-- C. Worklist và nhận ảnh: Hàng đợi Modality Worklist (Scheduled Procedure Step) để máy chụp truy vấn bằng DICOM C-FIND.
CREATE TABLE dbo.WORKLIST
(
    IdWorklist                     bigint IDENTITY(1,1) NOT NULL,
    IdChiDinh                      bigint NOT NULL,
    AccessionNumber                varchar(16) NOT NULL,
    IdBenhNhan                     bigint NOT NULL,
    StudyInstanceUID               varchar(64) NOT NULL,
    RequestedProcedureId           varchar(16) NULL,
    RequestedProcedureDescription  nvarchar(64) NULL,
    ScheduledProcedureStepId       varchar(16) NOT NULL,
    ScheduledStationAET            varchar(16) NULL,
    IdThietBi                      int NULL,
    MaModality                     varchar(16) NOT NULL,
    ScheduledDateTime              datetime2(0) NOT NULL,
    ScheduledPerformingPhysician   nvarchar(64) NULL,
    ReferringPhysicianName         nvarchar(64) NULL,
    PatientIdentification          nvarchar(255) NULL,
    TrangThaiWL                    tinyint NOT NULL CONSTRAINT DF_WORKLIST_TrangThaiWL DEFAULT (1),
    SoLanTruyVan                   int NOT NULL CONSTRAINT DF_WORKLIST_SoLanTruyVan DEFAULT (0),
    LanTruyVanCuoi                 datetime2(0) NULL,
    NgayTao                        datetime2(0) NOT NULL CONSTRAINT DF_WORKLIST_NgayTao DEFAULT (SYSDATETIME()),
    NguoiTao                       int NULL,
    NgaySua                        datetime2(0) NULL,
    NguoiSua                       int NULL,
    CONSTRAINT PK_WORKLIST PRIMARY KEY (IdWorklist)
);
GO

-- C. Worklist và nhận ảnh: Nhật ký thiết bị truy vấn worklist (C-FIND), dùng chẩn đoán khi máy không thấy danh sách.
CREATE TABLE dbo.WORKLIST_TRUY_VAN_LOG
(
    IdLog                          bigint IDENTITY(1,1) NOT NULL,
    ThoiGian                       datetime2(3) NOT NULL CONSTRAINT DF_WORKLIST_TRUY_VAN_LOG_ThoiGian DEFAULT (SYSDATETIME()),
    CallingAE                      varchar(16) NOT NULL,
    IPNguon                        varchar(45) NULL,
    BoLoc                          nvarchar(1000) NULL,
    SoKetQua                       int NOT NULL,
    ThoiGianXuLyMs                 int NULL,
    KetQua                         tinyint NOT NULL,
    CONSTRAINT PK_WORKLIST_TRUY_VAN_LOG PRIMARY KEY (IdLog)
);
GO

-- D. Ca chụp và ảnh DICOM: Ca chụp (DICOM Study). Tạo khi nhận ảnh đầu tiên hoặc khi tạo worklist; gắn với chỉ định qua Accession Number.
CREATE TABLE dbo.CA_CHUP
(
    IdCaChup                       bigint IDENTITY(1,1) NOT NULL,
    StudyInstanceUID               varchar(64) NOT NULL,
    IdChiDinh                      bigint NULL,
    IdBenhNhan                     bigint NOT NULL,
    AccessionNumber                varchar(16) NULL,
    StudyId                        varchar(16) NULL,
    NgayGioChup                    datetime2(0) NOT NULL,
    StudyDescription               nvarchar(255) NULL,
    ModalitiesInStudy              varchar(64) NULL,
    IdThietBi                      int NULL,
    IdKhoaPhong                    int NULL,
    ReferringPhysician             nvarchar(64) NULL,
    SoSeries                       int NOT NULL CONSTRAINT DF_CA_CHUP_SoSeries DEFAULT (0),
    SoAnh                          int NOT NULL CONSTRAINT DF_CA_CHUP_SoAnh DEFAULT (0),
    DungLuongByte                  bigint NOT NULL CONSTRAINT DF_CA_CHUP_DungLuongByte DEFAULT (0),
    TrangThaiCa                    tinyint NOT NULL CONSTRAINT DF_CA_CHUP_TrangThaiCa DEFAULT (1),
    DaXem                          bit NOT NULL CONSTRAINT DF_CA_CHUP_DaXem DEFAULT (0),
    NgayNhanAnhDau                 datetime2(3) NOT NULL CONSTRAINT DF_CA_CHUP_NgayNhanAnhDau DEFAULT (SYSDATETIME()),
    NgayNhanAnhCuoi                datetime2(3) NOT NULL CONSTRAINT DF_CA_CHUP_NgayNhanAnhCuoi DEFAULT (SYSDATETIME()),
    IdCoSo                         int NOT NULL,
    GopVaoIdCaChup                 bigint NULL,
    NgayTao                        datetime2(0) NOT NULL CONSTRAINT DF_CA_CHUP_NgayTao DEFAULT (SYSDATETIME()),
    NguoiTao                       int NULL,
    NgaySua                        datetime2(0) NULL,
    NguoiSua                       int NULL,
    DaXoa                          bit NOT NULL CONSTRAINT DF_CA_CHUP_DaXoa DEFAULT (0),
    NgayXoa                        datetime2(0) NULL,
    NguoiXoa                       int NULL,
    CONSTRAINT PK_CA_CHUP PRIMARY KEY (IdCaChup)
);
GO

-- D. Ca chụp và ảnh DICOM: Series (DICOM Series) thuộc ca chụp.
CREATE TABLE dbo.SERIES
(
    IdSeries                       bigint IDENTITY(1,1) NOT NULL,
    IdCaChup                       bigint NOT NULL,
    SeriesInstanceUID              varchar(64) NOT NULL,
    SeriesNumber                   int NULL,
    MaModality                     varchar(16) NOT NULL,
    SeriesDescription              nvarchar(255) NULL,
    BodyPartExamined               varchar(30) NULL,
    ViewPosition                   varchar(30) NULL,
    Laterality                     char(1) NULL,
    IdThietBi                      int NULL,
    StationName                    varchar(16) NULL,
    PerformingPhysician            nvarchar(64) NULL,
    NgayGioSeries                  datetime2(0) NULL,
    SoAnh                          int NOT NULL CONSTRAINT DF_SERIES_SoAnh DEFAULT (0),
    NgayTao                        datetime2(0) NOT NULL CONSTRAINT DF_SERIES_NgayTao DEFAULT (SYSDATETIME()),
    NguoiTao                       int NULL,
    NgaySua                        datetime2(0) NULL,
    NguoiSua                       int NULL,
    CONSTRAINT PK_SERIES PRIMARY KEY (IdSeries)
);
GO

-- D. Ca chụp và ảnh DICOM: Ảnh/đối tượng DICOM (SOP Instance): một file .dcm. Bảng lớn nhất, nên chia vùng (partition) theo ngày nhận.
CREATE TABLE dbo.ANH_DICOM
(
    IdAnh                          bigint IDENTITY(1,1) NOT NULL,
    IdSeries                       bigint NOT NULL,
    IdCaChup                       bigint NOT NULL,
    SopInstanceUID                 varchar(64) NOT NULL,
    SopClassUID                    varchar(64) NOT NULL,
    TransferSyntaxUID              varchar(64) NOT NULL,
    InstanceNumber                 int NULL,
    SoFrame                        int NOT NULL CONSTRAINT DF_ANH_DICOM_SoFrame DEFAULT (1),
    Hang                           int NULL,
    Cot                            int NULL,
    BitsAllocated                  smallint NULL,
    PhotometricInterpretation      varchar(16) NULL,
    ViTriAnh                       decimal(10,4) NULL,
    NgayGioAnh                     datetime2(0) NULL,
    DungLuongByte                  bigint NOT NULL,
    Checksum                       varchar(64) NULL,
    IdKho                          int NOT NULL,
    DuongDanTuongDoi               nvarchar(500) NOT NULL,
    DuongDanThumbnail              nvarchar(500) NULL,
    TinhTrangLuuTru                tinyint NOT NULL CONSTRAINT DF_ANH_DICOM_TinhTrangLuuTru DEFAULT (1),
    LaAnhChinh                     bit NOT NULL CONSTRAINT DF_ANH_DICOM_LaAnhChinh DEFAULT (0),
    ChonIn                         bit NOT NULL CONSTRAINT DF_ANH_DICOM_ChonIn DEFAULT (0),
    ThuTuIn                        int NULL,
    TrangThaiAnh                   tinyint NOT NULL CONSTRAINT DF_ANH_DICOM_TrangThaiAnh DEFAULT (1),
    NgayNhan                       datetime2(3) NOT NULL CONSTRAINT DF_ANH_DICOM_NgayNhan DEFAULT (SYSDATETIME()),
    IdThietBiGui                   int NULL,
    CONSTRAINT PK_ANH_DICOM PRIMARY KEY (IdAnh)
);
GO

-- D. Ca chụp và ảnh DICOM: Toàn bộ tag DICOM của ảnh dạng JSON (không gồm pixel), để tìm kiếm và hiển thị tag mà không mở file. Tách riêng để bảng ANH_DICOM gọn.
CREATE TABLE dbo.ANH_DICOM_METADATA
(
    IdAnh                          bigint NOT NULL,
    MetadataJson                   nvarchar(max) NOT NULL,
    NgayTao                        datetime2(3) NOT NULL CONSTRAINT DF_ANH_DICOM_METADATA_NgayTao DEFAULT (SYSDATETIME()),
    CONSTRAINT PK_ANH_DICOM_METADATA PRIMARY KEY (IdAnh)
);
GO

-- C. Worklist và nhận ảnh: Modality Performed Procedure Step: máy chụp báo bắt đầu/kết thúc chụp (IHE Scheduled Workflow).
CREATE TABLE dbo.MPPS
(
    IdMpps                         bigint IDENTITY(1,1) NOT NULL,
    MppsSopInstanceUID             varchar(64) NOT NULL,
    IdWorklist                     bigint NULL,
    IdCaChup                       bigint NULL,
    StudyInstanceUID               varchar(64) NULL,
    PerformedStationAET            varchar(16) NULL,
    IdThietBi                      int NULL,
    TrangThaiMpps                  varchar(16) NOT NULL,
    BatDau                         datetime2(0) NULL,
    KetThuc                        datetime2(0) NULL,
    SoAnhBaoCao                    int NULL,
    LieuChieu                      nvarchar(500) NULL,
    NoiDungGoc                     nvarchar(max) NULL,
    NgayTao                        datetime2(0) NOT NULL CONSTRAINT DF_MPPS_NgayTao DEFAULT (SYSDATETIME()),
    NguoiTao                       int NULL,
    NgaySua                        datetime2(0) NULL,
    NguoiSua                       int NULL,
    CONSTRAINT PK_MPPS PRIMARY KEY (IdMpps)
);
GO

-- C. Worklist và nhận ảnh: Nhật ký nhận ảnh C-STORE. Bảng ghi rất nhiều dòng: chia vùng theo tháng và xoá/lưu trữ sau thời gian quy định.
CREATE TABLE dbo.NHAN_ANH_LOG
(
    IdLog                          bigint IDENTITY(1,1) NOT NULL,
    ThoiGian                       datetime2(3) NOT NULL CONSTRAINT DF_NHAN_ANH_LOG_ThoiGian DEFAULT (SYSDATETIME()),
    CallingAE                      varchar(16) NOT NULL,
    CalledAE                       varchar(16) NULL,
    IPNguon                        varchar(45) NULL,
    SopInstanceUID                 varchar(64) NULL,
    KetQua                         tinyint NOT NULL,
    MaLoi                          varchar(50) NULL,
    ThongBaoLoi                    nvarchar(500) NULL,
    KichThuocByte                  bigint NULL,
    ThoiGianXuLyMs                 int NULL,
    CONSTRAINT PK_NHAN_ANH_LOG PRIMARY KEY (IdLog)
);
GO

-- C. Worklist và nhận ảnh: Hàng đợi công việc nền sau khi nhận ảnh (đánh chỉ mục, tạo thumbnail, chuyển tiếp, nén, chuyển kho). Cho phép nhận ảnh nhanh mà xử lý sau.
CREATE TABLE dbo.HANG_DOI_XU_LY
(
    IdCongViec                     bigint IDENTITY(1,1) NOT NULL,
    LoaiCongViec                   varchar(30) NOT NULL,
    LoaiThamChieu                  varchar(20) NOT NULL,
    IdThamChieu                    bigint NOT NULL,
    UuTien                         tinyint NOT NULL CONSTRAINT DF_HANG_DOI_XU_LY_UuTien DEFAULT (5),
    TrangThai                      tinyint NOT NULL CONSTRAINT DF_HANG_DOI_XU_LY_TrangThai DEFAULT (0),
    SoLanThu                       tinyint NOT NULL CONSTRAINT DF_HANG_DOI_XU_LY_SoLanThu DEFAULT (0),
    ChayLuc                        datetime2(3) NOT NULL CONSTRAINT DF_HANG_DOI_XU_LY_ChayLuc DEFAULT (SYSDATETIME()),
    BatDauLuc                      datetime2(3) NULL,
    KetThucLuc                     datetime2(3) NULL,
    ThongBaoLoi                    nvarchar(500) NULL,
    TenMayXuLy                     varchar(50) NULL,
    NgayTao                        datetime2(3) NOT NULL CONSTRAINT DF_HANG_DOI_XU_LY_NgayTao DEFAULT (SYSDATETIME()),
    CONSTRAINT PK_HANG_DOI_XU_LY PRIMARY KEY (IdCongViec)
);
GO

-- C. Worklist và nhận ảnh: Điểm đến để PACS tự chuyển tiếp ảnh (sang PACS khác, VNA, trạm đọc ngoài) và quy tắc chuyển.
CREATE TABLE dbo.DICOM_CHUYEN_TIEP
(
    IdDichDen                      int IDENTITY(1,1) NOT NULL,
    TenDichDen                     nvarchar(200) NOT NULL,
    AETitle                        varchar(16) NOT NULL,
    IPAddress                      varchar(45) NOT NULL,
    Port                           int NOT NULL,
    QuyTac                         nvarchar(1000) NULL,
    TuDongChuyen                   bit NOT NULL CONSTRAINT DF_DICOM_CHUYEN_TIEP_TuDongChuyen DEFAULT (0),
    TrangThai                      tinyint NOT NULL CONSTRAINT DF_DICOM_CHUYEN_TIEP_TrangThai DEFAULT (1),
    NgayTao                        datetime2(0) NOT NULL CONSTRAINT DF_DICOM_CHUYEN_TIEP_NgayTao DEFAULT (SYSDATETIME()),
    NguoiTao                       int NULL,
    NgaySua                        datetime2(0) NULL,
    NguoiSua                       int NULL,
    CONSTRAINT PK_DICOM_CHUYEN_TIEP PRIMARY KEY (IdDichDen)
);
GO

-- E. Ảnh không phải DICOM và tài liệu: Ảnh, video, dạng sóng, tệp thu nhận từ thiết bị không phải DICOM (siêu âm, nội soi, điện tim, điện não...).
CREATE TABLE dbo.MEDIA
(
    IdMedia                        bigint IDENTITY(1,1) NOT NULL,
    IdCaChup                       bigint NULL,
    IdChiDinh                      bigint NULL,
    IdBenhNhan                     bigint NOT NULL,
    LoaiMedia                      tinyint NOT NULL,
    NguonThuNhan                   tinyint NOT NULL,
    MaModality                     varchar(16) NULL,
    IdThietBi                      int NULL,
    TenTep                         nvarchar(255) NOT NULL,
    MimeType                       varchar(100) NOT NULL,
    DungLuongByte                  bigint NOT NULL,
    Checksum                       varchar(64) NULL,
    IdKho                          int NOT NULL,
    DuongDanTuongDoi               nvarchar(500) NOT NULL,
    DuongDanThumbnail              nvarchar(500) NULL,
    RongPx                         int NULL,
    CaoPx                          int NULL,
    ThoiLuongGiay                  decimal(9,2) NULL,
    ThoiDiemThuNhan                datetime2(0) NOT NULL,
    IdMediaGoc                     bigint NULL,
    VungCat                        nvarchar(200) NULL,
    ChonIn                         bit NOT NULL CONSTRAINT DF_MEDIA_ChonIn DEFAULT (0),
    ThuTuIn                        int NULL,
    MoTa                           nvarchar(500) NULL,
    SopInstanceUID                 varchar(64) NULL,
    TrangThai                      tinyint NOT NULL CONSTRAINT DF_MEDIA_TrangThai DEFAULT (1),
    NgayTao                        datetime2(0) NOT NULL CONSTRAINT DF_MEDIA_NgayTao DEFAULT (SYSDATETIME()),
    NguoiTao                       int NULL,
    NgaySua                        datetime2(0) NULL,
    NguoiSua                       int NULL,
    CONSTRAINT PK_MEDIA PRIMARY KEY (IdMedia)
);
GO

-- E. Ảnh không phải DICOM và tài liệu: Loại tài liệu đính kèm (giấy chuyển viện, phiếu đồng ý, kết quả xét nghiệm, hồ sơ cũ...).
CREATE TABLE dbo.DM_LOAI_TAI_LIEU
(
    IdLoaiTaiLieu                  int IDENTITY(1,1) NOT NULL,
    MaLoai                         varchar(30) NOT NULL,
    TenLoai                        nvarchar(200) NOT NULL,
    ThoiHanLuuNam                  smallint NULL,
    TrangThai                      tinyint NOT NULL CONSTRAINT DF_DM_LOAI_TAI_LIEU_TrangThai DEFAULT (1),
    CONSTRAINT PK_DM_LOAI_TAI_LIEU PRIMARY KEY (IdLoaiTaiLieu)
);
GO

-- E. Ảnh không phải DICOM và tài liệu: Tài liệu đính kèm theo bệnh nhân, lượt khám, chỉ định hoặc ca chụp (VNA).
CREATE TABLE dbo.TAI_LIEU_DINH_KEM
(
    IdTaiLieu                      bigint IDENTITY(1,1) NOT NULL,
    IdLoaiTaiLieu                  int NOT NULL,
    IdBenhNhan                     bigint NOT NULL,
    IdLuotKham                     bigint NULL,
    IdChiDinh                      bigint NULL,
    IdCaChup                       bigint NULL,
    TenTep                         nvarchar(255) NOT NULL,
    MimeType                       varchar(100) NOT NULL,
    DungLuongByte                  bigint NOT NULL,
    Checksum                       varchar(64) NULL,
    IdKho                          int NOT NULL,
    DuongDanTuongDoi               nvarchar(500) NOT NULL,
    TieuDe                         nvarchar(255) NULL,
    GhiChu                         nvarchar(500) NULL,
    NgayTaiLieu                    date NULL,
    HetHanLuuLuc                   date NULL,
    IdCoSo                         int NOT NULL,
    NgayTao                        datetime2(0) NOT NULL CONSTRAINT DF_TAI_LIEU_DINH_KEM_NgayTao DEFAULT (SYSDATETIME()),
    NguoiTao                       int NULL,
    NgaySua                        datetime2(0) NULL,
    NguoiSua                       int NULL,
    DaXoa                          bit NOT NULL CONSTRAINT DF_TAI_LIEU_DINH_KEM_DaXoa DEFAULT (0),
    NgayXoa                        datetime2(0) NULL,
    NguoiXoa                       int NULL,
    CONSTRAINT PK_TAI_LIEU_DINH_KEM PRIMARY KEY (IdTaiLieu)
);
GO

-- F. Kết quả chẩn đoán: Kết quả chẩn đoán hình ảnh của một ca chụp. Có nhiều phiên bản (sửa sau duyệt, bổ sung); chỉ một phiên bản hiện hành.
CREATE TABLE dbo.KET_QUA
(
    IdKetQua                       bigint IDENTITY(1,1) NOT NULL,
    IdCaChup                       bigint NOT NULL,
    IdChiDinh                      bigint NULL,
    SoPhienBan                     smallint NOT NULL CONSTRAINT DF_KET_QUA_SoPhienBan DEFAULT (1),
    LaHienHanh                     bit NOT NULL CONSTRAINT DF_KET_QUA_LaHienHanh DEFAULT (1),
    IdVungKhaoSat                  int NULL,
    KyThuat                        nvarchar(2000) NULL,
    MoTa                           nvarchar(max) NULL,
    KetLuan                        nvarchar(2000) NULL,
    DeNghi                         nvarchar(1000) NULL,
    IdThietBi                      int NULL,
    ThoiGianBatDau                 datetime2(0) NULL,
    ThoiGianKetThuc                datetime2(0) NULL,
    SoPhim                         smallint NULL,
    LoaiPhim                       nvarchar(30) NULL,
    TrangThai                      tinyint NOT NULL CONSTRAINT DF_KET_QUA_TrangThai DEFAULT (1),
    NgayDuyet                      datetime2(0) NULL,
    DaKySo                         bit NOT NULL CONSTRAINT DF_KET_QUA_DaKySo DEFAULT (0),
    IdTaiLieuPdf                   bigint NULL,
    DaIn                           bit NOT NULL CONSTRAINT DF_KET_QUA_DaIn DEFAULT (0),
    GhiChu                         nvarchar(500) NULL,
    NgayTao                        datetime2(0) NOT NULL CONSTRAINT DF_KET_QUA_NgayTao DEFAULT (SYSDATETIME()),
    NguoiTao                       int NULL,
    NgaySua                        datetime2(0) NULL,
    NguoiSua                       int NULL,
    CONSTRAINT PK_KET_QUA PRIMARY KEY (IdKetQua)
);
GO

-- F. Kết quả chẩn đoán: Những người tham gia kết quả theo vai trò: bác sĩ thực hiện, bác sĩ duyệt, kỹ thuật viên chính/phụ, hội chẩn. Một kết quả có nhiều dòng.
CREATE TABLE dbo.KET_QUA_NHAN_SU
(
    IdNhanSu                       bigint IDENTITY(1,1) NOT NULL,
    IdKetQua                       bigint NOT NULL,
    IdNhanVien                     int NOT NULL,
    VaiTro                         tinyint NOT NULL,
    ThuTu                          tinyint NOT NULL CONSTRAINT DF_KET_QUA_NHAN_SU_ThuTu DEFAULT (1),
    ThoiGian                       datetime2(0) NOT NULL CONSTRAINT DF_KET_QUA_NHAN_SU_ThoiGian DEFAULT (SYSDATETIME()),
    GhiChu                         nvarchar(200) NULL,
    CONSTRAINT PK_KET_QUA_NHAN_SU PRIMARY KEY (IdNhanSu)
);
GO

-- F. Kết quả chẩn đoán: Ảnh được chọn in trên phiếu kết quả và thứ tự in; hỗ trợ cả ảnh DICOM và không phải DICOM.
CREATE TABLE dbo.KET_QUA_ANH
(
    IdKetQuaAnh                    bigint IDENTITY(1,1) NOT NULL,
    IdKetQua                       bigint NOT NULL,
    IdAnh                          bigint NULL,
    IdMedia                        bigint NULL,
    ThuTuIn                        int NOT NULL,
    VungCat                        nvarchar(200) NULL,
    ChuThich                       nvarchar(200) NULL,
    CONSTRAINT PK_KET_QUA_ANH PRIMARY KEY (IdKetQuaAnh)
);
GO

-- F. Kết quả chẩn đoán: Chỉ số đo có cấu trúc (số đo thai BPD, HC, AC, FL, EF tim, đường kính khối...), dùng thống kê và vẽ biểu đồ.
CREATE TABLE dbo.KET_QUA_CHI_SO
(
    IdChiSo                        bigint IDENTITY(1,1) NOT NULL,
    IdKetQua                       bigint NOT NULL,
    MaChiSo                        varchar(30) NOT NULL,
    TenChiSo                       nvarchar(100) NOT NULL,
    GiaTri                         decimal(18,4) NULL,
    GiaTriChu                      nvarchar(200) NULL,
    DonVi                          varchar(20) NULL,
    NguonDo                        tinyint NOT NULL CONSTRAINT DF_KET_QUA_CHI_SO_NguonDo DEFAULT (1),
    CONSTRAINT PK_KET_QUA_CHI_SO PRIMARY KEY (IdChiSo)
);
GO

-- F. Kết quả chẩn đoán: Nhật ký thay đổi của kết quả: lưu, duyệt, huỷ duyệt, sửa; kèm bản chụp nội dung trước khi sửa.
CREATE TABLE dbo.KET_QUA_LICH_SU
(
    IdLichSu                       bigint IDENTITY(1,1) NOT NULL,
    IdKetQua                       bigint NOT NULL,
    HanhDong                       varchar(20) NOT NULL,
    TrangThaiCu                    tinyint NULL,
    TrangThaiMoi                   tinyint NULL,
    IdTaiKhoan                     int NULL,
    ThoiGian                       datetime2(3) NOT NULL CONSTRAINT DF_KET_QUA_LICH_SU_ThoiGian DEFAULT (SYSDATETIME()),
    NoiDungTruoc                   nvarchar(max) NULL,
    LyDo                           nvarchar(500) NULL,
    CONSTRAINT PK_KET_QUA_LICH_SU PRIMARY KEY (IdLichSu)
);
GO

-- G. Thống kê: Bảng tổng hợp theo ngày, được tính sẵn bằng công việc đêm, để báo cáo nhanh không phải quét bảng ca chụp lớn.
CREATE TABLE dbo.TK_THONG_KE_NGAY
(
    IdThongKe                      bigint IDENTITY(1,1) NOT NULL,
    Ngay                           date NOT NULL,
    IdCoSo                         int NOT NULL,
    IdKhoaPhong                    int NULL,
    IdThietBi                      int NULL,
    IdDichVu                       int NULL,
    IdNhomDichVu                   int NULL,
    IdNhanVien                     int NULL,
    VaiTro                         tinyint NULL,
    SoCa                           int NOT NULL CONSTRAINT DF_TK_THONG_KE_NGAY_SoCa DEFAULT (0),
    SoAnh                          int NOT NULL CONSTRAINT DF_TK_THONG_KE_NGAY_SoAnh DEFAULT (0),
    DungLuongByte                  bigint NOT NULL CONSTRAINT DF_TK_THONG_KE_NGAY_DungLuongByte DEFAULT (0),
    SoKetQuaDaDuyet                int NOT NULL CONSTRAINT DF_TK_THONG_KE_NGAY_SoKetQuaDaDuyet DEFAULT (0),
    ThoiGianTraKQTrungBinhPhut     decimal(9,2) NULL,
    TinhLuc                        datetime2(0) NOT NULL CONSTRAINT DF_TK_THONG_KE_NGAY_TinhLuc DEFAULT (SYSDATETIME()),
    CONSTRAINT PK_TK_THONG_KE_NGAY PRIMARY KEY (IdThongKe)
);
GO

-- H. Hệ thống: Tài khoản đăng nhập.
CREATE TABLE dbo.HT_NGUOI_DUNG
(
    IdTaiKhoan                     int IDENTITY(1,1) NOT NULL,
    TenDangNhap                    varchar(50) NOT NULL,
    MatKhauHash                    varchar(200) NOT NULL,
    IdNhanVien                     int NULL,
    IdCoSo                         int NOT NULL,
    LanDangNhapCuoi                datetime2(0) NULL,
    SoLanSaiMatKhau                tinyint NOT NULL CONSTRAINT DF_HT_NGUOI_DUNG_SoLanSaiMatKhau DEFAULT (0),
    KhoaDen                        datetime2(0) NULL,
    TrangThai                      tinyint NOT NULL CONSTRAINT DF_HT_NGUOI_DUNG_TrangThai DEFAULT (1),
    NgayTao                        datetime2(0) NOT NULL CONSTRAINT DF_HT_NGUOI_DUNG_NgayTao DEFAULT (SYSDATETIME()),
    NguoiTao                       int NULL,
    NgaySua                        datetime2(0) NULL,
    NguoiSua                       int NULL,
    CONSTRAINT PK_HT_NGUOI_DUNG PRIMARY KEY (IdTaiKhoan)
);
GO

-- H. Hệ thống: Vai trò phân quyền (bác sĩ đọc, kỹ thuật viên, quản trị...).
CREATE TABLE dbo.HT_VAI_TRO
(
    IdVaiTro                       int IDENTITY(1,1) NOT NULL,
    MaVaiTro                       varchar(30) NOT NULL,
    TenVaiTro                      nvarchar(100) NOT NULL,
    TrangThai                      tinyint NOT NULL CONSTRAINT DF_HT_VAI_TRO_TrangThai DEFAULT (1),
    CONSTRAINT PK_HT_VAI_TRO PRIMARY KEY (IdVaiTro)
);
GO

-- H. Hệ thống: Gán vai trò cho tài khoản.
CREATE TABLE dbo.HT_NGUOI_DUNG_VAI_TRO
(
    IdTaiKhoan                     int NOT NULL,
    IdVaiTro                       int NOT NULL,
    CONSTRAINT PK_HT_NGUOI_DUNG_VAI_TRO PRIMARY KEY (IdTaiKhoan, IdVaiTro)
);
GO

-- H. Hệ thống: Quyền của vai trò (mã quyền dạng chuỗi, ví dụ KETQUA.DUYET, CACA.XEM).
CREATE TABLE dbo.HT_VAI_TRO_QUYEN
(
    IdVaiTro                       int NOT NULL,
    MaQuyen                        varchar(50) NOT NULL,
    CONSTRAINT PK_HT_VAI_TRO_QUYEN PRIMARY KEY (IdVaiTro, MaQuyen)
);
GO

-- H. Hệ thống: Nhật ký truy cập dữ liệu bệnh nhân (ai xem, in, xuất, sửa), theo tinh thần IHE ATNA. Chia vùng theo tháng.
CREATE TABLE dbo.HT_NHAT_KY_TRUY_CAP
(
    IdNhatKy                       bigint IDENTITY(1,1) NOT NULL,
    ThoiGian                       datetime2(3) NOT NULL CONSTRAINT DF_HT_NHAT_KY_TRUY_CAP_ThoiGian DEFAULT (SYSDATETIME()),
    IdTaiKhoan                     int NULL,
    HanhDong                       varchar(30) NOT NULL,
    LoaiDoiTuong                   varchar(20) NULL,
    IdDoiTuong                     bigint NULL,
    IPClient                       varchar(45) NULL,
    UserAgent                      nvarchar(300) NULL,
    ChiTiet                        nvarchar(1000) NULL,
    CONSTRAINT PK_HT_NHAT_KY_TRUY_CAP PRIMARY KEY (IdNhatKy)
);
GO

-- H. Hệ thống: Tham số cấu hình hệ thống dạng khoá - giá trị.
CREATE TABLE dbo.HT_THAM_SO
(
    MaThamSo                       varchar(100) NOT NULL,
    GiaTri                         nvarchar(max) NULL,
    MoTa                           nvarchar(500) NULL,
    NgaySua                        datetime2(0) NULL,
    CONSTRAINT PK_HT_THAM_SO PRIMARY KEY (MaThamSo)
);
GO

-- H. Hệ thống: Nhật ký trao đổi với HIS, LIS, VNIO, HL7: gửi/nhận chỉ định, đẩy kết quả. Dùng đối soát và gửi lại khi lỗi.
CREATE TABLE dbo.TICH_HOP_NHAT_KY
(
    IdNhatKy                       bigint IDENTITY(1,1) NOT NULL,
    ThoiGian                       datetime2(3) NOT NULL CONSTRAINT DF_TICH_HOP_NHAT_KY_ThoiGian DEFAULT (SYSDATETIME()),
    HeThong                        varchar(30) NOT NULL,
    HuongGui                       tinyint NOT NULL,
    LoaiThongDiep                  varchar(50) NOT NULL,
    MaThamChieu                    varchar(64) NULL,
    TrangThai                      tinyint NOT NULL,
    SoLanThu                       tinyint NOT NULL CONSTRAINT DF_TICH_HOP_NHAT_KY_SoLanThu DEFAULT (0),
    NoiDung                        nvarchar(max) NULL,
    KetQuaPhanHoi                  nvarchar(1000) NULL,
    CONSTRAINT PK_TICH_HOP_NHAT_KY PRIMARY KEY (IdNhatKy)
);
GO

-- ===== Khoá ngoại =====
ALTER TABLE dbo.DM_KHOA_PHONG ADD CONSTRAINT FK_DM_KHOA_PHONG_IdCoSo FOREIGN KEY (IdCoSo) REFERENCES dbo.DM_CO_SO (IdCoSo);
ALTER TABLE dbo.DM_KHOA_PHONG ADD CONSTRAINT FK_DM_KHOA_PHONG_IdCha FOREIGN KEY (IdCha) REFERENCES dbo.DM_KHOA_PHONG (IdKhoaPhong);
ALTER TABLE dbo.DM_NHAN_VIEN ADD CONSTRAINT FK_DM_NHAN_VIEN_IdKhoaPhong FOREIGN KEY (IdKhoaPhong) REFERENCES dbo.DM_KHOA_PHONG (IdKhoaPhong);
ALTER TABLE dbo.DM_NHOM_DICH_VU ADD CONSTRAINT FK_DM_NHOM_DICH_VU_MaModalityMacDinh FOREIGN KEY (MaModalityMacDinh) REFERENCES dbo.DM_MODALITY (MaModality);
ALTER TABLE dbo.DM_DICH_VU ADD CONSTRAINT FK_DM_DICH_VU_IdNhomDichVu FOREIGN KEY (IdNhomDichVu) REFERENCES dbo.DM_NHOM_DICH_VU (IdNhomDichVu);
ALTER TABLE dbo.DM_DICH_VU ADD CONSTRAINT FK_DM_DICH_VU_MaModality FOREIGN KEY (MaModality) REFERENCES dbo.DM_MODALITY (MaModality);
ALTER TABLE dbo.DM_THIET_BI ADD CONSTRAINT FK_DM_THIET_BI_IdCoSo FOREIGN KEY (IdCoSo) REFERENCES dbo.DM_CO_SO (IdCoSo);
ALTER TABLE dbo.DM_THIET_BI ADD CONSTRAINT FK_DM_THIET_BI_MaModality FOREIGN KEY (MaModality) REFERENCES dbo.DM_MODALITY (MaModality);
ALTER TABLE dbo.DM_THIET_BI ADD CONSTRAINT FK_DM_THIET_BI_IdKhoaPhong FOREIGN KEY (IdKhoaPhong) REFERENCES dbo.DM_KHOA_PHONG (IdKhoaPhong);
ALTER TABLE dbo.DM_THIET_BI ADD CONSTRAINT FK_DM_THIET_BI_IdKhoMacDinh FOREIGN KEY (IdKhoMacDinh) REFERENCES dbo.KHO_LUU_TRU (IdKho);
ALTER TABLE dbo.DM_THIET_BI_DICH_VU ADD CONSTRAINT FK_DM_THIET_BI_DICH_VU_IdThietBi FOREIGN KEY (IdThietBi) REFERENCES dbo.DM_THIET_BI (IdThietBi);
ALTER TABLE dbo.DM_THIET_BI_DICH_VU ADD CONSTRAINT FK_DM_THIET_BI_DICH_VU_IdDichVu FOREIGN KEY (IdDichVu) REFERENCES dbo.DM_DICH_VU (IdDichVu);
ALTER TABLE dbo.DM_VUNG_KHAO_SAT ADD CONSTRAINT FK_DM_VUNG_KHAO_SAT_IdNhomDichVu FOREIGN KEY (IdNhomDichVu) REFERENCES dbo.DM_NHOM_DICH_VU (IdNhomDichVu);
ALTER TABLE dbo.DM_VUNG_KHAO_SAT_MAU_IN ADD CONSTRAINT FK_DM_VUNG_KHAO_SAT_MAU_IN_IdVung FOREIGN KEY (IdVung) REFERENCES dbo.DM_VUNG_KHAO_SAT (IdVung);
ALTER TABLE dbo.DM_VUNG_KHAO_SAT_MAU_IN ADD CONSTRAINT FK_DM_VUNG_KHAO_SAT_MAU_IN_IdMauIn FOREIGN KEY (IdMauIn) REFERENCES dbo.DM_MAU_IN_KET_QUA (IdMauIn);
ALTER TABLE dbo.KHO_LUU_TRU ADD CONSTRAINT FK_KHO_LUU_TRU_IdCoSo FOREIGN KEY (IdCoSo) REFERENCES dbo.DM_CO_SO (IdCoSo);
ALTER TABLE dbo.BENH_NHAN ADD CONSTRAINT FK_BENH_NHAN_GopVaoIdBenhNhan FOREIGN KEY (GopVaoIdBenhNhan) REFERENCES dbo.BENH_NHAN (IdBenhNhan);
ALTER TABLE dbo.BENH_NHAN_MA_LIEN_KET ADD CONSTRAINT FK_BENH_NHAN_MA_LIEN_KET_IdBenhNhan FOREIGN KEY (IdBenhNhan) REFERENCES dbo.BENH_NHAN (IdBenhNhan);
ALTER TABLE dbo.LUOT_KHAM ADD CONSTRAINT FK_LUOT_KHAM_IdBenhNhan FOREIGN KEY (IdBenhNhan) REFERENCES dbo.BENH_NHAN (IdBenhNhan);
ALTER TABLE dbo.LUOT_KHAM ADD CONSTRAINT FK_LUOT_KHAM_IdKhoaChiDinh FOREIGN KEY (IdKhoaChiDinh) REFERENCES dbo.DM_KHOA_PHONG (IdKhoaPhong);
ALTER TABLE dbo.CHI_DINH ADD CONSTRAINT FK_CHI_DINH_IdBenhNhan FOREIGN KEY (IdBenhNhan) REFERENCES dbo.BENH_NHAN (IdBenhNhan);
ALTER TABLE dbo.CHI_DINH ADD CONSTRAINT FK_CHI_DINH_IdLuotKham FOREIGN KEY (IdLuotKham) REFERENCES dbo.LUOT_KHAM (IdLuotKham);
ALTER TABLE dbo.CHI_DINH ADD CONSTRAINT FK_CHI_DINH_IdDichVu FOREIGN KEY (IdDichVu) REFERENCES dbo.DM_DICH_VU (IdDichVu);
ALTER TABLE dbo.CHI_DINH ADD CONSTRAINT FK_CHI_DINH_IdKhoaChiDinh FOREIGN KEY (IdKhoaChiDinh) REFERENCES dbo.DM_KHOA_PHONG (IdKhoaPhong);
ALTER TABLE dbo.CHI_DINH ADD CONSTRAINT FK_CHI_DINH_IdBacSiChiDinh FOREIGN KEY (IdBacSiChiDinh) REFERENCES dbo.DM_NHAN_VIEN (IdNhanVien);
ALTER TABLE dbo.CHI_DINH ADD CONSTRAINT FK_CHI_DINH_IdKhoaThucHien FOREIGN KEY (IdKhoaThucHien) REFERENCES dbo.DM_KHOA_PHONG (IdKhoaPhong);
ALTER TABLE dbo.WORKLIST ADD CONSTRAINT FK_WORKLIST_IdChiDinh FOREIGN KEY (IdChiDinh) REFERENCES dbo.CHI_DINH (IdChiDinh);
ALTER TABLE dbo.WORKLIST ADD CONSTRAINT FK_WORKLIST_IdBenhNhan FOREIGN KEY (IdBenhNhan) REFERENCES dbo.BENH_NHAN (IdBenhNhan);
ALTER TABLE dbo.WORKLIST ADD CONSTRAINT FK_WORKLIST_IdThietBi FOREIGN KEY (IdThietBi) REFERENCES dbo.DM_THIET_BI (IdThietBi);
ALTER TABLE dbo.WORKLIST ADD CONSTRAINT FK_WORKLIST_MaModality FOREIGN KEY (MaModality) REFERENCES dbo.DM_MODALITY (MaModality);
ALTER TABLE dbo.CA_CHUP ADD CONSTRAINT FK_CA_CHUP_IdChiDinh FOREIGN KEY (IdChiDinh) REFERENCES dbo.CHI_DINH (IdChiDinh);
ALTER TABLE dbo.CA_CHUP ADD CONSTRAINT FK_CA_CHUP_IdBenhNhan FOREIGN KEY (IdBenhNhan) REFERENCES dbo.BENH_NHAN (IdBenhNhan);
ALTER TABLE dbo.CA_CHUP ADD CONSTRAINT FK_CA_CHUP_IdThietBi FOREIGN KEY (IdThietBi) REFERENCES dbo.DM_THIET_BI (IdThietBi);
ALTER TABLE dbo.CA_CHUP ADD CONSTRAINT FK_CA_CHUP_IdKhoaPhong FOREIGN KEY (IdKhoaPhong) REFERENCES dbo.DM_KHOA_PHONG (IdKhoaPhong);
ALTER TABLE dbo.CA_CHUP ADD CONSTRAINT FK_CA_CHUP_IdCoSo FOREIGN KEY (IdCoSo) REFERENCES dbo.DM_CO_SO (IdCoSo);
ALTER TABLE dbo.CA_CHUP ADD CONSTRAINT FK_CA_CHUP_GopVaoIdCaChup FOREIGN KEY (GopVaoIdCaChup) REFERENCES dbo.CA_CHUP (IdCaChup);
ALTER TABLE dbo.SERIES ADD CONSTRAINT FK_SERIES_IdCaChup FOREIGN KEY (IdCaChup) REFERENCES dbo.CA_CHUP (IdCaChup);
ALTER TABLE dbo.SERIES ADD CONSTRAINT FK_SERIES_MaModality FOREIGN KEY (MaModality) REFERENCES dbo.DM_MODALITY (MaModality);
ALTER TABLE dbo.SERIES ADD CONSTRAINT FK_SERIES_IdThietBi FOREIGN KEY (IdThietBi) REFERENCES dbo.DM_THIET_BI (IdThietBi);
ALTER TABLE dbo.ANH_DICOM ADD CONSTRAINT FK_ANH_DICOM_IdSeries FOREIGN KEY (IdSeries) REFERENCES dbo.SERIES (IdSeries);
ALTER TABLE dbo.ANH_DICOM ADD CONSTRAINT FK_ANH_DICOM_IdCaChup FOREIGN KEY (IdCaChup) REFERENCES dbo.CA_CHUP (IdCaChup);
ALTER TABLE dbo.ANH_DICOM ADD CONSTRAINT FK_ANH_DICOM_IdKho FOREIGN KEY (IdKho) REFERENCES dbo.KHO_LUU_TRU (IdKho);
ALTER TABLE dbo.ANH_DICOM ADD CONSTRAINT FK_ANH_DICOM_IdThietBiGui FOREIGN KEY (IdThietBiGui) REFERENCES dbo.DM_THIET_BI (IdThietBi);
ALTER TABLE dbo.ANH_DICOM_METADATA ADD CONSTRAINT FK_ANH_DICOM_METADATA_IdAnh FOREIGN KEY (IdAnh) REFERENCES dbo.ANH_DICOM (IdAnh);
ALTER TABLE dbo.MPPS ADD CONSTRAINT FK_MPPS_IdWorklist FOREIGN KEY (IdWorklist) REFERENCES dbo.WORKLIST (IdWorklist);
ALTER TABLE dbo.MPPS ADD CONSTRAINT FK_MPPS_IdCaChup FOREIGN KEY (IdCaChup) REFERENCES dbo.CA_CHUP (IdCaChup);
ALTER TABLE dbo.MPPS ADD CONSTRAINT FK_MPPS_IdThietBi FOREIGN KEY (IdThietBi) REFERENCES dbo.DM_THIET_BI (IdThietBi);
ALTER TABLE dbo.MEDIA ADD CONSTRAINT FK_MEDIA_IdCaChup FOREIGN KEY (IdCaChup) REFERENCES dbo.CA_CHUP (IdCaChup);
ALTER TABLE dbo.MEDIA ADD CONSTRAINT FK_MEDIA_IdChiDinh FOREIGN KEY (IdChiDinh) REFERENCES dbo.CHI_DINH (IdChiDinh);
ALTER TABLE dbo.MEDIA ADD CONSTRAINT FK_MEDIA_IdBenhNhan FOREIGN KEY (IdBenhNhan) REFERENCES dbo.BENH_NHAN (IdBenhNhan);
ALTER TABLE dbo.MEDIA ADD CONSTRAINT FK_MEDIA_MaModality FOREIGN KEY (MaModality) REFERENCES dbo.DM_MODALITY (MaModality);
ALTER TABLE dbo.MEDIA ADD CONSTRAINT FK_MEDIA_IdThietBi FOREIGN KEY (IdThietBi) REFERENCES dbo.DM_THIET_BI (IdThietBi);
ALTER TABLE dbo.MEDIA ADD CONSTRAINT FK_MEDIA_IdKho FOREIGN KEY (IdKho) REFERENCES dbo.KHO_LUU_TRU (IdKho);
ALTER TABLE dbo.MEDIA ADD CONSTRAINT FK_MEDIA_IdMediaGoc FOREIGN KEY (IdMediaGoc) REFERENCES dbo.MEDIA (IdMedia);
ALTER TABLE dbo.TAI_LIEU_DINH_KEM ADD CONSTRAINT FK_TAI_LIEU_DINH_KEM_IdLoaiTaiLieu FOREIGN KEY (IdLoaiTaiLieu) REFERENCES dbo.DM_LOAI_TAI_LIEU (IdLoaiTaiLieu);
ALTER TABLE dbo.TAI_LIEU_DINH_KEM ADD CONSTRAINT FK_TAI_LIEU_DINH_KEM_IdBenhNhan FOREIGN KEY (IdBenhNhan) REFERENCES dbo.BENH_NHAN (IdBenhNhan);
ALTER TABLE dbo.TAI_LIEU_DINH_KEM ADD CONSTRAINT FK_TAI_LIEU_DINH_KEM_IdLuotKham FOREIGN KEY (IdLuotKham) REFERENCES dbo.LUOT_KHAM (IdLuotKham);
ALTER TABLE dbo.TAI_LIEU_DINH_KEM ADD CONSTRAINT FK_TAI_LIEU_DINH_KEM_IdChiDinh FOREIGN KEY (IdChiDinh) REFERENCES dbo.CHI_DINH (IdChiDinh);
ALTER TABLE dbo.TAI_LIEU_DINH_KEM ADD CONSTRAINT FK_TAI_LIEU_DINH_KEM_IdCaChup FOREIGN KEY (IdCaChup) REFERENCES dbo.CA_CHUP (IdCaChup);
ALTER TABLE dbo.TAI_LIEU_DINH_KEM ADD CONSTRAINT FK_TAI_LIEU_DINH_KEM_IdKho FOREIGN KEY (IdKho) REFERENCES dbo.KHO_LUU_TRU (IdKho);
ALTER TABLE dbo.TAI_LIEU_DINH_KEM ADD CONSTRAINT FK_TAI_LIEU_DINH_KEM_IdCoSo FOREIGN KEY (IdCoSo) REFERENCES dbo.DM_CO_SO (IdCoSo);
ALTER TABLE dbo.KET_QUA ADD CONSTRAINT FK_KET_QUA_IdCaChup FOREIGN KEY (IdCaChup) REFERENCES dbo.CA_CHUP (IdCaChup);
ALTER TABLE dbo.KET_QUA ADD CONSTRAINT FK_KET_QUA_IdChiDinh FOREIGN KEY (IdChiDinh) REFERENCES dbo.CHI_DINH (IdChiDinh);
ALTER TABLE dbo.KET_QUA ADD CONSTRAINT FK_KET_QUA_IdVungKhaoSat FOREIGN KEY (IdVungKhaoSat) REFERENCES dbo.DM_VUNG_KHAO_SAT (IdVung);
ALTER TABLE dbo.KET_QUA ADD CONSTRAINT FK_KET_QUA_IdThietBi FOREIGN KEY (IdThietBi) REFERENCES dbo.DM_THIET_BI (IdThietBi);
ALTER TABLE dbo.KET_QUA ADD CONSTRAINT FK_KET_QUA_IdTaiLieuPdf FOREIGN KEY (IdTaiLieuPdf) REFERENCES dbo.TAI_LIEU_DINH_KEM (IdTaiLieu);
ALTER TABLE dbo.KET_QUA_NHAN_SU ADD CONSTRAINT FK_KET_QUA_NHAN_SU_IdKetQua FOREIGN KEY (IdKetQua) REFERENCES dbo.KET_QUA (IdKetQua);
ALTER TABLE dbo.KET_QUA_NHAN_SU ADD CONSTRAINT FK_KET_QUA_NHAN_SU_IdNhanVien FOREIGN KEY (IdNhanVien) REFERENCES dbo.DM_NHAN_VIEN (IdNhanVien);
ALTER TABLE dbo.KET_QUA_ANH ADD CONSTRAINT FK_KET_QUA_ANH_IdKetQua FOREIGN KEY (IdKetQua) REFERENCES dbo.KET_QUA (IdKetQua);
ALTER TABLE dbo.KET_QUA_ANH ADD CONSTRAINT FK_KET_QUA_ANH_IdAnh FOREIGN KEY (IdAnh) REFERENCES dbo.ANH_DICOM (IdAnh);
ALTER TABLE dbo.KET_QUA_ANH ADD CONSTRAINT FK_KET_QUA_ANH_IdMedia FOREIGN KEY (IdMedia) REFERENCES dbo.MEDIA (IdMedia);
ALTER TABLE dbo.KET_QUA_CHI_SO ADD CONSTRAINT FK_KET_QUA_CHI_SO_IdKetQua FOREIGN KEY (IdKetQua) REFERENCES dbo.KET_QUA (IdKetQua);
ALTER TABLE dbo.KET_QUA_LICH_SU ADD CONSTRAINT FK_KET_QUA_LICH_SU_IdKetQua FOREIGN KEY (IdKetQua) REFERENCES dbo.KET_QUA (IdKetQua);
ALTER TABLE dbo.KET_QUA_LICH_SU ADD CONSTRAINT FK_KET_QUA_LICH_SU_IdTaiKhoan FOREIGN KEY (IdTaiKhoan) REFERENCES dbo.HT_NGUOI_DUNG (IdTaiKhoan);
ALTER TABLE dbo.TK_THONG_KE_NGAY ADD CONSTRAINT FK_TK_THONG_KE_NGAY_IdCoSo FOREIGN KEY (IdCoSo) REFERENCES dbo.DM_CO_SO (IdCoSo);
ALTER TABLE dbo.TK_THONG_KE_NGAY ADD CONSTRAINT FK_TK_THONG_KE_NGAY_IdKhoaPhong FOREIGN KEY (IdKhoaPhong) REFERENCES dbo.DM_KHOA_PHONG (IdKhoaPhong);
ALTER TABLE dbo.TK_THONG_KE_NGAY ADD CONSTRAINT FK_TK_THONG_KE_NGAY_IdThietBi FOREIGN KEY (IdThietBi) REFERENCES dbo.DM_THIET_BI (IdThietBi);
ALTER TABLE dbo.TK_THONG_KE_NGAY ADD CONSTRAINT FK_TK_THONG_KE_NGAY_IdDichVu FOREIGN KEY (IdDichVu) REFERENCES dbo.DM_DICH_VU (IdDichVu);
ALTER TABLE dbo.TK_THONG_KE_NGAY ADD CONSTRAINT FK_TK_THONG_KE_NGAY_IdNhomDichVu FOREIGN KEY (IdNhomDichVu) REFERENCES dbo.DM_NHOM_DICH_VU (IdNhomDichVu);
ALTER TABLE dbo.TK_THONG_KE_NGAY ADD CONSTRAINT FK_TK_THONG_KE_NGAY_IdNhanVien FOREIGN KEY (IdNhanVien) REFERENCES dbo.DM_NHAN_VIEN (IdNhanVien);
ALTER TABLE dbo.HT_NGUOI_DUNG ADD CONSTRAINT FK_HT_NGUOI_DUNG_IdNhanVien FOREIGN KEY (IdNhanVien) REFERENCES dbo.DM_NHAN_VIEN (IdNhanVien);
ALTER TABLE dbo.HT_NGUOI_DUNG ADD CONSTRAINT FK_HT_NGUOI_DUNG_IdCoSo FOREIGN KEY (IdCoSo) REFERENCES dbo.DM_CO_SO (IdCoSo);
ALTER TABLE dbo.HT_NGUOI_DUNG_VAI_TRO ADD CONSTRAINT FK_HT_NGUOI_DUNG_VAI_TRO_IdTaiKhoan FOREIGN KEY (IdTaiKhoan) REFERENCES dbo.HT_NGUOI_DUNG (IdTaiKhoan);
ALTER TABLE dbo.HT_NGUOI_DUNG_VAI_TRO ADD CONSTRAINT FK_HT_NGUOI_DUNG_VAI_TRO_IdVaiTro FOREIGN KEY (IdVaiTro) REFERENCES dbo.HT_VAI_TRO (IdVaiTro);
ALTER TABLE dbo.HT_VAI_TRO_QUYEN ADD CONSTRAINT FK_HT_VAI_TRO_QUYEN_IdVaiTro FOREIGN KEY (IdVaiTro) REFERENCES dbo.HT_VAI_TRO (IdVaiTro);
ALTER TABLE dbo.HT_NHAT_KY_TRUY_CAP ADD CONSTRAINT FK_HT_NHAT_KY_TRUY_CAP_IdTaiKhoan FOREIGN KEY (IdTaiKhoan) REFERENCES dbo.HT_NGUOI_DUNG (IdTaiKhoan);
GO

-- ===== Chỉ mục =====
CREATE UNIQUE INDEX UQ_DM_CO_SO_Ma ON dbo.DM_CO_SO (MaCoSo);
CREATE UNIQUE INDEX UQ_DM_KHOA_PHONG ON dbo.DM_KHOA_PHONG (IdCoSo,MaKhoaPhong);
CREATE UNIQUE INDEX UQ_DM_NHAN_VIEN_Ma ON dbo.DM_NHAN_VIEN (MaNhanVien);
CREATE UNIQUE INDEX UQ_DM_NHOM_DICH_VU ON dbo.DM_NHOM_DICH_VU (MaNhom);
CREATE UNIQUE INDEX UQ_DM_DICH_VU_Ma ON dbo.DM_DICH_VU (MaDichVu);
CREATE INDEX IX_DM_DICH_VU_HIS ON dbo.DM_DICH_VU (MaDichVuHIS);
CREATE UNIQUE INDEX UQ_DM_THIET_BI_Ma ON dbo.DM_THIET_BI (MaThietBi);
CREATE UNIQUE INDEX UQ_DM_THIET_BI_AE ON dbo.DM_THIET_BI (IdCoSo,AETitle) WHERE AETitle IS NOT NULL;
CREATE UNIQUE INDEX UQ_DM_TB_DV ON dbo.DM_THIET_BI_DICH_VU (IdThietBi,IdDichVu,BodyPart,ViewPosition);
CREATE UNIQUE INDEX UQ_DM_MAU_IN_KET_QUA_Ma ON dbo.DM_MAU_IN_KET_QUA (MaMau);
CREATE UNIQUE INDEX UQ_DM_VUNG_KHAO_SAT_Ma ON dbo.DM_VUNG_KHAO_SAT (MaVung);
CREATE INDEX IX_DM_VUNG_KHAO_SAT_Nhom ON dbo.DM_VUNG_KHAO_SAT (IdNhomDichVu,Stt);
CREATE UNIQUE INDEX UQ_KHO_Ma ON dbo.KHO_LUU_TRU (MaKho);
CREATE UNIQUE INDEX UQ_BENH_NHAN_PID ON dbo.BENH_NHAN (PatientId,IssuerOfPatientId);
CREATE INDEX IX_BENH_NHAN_Ten ON dbo.BENH_NHAN (HoTenKhongDau);
CREATE INDEX IX_BENH_NHAN_HIS ON dbo.BENH_NHAN (IdBenhNhanHIS);
CREATE UNIQUE INDEX UQ_BN_MA ON dbo.BENH_NHAN_MA_LIEN_KET (HeThong,MaBenhNhan);
CREATE UNIQUE INDEX UQ_LUOT_KHAM_Ma ON dbo.LUOT_KHAM (MaLuotKham);
CREATE INDEX IX_LUOT_KHAM_BN ON dbo.LUOT_KHAM (IdBenhNhan);
CREATE UNIQUE INDEX UQ_CHI_DINH_Acc ON dbo.CHI_DINH (AccessionNumber);
CREATE INDEX IX_CHI_DINH_BN ON dbo.CHI_DINH (IdBenhNhan,ThoiGianChiDinh);
CREATE INDEX IX_CHI_DINH_TT ON dbo.CHI_DINH (TrangThai,ThoiGianChiDinh);
CREATE INDEX IX_CHI_DINH_HIS ON dbo.CHI_DINH (MaChiDinhHIS);
CREATE UNIQUE INDEX UQ_WORKLIST_SPS ON dbo.WORKLIST (ScheduledProcedureStepId);
CREATE INDEX IX_WORKLIST_Truyvan ON dbo.WORKLIST (MaModality,ScheduledStationAET,TrangThaiWL,ScheduledDateTime);
CREATE INDEX IX_WORKLIST_Acc ON dbo.WORKLIST (AccessionNumber);
CREATE INDEX IX_WORKLIST_StudyUID ON dbo.WORKLIST (StudyInstanceUID);
CREATE INDEX IX_WL_LOG_Time ON dbo.WORKLIST_TRUY_VAN_LOG (ThoiGian);
CREATE UNIQUE INDEX UQ_CA_CHUP_UID ON dbo.CA_CHUP (StudyInstanceUID);
CREATE INDEX IX_CA_CHUP_Ngay ON dbo.CA_CHUP (NgayGioChup,IdThietBi);
CREATE INDEX IX_CA_CHUP_BN ON dbo.CA_CHUP (IdBenhNhan,NgayGioChup);
CREATE INDEX IX_CA_CHUP_Acc ON dbo.CA_CHUP (AccessionNumber);
CREATE INDEX IX_CA_CHUP_TT ON dbo.CA_CHUP (TrangThaiCa,NgayNhanAnhCuoi);
CREATE UNIQUE INDEX UQ_SERIES_UID ON dbo.SERIES (SeriesInstanceUID);
CREATE INDEX IX_SERIES_Ca ON dbo.SERIES (IdCaChup);
CREATE UNIQUE INDEX UQ_ANH_SOP ON dbo.ANH_DICOM (SopInstanceUID);
CREATE INDEX IX_ANH_Series ON dbo.ANH_DICOM (IdSeries,InstanceNumber);
CREATE INDEX IX_ANH_Ca ON dbo.ANH_DICOM (IdCaChup);
CREATE INDEX IX_ANH_NgayNhan ON dbo.ANH_DICOM (NgayNhan);
CREATE UNIQUE INDEX UQ_MPPS_UID ON dbo.MPPS (MppsSopInstanceUID);
CREATE INDEX IX_MPPS_Ca ON dbo.MPPS (IdCaChup);
CREATE INDEX IX_NHAN_ANH_LOG_Time ON dbo.NHAN_ANH_LOG (ThoiGian);
CREATE INDEX IX_NHAN_ANH_LOG_AE ON dbo.NHAN_ANH_LOG (CallingAE,ThoiGian);
CREATE INDEX IX_HANG_DOI_Chay ON dbo.HANG_DOI_XU_LY (TrangThai,ChayLuc,UuTien);
CREATE INDEX IX_HANG_DOI_ThamChieu ON dbo.HANG_DOI_XU_LY (LoaiThamChieu,IdThamChieu);
CREATE INDEX IX_MEDIA_Ca ON dbo.MEDIA (IdCaChup,ThuTuIn);
CREATE INDEX IX_MEDIA_BN ON dbo.MEDIA (IdBenhNhan,ThoiDiemThuNhan);
CREATE INDEX IX_MEDIA_ChiDinh ON dbo.MEDIA (IdChiDinh);
CREATE UNIQUE INDEX UQ_LOAI_TAI_LIEU ON dbo.DM_LOAI_TAI_LIEU (MaLoai);
CREATE INDEX IX_TAI_LIEU_BN ON dbo.TAI_LIEU_DINH_KEM (IdBenhNhan,IdLoaiTaiLieu);
CREATE INDEX IX_TAI_LIEU_Ca ON dbo.TAI_LIEU_DINH_KEM (IdCaChup);
CREATE INDEX IX_TAI_LIEU_LuotKham ON dbo.TAI_LIEU_DINH_KEM (IdLuotKham);
CREATE UNIQUE INDEX UQ_KET_QUA_PB ON dbo.KET_QUA (IdCaChup,SoPhienBan);
CREATE INDEX IX_KET_QUA_Ca ON dbo.KET_QUA (IdCaChup,LaHienHanh);
CREATE INDEX IX_KET_QUA_TT ON dbo.KET_QUA (TrangThai,NgayDuyet);
CREATE UNIQUE INDEX UQ_KQ_NS ON dbo.KET_QUA_NHAN_SU (IdKetQua,IdNhanVien,VaiTro);
CREATE INDEX IX_KQ_NS_NV ON dbo.KET_QUA_NHAN_SU (IdNhanVien,VaiTro);
CREATE INDEX IX_KQ_ANH ON dbo.KET_QUA_ANH (IdKetQua,ThuTuIn);
CREATE INDEX IX_KQ_CHISO ON dbo.KET_QUA_CHI_SO (IdKetQua,MaChiSo);
CREATE INDEX IX_KQ_LS ON dbo.KET_QUA_LICH_SU (IdKetQua,ThoiGian);
CREATE UNIQUE INDEX UQ_TK_NGAY ON dbo.TK_THONG_KE_NGAY (Ngay,IdCoSo,IdKhoaPhong,IdThietBi,IdDichVu,IdNhanVien,VaiTro);
CREATE UNIQUE INDEX UQ_HT_NGUOI_DUNG ON dbo.HT_NGUOI_DUNG (TenDangNhap);
CREATE UNIQUE INDEX UQ_HT_VAI_TRO ON dbo.HT_VAI_TRO (MaVaiTro);
CREATE INDEX IX_NHAT_KY_Time ON dbo.HT_NHAT_KY_TRUY_CAP (ThoiGian);
CREATE INDEX IX_NHAT_KY_DoiTuong ON dbo.HT_NHAT_KY_TRUY_CAP (LoaiDoiTuong,IdDoiTuong);
CREATE INDEX IX_NHAT_KY_TK ON dbo.HT_NHAT_KY_TRUY_CAP (IdTaiKhoan,ThoiGian);
CREATE INDEX IX_TICH_HOP_Time ON dbo.TICH_HOP_NHAT_KY (ThoiGian);
CREATE INDEX IX_TICH_HOP_Ref ON dbo.TICH_HOP_NHAT_KY (HeThong,MaThamChieu);
GO

-- ===== Mô tả bảng và cột =====
EXEC sys.sp_addextendedproperty N'MS_Description', N'Cơ sở/đơn vị. Hỗ trợ nhiều cơ sở dùng chung một kho lưu trữ (VNA).', N'SCHEMA', N'dbo', N'TABLE', N'DM_CO_SO';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Khoá chính', N'SCHEMA', N'dbo', N'TABLE', N'DM_CO_SO', N'COLUMN', N'IdCoSo';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Mã cơ sở, duy nhất', N'SCHEMA', N'dbo', N'TABLE', N'DM_CO_SO', N'COLUMN', N'MaCoSo';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tên cơ sở', N'SCHEMA', N'dbo', N'TABLE', N'DM_CO_SO', N'COLUMN', N'TenCoSo';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Địa chỉ', N'SCHEMA', N'dbo', N'TABLE', N'DM_CO_SO', N'COLUMN', N'DiaChi';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tên cơ sở ghi vào DICOM (0008,0080)', N'SCHEMA', N'dbo', N'TABLE', N'DM_CO_SO', N'COLUMN', N'InstitutionName';
EXEC sys.sp_addextendedproperty N'MS_Description', N'1 hoạt động, 0 ngưng', N'SCHEMA', N'dbo', N'TABLE', N'DM_CO_SO', N'COLUMN', N'TrangThai';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Ngày tạo bản ghi', N'SCHEMA', N'dbo', N'TABLE', N'DM_CO_SO', N'COLUMN', N'NgayTao';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tài khoản tạo (HT_NGUOI_DUNG.IdTaiKhoan)', N'SCHEMA', N'dbo', N'TABLE', N'DM_CO_SO', N'COLUMN', N'NguoiTao';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Ngày sửa gần nhất', N'SCHEMA', N'dbo', N'TABLE', N'DM_CO_SO', N'COLUMN', N'NgaySua';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tài khoản sửa gần nhất', N'SCHEMA', N'dbo', N'TABLE', N'DM_CO_SO', N'COLUMN', N'NguoiSua';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Khoa, phòng, buồng chụp.', N'SCHEMA', N'dbo', N'TABLE', N'DM_KHOA_PHONG';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Khoá chính', N'SCHEMA', N'dbo', N'TABLE', N'DM_KHOA_PHONG', N'COLUMN', N'IdKhoaPhong';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Cơ sở', N'SCHEMA', N'dbo', N'TABLE', N'DM_KHOA_PHONG', N'COLUMN', N'IdCoSo';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Mã khoa/phòng', N'SCHEMA', N'dbo', N'TABLE', N'DM_KHOA_PHONG', N'COLUMN', N'MaKhoaPhong';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tên khoa/phòng', N'SCHEMA', N'dbo', N'TABLE', N'DM_KHOA_PHONG', N'COLUMN', N'TenKhoaPhong';
EXEC sys.sp_addextendedproperty N'MS_Description', N'1 khoa lâm sàng, 2 khoa CĐHA, 3 phòng chụp, 4 buồng khám', N'SCHEMA', N'dbo', N'TABLE', N'DM_KHOA_PHONG', N'COLUMN', N'Loai';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Khoa/phòng cha', N'SCHEMA', N'dbo', N'TABLE', N'DM_KHOA_PHONG', N'COLUMN', N'IdCha';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Mã khoa/phòng bên HIS', N'SCHEMA', N'dbo', N'TABLE', N'DM_KHOA_PHONG', N'COLUMN', N'MaHIS';
EXEC sys.sp_addextendedproperty N'MS_Description', N'1 hoạt động, 0 ngưng', N'SCHEMA', N'dbo', N'TABLE', N'DM_KHOA_PHONG', N'COLUMN', N'TrangThai';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Ngày tạo bản ghi', N'SCHEMA', N'dbo', N'TABLE', N'DM_KHOA_PHONG', N'COLUMN', N'NgayTao';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tài khoản tạo (HT_NGUOI_DUNG.IdTaiKhoan)', N'SCHEMA', N'dbo', N'TABLE', N'DM_KHOA_PHONG', N'COLUMN', N'NguoiTao';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Ngày sửa gần nhất', N'SCHEMA', N'dbo', N'TABLE', N'DM_KHOA_PHONG', N'COLUMN', N'NgaySua';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tài khoản sửa gần nhất', N'SCHEMA', N'dbo', N'TABLE', N'DM_KHOA_PHONG', N'COLUMN', N'NguoiSua';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Nhân viên: bác sĩ, kỹ thuật viên, điều dưỡng. Dùng cho mọi vai trò trong ca chụp và kết quả.', N'SCHEMA', N'dbo', N'TABLE', N'DM_NHAN_VIEN';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Khoá chính', N'SCHEMA', N'dbo', N'TABLE', N'DM_NHAN_VIEN', N'COLUMN', N'IdNhanVien';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Mã nhân viên, duy nhất', N'SCHEMA', N'dbo', N'TABLE', N'DM_NHAN_VIEN', N'COLUMN', N'MaNhanVien';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Họ tên', N'SCHEMA', N'dbo', N'TABLE', N'DM_NHAN_VIEN', N'COLUMN', N'HoTen';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Chức danh (BS, ThS.BS, KTV...)', N'SCHEMA', N'dbo', N'TABLE', N'DM_NHAN_VIEN', N'COLUMN', N'ChucDanh';
EXEC sys.sp_addextendedproperty N'MS_Description', N'1 bác sĩ, 2 kỹ thuật viên, 3 điều dưỡng, 4 khác', N'SCHEMA', N'dbo', N'TABLE', N'DM_NHAN_VIEN', N'COLUMN', N'LoaiNhanVien';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Số chứng chỉ hành nghề (in trên phiếu kết quả)', N'SCHEMA', N'dbo', N'TABLE', N'DM_NHAN_VIEN', N'COLUMN', N'SoChungChiHanhNghe';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Khoa công tác', N'SCHEMA', N'dbo', N'TABLE', N'DM_NHAN_VIEN', N'COLUMN', N'IdKhoaPhong';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tham chiếu chữ ký số (serial chứng thư hoặc đường dẫn)', N'SCHEMA', N'dbo', N'TABLE', N'DM_NHAN_VIEN', N'COLUMN', N'ChuKySo';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Mã nhân viên bên HIS', N'SCHEMA', N'dbo', N'TABLE', N'DM_NHAN_VIEN', N'COLUMN', N'MaHIS';
EXEC sys.sp_addextendedproperty N'MS_Description', N'1 hoạt động, 0 ngưng', N'SCHEMA', N'dbo', N'TABLE', N'DM_NHAN_VIEN', N'COLUMN', N'TrangThai';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Ngày tạo bản ghi', N'SCHEMA', N'dbo', N'TABLE', N'DM_NHAN_VIEN', N'COLUMN', N'NgayTao';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tài khoản tạo (HT_NGUOI_DUNG.IdTaiKhoan)', N'SCHEMA', N'dbo', N'TABLE', N'DM_NHAN_VIEN', N'COLUMN', N'NguoiTao';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Ngày sửa gần nhất', N'SCHEMA', N'dbo', N'TABLE', N'DM_NHAN_VIEN', N'COLUMN', N'NgaySua';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tài khoản sửa gần nhất', N'SCHEMA', N'dbo', N'TABLE', N'DM_NHAN_VIEN', N'COLUMN', N'NguoiSua';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Danh mục loại thiết bị/nguồn ảnh theo mã DICOM, gồm cả nguồn không phải DICOM.', N'SCHEMA', N'dbo', N'TABLE', N'DM_MODALITY';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Mã modality DICOM (DX, CR, CT, MR, US, ES, ECG, EEG, XA, MG, NM, PT, OT...)', N'SCHEMA', N'dbo', N'TABLE', N'DM_MODALITY', N'COLUMN', N'MaModality';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tên hiển thị', N'SCHEMA', N'dbo', N'TABLE', N'DM_MODALITY', N'COLUMN', N'TenModality';
EXEC sys.sp_addextendedproperty N'MS_Description', N'1 DICOM, 2 không phải DICOM (bắt hình, tệp), 3 dạng sóng', N'SCHEMA', N'dbo', N'TABLE', N'DM_MODALITY', N'COLUMN', N'NguonAnh';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Số thứ tự hiển thị', N'SCHEMA', N'dbo', N'TABLE', N'DM_MODALITY', N'COLUMN', N'Stt';
EXEC sys.sp_addextendedproperty N'MS_Description', N'1 hoạt động, 0 ngưng', N'SCHEMA', N'dbo', N'TABLE', N'DM_MODALITY', N'COLUMN', N'TrangThai';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Loại/nhóm dịch vụ CĐHA (X-quang, CT, MRI, siêu âm, nội soi, điện tim...).', N'SCHEMA', N'dbo', N'TABLE', N'DM_NHOM_DICH_VU';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Khoá chính', N'SCHEMA', N'dbo', N'TABLE', N'DM_NHOM_DICH_VU', N'COLUMN', N'IdNhomDichVu';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Mã nhóm, duy nhất', N'SCHEMA', N'dbo', N'TABLE', N'DM_NHOM_DICH_VU', N'COLUMN', N'MaNhom';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tên nhóm', N'SCHEMA', N'dbo', N'TABLE', N'DM_NHOM_DICH_VU', N'COLUMN', N'TenNhom';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tên tiếng Anh', N'SCHEMA', N'dbo', N'TABLE', N'DM_NHOM_DICH_VU', N'COLUMN', N'TenNhomEn';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Modality mặc định của nhóm', N'SCHEMA', N'dbo', N'TABLE', N'DM_NHOM_DICH_VU', N'COLUMN', N'MaModalityMacDinh';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Số thứ tự hiển thị', N'SCHEMA', N'dbo', N'TABLE', N'DM_NHOM_DICH_VU', N'COLUMN', N'Stt';
EXEC sys.sp_addextendedproperty N'MS_Description', N'1 cho phép chỉ định, 0 không', N'SCHEMA', N'dbo', N'TABLE', N'DM_NHOM_DICH_VU', N'COLUMN', N'TrangThai';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Ngày tạo bản ghi', N'SCHEMA', N'dbo', N'TABLE', N'DM_NHOM_DICH_VU', N'COLUMN', N'NgayTao';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tài khoản tạo (HT_NGUOI_DUNG.IdTaiKhoan)', N'SCHEMA', N'dbo', N'TABLE', N'DM_NHOM_DICH_VU', N'COLUMN', N'NguoiTao';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Ngày sửa gần nhất', N'SCHEMA', N'dbo', N'TABLE', N'DM_NHOM_DICH_VU', N'COLUMN', N'NgaySua';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tài khoản sửa gần nhất', N'SCHEMA', N'dbo', N'TABLE', N'DM_NHOM_DICH_VU', N'COLUMN', N'NguoiSua';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Dịch vụ CĐHA có thể chỉ định (ví dụ X-quang ngực thẳng).', N'SCHEMA', N'dbo', N'TABLE', N'DM_DICH_VU';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Khoá chính', N'SCHEMA', N'dbo', N'TABLE', N'DM_DICH_VU', N'COLUMN', N'IdDichVu';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Mã dịch vụ, duy nhất', N'SCHEMA', N'dbo', N'TABLE', N'DM_DICH_VU', N'COLUMN', N'MaDichVu';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tên dịch vụ', N'SCHEMA', N'dbo', N'TABLE', N'DM_DICH_VU', N'COLUMN', N'TenDichVu';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tên tiếng Anh', N'SCHEMA', N'dbo', N'TABLE', N'DM_DICH_VU', N'COLUMN', N'TenDichVuEn';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Nhóm dịch vụ', N'SCHEMA', N'dbo', N'TABLE', N'DM_DICH_VU', N'COLUMN', N'IdNhomDichVu';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Modality thực hiện', N'SCHEMA', N'dbo', N'TABLE', N'DM_DICH_VU', N'COLUMN', N'MaModality';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Bộ phận chụp mặc định (Body Part Examined)', N'SCHEMA', N'dbo', N'TABLE', N'DM_DICH_VU', N'COLUMN', N'BodyPart';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Thời gian thực hiện dự kiến, dùng xếp lịch worklist', N'SCHEMA', N'dbo', N'TABLE', N'DM_DICH_VU', N'COLUMN', N'ThoiGianDuKienPhut';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Số ảnh tối thiểu để coi là đủ ca', N'SCHEMA', N'dbo', N'TABLE', N'DM_DICH_VU', N'COLUMN', N'SoAnhToiThieu';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Đơn giá tham khảo', N'SCHEMA', N'dbo', N'TABLE', N'DM_DICH_VU', N'COLUMN', N'DonGia';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Mã dịch vụ bên HIS', N'SCHEMA', N'dbo', N'TABLE', N'DM_DICH_VU', N'COLUMN', N'MaDichVuHIS';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Số thứ tự hiển thị', N'SCHEMA', N'dbo', N'TABLE', N'DM_DICH_VU', N'COLUMN', N'Stt';
EXEC sys.sp_addextendedproperty N'MS_Description', N'1 cho phép chỉ định, 0 không', N'SCHEMA', N'dbo', N'TABLE', N'DM_DICH_VU', N'COLUMN', N'TrangThai';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Ngày tạo bản ghi', N'SCHEMA', N'dbo', N'TABLE', N'DM_DICH_VU', N'COLUMN', N'NgayTao';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tài khoản tạo (HT_NGUOI_DUNG.IdTaiKhoan)', N'SCHEMA', N'dbo', N'TABLE', N'DM_DICH_VU', N'COLUMN', N'NguoiTao';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Ngày sửa gần nhất', N'SCHEMA', N'dbo', N'TABLE', N'DM_DICH_VU', N'COLUMN', N'NgaySua';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tài khoản sửa gần nhất', N'SCHEMA', N'dbo', N'TABLE', N'DM_DICH_VU', N'COLUMN', N'NguoiSua';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Thiết bị chụp/thu nhận hình ảnh. AE Title là khoá để nhận biết ca chụp thuộc thiết bị nào.', N'SCHEMA', N'dbo', N'TABLE', N'DM_THIET_BI';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Khoá chính', N'SCHEMA', N'dbo', N'TABLE', N'DM_THIET_BI', N'COLUMN', N'IdThietBi';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Cơ sở đặt thiết bị', N'SCHEMA', N'dbo', N'TABLE', N'DM_THIET_BI', N'COLUMN', N'IdCoSo';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Mã quản lý thiết bị, duy nhất', N'SCHEMA', N'dbo', N'TABLE', N'DM_THIET_BI', N'COLUMN', N'MaThietBi';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tên thiết bị', N'SCHEMA', N'dbo', N'TABLE', N'DM_THIET_BI', N'COLUMN', N'TenThietBi';
EXEC sys.sp_addextendedproperty N'MS_Description', N'AE Title DICOM (tối đa 16 ký tự). Trống với thiết bị không phải DICOM', N'SCHEMA', N'dbo', N'TABLE', N'DM_THIET_BI', N'COLUMN', N'AETitle';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Modality chính của thiết bị', N'SCHEMA', N'dbo', N'TABLE', N'DM_THIET_BI', N'COLUMN', N'MaModality';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Station Name thiết bị ghi vào ảnh (0008,1010)', N'SCHEMA', N'dbo', N'TABLE', N'DM_THIET_BI', N'COLUMN', N'StationName';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Hãng sản xuất (0008,0070)', N'SCHEMA', N'dbo', N'TABLE', N'DM_THIET_BI', N'COLUMN', N'Manufacturer';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tên model (0008,1090)', N'SCHEMA', N'dbo', N'TABLE', N'DM_THIET_BI', N'COLUMN', N'ManufacturerModelName';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Số seri (0018,1000)', N'SCHEMA', N'dbo', N'TABLE', N'DM_THIET_BI', N'COLUMN', N'DeviceSerialNumber';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Địa chỉ IP thiết bị', N'SCHEMA', N'dbo', N'TABLE', N'DM_THIET_BI', N'COLUMN', N'IPAddress';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Cổng DICOM của thiết bị (cho C-MOVE, in)', N'SCHEMA', N'dbo', N'TABLE', N'DM_THIET_BI', N'COLUMN', N'Port';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Phòng đặt thiết bị', N'SCHEMA', N'dbo', N'TABLE', N'DM_THIET_BI', N'COLUMN', N'IdKhoaPhong';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Thiết bị lấy Modality Worklist', N'SCHEMA', N'dbo', N'TABLE', N'DM_THIET_BI', N'COLUMN', N'CoWorklist';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Thiết bị gửi MPPS', N'SCHEMA', N'dbo', N'TABLE', N'DM_THIET_BI', N'COLUMN', N'CoMpps';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Cho phép nhận ảnh từ AE này (danh sách cho phép C-STORE)', N'SCHEMA', N'dbo', N'TABLE', N'DM_THIET_BI', N'COLUMN', N'ChoPhepGuiAnh';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Kho lưu ảnh riêng của thiết bị, trống thì dùng kho mặc định', N'SCHEMA', N'dbo', N'TABLE', N'DM_THIET_BI', N'COLUMN', N'IdKhoMacDinh';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Ngày đưa vào sử dụng', N'SCHEMA', N'dbo', N'TABLE', N'DM_THIET_BI', N'COLUMN', N'NgayLapDat';
EXEC sys.sp_addextendedproperty N'MS_Description', N'1 hoạt động, 0 ngưng', N'SCHEMA', N'dbo', N'TABLE', N'DM_THIET_BI', N'COLUMN', N'TrangThai';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Ghi chú', N'SCHEMA', N'dbo', N'TABLE', N'DM_THIET_BI', N'COLUMN', N'GhiChu';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Ngày tạo bản ghi', N'SCHEMA', N'dbo', N'TABLE', N'DM_THIET_BI', N'COLUMN', N'NgayTao';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tài khoản tạo (HT_NGUOI_DUNG.IdTaiKhoan)', N'SCHEMA', N'dbo', N'TABLE', N'DM_THIET_BI', N'COLUMN', N'NguoiTao';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Ngày sửa gần nhất', N'SCHEMA', N'dbo', N'TABLE', N'DM_THIET_BI', N'COLUMN', N'NgaySua';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tài khoản sửa gần nhất', N'SCHEMA', N'dbo', N'TABLE', N'DM_THIET_BI', N'COLUMN', N'NguoiSua';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Thiết bị nào thực hiện được dịch vụ nào, kèm bộ phận/tư thế chụp. Thay cho D_MaDieuKhienThietBi.', N'SCHEMA', N'dbo', N'TABLE', N'DM_THIET_BI_DICH_VU';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Khoá chính', N'SCHEMA', N'dbo', N'TABLE', N'DM_THIET_BI_DICH_VU', N'COLUMN', N'IdThietBiDichVu';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Thiết bị', N'SCHEMA', N'dbo', N'TABLE', N'DM_THIET_BI_DICH_VU', N'COLUMN', N'IdThietBi';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Dịch vụ', N'SCHEMA', N'dbo', N'TABLE', N'DM_THIET_BI_DICH_VU', N'COLUMN', N'IdDichVu';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Bộ phận chụp', N'SCHEMA', N'dbo', N'TABLE', N'DM_THIET_BI_DICH_VU', N'COLUMN', N'BodyPart';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tư thế chụp', N'SCHEMA', N'dbo', N'TABLE', N'DM_THIET_BI_DICH_VU', N'COLUMN', N'ViewPosition';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Mức ưu tiên khi nhiều thiết bị cùng làm được dịch vụ', N'SCHEMA', N'dbo', N'TABLE', N'DM_THIET_BI_DICH_VU', N'COLUMN', N'UuTien';
EXEC sys.sp_addextendedproperty N'MS_Description', N'1 hoạt động, 0 ngưng', N'SCHEMA', N'dbo', N'TABLE', N'DM_THIET_BI_DICH_VU', N'COLUMN', N'TrangThai';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Mẫu in kết quả: tệp Word mẫu dùng khi in kết quả, kèm kích thước các ảnh đặt trên mẫu.', N'SCHEMA', N'dbo', N'TABLE', N'DM_MAU_IN_KET_QUA';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Khoá chính', N'SCHEMA', N'dbo', N'TABLE', N'DM_MAU_IN_KET_QUA', N'COLUMN', N'IdMauIn';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Mã mẫu, thường là tên tệp mẫu (ví dụ maudoc_2anh.doc), duy nhất', N'SCHEMA', N'dbo', N'TABLE', N'DM_MAU_IN_KET_QUA', N'COLUMN', N'MaMau';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tên mẫu hiển thị', N'SCHEMA', N'dbo', N'TABLE', N'DM_MAU_IN_KET_QUA', N'COLUMN', N'TenMau';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Số thứ tự hiển thị', N'SCHEMA', N'dbo', N'TABLE', N'DM_MAU_IN_KET_QUA', N'COLUMN', N'Stt';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Kích thước các ảnh trên mẫu, dạng RộngxCao phân cách bằng dấu chấm phẩy: 100x200;300x400 nghĩa là ảnh 1 là 100x200, ảnh 2 là 300x400', N'SCHEMA', N'dbo', N'TABLE', N'DM_MAU_IN_KET_QUA', N'COLUMN', N'MoTaThem';
EXEC sys.sp_addextendedproperty N'MS_Description', N'1 đang dùng, 0 ngưng', N'SCHEMA', N'dbo', N'TABLE', N'DM_MAU_IN_KET_QUA', N'COLUMN', N'TrangThai';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Ngày tạo bản ghi', N'SCHEMA', N'dbo', N'TABLE', N'DM_MAU_IN_KET_QUA', N'COLUMN', N'NgayTao';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tài khoản tạo (HT_NGUOI_DUNG.IdTaiKhoan)', N'SCHEMA', N'dbo', N'TABLE', N'DM_MAU_IN_KET_QUA', N'COLUMN', N'NguoiTao';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Ngày sửa gần nhất', N'SCHEMA', N'dbo', N'TABLE', N'DM_MAU_IN_KET_QUA', N'COLUMN', N'NgaySua';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tài khoản sửa gần nhất', N'SCHEMA', N'dbo', N'TABLE', N'DM_MAU_IN_KET_QUA', N'COLUMN', N'NguoiSua';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Vùng khảo sát: mẫu nội dung mô tả, kết luận, đề nghị có sẵn để bác sĩ chọn rồi sửa lại khi nhập kết quả.', N'SCHEMA', N'dbo', N'TABLE', N'DM_VUNG_KHAO_SAT';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Khoá chính', N'SCHEMA', N'dbo', N'TABLE', N'DM_VUNG_KHAO_SAT', N'COLUMN', N'IdVung';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Mã vùng khảo sát, duy nhất', N'SCHEMA', N'dbo', N'TABLE', N'DM_VUNG_KHAO_SAT', N'COLUMN', N'MaVung';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tên vùng khảo sát', N'SCHEMA', N'dbo', N'TABLE', N'DM_VUNG_KHAO_SAT', N'COLUMN', N'TenVung';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Loại dịch vụ áp dụng (siêu âm, X-quang...); trống là dùng chung', N'SCHEMA', N'dbo', N'TABLE', N'DM_VUNG_KHAO_SAT', N'COLUMN', N'IdNhomDichVu';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Kích thước ảnh gợi ý khi in, dạng RộngxCao', N'SCHEMA', N'dbo', N'TABLE', N'DM_VUNG_KHAO_SAT', N'COLUMN', N'KichThuocAnh';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Nội dung kỹ thuật mặc định', N'SCHEMA', N'dbo', N'TABLE', N'DM_VUNG_KHAO_SAT', N'COLUMN', N'KyThuat';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Nội dung mô tả mặc định (HTML)', N'SCHEMA', N'dbo', N'TABLE', N'DM_VUNG_KHAO_SAT', N'COLUMN', N'MoTa';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Kết luận mặc định', N'SCHEMA', N'dbo', N'TABLE', N'DM_VUNG_KHAO_SAT', N'COLUMN', N'KetLuan';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Đề nghị mặc định', N'SCHEMA', N'dbo', N'TABLE', N'DM_VUNG_KHAO_SAT', N'COLUMN', N'DeNghi';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Cho phép nhập liên tục nhiều vùng này trong một kết quả', N'SCHEMA', N'dbo', N'TABLE', N'DM_VUNG_KHAO_SAT', N'COLUMN', N'ChoPhepNhapLienTuc';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Hiển thị ô Kết luận và Đề nghị khi nhập kết quả', N'SCHEMA', N'dbo', N'TABLE', N'DM_VUNG_KHAO_SAT', N'COLUMN', N'HienKetLuanDeNghi';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Số thứ tự hiển thị', N'SCHEMA', N'dbo', N'TABLE', N'DM_VUNG_KHAO_SAT', N'COLUMN', N'Stt';
EXEC sys.sp_addextendedproperty N'MS_Description', N'1 hiệu lực, 0 ngưng', N'SCHEMA', N'dbo', N'TABLE', N'DM_VUNG_KHAO_SAT', N'COLUMN', N'TrangThai';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Ngày tạo bản ghi', N'SCHEMA', N'dbo', N'TABLE', N'DM_VUNG_KHAO_SAT', N'COLUMN', N'NgayTao';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tài khoản tạo (HT_NGUOI_DUNG.IdTaiKhoan)', N'SCHEMA', N'dbo', N'TABLE', N'DM_VUNG_KHAO_SAT', N'COLUMN', N'NguoiTao';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Ngày sửa gần nhất', N'SCHEMA', N'dbo', N'TABLE', N'DM_VUNG_KHAO_SAT', N'COLUMN', N'NgaySua';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tài khoản sửa gần nhất', N'SCHEMA', N'dbo', N'TABLE', N'DM_VUNG_KHAO_SAT', N'COLUMN', N'NguoiSua';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Gắn vùng khảo sát với các mẫu in kết quả được phép dùng.', N'SCHEMA', N'dbo', N'TABLE', N'DM_VUNG_KHAO_SAT_MAU_IN';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Vùng khảo sát', N'SCHEMA', N'dbo', N'TABLE', N'DM_VUNG_KHAO_SAT_MAU_IN', N'COLUMN', N'IdVung';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Mẫu in kết quả', N'SCHEMA', N'dbo', N'TABLE', N'DM_VUNG_KHAO_SAT_MAU_IN', N'COLUMN', N'IdMauIn';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Mẫu in mặc định của vùng khảo sát', N'SCHEMA', N'dbo', N'TABLE', N'DM_VUNG_KHAO_SAT_MAU_IN', N'COLUMN', N'MacDinh';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Kho lưu trữ vật lý. Tách đường dẫn khỏi dữ liệu ảnh để di chuyển, nhân bản, chuyển kho lạnh.', N'SCHEMA', N'dbo', N'TABLE', N'KHO_LUU_TRU';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Khoá chính', N'SCHEMA', N'dbo', N'TABLE', N'KHO_LUU_TRU', N'COLUMN', N'IdKho';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Mã kho, duy nhất', N'SCHEMA', N'dbo', N'TABLE', N'KHO_LUU_TRU', N'COLUMN', N'MaKho';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tên kho', N'SCHEMA', N'dbo', N'TABLE', N'KHO_LUU_TRU', N'COLUMN', N'TenKho';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Cơ sở sở hữu kho', N'SCHEMA', N'dbo', N'TABLE', N'KHO_LUU_TRU', N'COLUMN', N'IdCoSo';
EXEC sys.sp_addextendedproperty N'MS_Description', N'1 ổ đĩa cục bộ, 2 chia sẻ mạng (SMB), 3 VMS.FileApi, 4 S3/Object storage', N'SCHEMA', N'dbo', N'TABLE', N'KHO_LUU_TRU', N'COLUMN', N'LoaiKho';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Thư mục/địa chỉ gốc của kho', N'SCHEMA', N'dbo', N'TABLE', N'KHO_LUU_TRU', N'COLUMN', N'DuongDanGoc';
EXEC sys.sp_addextendedproperty N'MS_Description', N'1 nóng (nhanh), 2 ấm, 3 lạnh (lưu trữ lâu dài)', N'SCHEMA', N'dbo', N'TABLE', N'KHO_LUU_TRU', N'COLUMN', N'Tang';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tên nhóm file khi LoaiKho = 3', N'SCHEMA', N'dbo', N'TABLE', N'KHO_LUU_TRU', N'COLUMN', N'NhomFileApi';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Dung lượng tối đa', N'SCHEMA', N'dbo', N'TABLE', N'KHO_LUU_TRU', N'COLUMN', N'DungLuongToiDaGB';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Kho mặc định để ghi ảnh mới', N'SCHEMA', N'dbo', N'TABLE', N'KHO_LUU_TRU', N'COLUMN', N'LaKhoMacDinh';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Chỉ đọc (kho đã đầy/đã chuyển lạnh)', N'SCHEMA', N'dbo', N'TABLE', N'KHO_LUU_TRU', N'COLUMN', N'ChiDoc';
EXEC sys.sp_addextendedproperty N'MS_Description', N'1 hoạt động, 0 ngưng', N'SCHEMA', N'dbo', N'TABLE', N'KHO_LUU_TRU', N'COLUMN', N'TrangThai';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Ngày tạo bản ghi', N'SCHEMA', N'dbo', N'TABLE', N'KHO_LUU_TRU', N'COLUMN', N'NgayTao';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tài khoản tạo (HT_NGUOI_DUNG.IdTaiKhoan)', N'SCHEMA', N'dbo', N'TABLE', N'KHO_LUU_TRU', N'COLUMN', N'NguoiTao';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Ngày sửa gần nhất', N'SCHEMA', N'dbo', N'TABLE', N'KHO_LUU_TRU', N'COLUMN', N'NgaySua';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tài khoản sửa gần nhất', N'SCHEMA', N'dbo', N'TABLE', N'KHO_LUU_TRU', N'COLUMN', N'NguoiSua';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Bệnh nhân (DICOM Patient). Một người một dòng, định danh bằng mã bệnh nhân.', N'SCHEMA', N'dbo', N'TABLE', N'BENH_NHAN';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Khoá chính', N'SCHEMA', N'dbo', N'TABLE', N'BENH_NHAN', N'COLUMN', N'IdBenhNhan';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Mã bệnh nhân (0010,0020), dùng chung với HIS', N'SCHEMA', N'dbo', N'TABLE', N'BENH_NHAN', N'COLUMN', N'PatientId';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Nơi cấp mã (0010,0021)', N'SCHEMA', N'dbo', N'TABLE', N'BENH_NHAN', N'COLUMN', N'IssuerOfPatientId';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Họ tên có dấu', N'SCHEMA', N'dbo', N'TABLE', N'BENH_NHAN', N'COLUMN', N'HoTen';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Họ tên không dấu (đưa vào DICOM, tìm kiếm)', N'SCHEMA', N'dbo', N'TABLE', N'BENH_NHAN', N'COLUMN', N'HoTenKhongDau';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Chuẩn DICOM: M nam, F nữ, O khác', N'SCHEMA', N'dbo', N'TABLE', N'BENH_NHAN', N'COLUMN', N'GioiTinh';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Ngày sinh', N'SCHEMA', N'dbo', N'TABLE', N'BENH_NHAN', N'COLUMN', N'NgaySinh';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Năm sinh khi chỉ biết năm', N'SCHEMA', N'dbo', N'TABLE', N'BENH_NHAN', N'COLUMN', N'NamSinh';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Điện thoại', N'SCHEMA', N'dbo', N'TABLE', N'BENH_NHAN', N'COLUMN', N'SoDienThoai';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Địa chỉ', N'SCHEMA', N'dbo', N'TABLE', N'BENH_NHAN', N'COLUMN', N'DiaChi';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Số CCCD/CMND', N'SCHEMA', N'dbo', N'TABLE', N'BENH_NHAN', N'COLUMN', N'SoCCCD';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Số thẻ BHYT', N'SCHEMA', N'dbo', N'TABLE', N'BENH_NHAN', N'COLUMN', N'SoBHYT';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Mã số bệnh nhân bên HIS', N'SCHEMA', N'dbo', N'TABLE', N'BENH_NHAN', N'COLUMN', N'IdBenhNhanHIS';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Nếu hồ sơ bị gộp trùng: trỏ tới hồ sơ chính', N'SCHEMA', N'dbo', N'TABLE', N'BENH_NHAN', N'COLUMN', N'GopVaoIdBenhNhan';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Ngày tạo bản ghi', N'SCHEMA', N'dbo', N'TABLE', N'BENH_NHAN', N'COLUMN', N'NgayTao';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tài khoản tạo (HT_NGUOI_DUNG.IdTaiKhoan)', N'SCHEMA', N'dbo', N'TABLE', N'BENH_NHAN', N'COLUMN', N'NguoiTao';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Ngày sửa gần nhất', N'SCHEMA', N'dbo', N'TABLE', N'BENH_NHAN', N'COLUMN', N'NgaySua';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tài khoản sửa gần nhất', N'SCHEMA', N'dbo', N'TABLE', N'BENH_NHAN', N'COLUMN', N'NguoiSua';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Xoá mềm: 1 là đã xoá, dữ liệu vẫn giữ để truy vết', N'SCHEMA', N'dbo', N'TABLE', N'BENH_NHAN', N'COLUMN', N'DaXoa';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Ngày xoá', N'SCHEMA', N'dbo', N'TABLE', N'BENH_NHAN', N'COLUMN', N'NgayXoa';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tài khoản xoá', N'SCHEMA', N'dbo', N'TABLE', N'BENH_NHAN', N'COLUMN', N'NguoiXoa';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Các mã khác của cùng một bệnh nhân (Other Patient IDs, mã ở LIS, HIS cũ, cơ sở khác).', N'SCHEMA', N'dbo', N'TABLE', N'BENH_NHAN_MA_LIEN_KET';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Khoá chính', N'SCHEMA', N'dbo', N'TABLE', N'BENH_NHAN_MA_LIEN_KET', N'COLUMN', N'IdMa';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Bệnh nhân', N'SCHEMA', N'dbo', N'TABLE', N'BENH_NHAN_MA_LIEN_KET', N'COLUMN', N'IdBenhNhan';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Hệ thống cấp mã (HIS, LIS, VNIO, CO_SO_KHAC...)', N'SCHEMA', N'dbo', N'TABLE', N'BENH_NHAN_MA_LIEN_KET', N'COLUMN', N'HeThong';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Mã bệnh nhân ở hệ thống đó', N'SCHEMA', N'dbo', N'TABLE', N'BENH_NHAN_MA_LIEN_KET', N'COLUMN', N'MaBenhNhan';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Ngày tạo', N'SCHEMA', N'dbo', N'TABLE', N'BENH_NHAN_MA_LIEN_KET', N'COLUMN', N'NgayTao';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Đợt khám/điều trị (encounter) từ HIS, nơi gắn các chỉ định chụp.', N'SCHEMA', N'dbo', N'TABLE', N'LUOT_KHAM';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Khoá chính', N'SCHEMA', N'dbo', N'TABLE', N'LUOT_KHAM', N'COLUMN', N'IdLuotKham';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Bệnh nhân', N'SCHEMA', N'dbo', N'TABLE', N'LUOT_KHAM', N'COLUMN', N'IdBenhNhan';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Mã lượt khám/mã điều trị bên HIS', N'SCHEMA', N'dbo', N'TABLE', N'LUOT_KHAM', N'COLUMN', N'MaLuotKham';
EXEC sys.sp_addextendedproperty N'MS_Description', N'1 ngoại trú, 2 nội trú, 3 cấp cứu, 4 khám sức khoẻ', N'SCHEMA', N'dbo', N'TABLE', N'LUOT_KHAM', N'COLUMN', N'LoaiLuotKham';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Đối tượng (BHYT, dịch vụ...)', N'SCHEMA', N'dbo', N'TABLE', N'LUOT_KHAM', N'COLUMN', N'DoiTuong';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Khoa chỉ định', N'SCHEMA', N'dbo', N'TABLE', N'LUOT_KHAM', N'COLUMN', N'IdKhoaChiDinh';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Phòng/buồng', N'SCHEMA', N'dbo', N'TABLE', N'LUOT_KHAM', N'COLUMN', N'PhongBuong';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Giường', N'SCHEMA', N'dbo', N'TABLE', N'LUOT_KHAM', N'COLUMN', N'Giuong';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Chẩn đoán lâm sàng', N'SCHEMA', N'dbo', N'TABLE', N'LUOT_KHAM', N'COLUMN', N'ChanDoan';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Mã bệnh theo ICD', N'SCHEMA', N'dbo', N'TABLE', N'LUOT_KHAM', N'COLUMN', N'MaICD';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Ngày giờ vào', N'SCHEMA', N'dbo', N'TABLE', N'LUOT_KHAM', N'COLUMN', N'NgayVao';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Ngày giờ ra', N'SCHEMA', N'dbo', N'TABLE', N'LUOT_KHAM', N'COLUMN', N'NgayRa';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Ngày tạo bản ghi', N'SCHEMA', N'dbo', N'TABLE', N'LUOT_KHAM', N'COLUMN', N'NgayTao';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tài khoản tạo (HT_NGUOI_DUNG.IdTaiKhoan)', N'SCHEMA', N'dbo', N'TABLE', N'LUOT_KHAM', N'COLUMN', N'NguoiTao';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Ngày sửa gần nhất', N'SCHEMA', N'dbo', N'TABLE', N'LUOT_KHAM', N'COLUMN', N'NgaySua';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tài khoản sửa gần nhất', N'SCHEMA', N'dbo', N'TABLE', N'LUOT_KHAM', N'COLUMN', N'NguoiSua';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Chỉ định chụp (order/service request). Một chỉ định ứng với một dịch vụ, là gốc của worklist, ca chụp và kết quả.', N'SCHEMA', N'dbo', N'TABLE', N'CHI_DINH';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Khoá chính', N'SCHEMA', N'dbo', N'TABLE', N'CHI_DINH', N'COLUMN', N'IdChiDinh';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Số tiếp nhận (0008,0050), duy nhất. Máy chụp gửi lại cùng giá trị này trong ảnh', N'SCHEMA', N'dbo', N'TABLE', N'CHI_DINH', N'COLUMN', N'AccessionNumber';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Mã chỉ định/phiếu bên HIS (Placer Order Number)', N'SCHEMA', N'dbo', N'TABLE', N'CHI_DINH', N'COLUMN', N'MaChiDinhHIS';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Bệnh nhân', N'SCHEMA', N'dbo', N'TABLE', N'CHI_DINH', N'COLUMN', N'IdBenhNhan';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Lượt khám', N'SCHEMA', N'dbo', N'TABLE', N'CHI_DINH', N'COLUMN', N'IdLuotKham';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Dịch vụ chỉ định', N'SCHEMA', N'dbo', N'TABLE', N'CHI_DINH', N'COLUMN', N'IdDichVu';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Khoa chỉ định', N'SCHEMA', N'dbo', N'TABLE', N'CHI_DINH', N'COLUMN', N'IdKhoaChiDinh';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Bác sĩ chỉ định', N'SCHEMA', N'dbo', N'TABLE', N'CHI_DINH', N'COLUMN', N'IdBacSiChiDinh';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tên bác sĩ chỉ định (khi chưa có trong danh mục)', N'SCHEMA', N'dbo', N'TABLE', N'CHI_DINH', N'COLUMN', N'TenBacSiChiDinh';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Khoa/phòng thực hiện', N'SCHEMA', N'dbo', N'TABLE', N'CHI_DINH', N'COLUMN', N'IdKhoaThucHien';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Thời điểm chỉ định', N'SCHEMA', N'dbo', N'TABLE', N'CHI_DINH', N'COLUMN', N'ThoiGianChiDinh';
EXEC sys.sp_addextendedproperty N'MS_Description', N'0 thường, 1 khẩn, 2 cấp cứu', N'SCHEMA', N'dbo', N'TABLE', N'CHI_DINH', N'COLUMN', N'MucDoUuTien';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Thông tin lâm sàng/lý do chụp', N'SCHEMA', N'dbo', N'TABLE', N'CHI_DINH', N'COLUMN', N'LamSang';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Ghi chú', N'SCHEMA', N'dbo', N'TABLE', N'CHI_DINH', N'COLUMN', N'GhiChu';
EXEC sys.sp_addextendedproperty N'MS_Description', N'1 mới, 2 đã tiếp đón, 3 đang chụp, 4 đã chụp, 5 đang đọc, 6 đã trả kết quả, 7 đã duyệt, 9 huỷ', N'SCHEMA', N'dbo', N'TABLE', N'CHI_DINH', N'COLUMN', N'TrangThai';
EXEC sys.sp_addextendedproperty N'MS_Description', N'1 HIS, 2 nhập tay tại khoa CĐHA, 3 liên thông cơ sở khác', N'SCHEMA', N'dbo', N'TABLE', N'CHI_DINH', N'COLUMN', N'NguonChiDinh';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Ngày tạo bản ghi', N'SCHEMA', N'dbo', N'TABLE', N'CHI_DINH', N'COLUMN', N'NgayTao';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tài khoản tạo (HT_NGUOI_DUNG.IdTaiKhoan)', N'SCHEMA', N'dbo', N'TABLE', N'CHI_DINH', N'COLUMN', N'NguoiTao';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Ngày sửa gần nhất', N'SCHEMA', N'dbo', N'TABLE', N'CHI_DINH', N'COLUMN', N'NgaySua';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tài khoản sửa gần nhất', N'SCHEMA', N'dbo', N'TABLE', N'CHI_DINH', N'COLUMN', N'NguoiSua';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Xoá mềm: 1 là đã xoá, dữ liệu vẫn giữ để truy vết', N'SCHEMA', N'dbo', N'TABLE', N'CHI_DINH', N'COLUMN', N'DaXoa';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Ngày xoá', N'SCHEMA', N'dbo', N'TABLE', N'CHI_DINH', N'COLUMN', N'NgayXoa';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tài khoản xoá', N'SCHEMA', N'dbo', N'TABLE', N'CHI_DINH', N'COLUMN', N'NguoiXoa';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Hàng đợi Modality Worklist (Scheduled Procedure Step) để máy chụp truy vấn bằng DICOM C-FIND.', N'SCHEMA', N'dbo', N'TABLE', N'WORKLIST';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Khoá chính', N'SCHEMA', N'dbo', N'TABLE', N'WORKLIST', N'COLUMN', N'IdWorklist';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Chỉ định', N'SCHEMA', N'dbo', N'TABLE', N'WORKLIST', N'COLUMN', N'IdChiDinh';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Số tiếp nhận, sao chép từ chỉ định để truy vấn nhanh', N'SCHEMA', N'dbo', N'TABLE', N'WORKLIST', N'COLUMN', N'AccessionNumber';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Bệnh nhân', N'SCHEMA', N'dbo', N'TABLE', N'WORKLIST', N'COLUMN', N'IdBenhNhan';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Study UID sinh sẵn (0020,000D); máy chụp dùng lại UID này để ảnh khớp ca', N'SCHEMA', N'dbo', N'TABLE', N'WORKLIST', N'COLUMN', N'StudyInstanceUID';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Requested Procedure ID (0040,1001)', N'SCHEMA', N'dbo', N'TABLE', N'WORKLIST', N'COLUMN', N'RequestedProcedureId';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Mô tả dịch vụ (0032,1060)', N'SCHEMA', N'dbo', N'TABLE', N'WORKLIST', N'COLUMN', N'RequestedProcedureDescription';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Scheduled Procedure Step ID (0040,0009)', N'SCHEMA', N'dbo', N'TABLE', N'WORKLIST', N'COLUMN', N'ScheduledProcedureStepId';
EXEC sys.sp_addextendedproperty N'MS_Description', N'AE Title thiết bị dự kiến thực hiện (0040,0001); trống là mọi thiết bị cùng modality', N'SCHEMA', N'dbo', N'TABLE', N'WORKLIST', N'COLUMN', N'ScheduledStationAET';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Thiết bị dự kiến', N'SCHEMA', N'dbo', N'TABLE', N'WORKLIST', N'COLUMN', N'IdThietBi';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Modality (0008,0060)', N'SCHEMA', N'dbo', N'TABLE', N'WORKLIST', N'COLUMN', N'MaModality';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Ngày giờ dự kiến chụp (0040,0002/0003)', N'SCHEMA', N'dbo', N'TABLE', N'WORKLIST', N'COLUMN', N'ScheduledDateTime';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Bác sĩ/KTV dự kiến (0040,0006)', N'SCHEMA', N'dbo', N'TABLE', N'WORKLIST', N'COLUMN', N'ScheduledPerformingPhysician';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Bác sĩ chỉ định (0008,0090)', N'SCHEMA', N'dbo', N'TABLE', N'WORKLIST', N'COLUMN', N'ReferringPhysicianName';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Họ tên không dấu gửi cho máy chụp (0010,0010)', N'SCHEMA', N'dbo', N'TABLE', N'WORKLIST', N'COLUMN', N'PatientIdentification';
EXEC sys.sp_addextendedproperty N'MS_Description', N'1 SCHEDULED, 2 ARRIVED, 3 STARTED, 4 COMPLETED, 5 CANCELED', N'SCHEMA', N'dbo', N'TABLE', N'WORKLIST', N'COLUMN', N'TrangThaiWL';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Số lần máy chụp đã lấy dòng này', N'SCHEMA', N'dbo', N'TABLE', N'WORKLIST', N'COLUMN', N'SoLanTruyVan';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Lần máy chụp lấy gần nhất', N'SCHEMA', N'dbo', N'TABLE', N'WORKLIST', N'COLUMN', N'LanTruyVanCuoi';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Ngày tạo bản ghi', N'SCHEMA', N'dbo', N'TABLE', N'WORKLIST', N'COLUMN', N'NgayTao';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tài khoản tạo (HT_NGUOI_DUNG.IdTaiKhoan)', N'SCHEMA', N'dbo', N'TABLE', N'WORKLIST', N'COLUMN', N'NguoiTao';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Ngày sửa gần nhất', N'SCHEMA', N'dbo', N'TABLE', N'WORKLIST', N'COLUMN', N'NgaySua';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tài khoản sửa gần nhất', N'SCHEMA', N'dbo', N'TABLE', N'WORKLIST', N'COLUMN', N'NguoiSua';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Nhật ký thiết bị truy vấn worklist (C-FIND), dùng chẩn đoán khi máy không thấy danh sách.', N'SCHEMA', N'dbo', N'TABLE', N'WORKLIST_TRUY_VAN_LOG';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Khoá chính', N'SCHEMA', N'dbo', N'TABLE', N'WORKLIST_TRUY_VAN_LOG', N'COLUMN', N'IdLog';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Thời điểm truy vấn', N'SCHEMA', N'dbo', N'TABLE', N'WORKLIST_TRUY_VAN_LOG', N'COLUMN', N'ThoiGian';
EXEC sys.sp_addextendedproperty N'MS_Description', N'AE Title máy truy vấn', N'SCHEMA', N'dbo', N'TABLE', N'WORKLIST_TRUY_VAN_LOG', N'COLUMN', N'CallingAE';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Địa chỉ IP nguồn', N'SCHEMA', N'dbo', N'TABLE', N'WORKLIST_TRUY_VAN_LOG', N'COLUMN', N'IPNguon';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Điều kiện lọc máy gửi (modality, ngày, AE...)', N'SCHEMA', N'dbo', N'TABLE', N'WORKLIST_TRUY_VAN_LOG', N'COLUMN', N'BoLoc';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Số dòng trả về', N'SCHEMA', N'dbo', N'TABLE', N'WORKLIST_TRUY_VAN_LOG', N'COLUMN', N'SoKetQua';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Thời gian xử lý (ms)', N'SCHEMA', N'dbo', N'TABLE', N'WORKLIST_TRUY_VAN_LOG', N'COLUMN', N'ThoiGianXuLyMs';
EXEC sys.sp_addextendedproperty N'MS_Description', N'1 thành công, 2 từ chối (AE không được phép), 3 lỗi', N'SCHEMA', N'dbo', N'TABLE', N'WORKLIST_TRUY_VAN_LOG', N'COLUMN', N'KetQua';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Ca chụp (DICOM Study). Tạo khi nhận ảnh đầu tiên hoặc khi tạo worklist; gắn với chỉ định qua Accession Number.', N'SCHEMA', N'dbo', N'TABLE', N'CA_CHUP';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Khoá chính', N'SCHEMA', N'dbo', N'TABLE', N'CA_CHUP', N'COLUMN', N'IdCaChup';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Study Instance UID (0020,000D), duy nhất', N'SCHEMA', N'dbo', N'TABLE', N'CA_CHUP', N'COLUMN', N'StudyInstanceUID';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Chỉ định (có thể trống với ảnh gửi không qua worklist)', N'SCHEMA', N'dbo', N'TABLE', N'CA_CHUP', N'COLUMN', N'IdChiDinh';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Bệnh nhân', N'SCHEMA', N'dbo', N'TABLE', N'CA_CHUP', N'COLUMN', N'IdBenhNhan';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Số tiếp nhận (0008,0050)', N'SCHEMA', N'dbo', N'TABLE', N'CA_CHUP', N'COLUMN', N'AccessionNumber';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Study ID (0020,0010)', N'SCHEMA', N'dbo', N'TABLE', N'CA_CHUP', N'COLUMN', N'StudyId';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Ngày giờ chụp (0008,0020/0030)', N'SCHEMA', N'dbo', N'TABLE', N'CA_CHUP', N'COLUMN', N'NgayGioChup';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Mô tả ca (0008,1030)', N'SCHEMA', N'dbo', N'TABLE', N'CA_CHUP', N'COLUMN', N'StudyDescription';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Các modality trong ca (0008,0061)', N'SCHEMA', N'dbo', N'TABLE', N'CA_CHUP', N'COLUMN', N'ModalitiesInStudy';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Thiết bị chụp chính', N'SCHEMA', N'dbo', N'TABLE', N'CA_CHUP', N'COLUMN', N'IdThietBi';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Phòng chụp', N'SCHEMA', N'dbo', N'TABLE', N'CA_CHUP', N'COLUMN', N'IdKhoaPhong';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Bác sĩ chỉ định (0008,0090)', N'SCHEMA', N'dbo', N'TABLE', N'CA_CHUP', N'COLUMN', N'ReferringPhysician';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Số series hiện có', N'SCHEMA', N'dbo', N'TABLE', N'CA_CHUP', N'COLUMN', N'SoSeries';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Số ảnh hiện có', N'SCHEMA', N'dbo', N'TABLE', N'CA_CHUP', N'COLUMN', N'SoAnh';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tổng dung lượng', N'SCHEMA', N'dbo', N'TABLE', N'CA_CHUP', N'COLUMN', N'DungLuongByte';
EXEC sys.sp_addextendedproperty N'MS_Description', N'1 đang nhận ảnh, 2 đã nhận đủ, 3 đã đọc, 4 đã duyệt, 9 lỗi', N'SCHEMA', N'dbo', N'TABLE', N'CA_CHUP', N'COLUMN', N'TrangThaiCa';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Đã có người mở xem', N'SCHEMA', N'dbo', N'TABLE', N'CA_CHUP', N'COLUMN', N'DaXem';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Lúc nhận ảnh đầu tiên', N'SCHEMA', N'dbo', N'TABLE', N'CA_CHUP', N'COLUMN', N'NgayNhanAnhDau';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Lúc nhận ảnh gần nhất (dùng để đánh dấu ca đã nhận đủ)', N'SCHEMA', N'dbo', N'TABLE', N'CA_CHUP', N'COLUMN', N'NgayNhanAnhCuoi';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Cơ sở sở hữu ca', N'SCHEMA', N'dbo', N'TABLE', N'CA_CHUP', N'COLUMN', N'IdCoSo';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Nếu ca bị gộp: trỏ tới ca chính', N'SCHEMA', N'dbo', N'TABLE', N'CA_CHUP', N'COLUMN', N'GopVaoIdCaChup';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Ngày tạo bản ghi', N'SCHEMA', N'dbo', N'TABLE', N'CA_CHUP', N'COLUMN', N'NgayTao';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tài khoản tạo (HT_NGUOI_DUNG.IdTaiKhoan)', N'SCHEMA', N'dbo', N'TABLE', N'CA_CHUP', N'COLUMN', N'NguoiTao';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Ngày sửa gần nhất', N'SCHEMA', N'dbo', N'TABLE', N'CA_CHUP', N'COLUMN', N'NgaySua';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tài khoản sửa gần nhất', N'SCHEMA', N'dbo', N'TABLE', N'CA_CHUP', N'COLUMN', N'NguoiSua';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Xoá mềm: 1 là đã xoá, dữ liệu vẫn giữ để truy vết', N'SCHEMA', N'dbo', N'TABLE', N'CA_CHUP', N'COLUMN', N'DaXoa';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Ngày xoá', N'SCHEMA', N'dbo', N'TABLE', N'CA_CHUP', N'COLUMN', N'NgayXoa';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tài khoản xoá', N'SCHEMA', N'dbo', N'TABLE', N'CA_CHUP', N'COLUMN', N'NguoiXoa';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Series (DICOM Series) thuộc ca chụp.', N'SCHEMA', N'dbo', N'TABLE', N'SERIES';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Khoá chính', N'SCHEMA', N'dbo', N'TABLE', N'SERIES', N'COLUMN', N'IdSeries';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Ca chụp', N'SCHEMA', N'dbo', N'TABLE', N'SERIES', N'COLUMN', N'IdCaChup';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Series Instance UID (0020,000E), duy nhất', N'SCHEMA', N'dbo', N'TABLE', N'SERIES', N'COLUMN', N'SeriesInstanceUID';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Số thứ tự series (0020,0011)', N'SCHEMA', N'dbo', N'TABLE', N'SERIES', N'COLUMN', N'SeriesNumber';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Modality (0008,0060)', N'SCHEMA', N'dbo', N'TABLE', N'SERIES', N'COLUMN', N'MaModality';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Mô tả series (0008,103E)', N'SCHEMA', N'dbo', N'TABLE', N'SERIES', N'COLUMN', N'SeriesDescription';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Bộ phận chụp (0018,0015)', N'SCHEMA', N'dbo', N'TABLE', N'SERIES', N'COLUMN', N'BodyPartExamined';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tư thế chụp (0018,5101)', N'SCHEMA', N'dbo', N'TABLE', N'SERIES', N'COLUMN', N'ViewPosition';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Bên trái/phải (0020,0060): L, R', N'SCHEMA', N'dbo', N'TABLE', N'SERIES', N'COLUMN', N'Laterality';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Thiết bị chụp', N'SCHEMA', N'dbo', N'TABLE', N'SERIES', N'COLUMN', N'IdThietBi';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Station Name (0008,1010)', N'SCHEMA', N'dbo', N'TABLE', N'SERIES', N'COLUMN', N'StationName';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Người thực hiện ghi trong ảnh (0008,1050)', N'SCHEMA', N'dbo', N'TABLE', N'SERIES', N'COLUMN', N'PerformingPhysician';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Ngày giờ series', N'SCHEMA', N'dbo', N'TABLE', N'SERIES', N'COLUMN', N'NgayGioSeries';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Số ảnh trong series', N'SCHEMA', N'dbo', N'TABLE', N'SERIES', N'COLUMN', N'SoAnh';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Ngày tạo bản ghi', N'SCHEMA', N'dbo', N'TABLE', N'SERIES', N'COLUMN', N'NgayTao';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tài khoản tạo (HT_NGUOI_DUNG.IdTaiKhoan)', N'SCHEMA', N'dbo', N'TABLE', N'SERIES', N'COLUMN', N'NguoiTao';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Ngày sửa gần nhất', N'SCHEMA', N'dbo', N'TABLE', N'SERIES', N'COLUMN', N'NgaySua';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tài khoản sửa gần nhất', N'SCHEMA', N'dbo', N'TABLE', N'SERIES', N'COLUMN', N'NguoiSua';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Ảnh/đối tượng DICOM (SOP Instance): một file .dcm. Bảng lớn nhất, nên chia vùng (partition) theo ngày nhận.', N'SCHEMA', N'dbo', N'TABLE', N'ANH_DICOM';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Khoá chính', N'SCHEMA', N'dbo', N'TABLE', N'ANH_DICOM', N'COLUMN', N'IdAnh';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Series', N'SCHEMA', N'dbo', N'TABLE', N'ANH_DICOM', N'COLUMN', N'IdSeries';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Ca chụp (lặp lại để truy vấn nhanh, không cần nối qua series)', N'SCHEMA', N'dbo', N'TABLE', N'ANH_DICOM', N'COLUMN', N'IdCaChup';
EXEC sys.sp_addextendedproperty N'MS_Description', N'SOP Instance UID (0008,0018), duy nhất; nhận trùng thì bỏ qua (idempotent)', N'SCHEMA', N'dbo', N'TABLE', N'ANH_DICOM', N'COLUMN', N'SopInstanceUID';
EXEC sys.sp_addextendedproperty N'MS_Description', N'SOP Class UID (0008,0016): loại đối tượng (ảnh CT, MR, DX, SR, PDF...)', N'SCHEMA', N'dbo', N'TABLE', N'ANH_DICOM', N'COLUMN', N'SopClassUID';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Cách mã hoá/nén pixel (0002,0010); viewer cần để giải mã đúng', N'SCHEMA', N'dbo', N'TABLE', N'ANH_DICOM', N'COLUMN', N'TransferSyntaxUID';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Số thứ tự ảnh (0020,0013)', N'SCHEMA', N'dbo', N'TABLE', N'ANH_DICOM', N'COLUMN', N'InstanceNumber';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Số khung hình (0028,0008); ảnh một khung là 1', N'SCHEMA', N'dbo', N'TABLE', N'ANH_DICOM', N'COLUMN', N'SoFrame';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Số dòng pixel (0028,0010)', N'SCHEMA', N'dbo', N'TABLE', N'ANH_DICOM', N'COLUMN', N'Hang';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Số cột pixel (0028,0011)', N'SCHEMA', N'dbo', N'TABLE', N'ANH_DICOM', N'COLUMN', N'Cot';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Số bit cấp phát (0028,0100)', N'SCHEMA', N'dbo', N'TABLE', N'ANH_DICOM', N'COLUMN', N'BitsAllocated';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Kiểu hiển thị (0028,0004): MONOCHROME1/2, RGB...', N'SCHEMA', N'dbo', N'TABLE', N'ANH_DICOM', N'COLUMN', N'PhotometricInterpretation';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Vị trí lát cắt (0020,1041), dùng sắp xếp CT/MR', N'SCHEMA', N'dbo', N'TABLE', N'ANH_DICOM', N'COLUMN', N'ViTriAnh';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Ngày giờ ảnh (0008,0023/0033)', N'SCHEMA', N'dbo', N'TABLE', N'ANH_DICOM', N'COLUMN', N'NgayGioAnh';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Dung lượng file', N'SCHEMA', N'dbo', N'TABLE', N'ANH_DICOM', N'COLUMN', N'DungLuongByte';
EXEC sys.sp_addextendedproperty N'MS_Description', N'SHA-256 của file để kiểm tra toàn vẹn', N'SCHEMA', N'dbo', N'TABLE', N'ANH_DICOM', N'COLUMN', N'Checksum';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Kho đang lưu file', N'SCHEMA', N'dbo', N'TABLE', N'ANH_DICOM', N'COLUMN', N'IdKho';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Đường dẫn file tương đối so với gốc của kho', N'SCHEMA', N'dbo', N'TABLE', N'ANH_DICOM', N'COLUMN', N'DuongDanTuongDoi';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Ảnh thu nhỏ (sinh bất đồng bộ sau khi nhận)', N'SCHEMA', N'dbo', N'TABLE', N'ANH_DICOM', N'COLUMN', N'DuongDanThumbnail';
EXEC sys.sp_addextendedproperty N'MS_Description', N'1 ONLINE, 2 NEARLINE, 3 OFFLINE', N'SCHEMA', N'dbo', N'TABLE', N'ANH_DICOM', N'COLUMN', N'TinhTrangLuuTru';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Đánh dấu ảnh quan trọng (Key Image)', N'SCHEMA', N'dbo', N'TABLE', N'ANH_DICOM', N'COLUMN', N'LaAnhChinh';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Được chọn in trên phiếu kết quả', N'SCHEMA', N'dbo', N'TABLE', N'ANH_DICOM', N'COLUMN', N'ChonIn';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Số thứ tự in trên phiếu', N'SCHEMA', N'dbo', N'TABLE', N'ANH_DICOM', N'COLUMN', N'ThuTuIn';
EXEC sys.sp_addextendedproperty N'MS_Description', N'1 hợp lệ, 2 bị loại bỏ (rejected), 3 lỗi file', N'SCHEMA', N'dbo', N'TABLE', N'ANH_DICOM', N'COLUMN', N'TrangThaiAnh';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Lúc PACS nhận ảnh', N'SCHEMA', N'dbo', N'TABLE', N'ANH_DICOM', N'COLUMN', N'NgayNhan';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Thiết bị gửi ảnh (theo AE gọi)', N'SCHEMA', N'dbo', N'TABLE', N'ANH_DICOM', N'COLUMN', N'IdThietBiGui';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Toàn bộ tag DICOM của ảnh dạng JSON (không gồm pixel), để tìm kiếm và hiển thị tag mà không mở file. Tách riêng để bảng ANH_DICOM gọn.', N'SCHEMA', N'dbo', N'TABLE', N'ANH_DICOM_METADATA';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Khoá chính và là khoá ngoại tới ảnh', N'SCHEMA', N'dbo', N'TABLE', N'ANH_DICOM_METADATA', N'COLUMN', N'IdAnh';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tag DICOM dạng DICOM JSON (PS3.18)', N'SCHEMA', N'dbo', N'TABLE', N'ANH_DICOM_METADATA', N'COLUMN', N'MetadataJson';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Ngày tạo', N'SCHEMA', N'dbo', N'TABLE', N'ANH_DICOM_METADATA', N'COLUMN', N'NgayTao';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Modality Performed Procedure Step: máy chụp báo bắt đầu/kết thúc chụp (IHE Scheduled Workflow).', N'SCHEMA', N'dbo', N'TABLE', N'MPPS';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Khoá chính', N'SCHEMA', N'dbo', N'TABLE', N'MPPS', N'COLUMN', N'IdMpps';
EXEC sys.sp_addextendedproperty N'MS_Description', N'SOP Instance UID của MPPS, duy nhất', N'SCHEMA', N'dbo', N'TABLE', N'MPPS', N'COLUMN', N'MppsSopInstanceUID';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Dòng worklist tương ứng', N'SCHEMA', N'dbo', N'TABLE', N'MPPS', N'COLUMN', N'IdWorklist';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Ca chụp', N'SCHEMA', N'dbo', N'TABLE', N'MPPS', N'COLUMN', N'IdCaChup';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Study UID trong MPPS', N'SCHEMA', N'dbo', N'TABLE', N'MPPS', N'COLUMN', N'StudyInstanceUID';
EXEC sys.sp_addextendedproperty N'MS_Description', N'AE Title thiết bị thực hiện', N'SCHEMA', N'dbo', N'TABLE', N'MPPS', N'COLUMN', N'PerformedStationAET';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Thiết bị thực hiện', N'SCHEMA', N'dbo', N'TABLE', N'MPPS', N'COLUMN', N'IdThietBi';
EXEC sys.sp_addextendedproperty N'MS_Description', N'IN PROGRESS, COMPLETED, DISCONTINUED', N'SCHEMA', N'dbo', N'TABLE', N'MPPS', N'COLUMN', N'TrangThaiMpps';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Giờ bắt đầu thực hiện', N'SCHEMA', N'dbo', N'TABLE', N'MPPS', N'COLUMN', N'BatDau';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Giờ kết thúc', N'SCHEMA', N'dbo', N'TABLE', N'MPPS', N'COLUMN', N'KetThuc';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Số ảnh máy báo đã chụp (đối chiếu với số ảnh nhận được)', N'SCHEMA', N'dbo', N'TABLE', N'MPPS', N'COLUMN', N'SoAnhBaoCao';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Thông tin liều chiếu (nếu có)', N'SCHEMA', N'dbo', N'TABLE', N'MPPS', N'COLUMN', N'LieuChieu';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Nội dung MPPS gốc dạng JSON', N'SCHEMA', N'dbo', N'TABLE', N'MPPS', N'COLUMN', N'NoiDungGoc';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Ngày tạo bản ghi', N'SCHEMA', N'dbo', N'TABLE', N'MPPS', N'COLUMN', N'NgayTao';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tài khoản tạo (HT_NGUOI_DUNG.IdTaiKhoan)', N'SCHEMA', N'dbo', N'TABLE', N'MPPS', N'COLUMN', N'NguoiTao';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Ngày sửa gần nhất', N'SCHEMA', N'dbo', N'TABLE', N'MPPS', N'COLUMN', N'NgaySua';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tài khoản sửa gần nhất', N'SCHEMA', N'dbo', N'TABLE', N'MPPS', N'COLUMN', N'NguoiSua';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Nhật ký nhận ảnh C-STORE. Bảng ghi rất nhiều dòng: chia vùng theo tháng và xoá/lưu trữ sau thời gian quy định.', N'SCHEMA', N'dbo', N'TABLE', N'NHAN_ANH_LOG';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Khoá chính', N'SCHEMA', N'dbo', N'TABLE', N'NHAN_ANH_LOG', N'COLUMN', N'IdLog';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Thời điểm nhận', N'SCHEMA', N'dbo', N'TABLE', N'NHAN_ANH_LOG', N'COLUMN', N'ThoiGian';
EXEC sys.sp_addextendedproperty N'MS_Description', N'AE Title bên gửi', N'SCHEMA', N'dbo', N'TABLE', N'NHAN_ANH_LOG', N'COLUMN', N'CallingAE';
EXEC sys.sp_addextendedproperty N'MS_Description', N'AE Title PACS được gọi', N'SCHEMA', N'dbo', N'TABLE', N'NHAN_ANH_LOG', N'COLUMN', N'CalledAE';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Địa chỉ IP bên gửi', N'SCHEMA', N'dbo', N'TABLE', N'NHAN_ANH_LOG', N'COLUMN', N'IPNguon';
EXEC sys.sp_addextendedproperty N'MS_Description', N'SOP UID của ảnh', N'SCHEMA', N'dbo', N'TABLE', N'NHAN_ANH_LOG', N'COLUMN', N'SopInstanceUID';
EXEC sys.sp_addextendedproperty N'MS_Description', N'1 đã lưu, 2 trùng (bỏ qua), 3 từ chối AE, 4 lỗi ghi file, 5 lỗi dữ liệu, 6 thay thế bản đã sửa gửi lại', N'SCHEMA', N'dbo', N'TABLE', N'NHAN_ANH_LOG', N'COLUMN', N'KetQua';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Mã lỗi', N'SCHEMA', N'dbo', N'TABLE', N'NHAN_ANH_LOG', N'COLUMN', N'MaLoi';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Thông báo lỗi', N'SCHEMA', N'dbo', N'TABLE', N'NHAN_ANH_LOG', N'COLUMN', N'ThongBaoLoi';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Dung lượng nhận', N'SCHEMA', N'dbo', N'TABLE', N'NHAN_ANH_LOG', N'COLUMN', N'KichThuocByte';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Thời gian xử lý từ lúc nhận đến lúc xác nhận cho máy gửi (ms)', N'SCHEMA', N'dbo', N'TABLE', N'NHAN_ANH_LOG', N'COLUMN', N'ThoiGianXuLyMs';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Hàng đợi công việc nền sau khi nhận ảnh (đánh chỉ mục, tạo thumbnail, chuyển tiếp, nén, chuyển kho). Cho phép nhận ảnh nhanh mà xử lý sau.', N'SCHEMA', N'dbo', N'TABLE', N'HANG_DOI_XU_LY';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Khoá chính', N'SCHEMA', N'dbo', N'TABLE', N'HANG_DOI_XU_LY', N'COLUMN', N'IdCongViec';
EXEC sys.sp_addextendedproperty N'MS_Description', N'INDEX, THUMBNAIL, ROUTE, COMPRESS, MIGRATE, VERIFY', N'SCHEMA', N'dbo', N'TABLE', N'HANG_DOI_XU_LY', N'COLUMN', N'LoaiCongViec';
EXEC sys.sp_addextendedproperty N'MS_Description', N'ANH_DICOM, CA_CHUP, MEDIA, TAI_LIEU', N'SCHEMA', N'dbo', N'TABLE', N'HANG_DOI_XU_LY', N'COLUMN', N'LoaiThamChieu';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Khoá của đối tượng cần xử lý', N'SCHEMA', N'dbo', N'TABLE', N'HANG_DOI_XU_LY', N'COLUMN', N'IdThamChieu';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Mức ưu tiên (số nhỏ chạy trước)', N'SCHEMA', N'dbo', N'TABLE', N'HANG_DOI_XU_LY', N'COLUMN', N'UuTien';
EXEC sys.sp_addextendedproperty N'MS_Description', N'0 chờ, 1 đang chạy, 2 xong, 3 lỗi, 4 bỏ qua', N'SCHEMA', N'dbo', N'TABLE', N'HANG_DOI_XU_LY', N'COLUMN', N'TrangThai';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Số lần đã thử', N'SCHEMA', N'dbo', N'TABLE', N'HANG_DOI_XU_LY', N'COLUMN', N'SoLanThu';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Thời điểm được phép chạy (dùng cho thử lại có độ trễ)', N'SCHEMA', N'dbo', N'TABLE', N'HANG_DOI_XU_LY', N'COLUMN', N'ChayLuc';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Lần chạy gần nhất bắt đầu lúc', N'SCHEMA', N'dbo', N'TABLE', N'HANG_DOI_XU_LY', N'COLUMN', N'BatDauLuc';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Kết thúc lúc', N'SCHEMA', N'dbo', N'TABLE', N'HANG_DOI_XU_LY', N'COLUMN', N'KetThucLuc';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Lỗi gần nhất', N'SCHEMA', N'dbo', N'TABLE', N'HANG_DOI_XU_LY', N'COLUMN', N'ThongBaoLoi';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Máy/tiến trình đang giữ công việc', N'SCHEMA', N'dbo', N'TABLE', N'HANG_DOI_XU_LY', N'COLUMN', N'TenMayXuLy';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Ngày tạo', N'SCHEMA', N'dbo', N'TABLE', N'HANG_DOI_XU_LY', N'COLUMN', N'NgayTao';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Điểm đến để PACS tự chuyển tiếp ảnh (sang PACS khác, VNA, trạm đọc ngoài) và quy tắc chuyển.', N'SCHEMA', N'dbo', N'TABLE', N'DICOM_CHUYEN_TIEP';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Khoá chính', N'SCHEMA', N'dbo', N'TABLE', N'DICOM_CHUYEN_TIEP', N'COLUMN', N'IdDichDen';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tên', N'SCHEMA', N'dbo', N'TABLE', N'DICOM_CHUYEN_TIEP', N'COLUMN', N'TenDichDen';
EXEC sys.sp_addextendedproperty N'MS_Description', N'AE Title nơi nhận', N'SCHEMA', N'dbo', N'TABLE', N'DICOM_CHUYEN_TIEP', N'COLUMN', N'AETitle';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Địa chỉ IP', N'SCHEMA', N'dbo', N'TABLE', N'DICOM_CHUYEN_TIEP', N'COLUMN', N'IPAddress';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Cổng DICOM', N'SCHEMA', N'dbo', N'TABLE', N'DICOM_CHUYEN_TIEP', N'COLUMN', N'Port';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Điều kiện chuyển (modality, AE nguồn, dịch vụ...) dạng JSON', N'SCHEMA', N'dbo', N'TABLE', N'DICOM_CHUYEN_TIEP', N'COLUMN', N'QuyTac';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tự chuyển khi nhận ảnh mới', N'SCHEMA', N'dbo', N'TABLE', N'DICOM_CHUYEN_TIEP', N'COLUMN', N'TuDongChuyen';
EXEC sys.sp_addextendedproperty N'MS_Description', N'1 hoạt động, 0 ngưng', N'SCHEMA', N'dbo', N'TABLE', N'DICOM_CHUYEN_TIEP', N'COLUMN', N'TrangThai';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Ngày tạo bản ghi', N'SCHEMA', N'dbo', N'TABLE', N'DICOM_CHUYEN_TIEP', N'COLUMN', N'NgayTao';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tài khoản tạo (HT_NGUOI_DUNG.IdTaiKhoan)', N'SCHEMA', N'dbo', N'TABLE', N'DICOM_CHUYEN_TIEP', N'COLUMN', N'NguoiTao';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Ngày sửa gần nhất', N'SCHEMA', N'dbo', N'TABLE', N'DICOM_CHUYEN_TIEP', N'COLUMN', N'NgaySua';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tài khoản sửa gần nhất', N'SCHEMA', N'dbo', N'TABLE', N'DICOM_CHUYEN_TIEP', N'COLUMN', N'NguoiSua';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Ảnh, video, dạng sóng, tệp thu nhận từ thiết bị không phải DICOM (siêu âm, nội soi, điện tim, điện não...).', N'SCHEMA', N'dbo', N'TABLE', N'MEDIA';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Khoá chính', N'SCHEMA', N'dbo', N'TABLE', N'MEDIA', N'COLUMN', N'IdMedia';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Ca chụp (có thể trống khi chưa gắn ca)', N'SCHEMA', N'dbo', N'TABLE', N'MEDIA', N'COLUMN', N'IdCaChup';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Chỉ định', N'SCHEMA', N'dbo', N'TABLE', N'MEDIA', N'COLUMN', N'IdChiDinh';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Bệnh nhân', N'SCHEMA', N'dbo', N'TABLE', N'MEDIA', N'COLUMN', N'IdBenhNhan';
EXEC sys.sp_addextendedproperty N'MS_Description', N'1 ảnh, 2 video, 3 PDF, 4 dạng sóng (điện tim/điện não), 5 tài liệu khác', N'SCHEMA', N'dbo', N'TABLE', N'MEDIA', N'COLUMN', N'LoaiMedia';
EXEC sys.sp_addextendedproperty N'MS_Description', N'1 bắt hình trực tiếp, 2 tải lên, 3 thư mục theo dõi, 4 xuất từ thiết bị', N'SCHEMA', N'dbo', N'TABLE', N'MEDIA', N'COLUMN', N'NguonThuNhan';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Modality nguồn (US, ES, ECG, EEG...)', N'SCHEMA', N'dbo', N'TABLE', N'MEDIA', N'COLUMN', N'MaModality';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Thiết bị tạo ra', N'SCHEMA', N'dbo', N'TABLE', N'MEDIA', N'COLUMN', N'IdThietBi';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tên tệp gốc', N'SCHEMA', N'dbo', N'TABLE', N'MEDIA', N'COLUMN', N'TenTep';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Loại nội dung (image/jpeg, video/mp4, application/pdf...)', N'SCHEMA', N'dbo', N'TABLE', N'MEDIA', N'COLUMN', N'MimeType';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Dung lượng', N'SCHEMA', N'dbo', N'TABLE', N'MEDIA', N'COLUMN', N'DungLuongByte';
EXEC sys.sp_addextendedproperty N'MS_Description', N'SHA-256', N'SCHEMA', N'dbo', N'TABLE', N'MEDIA', N'COLUMN', N'Checksum';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Kho lưu', N'SCHEMA', N'dbo', N'TABLE', N'MEDIA', N'COLUMN', N'IdKho';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Đường dẫn tương đối so với gốc kho', N'SCHEMA', N'dbo', N'TABLE', N'MEDIA', N'COLUMN', N'DuongDanTuongDoi';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Ảnh thu nhỏ', N'SCHEMA', N'dbo', N'TABLE', N'MEDIA', N'COLUMN', N'DuongDanThumbnail';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Chiều rộng ảnh/video', N'SCHEMA', N'dbo', N'TABLE', N'MEDIA', N'COLUMN', N'RongPx';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Chiều cao ảnh/video', N'SCHEMA', N'dbo', N'TABLE', N'MEDIA', N'COLUMN', N'CaoPx';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Thời lượng video/dạng sóng', N'SCHEMA', N'dbo', N'TABLE', N'MEDIA', N'COLUMN', N'ThoiLuongGiay';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Thời điểm chụp/quay/nhận', N'SCHEMA', N'dbo', N'TABLE', N'MEDIA', N'COLUMN', N'ThoiDiemThuNhan';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Ảnh gốc, khi bản này là ảnh đã cắt', N'SCHEMA', N'dbo', N'TABLE', N'MEDIA', N'COLUMN', N'IdMediaGoc';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Vùng cắt dạng JSON (x, y, rộng, cao) khi không muốn tạo tệp mới', N'SCHEMA', N'dbo', N'TABLE', N'MEDIA', N'COLUMN', N'VungCat';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Được chọn in', N'SCHEMA', N'dbo', N'TABLE', N'MEDIA', N'COLUMN', N'ChonIn';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Số thứ tự in trên phiếu', N'SCHEMA', N'dbo', N'TABLE', N'MEDIA', N'COLUMN', N'ThuTuIn';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Chú thích', N'SCHEMA', N'dbo', N'TABLE', N'MEDIA', N'COLUMN', N'MoTa';
EXEC sys.sp_addextendedproperty N'MS_Description', N'UID nếu đã chuyển thành DICOM (Secondary Capture/Video) để lưu vào PACS', N'SCHEMA', N'dbo', N'TABLE', N'MEDIA', N'COLUMN', N'SopInstanceUID';
EXEC sys.sp_addextendedproperty N'MS_Description', N'1 hợp lệ, 2 đã xoá', N'SCHEMA', N'dbo', N'TABLE', N'MEDIA', N'COLUMN', N'TrangThai';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Ngày tạo bản ghi', N'SCHEMA', N'dbo', N'TABLE', N'MEDIA', N'COLUMN', N'NgayTao';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tài khoản tạo (HT_NGUOI_DUNG.IdTaiKhoan)', N'SCHEMA', N'dbo', N'TABLE', N'MEDIA', N'COLUMN', N'NguoiTao';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Ngày sửa gần nhất', N'SCHEMA', N'dbo', N'TABLE', N'MEDIA', N'COLUMN', N'NgaySua';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tài khoản sửa gần nhất', N'SCHEMA', N'dbo', N'TABLE', N'MEDIA', N'COLUMN', N'NguoiSua';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Loại tài liệu đính kèm (giấy chuyển viện, phiếu đồng ý, kết quả xét nghiệm, hồ sơ cũ...).', N'SCHEMA', N'dbo', N'TABLE', N'DM_LOAI_TAI_LIEU';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Khoá chính', N'SCHEMA', N'dbo', N'TABLE', N'DM_LOAI_TAI_LIEU', N'COLUMN', N'IdLoaiTaiLieu';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Mã loại, duy nhất', N'SCHEMA', N'dbo', N'TABLE', N'DM_LOAI_TAI_LIEU', N'COLUMN', N'MaLoai';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tên loại', N'SCHEMA', N'dbo', N'TABLE', N'DM_LOAI_TAI_LIEU', N'COLUMN', N'TenLoai';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Thời hạn lưu theo quy định (năm)', N'SCHEMA', N'dbo', N'TABLE', N'DM_LOAI_TAI_LIEU', N'COLUMN', N'ThoiHanLuuNam';
EXEC sys.sp_addextendedproperty N'MS_Description', N'1 hoạt động, 0 ngưng', N'SCHEMA', N'dbo', N'TABLE', N'DM_LOAI_TAI_LIEU', N'COLUMN', N'TrangThai';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tài liệu đính kèm theo bệnh nhân, lượt khám, chỉ định hoặc ca chụp (VNA).', N'SCHEMA', N'dbo', N'TABLE', N'TAI_LIEU_DINH_KEM';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Khoá chính', N'SCHEMA', N'dbo', N'TABLE', N'TAI_LIEU_DINH_KEM', N'COLUMN', N'IdTaiLieu';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Loại tài liệu', N'SCHEMA', N'dbo', N'TABLE', N'TAI_LIEU_DINH_KEM', N'COLUMN', N'IdLoaiTaiLieu';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Bệnh nhân (luôn có)', N'SCHEMA', N'dbo', N'TABLE', N'TAI_LIEU_DINH_KEM', N'COLUMN', N'IdBenhNhan';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Gắn theo lượt khám', N'SCHEMA', N'dbo', N'TABLE', N'TAI_LIEU_DINH_KEM', N'COLUMN', N'IdLuotKham';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Gắn theo chỉ định', N'SCHEMA', N'dbo', N'TABLE', N'TAI_LIEU_DINH_KEM', N'COLUMN', N'IdChiDinh';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Gắn theo ca chụp', N'SCHEMA', N'dbo', N'TABLE', N'TAI_LIEU_DINH_KEM', N'COLUMN', N'IdCaChup';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tên tệp', N'SCHEMA', N'dbo', N'TABLE', N'TAI_LIEU_DINH_KEM', N'COLUMN', N'TenTep';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Loại nội dung', N'SCHEMA', N'dbo', N'TABLE', N'TAI_LIEU_DINH_KEM', N'COLUMN', N'MimeType';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Dung lượng', N'SCHEMA', N'dbo', N'TABLE', N'TAI_LIEU_DINH_KEM', N'COLUMN', N'DungLuongByte';
EXEC sys.sp_addextendedproperty N'MS_Description', N'SHA-256', N'SCHEMA', N'dbo', N'TABLE', N'TAI_LIEU_DINH_KEM', N'COLUMN', N'Checksum';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Kho lưu', N'SCHEMA', N'dbo', N'TABLE', N'TAI_LIEU_DINH_KEM', N'COLUMN', N'IdKho';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Đường dẫn tương đối', N'SCHEMA', N'dbo', N'TABLE', N'TAI_LIEU_DINH_KEM', N'COLUMN', N'DuongDanTuongDoi';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tiêu đề', N'SCHEMA', N'dbo', N'TABLE', N'TAI_LIEU_DINH_KEM', N'COLUMN', N'TieuDe';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Ghi chú', N'SCHEMA', N'dbo', N'TABLE', N'TAI_LIEU_DINH_KEM', N'COLUMN', N'GhiChu';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Ngày của tài liệu', N'SCHEMA', N'dbo', N'TABLE', N'TAI_LIEU_DINH_KEM', N'COLUMN', N'NgayTaiLieu';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Ngày được phép huỷ theo thời hạn lưu', N'SCHEMA', N'dbo', N'TABLE', N'TAI_LIEU_DINH_KEM', N'COLUMN', N'HetHanLuuLuc';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Cơ sở sở hữu', N'SCHEMA', N'dbo', N'TABLE', N'TAI_LIEU_DINH_KEM', N'COLUMN', N'IdCoSo';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Ngày tạo bản ghi', N'SCHEMA', N'dbo', N'TABLE', N'TAI_LIEU_DINH_KEM', N'COLUMN', N'NgayTao';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tài khoản tạo (HT_NGUOI_DUNG.IdTaiKhoan)', N'SCHEMA', N'dbo', N'TABLE', N'TAI_LIEU_DINH_KEM', N'COLUMN', N'NguoiTao';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Ngày sửa gần nhất', N'SCHEMA', N'dbo', N'TABLE', N'TAI_LIEU_DINH_KEM', N'COLUMN', N'NgaySua';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tài khoản sửa gần nhất', N'SCHEMA', N'dbo', N'TABLE', N'TAI_LIEU_DINH_KEM', N'COLUMN', N'NguoiSua';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Xoá mềm: 1 là đã xoá, dữ liệu vẫn giữ để truy vết', N'SCHEMA', N'dbo', N'TABLE', N'TAI_LIEU_DINH_KEM', N'COLUMN', N'DaXoa';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Ngày xoá', N'SCHEMA', N'dbo', N'TABLE', N'TAI_LIEU_DINH_KEM', N'COLUMN', N'NgayXoa';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tài khoản xoá', N'SCHEMA', N'dbo', N'TABLE', N'TAI_LIEU_DINH_KEM', N'COLUMN', N'NguoiXoa';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Kết quả chẩn đoán hình ảnh của một ca chụp. Có nhiều phiên bản (sửa sau duyệt, bổ sung); chỉ một phiên bản hiện hành.', N'SCHEMA', N'dbo', N'TABLE', N'KET_QUA';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Khoá chính', N'SCHEMA', N'dbo', N'TABLE', N'KET_QUA', N'COLUMN', N'IdKetQua';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Ca chụp', N'SCHEMA', N'dbo', N'TABLE', N'KET_QUA', N'COLUMN', N'IdCaChup';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Chỉ định', N'SCHEMA', N'dbo', N'TABLE', N'KET_QUA', N'COLUMN', N'IdChiDinh';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Số phiên bản, bắt đầu từ 1', N'SCHEMA', N'dbo', N'TABLE', N'KET_QUA', N'COLUMN', N'SoPhienBan';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Phiên bản đang dùng', N'SCHEMA', N'dbo', N'TABLE', N'KET_QUA', N'COLUMN', N'LaHienHanh';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Vùng khảo sát (mẫu nội dung) đã dùng', N'SCHEMA', N'dbo', N'TABLE', N'KET_QUA', N'COLUMN', N'IdVungKhaoSat';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Kỹ thuật', N'SCHEMA', N'dbo', N'TABLE', N'KET_QUA', N'COLUMN', N'KyThuat';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Mô tả (HTML hoặc văn bản)', N'SCHEMA', N'dbo', N'TABLE', N'KET_QUA', N'COLUMN', N'MoTa';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Kết luận', N'SCHEMA', N'dbo', N'TABLE', N'KET_QUA', N'COLUMN', N'KetLuan';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Đề nghị', N'SCHEMA', N'dbo', N'TABLE', N'KET_QUA', N'COLUMN', N'DeNghi';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Máy thực hiện', N'SCHEMA', N'dbo', N'TABLE', N'KET_QUA', N'COLUMN', N'IdThietBi';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Bắt đầu thực hiện', N'SCHEMA', N'dbo', N'TABLE', N'KET_QUA', N'COLUMN', N'ThoiGianBatDau';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Kết thúc thực hiện', N'SCHEMA', N'dbo', N'TABLE', N'KET_QUA', N'COLUMN', N'ThoiGianKetThuc';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Số phim in', N'SCHEMA', N'dbo', N'TABLE', N'KET_QUA', N'COLUMN', N'SoPhim';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Loại/khổ phim', N'SCHEMA', N'dbo', N'TABLE', N'KET_QUA', N'COLUMN', N'LoaiPhim';
EXEC sys.sp_addextendedproperty N'MS_Description', N'1 nháp, 2 đã lưu, 3 chờ duyệt, 4 đã duyệt, 5 huỷ duyệt', N'SCHEMA', N'dbo', N'TABLE', N'KET_QUA', N'COLUMN', N'TrangThai';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Thời điểm duyệt', N'SCHEMA', N'dbo', N'TABLE', N'KET_QUA', N'COLUMN', N'NgayDuyet';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Đã ký số', N'SCHEMA', N'dbo', N'TABLE', N'KET_QUA', N'COLUMN', N'DaKySo';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Bản PDF đã ký/đã in', N'SCHEMA', N'dbo', N'TABLE', N'KET_QUA', N'COLUMN', N'IdTaiLieuPdf';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Đã in phiếu', N'SCHEMA', N'dbo', N'TABLE', N'KET_QUA', N'COLUMN', N'DaIn';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Ghi chú', N'SCHEMA', N'dbo', N'TABLE', N'KET_QUA', N'COLUMN', N'GhiChu';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Ngày tạo bản ghi', N'SCHEMA', N'dbo', N'TABLE', N'KET_QUA', N'COLUMN', N'NgayTao';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tài khoản tạo (HT_NGUOI_DUNG.IdTaiKhoan)', N'SCHEMA', N'dbo', N'TABLE', N'KET_QUA', N'COLUMN', N'NguoiTao';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Ngày sửa gần nhất', N'SCHEMA', N'dbo', N'TABLE', N'KET_QUA', N'COLUMN', N'NgaySua';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tài khoản sửa gần nhất', N'SCHEMA', N'dbo', N'TABLE', N'KET_QUA', N'COLUMN', N'NguoiSua';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Những người tham gia kết quả theo vai trò: bác sĩ thực hiện, bác sĩ duyệt, kỹ thuật viên chính/phụ, hội chẩn. Một kết quả có nhiều dòng.', N'SCHEMA', N'dbo', N'TABLE', N'KET_QUA_NHAN_SU';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Khoá chính', N'SCHEMA', N'dbo', N'TABLE', N'KET_QUA_NHAN_SU', N'COLUMN', N'IdNhanSu';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Kết quả', N'SCHEMA', N'dbo', N'TABLE', N'KET_QUA_NHAN_SU', N'COLUMN', N'IdKetQua';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Nhân viên', N'SCHEMA', N'dbo', N'TABLE', N'KET_QUA_NHAN_SU', N'COLUMN', N'IdNhanVien';
EXEC sys.sp_addextendedproperty N'MS_Description', N'1 bác sĩ thực hiện/đọc, 2 bác sĩ duyệt, 3 kỹ thuật viên chính, 4 kỹ thuật viên phụ, 5 điều dưỡng, 6 bác sĩ hội chẩn', N'SCHEMA', N'dbo', N'TABLE', N'KET_QUA_NHAN_SU', N'COLUMN', N'VaiTro';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Thứ tự khi có nhiều người cùng vai trò', N'SCHEMA', N'dbo', N'TABLE', N'KET_QUA_NHAN_SU', N'COLUMN', N'ThuTu';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Thời điểm tham gia', N'SCHEMA', N'dbo', N'TABLE', N'KET_QUA_NHAN_SU', N'COLUMN', N'ThoiGian';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Ghi chú', N'SCHEMA', N'dbo', N'TABLE', N'KET_QUA_NHAN_SU', N'COLUMN', N'GhiChu';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Ảnh được chọn in trên phiếu kết quả và thứ tự in; hỗ trợ cả ảnh DICOM và không phải DICOM.', N'SCHEMA', N'dbo', N'TABLE', N'KET_QUA_ANH';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Khoá chính', N'SCHEMA', N'dbo', N'TABLE', N'KET_QUA_ANH', N'COLUMN', N'IdKetQuaAnh';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Kết quả', N'SCHEMA', N'dbo', N'TABLE', N'KET_QUA_ANH', N'COLUMN', N'IdKetQua';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Ảnh DICOM (một trong hai: IdAnh hoặc IdMedia)', N'SCHEMA', N'dbo', N'TABLE', N'KET_QUA_ANH', N'COLUMN', N'IdAnh';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Ảnh không phải DICOM', N'SCHEMA', N'dbo', N'TABLE', N'KET_QUA_ANH', N'COLUMN', N'IdMedia';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Số thứ tự in trên phiếu', N'SCHEMA', N'dbo', N'TABLE', N'KET_QUA_ANH', N'COLUMN', N'ThuTuIn';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Vùng cắt dạng JSON', N'SCHEMA', N'dbo', N'TABLE', N'KET_QUA_ANH', N'COLUMN', N'VungCat';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Chú thích dưới ảnh', N'SCHEMA', N'dbo', N'TABLE', N'KET_QUA_ANH', N'COLUMN', N'ChuThich';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Chỉ số đo có cấu trúc (số đo thai BPD, HC, AC, FL, EF tim, đường kính khối...), dùng thống kê và vẽ biểu đồ.', N'SCHEMA', N'dbo', N'TABLE', N'KET_QUA_CHI_SO';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Khoá chính', N'SCHEMA', N'dbo', N'TABLE', N'KET_QUA_CHI_SO', N'COLUMN', N'IdChiSo';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Kết quả', N'SCHEMA', N'dbo', N'TABLE', N'KET_QUA_CHI_SO', N'COLUMN', N'IdKetQua';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Mã chỉ số (BPD, HC, AC, FL, EFW, AFI, EF...)', N'SCHEMA', N'dbo', N'TABLE', N'KET_QUA_CHI_SO', N'COLUMN', N'MaChiSo';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tên chỉ số', N'SCHEMA', N'dbo', N'TABLE', N'KET_QUA_CHI_SO', N'COLUMN', N'TenChiSo';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Giá trị số', N'SCHEMA', N'dbo', N'TABLE', N'KET_QUA_CHI_SO', N'COLUMN', N'GiaTri';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Giá trị chữ (ví dụ ngôi thai)', N'SCHEMA', N'dbo', N'TABLE', N'KET_QUA_CHI_SO', N'COLUMN', N'GiaTriChu';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Đơn vị (mm, cm, %, g...)', N'SCHEMA', N'dbo', N'TABLE', N'KET_QUA_CHI_SO', N'COLUMN', N'DonVi';
EXEC sys.sp_addextendedproperty N'MS_Description', N'1 nhập tay, 2 máy gửi (DICOM SR), 3 tự tính', N'SCHEMA', N'dbo', N'TABLE', N'KET_QUA_CHI_SO', N'COLUMN', N'NguonDo';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Nhật ký thay đổi của kết quả: lưu, duyệt, huỷ duyệt, sửa; kèm bản chụp nội dung trước khi sửa.', N'SCHEMA', N'dbo', N'TABLE', N'KET_QUA_LICH_SU';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Khoá chính', N'SCHEMA', N'dbo', N'TABLE', N'KET_QUA_LICH_SU', N'COLUMN', N'IdLichSu';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Kết quả', N'SCHEMA', N'dbo', N'TABLE', N'KET_QUA_LICH_SU', N'COLUMN', N'IdKetQua';
EXEC sys.sp_addextendedproperty N'MS_Description', N'TAO, LUU, GUI_DUYET, DUYET, HUY_DUYET, SUA, IN, KY_SO', N'SCHEMA', N'dbo', N'TABLE', N'KET_QUA_LICH_SU', N'COLUMN', N'HanhDong';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Trạng thái trước', N'SCHEMA', N'dbo', N'TABLE', N'KET_QUA_LICH_SU', N'COLUMN', N'TrangThaiCu';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Trạng thái sau', N'SCHEMA', N'dbo', N'TABLE', N'KET_QUA_LICH_SU', N'COLUMN', N'TrangThaiMoi';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Người thực hiện', N'SCHEMA', N'dbo', N'TABLE', N'KET_QUA_LICH_SU', N'COLUMN', N'IdTaiKhoan';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Thời điểm', N'SCHEMA', N'dbo', N'TABLE', N'KET_QUA_LICH_SU', N'COLUMN', N'ThoiGian';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Bản chụp nội dung trước khi thay đổi (JSON)', N'SCHEMA', N'dbo', N'TABLE', N'KET_QUA_LICH_SU', N'COLUMN', N'NoiDungTruoc';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Lý do (bắt buộc khi huỷ duyệt)', N'SCHEMA', N'dbo', N'TABLE', N'KET_QUA_LICH_SU', N'COLUMN', N'LyDo';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Bảng tổng hợp theo ngày, được tính sẵn bằng công việc đêm, để báo cáo nhanh không phải quét bảng ca chụp lớn.', N'SCHEMA', N'dbo', N'TABLE', N'TK_THONG_KE_NGAY';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Khoá chính', N'SCHEMA', N'dbo', N'TABLE', N'TK_THONG_KE_NGAY', N'COLUMN', N'IdThongKe';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Ngày thống kê (theo ngày chụp)', N'SCHEMA', N'dbo', N'TABLE', N'TK_THONG_KE_NGAY', N'COLUMN', N'Ngay';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Cơ sở', N'SCHEMA', N'dbo', N'TABLE', N'TK_THONG_KE_NGAY', N'COLUMN', N'IdCoSo';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Khoa/phòng thực hiện', N'SCHEMA', N'dbo', N'TABLE', N'TK_THONG_KE_NGAY', N'COLUMN', N'IdKhoaPhong';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Thiết bị', N'SCHEMA', N'dbo', N'TABLE', N'TK_THONG_KE_NGAY', N'COLUMN', N'IdThietBi';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Dịch vụ', N'SCHEMA', N'dbo', N'TABLE', N'TK_THONG_KE_NGAY', N'COLUMN', N'IdDichVu';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Nhóm dịch vụ', N'SCHEMA', N'dbo', N'TABLE', N'TK_THONG_KE_NGAY', N'COLUMN', N'IdNhomDichVu';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Nhân viên (kèm vai trò bên dưới)', N'SCHEMA', N'dbo', N'TABLE', N'TK_THONG_KE_NGAY', N'COLUMN', N'IdNhanVien';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Vai trò của nhân viên (xem KET_QUA_NHAN_SU)', N'SCHEMA', N'dbo', N'TABLE', N'TK_THONG_KE_NGAY', N'COLUMN', N'VaiTro';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Số ca', N'SCHEMA', N'dbo', N'TABLE', N'TK_THONG_KE_NGAY', N'COLUMN', N'SoCa';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Số ảnh', N'SCHEMA', N'dbo', N'TABLE', N'TK_THONG_KE_NGAY', N'COLUMN', N'SoAnh';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tổng dung lượng', N'SCHEMA', N'dbo', N'TABLE', N'TK_THONG_KE_NGAY', N'COLUMN', N'DungLuongByte';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Số kết quả đã duyệt', N'SCHEMA', N'dbo', N'TABLE', N'TK_THONG_KE_NGAY', N'COLUMN', N'SoKetQuaDaDuyet';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Thời gian trung bình từ chụp xong đến duyệt (phút)', N'SCHEMA', N'dbo', N'TABLE', N'TK_THONG_KE_NGAY', N'COLUMN', N'ThoiGianTraKQTrungBinhPhut';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Lúc tính', N'SCHEMA', N'dbo', N'TABLE', N'TK_THONG_KE_NGAY', N'COLUMN', N'TinhLuc';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tài khoản đăng nhập.', N'SCHEMA', N'dbo', N'TABLE', N'HT_NGUOI_DUNG';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Khoá chính', N'SCHEMA', N'dbo', N'TABLE', N'HT_NGUOI_DUNG', N'COLUMN', N'IdTaiKhoan';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tên đăng nhập, duy nhất', N'SCHEMA', N'dbo', N'TABLE', N'HT_NGUOI_DUNG', N'COLUMN', N'TenDangNhap';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Mật khẩu đã băm (không lưu mật khẩu gốc)', N'SCHEMA', N'dbo', N'TABLE', N'HT_NGUOI_DUNG', N'COLUMN', N'MatKhauHash';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Nhân viên tương ứng', N'SCHEMA', N'dbo', N'TABLE', N'HT_NGUOI_DUNG', N'COLUMN', N'IdNhanVien';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Cơ sở mặc định', N'SCHEMA', N'dbo', N'TABLE', N'HT_NGUOI_DUNG', N'COLUMN', N'IdCoSo';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Lần đăng nhập gần nhất', N'SCHEMA', N'dbo', N'TABLE', N'HT_NGUOI_DUNG', N'COLUMN', N'LanDangNhapCuoi';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Số lần sai liên tiếp', N'SCHEMA', N'dbo', N'TABLE', N'HT_NGUOI_DUNG', N'COLUMN', N'SoLanSaiMatKhau';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tài khoản bị khoá đến lúc', N'SCHEMA', N'dbo', N'TABLE', N'HT_NGUOI_DUNG', N'COLUMN', N'KhoaDen';
EXEC sys.sp_addextendedproperty N'MS_Description', N'1 hoạt động, 0 khoá', N'SCHEMA', N'dbo', N'TABLE', N'HT_NGUOI_DUNG', N'COLUMN', N'TrangThai';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Ngày tạo bản ghi', N'SCHEMA', N'dbo', N'TABLE', N'HT_NGUOI_DUNG', N'COLUMN', N'NgayTao';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tài khoản tạo (HT_NGUOI_DUNG.IdTaiKhoan)', N'SCHEMA', N'dbo', N'TABLE', N'HT_NGUOI_DUNG', N'COLUMN', N'NguoiTao';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Ngày sửa gần nhất', N'SCHEMA', N'dbo', N'TABLE', N'HT_NGUOI_DUNG', N'COLUMN', N'NgaySua';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tài khoản sửa gần nhất', N'SCHEMA', N'dbo', N'TABLE', N'HT_NGUOI_DUNG', N'COLUMN', N'NguoiSua';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Vai trò phân quyền (bác sĩ đọc, kỹ thuật viên, quản trị...).', N'SCHEMA', N'dbo', N'TABLE', N'HT_VAI_TRO';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Khoá chính', N'SCHEMA', N'dbo', N'TABLE', N'HT_VAI_TRO', N'COLUMN', N'IdVaiTro';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Mã vai trò, duy nhất', N'SCHEMA', N'dbo', N'TABLE', N'HT_VAI_TRO', N'COLUMN', N'MaVaiTro';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tên vai trò', N'SCHEMA', N'dbo', N'TABLE', N'HT_VAI_TRO', N'COLUMN', N'TenVaiTro';
EXEC sys.sp_addextendedproperty N'MS_Description', N'1 hoạt động, 0 ngưng', N'SCHEMA', N'dbo', N'TABLE', N'HT_VAI_TRO', N'COLUMN', N'TrangThai';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Gán vai trò cho tài khoản.', N'SCHEMA', N'dbo', N'TABLE', N'HT_NGUOI_DUNG_VAI_TRO';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tài khoản', N'SCHEMA', N'dbo', N'TABLE', N'HT_NGUOI_DUNG_VAI_TRO', N'COLUMN', N'IdTaiKhoan';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Vai trò', N'SCHEMA', N'dbo', N'TABLE', N'HT_NGUOI_DUNG_VAI_TRO', N'COLUMN', N'IdVaiTro';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Quyền của vai trò (mã quyền dạng chuỗi, ví dụ KETQUA.DUYET, CACA.XEM).', N'SCHEMA', N'dbo', N'TABLE', N'HT_VAI_TRO_QUYEN';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Vai trò', N'SCHEMA', N'dbo', N'TABLE', N'HT_VAI_TRO_QUYEN', N'COLUMN', N'IdVaiTro';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Mã quyền', N'SCHEMA', N'dbo', N'TABLE', N'HT_VAI_TRO_QUYEN', N'COLUMN', N'MaQuyen';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Nhật ký truy cập dữ liệu bệnh nhân (ai xem, in, xuất, sửa), theo tinh thần IHE ATNA. Chia vùng theo tháng.', N'SCHEMA', N'dbo', N'TABLE', N'HT_NHAT_KY_TRUY_CAP';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Khoá chính', N'SCHEMA', N'dbo', N'TABLE', N'HT_NHAT_KY_TRUY_CAP', N'COLUMN', N'IdNhatKy';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Thời điểm', N'SCHEMA', N'dbo', N'TABLE', N'HT_NHAT_KY_TRUY_CAP', N'COLUMN', N'ThoiGian';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Người thực hiện', N'SCHEMA', N'dbo', N'TABLE', N'HT_NHAT_KY_TRUY_CAP', N'COLUMN', N'IdTaiKhoan';
EXEC sys.sp_addextendedproperty N'MS_Description', N'XEM_CA, XEM_ANH, IN, XUAT, SUA_KET_QUA, DUYET, DANG_NHAP, TAI_FILE...', N'SCHEMA', N'dbo', N'TABLE', N'HT_NHAT_KY_TRUY_CAP', N'COLUMN', N'HanhDong';
EXEC sys.sp_addextendedproperty N'MS_Description', N'BENH_NHAN, CA_CHUP, KET_QUA, MEDIA, TAI_LIEU', N'SCHEMA', N'dbo', N'TABLE', N'HT_NHAT_KY_TRUY_CAP', N'COLUMN', N'LoaiDoiTuong';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Khoá đối tượng bị truy cập', N'SCHEMA', N'dbo', N'TABLE', N'HT_NHAT_KY_TRUY_CAP', N'COLUMN', N'IdDoiTuong';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Địa chỉ IP người dùng', N'SCHEMA', N'dbo', N'TABLE', N'HT_NHAT_KY_TRUY_CAP', N'COLUMN', N'IPClient';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Trình duyệt/ứng dụng', N'SCHEMA', N'dbo', N'TABLE', N'HT_NHAT_KY_TRUY_CAP', N'COLUMN', N'UserAgent';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Chi tiết thêm', N'SCHEMA', N'dbo', N'TABLE', N'HT_NHAT_KY_TRUY_CAP', N'COLUMN', N'ChiTiet';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tham số cấu hình hệ thống dạng khoá - giá trị.', N'SCHEMA', N'dbo', N'TABLE', N'HT_THAM_SO';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Mã tham số', N'SCHEMA', N'dbo', N'TABLE', N'HT_THAM_SO', N'COLUMN', N'MaThamSo';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Giá trị', N'SCHEMA', N'dbo', N'TABLE', N'HT_THAM_SO', N'COLUMN', N'GiaTri';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Ý nghĩa', N'SCHEMA', N'dbo', N'TABLE', N'HT_THAM_SO', N'COLUMN', N'MoTa';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Lần sửa gần nhất', N'SCHEMA', N'dbo', N'TABLE', N'HT_THAM_SO', N'COLUMN', N'NgaySua';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Nhật ký trao đổi với HIS, LIS, VNIO, HL7: gửi/nhận chỉ định, đẩy kết quả. Dùng đối soát và gửi lại khi lỗi.', N'SCHEMA', N'dbo', N'TABLE', N'TICH_HOP_NHAT_KY';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Khoá chính', N'SCHEMA', N'dbo', N'TABLE', N'TICH_HOP_NHAT_KY', N'COLUMN', N'IdNhatKy';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Thời điểm', N'SCHEMA', N'dbo', N'TABLE', N'TICH_HOP_NHAT_KY', N'COLUMN', N'ThoiGian';
EXEC sys.sp_addextendedproperty N'MS_Description', N'HIS, LIS, VNIO, HL7...', N'SCHEMA', N'dbo', N'TABLE', N'TICH_HOP_NHAT_KY', N'COLUMN', N'HeThong';
EXEC sys.sp_addextendedproperty N'MS_Description', N'1 nhận vào, 2 gửi đi', N'SCHEMA', N'dbo', N'TABLE', N'TICH_HOP_NHAT_KY', N'COLUMN', N'HuongGui';
EXEC sys.sp_addextendedproperty N'MS_Description', N'ORM (chỉ định), ORU (kết quả), API...', N'SCHEMA', N'dbo', N'TABLE', N'TICH_HOP_NHAT_KY', N'COLUMN', N'LoaiThongDiep';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Mã chỉ định/kết quả liên quan', N'SCHEMA', N'dbo', N'TABLE', N'TICH_HOP_NHAT_KY', N'COLUMN', N'MaThamChieu';
EXEC sys.sp_addextendedproperty N'MS_Description', N'1 thành công, 2 lỗi, 3 chờ gửi lại', N'SCHEMA', N'dbo', N'TABLE', N'TICH_HOP_NHAT_KY', N'COLUMN', N'TrangThai';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Số lần gửi lại', N'SCHEMA', N'dbo', N'TABLE', N'TICH_HOP_NHAT_KY', N'COLUMN', N'SoLanThu';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Nội dung thông điệp', N'SCHEMA', N'dbo', N'TABLE', N'TICH_HOP_NHAT_KY', N'COLUMN', N'NoiDung';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Phản hồi/lỗi', N'SCHEMA', N'dbo', N'TABLE', N'TICH_HOP_NHAT_KY', N'COLUMN', N'KetQuaPhanHoi';
GO

-- Cấu hình cá nhân theo người dùng (xem docs/migrations/2026-12-12-cau-hinh-nguoi-dung.sql)
CREATE TABLE dbo.HT_CAU_HINH_NGUOI_DUNG
(
    IdCauHinh   bigint IDENTITY(1,1) NOT NULL,
    TenDangNhap varchar(50)   NOT NULL,
    MaCauHinh   varchar(50)   NOT NULL,
    GiaTri      nvarchar(max) NOT NULL,
    NgaySua     datetime2(0)  NOT NULL CONSTRAINT DF_HT_CAU_HINH_NGUOI_DUNG_NgaySua DEFAULT (SYSDATETIME()),
    CONSTRAINT PK_HT_CAU_HINH_NGUOI_DUNG PRIMARY KEY (IdCauHinh),
    CONSTRAINT UQ_HT_CAU_HINH_NGUOI_DUNG UNIQUE (TenDangNhap, MaCauHinh),
    CONSTRAINT CK_HT_CAU_HINH_NGUOI_DUNG_Json CHECK (ISJSON(GiaTri) = 1)
);
GO
