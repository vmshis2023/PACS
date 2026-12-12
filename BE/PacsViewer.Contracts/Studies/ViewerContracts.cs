namespace PacsViewer.Contracts.Studies;

/// <summary>Ca chụp đầy đủ để mở viewer: cây Study → Series → Images (thứ tự lát đã sắp).</summary>
public sealed record ViewerStudy(
    int StudyId,
    string StudyUid,
    string PatientId,
    string PatientName,
    string Description,
    string StudyDate,
    IReadOnlyList<ViewerSeries> Series);

public sealed record ViewerSeries(
    string SeriesUid,
    string SeriesNumber,
    string Modality,
    string Description,
    IReadOnlyList<ViewerImage> Images);

public sealed record ViewerImage(string SopUid, int ImageNumber, int NumberOfFrames);
