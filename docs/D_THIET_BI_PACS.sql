/*
  ĐỀ XUẤT - CHƯA CHẠY TRÊN MÁY CHỦ.
  Danh mục thiết bị PACS có AE Title + Modality, và nối RIS_STUDY với thiết bị.
  Xem tài liệu RIS_Tai_lieu_CSDL.docx, mục 5. Chạy thử trên bản sao CSDL trước.
  Chạy từng khối (GO) theo thứ tự.
*/
USE RIS;
GO

/* ---------- 1. Bảng danh mục thiết bị ---------- */
IF OBJECT_ID('dbo.D_THIET_BI_PACS') IS NULL
BEGIN
    CREATE TABLE dbo.D_THIET_BI_PACS
    (
        IdThietBi             int IDENTITY(1,1) NOT NULL CONSTRAINT PK_D_THIET_BI_PACS PRIMARY KEY,
        MaThietBi             nvarchar(50)  NOT NULL,
        TenThietBi            nvarchar(200) NOT NULL,
        AETitle               varchar(16)   NOT NULL,   -- DICOM AE: tối đa 16 ký tự
        Modality              varchar(16)   NOT NULL,   -- DX, CR, CT, MR, US, ...
        StationName           varchar(16)   NULL,       -- 0008,1010
        Manufacturer          nvarchar(64)  NULL,       -- 0008,0070
        ManufacturerModelName nvarchar(64)  NULL,       -- 0008,1090
        DeviceSerialNumber    nvarchar(64)  NULL,       -- 0018,1000
        IPAddress             varchar(45)   NULL,
        Port                  int           NULL,
        IdLoaiDvu             int           NULL,       -- D_LOAI_DVU
        IdKhoa                int           NULL,
        MaPhong               nvarchar(20)  NULL,
        WorklistEnabled       bit           NOT NULL CONSTRAINT DF_DTBP_WL DEFAULT (0),
        MppsEnabled           bit           NOT NULL CONSTRAINT DF_DTBP_MPPS DEFAULT (0),
        ThuMucLuuAnh          nvarchar(500) NULL,
        NgayLapDat            date          NULL,
        TrangThai             tinyint       NOT NULL CONSTRAINT DF_DTBP_TT DEFAULT (1),
        Stt                   int           NOT NULL CONSTRAINT DF_DTBP_STT DEFAULT (0),
        GhiChu                nvarchar(500) NULL,
        IdThietBiCu           int           NULL,       -- D_THIET_BI.IdThietBi (chuyển dữ liệu cũ)
        NgayTao               datetime      NOT NULL CONSTRAINT DF_DTBP_NT DEFAULT (GETDATE()),
        NguoiTao              nvarchar(50)  NOT NULL CONSTRAINT DF_DTBP_NGT DEFAULT (N'system'),
        NgaySua               datetime      NULL,
        NguoiSua              nvarchar(50)  NULL,
        CONSTRAINT UQ_DTBP_AETitle UNIQUE (AETitle),
        CONSTRAINT UQ_DTBP_MaThietBi UNIQUE (MaThietBi),
        CONSTRAINT CK_DTBP_AETitle CHECK (AETitle = LTRIM(RTRIM(AETitle)) AND LEN(AETitle) BETWEEN 1 AND 16),
        CONSTRAINT CK_DTBP_Modality CHECK (Modality IN ('DX','CR','CT','MR','US','XA','RF','MG','NM','PT','ES','OT','ECG','AU','BMD')),
        CONSTRAINT CK_DTBP_TrangThai CHECK (TrangThai IN (0,1))
    );
    CREATE INDEX IX_DTBP_Modality ON dbo.D_THIET_BI_PACS (Modality, TrangThai);

    EXEC sys.sp_addextendedproperty N'MS_Description', N'Danh mục thiết bị PACS (AE Title, Modality)', N'SCHEMA', N'dbo', N'TABLE', N'D_THIET_BI_PACS';
    EXEC sys.sp_addextendedproperty N'MS_Description', N'AE Title DICOM, duy nhất, tối đa 16 ký tự', N'SCHEMA', N'dbo', N'TABLE', N'D_THIET_BI_PACS', N'COLUMN', N'AETitle';
    EXEC sys.sp_addextendedproperty N'MS_Description', N'Mã modality DICOM: DX, CR, CT, MR, US, ...', N'SCHEMA', N'dbo', N'TABLE', N'D_THIET_BI_PACS', N'COLUMN', N'Modality';
END
GO

/* ---------- 2. Dữ liệu ban đầu: hai AE đang thực tế gửi ảnh (cần xác nhận tên máy, hãng, phòng) ---------- */
INSERT dbo.D_THIET_BI_PACS (MaThietBi, TenThietBi, AETitle, Modality, GhiChu)
SELECT v.Ma, v.Ten, v.AE, 'DX', N'Tạo tự động từ RIS_STUDY.AETITLE - cần bổ sung thông tin máy'
FROM (VALUES ('DX-XMARUM', N'Máy X-quang (XMARUM)', 'XMARUM'),
             ('DX-MIPACS', N'Máy X-quang (MIPACS)', 'MIPACS')) v(Ma, Ten, AE)
WHERE NOT EXISTS (SELECT 1 FROM dbo.D_THIET_BI_PACS t WHERE t.AETitle = v.AE);
GO

/* ---------- 3. Nối ca chụp / series với thiết bị ---------- */
IF COL_LENGTH('dbo.RIS_STUDY', 'IdThietBi') IS NULL ALTER TABLE dbo.RIS_STUDY  ADD IdThietBi int NULL;
IF COL_LENGTH('dbo.RIS_SERIES','IdThietBi') IS NULL ALTER TABLE dbo.RIS_SERIES ADD IdThietBi int NULL;
GO
ALTER TABLE dbo.RIS_STUDY  ADD CONSTRAINT FK_RIS_STUDY_THIETBI  FOREIGN KEY (IdThietBi) REFERENCES dbo.D_THIET_BI_PACS (IdThietBi);
ALTER TABLE dbo.RIS_SERIES ADD CONSTRAINT FK_RIS_SERIES_THIETBI FOREIGN KEY (IdThietBi) REFERENCES dbo.D_THIET_BI_PACS (IdThietBi);
GO
-- Điền ngược cho dữ liệu hiện có theo AE Title
UPDATE s SET s.IdThietBi = t.IdThietBi
FROM dbo.RIS_STUDY s JOIN dbo.D_THIET_BI_PACS t ON t.AETitle = LTRIM(RTRIM(s.AETITLE))
WHERE s.IdThietBi IS NULL;
UPDATE se SET se.IdThietBi = s.IdThietBi
FROM dbo.RIS_SERIES se JOIN dbo.RIS_STUDY s ON s.ID_PHIEU = se.Study_Inc_ID
WHERE se.IdThietBi IS NULL AND s.IdThietBi IS NOT NULL;
GO

/* ---------- 4. Chỉ mục đề xuất cho các bảng lõi (hiện chỉ có khoá chính) ---------- */
-- Kiểm tra trùng trước khi tạo chỉ mục UNIQUE:
--   SELECT STUDY_INSTANSE_UID, COUNT(*) FROM RIS_STUDY GROUP BY STUDY_INSTANSE_UID HAVING COUNT(*) > 1;
--   SELECT Sop_UID, COUNT(*) FROM RIS_IMAGES GROUP BY Sop_UID HAVING COUNT(*) > 1;
CREATE INDEX IX_RIS_STUDY_NgayChup ON dbo.RIS_STUDY (Study_Date_Time) INCLUDE (PID, ID_BNHAN, Acc_Num);
CREATE INDEX IX_RIS_STUDY_PID      ON dbo.RIS_STUDY (PID);
CREATE INDEX IX_RIS_STUDY_AccNum   ON dbo.RIS_STUDY (Acc_Num);
CREATE INDEX IX_RIS_STUDY_UID      ON dbo.RIS_STUDY (STUDY_INSTANSE_UID);   -- đổi thành UNIQUE sau khi kiểm tra trùng
CREATE INDEX IX_RIS_SERIES_StudyUID ON dbo.RIS_SERIES (Series_Study_UID);
CREATE INDEX IX_RIS_IMAGES_StudyUID ON dbo.RIS_IMAGES (Study_UID);
CREATE INDEX IX_RIS_IMAGES_SopUID   ON dbo.RIS_IMAGES (Sop_UID);            -- đổi thành UNIQUE sau khi kiểm tra trùng
GO
