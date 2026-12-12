/*
  Thay DM_MAU_KET_QUA (chưa có dữ liệu) bằng 3 bảng:
    DM_MAU_IN_KET_QUA          mẫu in kết quả (tệp Word mẫu + kích thước các ảnh trên mẫu)
    DM_VUNG_KHAO_SAT           vùng khảo sát = mẫu nội dung mô tả/kết luận/đề nghị
    DM_VUNG_KHAO_SAT_MAU_IN    gắn vùng khảo sát với các mẫu in
  KET_QUA.IdMau đổi tên thành IdVungKhaoSat và trỏ sang DM_VUNG_KHAO_SAT.
  Chạy trên PACS_RIS đã có thiết kế gốc; chỉ chạy khi DM_MAU_KET_QUA và KET_QUA còn rỗng.
*/
IF EXISTS (SELECT 1 FROM dbo.DM_MAU_KET_QUA) OR EXISTS (SELECT 1 FROM dbo.KET_QUA) RAISERROR(N'DM_MAU_KET_QUA hoặc KET_QUA đã có dữ liệu, dừng.', 16, 1);
GO
ALTER TABLE dbo.KET_QUA DROP CONSTRAINT FK_KET_QUA_IdMau;
DROP TABLE dbo.DM_MAU_KET_QUA;
GO
CREATE TABLE dbo.DM_MAU_IN_KET_QUA
(
    IdMauIn      int IDENTITY(1,1) NOT NULL,
    MaMau        nvarchar(100)     NOT NULL,
    TenMau       nvarchar(200)     NOT NULL,
    Stt          int               NOT NULL CONSTRAINT DF_DM_MAU_IN_KET_QUA_Stt DEFAULT (0),
    MoTaThem     nvarchar(500)     NULL,
    TrangThai    tinyint           NOT NULL CONSTRAINT DF_DM_MAU_IN_KET_QUA_TrangThai DEFAULT (1),
    NgayTao      datetime2(0)      NOT NULL CONSTRAINT DF_DM_MAU_IN_KET_QUA_NgayTao DEFAULT (SYSDATETIME()),
    NguoiTao     int               NULL,
    NgaySua      datetime2(0)      NULL,
    NguoiSua     int               NULL,
    CONSTRAINT PK_DM_MAU_IN_KET_QUA PRIMARY KEY (IdMauIn)
);
CREATE UNIQUE INDEX UQ_DM_MAU_IN_KET_QUA_Ma ON dbo.DM_MAU_IN_KET_QUA (MaMau);

CREATE TABLE dbo.DM_VUNG_KHAO_SAT
(
    IdVung               int IDENTITY(1,1) NOT NULL,
    MaVung               varchar(30)       NOT NULL,
    TenVung              nvarchar(200)     NOT NULL,
    IdNhomDichVu         int               NULL,
    KichThuocAnh         nvarchar(200)     NULL,
    KyThuat              nvarchar(2000)    NULL,
    MoTa                 nvarchar(max)     NULL,
    KetLuan              nvarchar(2000)    NULL,
    DeNghi               nvarchar(1000)    NULL,
    ChoPhepNhapLienTuc   bit               NOT NULL CONSTRAINT DF_DM_VUNG_KHAO_SAT_LienTuc DEFAULT (0),
    HienKetLuanDeNghi    bit               NOT NULL CONSTRAINT DF_DM_VUNG_KHAO_SAT_HienKL DEFAULT (1),
    Stt                  int               NOT NULL CONSTRAINT DF_DM_VUNG_KHAO_SAT_Stt DEFAULT (0),
    TrangThai            tinyint           NOT NULL CONSTRAINT DF_DM_VUNG_KHAO_SAT_TrangThai DEFAULT (1),
    NgayTao              datetime2(0)      NOT NULL CONSTRAINT DF_DM_VUNG_KHAO_SAT_NgayTao DEFAULT (SYSDATETIME()),
    NguoiTao             int               NULL,
    NgaySua              datetime2(0)      NULL,
    NguoiSua             int               NULL,
    CONSTRAINT PK_DM_VUNG_KHAO_SAT PRIMARY KEY (IdVung),
    CONSTRAINT FK_DM_VUNG_KHAO_SAT_IdNhomDichVu FOREIGN KEY (IdNhomDichVu) REFERENCES dbo.DM_NHOM_DICH_VU (IdNhomDichVu)
);
CREATE UNIQUE INDEX UQ_DM_VUNG_KHAO_SAT_Ma ON dbo.DM_VUNG_KHAO_SAT (MaVung);
CREATE INDEX IX_DM_VUNG_KHAO_SAT_Nhom ON dbo.DM_VUNG_KHAO_SAT (IdNhomDichVu, Stt);

CREATE TABLE dbo.DM_VUNG_KHAO_SAT_MAU_IN
(
    IdVung    int NOT NULL,
    IdMauIn   int NOT NULL,
    MacDinh   bit NOT NULL CONSTRAINT DF_DM_VUNG_KHAO_SAT_MAU_IN_MacDinh DEFAULT (0),
    CONSTRAINT PK_DM_VUNG_KHAO_SAT_MAU_IN PRIMARY KEY (IdVung, IdMauIn),
    CONSTRAINT FK_DM_VUNG_KHAO_SAT_MAU_IN_IdVung FOREIGN KEY (IdVung) REFERENCES dbo.DM_VUNG_KHAO_SAT (IdVung),
    CONSTRAINT FK_DM_VUNG_KHAO_SAT_MAU_IN_IdMauIn FOREIGN KEY (IdMauIn) REFERENCES dbo.DM_MAU_IN_KET_QUA (IdMauIn)
);
GO
EXEC sp_rename N'dbo.KET_QUA.IdMau', N'IdVungKhaoSat', N'COLUMN';
ALTER TABLE dbo.KET_QUA ADD CONSTRAINT FK_KET_QUA_IdVungKhaoSat FOREIGN KEY (IdVungKhaoSat) REFERENCES dbo.DM_VUNG_KHAO_SAT (IdVung);
GO
EXEC sys.sp_updateextendedproperty N'MS_Description', N'Vùng khảo sát (mẫu nội dung) đã dùng', N'SCHEMA', N'dbo', N'TABLE', N'KET_QUA', N'COLUMN', N'IdVungKhaoSat';
GO
DECLARE @t sysname, @c sysname, @d nvarchar(500), @sql nvarchar(max) = N'';
DECLARE cur CURSOR LOCAL FAST_FORWARD FOR SELECT * FROM (VALUES
 (N'DM_MAU_IN_KET_QUA', NULL, N'Mẫu in kết quả: tệp Word mẫu dùng khi in kết quả, kèm kích thước các ảnh đặt trên mẫu.'),
 (N'DM_MAU_IN_KET_QUA', N'IdMauIn', N'Khoá chính'),
 (N'DM_MAU_IN_KET_QUA', N'MaMau', N'Mã mẫu, thường là tên tệp mẫu (ví dụ maudoc_2anh.doc), duy nhất'),
 (N'DM_MAU_IN_KET_QUA', N'TenMau', N'Tên mẫu hiển thị'),
 (N'DM_MAU_IN_KET_QUA', N'Stt', N'Số thứ tự hiển thị'),
 (N'DM_MAU_IN_KET_QUA', N'MoTaThem', N'Kích thước các ảnh trên mẫu, dạng RộngxCao phân cách bằng dấu chấm phẩy: 100x200;300x400 nghĩa là ảnh 1 là 100x200, ảnh 2 là 300x400'),
 (N'DM_MAU_IN_KET_QUA', N'TrangThai', N'1 đang dùng, 0 ngưng'),
 (N'DM_MAU_IN_KET_QUA', N'NgayTao', N'Ngày tạo bản ghi'),
 (N'DM_MAU_IN_KET_QUA', N'NguoiTao', N'Tài khoản tạo (HT_NGUOI_DUNG.IdTaiKhoan)'),
 (N'DM_MAU_IN_KET_QUA', N'NgaySua', N'Ngày sửa gần nhất'),
 (N'DM_MAU_IN_KET_QUA', N'NguoiSua', N'Tài khoản sửa gần nhất'),
 (N'DM_VUNG_KHAO_SAT', NULL, N'Vùng khảo sát: mẫu nội dung mô tả, kết luận, đề nghị có sẵn để bác sĩ chọn rồi sửa lại khi nhập kết quả.'),
 (N'DM_VUNG_KHAO_SAT', N'IdVung', N'Khoá chính'),
 (N'DM_VUNG_KHAO_SAT', N'MaVung', N'Mã vùng khảo sát, duy nhất'),
 (N'DM_VUNG_KHAO_SAT', N'TenVung', N'Tên vùng khảo sát'),
 (N'DM_VUNG_KHAO_SAT', N'IdNhomDichVu', N'Loại dịch vụ áp dụng (siêu âm, X-quang...); trống là dùng chung'),
 (N'DM_VUNG_KHAO_SAT', N'KichThuocAnh', N'Kích thước ảnh gợi ý khi in, dạng RộngxCao'),
 (N'DM_VUNG_KHAO_SAT', N'KyThuat', N'Nội dung kỹ thuật mặc định'),
 (N'DM_VUNG_KHAO_SAT', N'MoTa', N'Nội dung mô tả mặc định (HTML)'),
 (N'DM_VUNG_KHAO_SAT', N'KetLuan', N'Kết luận mặc định'),
 (N'DM_VUNG_KHAO_SAT', N'DeNghi', N'Đề nghị mặc định'),
 (N'DM_VUNG_KHAO_SAT', N'ChoPhepNhapLienTuc', N'Cho phép nhập liên tục nhiều vùng này trong một kết quả'),
 (N'DM_VUNG_KHAO_SAT', N'HienKetLuanDeNghi', N'Hiển thị ô Kết luận và Đề nghị khi nhập kết quả'),
 (N'DM_VUNG_KHAO_SAT', N'Stt', N'Số thứ tự hiển thị'),
 (N'DM_VUNG_KHAO_SAT', N'TrangThai', N'1 hiệu lực, 0 ngưng'),
 (N'DM_VUNG_KHAO_SAT', N'NgayTao', N'Ngày tạo bản ghi'),
 (N'DM_VUNG_KHAO_SAT', N'NguoiTao', N'Tài khoản tạo (HT_NGUOI_DUNG.IdTaiKhoan)'),
 (N'DM_VUNG_KHAO_SAT', N'NgaySua', N'Ngày sửa gần nhất'),
 (N'DM_VUNG_KHAO_SAT', N'NguoiSua', N'Tài khoản sửa gần nhất'),
 (N'DM_VUNG_KHAO_SAT_MAU_IN', NULL, N'Gắn vùng khảo sát với các mẫu in kết quả được phép dùng.'),
 (N'DM_VUNG_KHAO_SAT_MAU_IN', N'IdVung', N'Vùng khảo sát'),
 (N'DM_VUNG_KHAO_SAT_MAU_IN', N'IdMauIn', N'Mẫu in kết quả'),
 (N'DM_VUNG_KHAO_SAT_MAU_IN', N'MacDinh', N'Mẫu in mặc định của vùng khảo sát')
) v(t, c, d);
OPEN cur; FETCH NEXT FROM cur INTO @t, @c, @d;
WHILE @@FETCH_STATUS = 0
BEGIN
    IF @c IS NULL EXEC sys.sp_addextendedproperty N'MS_Description', @d, N'SCHEMA', N'dbo', N'TABLE', @t;
    ELSE EXEC sys.sp_addextendedproperty N'MS_Description', @d, N'SCHEMA', N'dbo', N'TABLE', @t, N'COLUMN', @c;
    FETCH NEXT FROM cur INTO @t, @c, @d;
END
CLOSE cur; DEALLOCATE cur;
GO
