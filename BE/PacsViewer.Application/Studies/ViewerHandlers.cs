using PacsViewer.Application.Common.Interfaces;
using PacsViewer.Contracts.Studies;
using PacsViewer.Domain.Errors;

namespace PacsViewer.Application.Studies;

public sealed class GetViewerStudyHandler(IViewerRepository repo)
{
    public async Task<ViewerStudy> HandleAsync(int studyId, CancellationToken ct) =>
        await repo.GetViewerStudyAsync(studyId, ct) ?? throw new AppException("Không tìm thấy ca chụp", 404);
}

public sealed class GetImageFileHandler(IViewerRepository repo, IImageFileProvider files)
{
    /// <summary>Mở file .dcm để stream. Vị trí file luôn lấy từ DB theo SOP UID, không nhận đường dẫn từ client.</summary>
    public async Task<ImageContent> HandleAsync(string sopUid, CancellationToken ct)
    {
        var loc = await repo.GetImageLocationAsync(sopUid, ct) ?? throw new AppException("Không tìm thấy ảnh", 404);
        return await files.OpenAsync(loc.Directory, loc.FileName, ct);
    }
}
