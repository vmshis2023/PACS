namespace PacsViewer.Contracts.Studies;

/// <summary>Bộ lọc danh sách ca chụp; ánh xạ sang tham số thủ tục Web_GetStudyList.</summary>
public sealed record StudyListQuery(
    DateTime? FromDate,
    DateTime? ToDate,
    string? PatientId,
    string? PatientName,
    string? AccessionNumber,
    string[]? Modalities);

/// <summary>Một ca chụp (từ Web_GetStudyList), đặt tên gọn cho FE.</summary>
public sealed record StudyListItem(
    int? StudyId,            // ID_PHIEU
    string? AccessionNumber, // Accession Number = RIS_STUDY.Acc_Num
    int? PatientKey,         // ID_BNHAN
    string? PatientId,       // PID
    string? PatientName,     // TEN_BNHAN
    string? Gender,          // GTINH (Nam/Nữ/Khác)
    int? Age,                // Tuoi
    string? BirthDate,       // NGAY_SINH (dd/MM/yyyy)
    string? Address,         // DIA_CHI
    string? StudyDate,       // Study_Date_Time (dd/MM/yyyy)
    string? Description,     // Study_Description
    string? Modality,        // Modality_Name
    string? Machine,         // Machine_Name
    string? Directory,       // Study_Directory
    int? SeriesCount,        // Study_Series (không đáng tin theo khảo sát)
    int? ImageCount,         // Study_Images (không đáng tin theo khảo sát)
    bool Viewed,             // Study_View_Status
    bool HasDiagnostic,      // Study_Diagnostic_Id > 0
    DateTime? CreatedAt);    // DateCreated
