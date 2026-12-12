/*
  Thêm mã HIS để đồng bộ danh mục từ HIS sang RIS (khớp theo mã HIS, không theo tên).
  Có sẵn: DM_KHOA_PHONG.MaHIS, DM_NHAN_VIEN.MaHIS, DM_DICH_VU.MaDichVuHIS.
  Thêm mới: DM_NHOM_DICH_VU.MaHIS, DM_VUNG_KHAO_SAT.MaHIS.
  Mỗi mã HIS là duy nhất (bỏ qua dòng chưa có mã) để đồng bộ chạy lại nhiều lần không sinh trùng.
*/
IF COL_LENGTH('dbo.DM_NHOM_DICH_VU', 'MaHIS') IS NULL ALTER TABLE dbo.DM_NHOM_DICH_VU ADD MaHIS varchar(50) NULL;
IF COL_LENGTH('dbo.DM_VUNG_KHAO_SAT', 'MaHIS') IS NULL ALTER TABLE dbo.DM_VUNG_KHAO_SAT ADD MaHIS varchar(50) NULL;
GO
CREATE UNIQUE INDEX UQ_DM_KHOA_PHONG_MaHIS ON dbo.DM_KHOA_PHONG (IdCoSo, MaHIS) WHERE MaHIS IS NOT NULL;
CREATE UNIQUE INDEX UQ_DM_NHAN_VIEN_MaHIS ON dbo.DM_NHAN_VIEN (MaHIS) WHERE MaHIS IS NOT NULL;
CREATE UNIQUE INDEX UQ_DM_NHOM_DICH_VU_MaHIS ON dbo.DM_NHOM_DICH_VU (MaHIS) WHERE MaHIS IS NOT NULL;
CREATE UNIQUE INDEX UQ_DM_DICH_VU_MaHIS ON dbo.DM_DICH_VU (MaDichVuHIS) WHERE MaDichVuHIS IS NOT NULL;
CREATE UNIQUE INDEX UQ_DM_VUNG_KHAO_SAT_MaHIS ON dbo.DM_VUNG_KHAO_SAT (MaHIS) WHERE MaHIS IS NOT NULL;
GO
EXEC sys.sp_addextendedproperty N'MS_Description', N'Mã nhóm dịch vụ bên HIS, dùng đồng bộ danh mục', N'SCHEMA', N'dbo', N'TABLE', N'DM_NHOM_DICH_VU', N'COLUMN', N'MaHIS';
EXEC sys.sp_addextendedproperty N'MS_Description', N'Mã vùng khảo sát bên HIS, dùng đồng bộ danh mục', N'SCHEMA', N'dbo', N'TABLE', N'DM_VUNG_KHAO_SAT', N'COLUMN', N'MaHIS';
GO
