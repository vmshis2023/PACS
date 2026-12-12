using Dapper;
using PacsViewer.Application.Common.Interfaces;
using PacsViewer.Contracts.Studies;

namespace PacsViewer.Infrastructure.Persistence;

/// <summary>
/// Chỉ ĐỌC các bảng RIS_STUDY / RIS_BENH_NHAN / RIS_SERIES / RIS_IMAGES bằng câu SELECT có tham số
/// (chưa có thủ tục tương ứng; Web_GetDataJson thiếu đường dẫn file và thứ tự lát).
/// </summary>
public sealed class ViewerRepository(ISqlConnectionFactory db) : IViewerRepository
{
    public async Task<ViewerStudy?> GetViewerStudyAsync(int studyId, CancellationToken ct)
    {
        await using var conn = db.CreateRis();

        var study = await conn.QueryFirstOrDefaultAsync<StudyHeader>(new CommandDefinition("""
            SELECT TOP (1) s.ID_PHIEU AS StudyId, s.STUDY_INSTANSE_UID AS StudyUid, s.PID AS PatientId,
                   b.TEN_BNHAN AS PatientName, s.Study_Description AS Description,
                   CONVERT(varchar(10), s.Study_Date_Time, 103) AS StudyDate
            FROM dbo.RIS_STUDY s
            LEFT JOIN dbo.RIS_BENH_NHAN b ON b.ID_BNHAN = s.ID_BNHAN AND b.PID = s.PID
            WHERE s.ID_PHIEU = @studyId
            """, new { studyId }, cancellationToken: ct));
        if (study is null || string.IsNullOrEmpty(study.StudyUid)) return null;

        var series = (await conn.QueryAsync<SeriesRow>(new CommandDefinition("""
            SELECT Series_UID AS SeriesUid, Series_Number AS SeriesNumber, Modality, Body_Part AS BodyPart, View_Position AS ViewPosition
            FROM dbo.RIS_SERIES
            WHERE Series_Study_UID = @uid
            ORDER BY TRY_CAST(Series_Number AS int), Series_Inc_ID
            """, new { uid = study.StudyUid }, cancellationToken: ct))).AsList();

        var images = (await conn.QueryAsync<ImageRow>(new CommandDefinition("""
            SELECT Series_UID AS SeriesUid, Sop_UID AS SopUid, Image_Number AS ImageNumber, numberOfFrames AS NumberOfFrames
            FROM dbo.RIS_IMAGES
            WHERE Study_UID = @uid
            ORDER BY Series_UID, Image_Number, ID
            """, new { uid = study.StudyUid }, cancellationToken: ct))).AsList();

        var bySeries = images.ToLookup(i => i.SeriesUid);
        var result = series
            .Where(s => bySeries[s.SeriesUid].Any())
            .Select(s => new ViewerSeries(
                s.SeriesUid,
                s.SeriesNumber ?? "",
                s.Modality?.Trim() ?? "",
                string.Join(" - ", new[] { s.BodyPart?.Trim(), s.ViewPosition?.Trim() }.Where(x => !string.IsNullOrEmpty(x))),
                bySeries[s.SeriesUid].Select(i => new ViewerImage(i.SopUid, i.ImageNumber ?? 0, Math.Max(1, i.NumberOfFrames ?? 1))).ToList()))
            .ToList();

        return new ViewerStudy(study.StudyId, study.StudyUid, study.PatientId ?? "", study.PatientName?.Trim() ?? "",
            study.Description?.Trim() ?? "", study.StudyDate ?? "", result);
    }

    public async Task<(string Directory, string FileName)?> GetImageLocationAsync(string sopUid, CancellationToken ct)
    {
        await using var conn = db.CreateRis();
        var row = await conn.QueryFirstOrDefaultAsync<LocationRow>(new CommandDefinition("""
            SELECT TOP (1) Image_Directory AS Directory, Image_Dcm_File_Name AS FileName
            FROM dbo.RIS_IMAGES WHERE Sop_UID = @sopUid
            """, new { sopUid }, cancellationToken: ct));
        return row is { Directory.Length: > 0, FileName.Length: > 0 } ? (row.Directory, row.FileName) : null;
    }

    private sealed record StudyHeader(int StudyId, string StudyUid, string? PatientId, string? PatientName, string? Description, string? StudyDate);
    private sealed record SeriesRow(string SeriesUid, string? SeriesNumber, string? Modality, string? BodyPart, string? ViewPosition);
    private sealed record ImageRow(string SeriesUid, string SopUid, int? ImageNumber, int? NumberOfFrames);
    private sealed record LocationRow(string Directory, string FileName);
}
