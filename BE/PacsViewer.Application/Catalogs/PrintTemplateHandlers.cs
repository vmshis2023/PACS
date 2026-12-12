using PacsViewer.Contracts.Catalogs;
using PacsViewer.Domain.Catalogs;
using PacsViewer.Domain.Errors;

namespace PacsViewer.Application.Catalogs;

public sealed class ListPrintTemplatesHandler(IPrintTemplateRepository repo)
{
    public Task<IReadOnlyList<PrintTemplateDto>> HandleAsync(PrintTemplateListQuery q, CancellationToken ct) => repo.ListAsync(q, ct);
}

public sealed class SavePrintTemplateHandler(IPrintTemplateRepository repo)
{
    private static PrintTemplate Build(int id, PrintTemplateSaveRequest r)
    {
        var t = new PrintTemplate(id, r.Code?.Trim() ?? "", r.Name?.Trim() ?? "", r.Order, string.IsNullOrWhiteSpace(r.ExtraInfo) ? null : r.ExtraInfo.Trim(), r.Active);
        t.EnsureValid();
        return t;
    }

    public async Task<int> CreateAsync(PrintTemplateSaveRequest r, CancellationToken ct)
    {
        var t = Build(0, r);
        if (await repo.CodeTakenAsync(t.Code, null, ct)) throw new AppException($"Mã mẫu {t.Code} đã tồn tại", 409);
        return await repo.CreateAsync(t, ct);
    }

    public async Task UpdateAsync(int id, PrintTemplateSaveRequest r, CancellationToken ct)
    {
        if (!await repo.ExistsAsync(id, ct)) throw new AppException("Không tìm thấy mẫu in", 404);
        var t = Build(id, r);
        if (await repo.CodeTakenAsync(t.Code, id, ct)) throw new AppException($"Mã mẫu {t.Code} đã tồn tại", 409);
        await repo.UpdateAsync(t, ct);
    }

    /// <summary>Import theo mã: có rồi thì cập nhật, chưa có thì thêm. Dòng lỗi được báo lại, các dòng đúng vẫn được lưu.</summary>
    public async Task<ImportResult> ImportAsync(PrintTemplateImportRequest request, CancellationToken ct)
    {
        int created = 0, updated = 0; var errors = new List<ImportError>();
        var line = 0;
        foreach (var r in request.Rows.Take(5000))
        {
            line++;
            try
            {
                var t = Build(0, r);
                if (await repo.FindIdByCodeAsync(t.Code, ct) is { } id) { await repo.UpdateAsync(t with { Id = id }, ct); updated++; }
                else { await repo.CreateAsync(t, ct); created++; }
            }
            catch (AppException ex) { errors.Add(new ImportError(line, ex.Message)); }
        }
        return new ImportResult(created, updated, errors);
    }
}

public sealed class DeletePrintTemplateHandler(IPrintTemplateRepository repo)
{
    public async Task HandleAsync(int id, CancellationToken ct)
    {
        if (!await repo.ExistsAsync(id, ct)) throw new AppException("Không tìm thấy mẫu in", 404);
        await repo.DeleteAsync(id, ct);
    }
}
