/*
  Cấu hình cá nhân theo người dùng (để bác sĩ ngồi máy nào cũng giống nhau) + cấu hình mặc định cấp hệ thống.
  - HT_CAU_HINH_NGUOI_DUNG: mỗi (tên đăng nhập, mã cấu hình) một dòng, giá trị là JSON.
    Khoá theo TenDangNhap (không theo IdTaiKhoan) để tài khoản HIS đăng nhập kiểu cũ cũng lưu được.
    Mã cấu hình hiện có: viewer.config (cấu hình viewer), viewer.hotkeys (phím tắt).
  - Mặc định cấp hệ thống nằm ở HT_THAM_SO, mã VIEWER.CAU_HINH_HE_THONG (JSON). Cột GiaTri nới thành nvarchar(max) để chứa JSON.
  Thứ tự áp dụng: mặc định trong code < cấu hình hệ thống < cấu hình cá nhân.
*/
IF OBJECT_ID('dbo.HT_CAU_HINH_NGUOI_DUNG') IS NULL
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
ALTER TABLE dbo.HT_THAM_SO ALTER COLUMN GiaTri nvarchar(max) NULL;
GO
EXEC sys.sp_addextendedproperty N'MS_Description', N'Cấu hình cá nhân theo người dùng (JSON), dùng chung mọi máy mà người đó đăng nhập.', N'SCHEMA', N'dbo', N'TABLE', N'HT_CAU_HINH_NGUOI_DUNG';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Tên đăng nhập (JWT sub)', N'SCHEMA', N'dbo', N'TABLE', N'HT_CAU_HINH_NGUOI_DUNG', N'COLUMN', N'TenDangNhap';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Mã cấu hình: viewer.config, viewer.hotkeys', N'SCHEMA', N'dbo', N'TABLE', N'HT_CAU_HINH_NGUOI_DUNG', N'COLUMN', N'MaCauHinh';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Nội dung cấu hình, JSON', N'SCHEMA', N'dbo', N'TABLE', N'HT_CAU_HINH_NGUOI_DUNG', N'COLUMN', N'GiaTri';
GO
