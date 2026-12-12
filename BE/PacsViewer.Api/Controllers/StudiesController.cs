using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using PacsViewer.Application.Studies;
using PacsViewer.Contracts.Common;
using PacsViewer.Contracts.Studies;

namespace PacsViewer.Api.Controllers;

[ApiController]
[Route("api/studies")]
[Authorize]
public sealed class StudiesController(GetStudyListHandler handler) : ControllerBase
{
    /// <summary>Danh sách ca chụp (thủ tục Web_GetStudyList trên DB RIS).</summary>
    [Authorize(Policy = "CACHUP.XEM")]
    [HttpGet]
    public async Task<ApiResponse<IReadOnlyList<StudyListItem>>> List([FromQuery] StudyListQuery query, CancellationToken ct) =>
        new(await handler.HandleAsync(query, ct));
}
