using PacsViewer.Application.Common.Interfaces;
using PacsViewer.Contracts.Studies;

namespace PacsViewer.Application.Studies;

public sealed class GetStudyListHandler(IStudyRepository studies)
{
    public Task<IReadOnlyList<StudyListItem>> HandleAsync(StudyListQuery query, CancellationToken ct) =>
        studies.GetStudyListAsync(query, ct);
}
