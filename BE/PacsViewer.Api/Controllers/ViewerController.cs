using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using PacsViewer.Application.Studies;
using PacsViewer.Contracts.Common;
using PacsViewer.Contracts.Studies;

namespace PacsViewer.Api.Controllers;

[ApiController]
[Authorize]
public sealed class ViewerController(GetViewerStudyHandler study, GetImageFileHandler file) : ControllerBase
{
    /// <summary>Cây series/ảnh của 1 ca chụp để mở viewer.</summary>
    [Authorize(Policy = "CACHUP.XEM")]
    [HttpGet("api/studies/{studyId:int}/viewer")]
    public async Task<ApiResponse<ViewerStudy>> GetStudy(int studyId, CancellationToken ct) => new(await study.HandleAsync(studyId, ct));

    /// <summary>Stream file .dcm theo SOP Instance UID (hỗ trợ Range). Cornerstone wadouri gọi endpoint này.</summary>
    [Authorize(Policy = "CACHUP.XEM")]
    [HttpGet("api/images/{sopUid}/file")]
    public async Task<IActionResult> GetFile(string sopUid, CancellationToken ct)
    {
        var img = await file.HandleAsync(sopUid, ct);
        return File(img.Stream, "application/dicom", enableRangeProcessing: img.Stream.CanSeek);
    }
}
