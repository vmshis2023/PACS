using System.Data;
using Dapper;
using PacsViewer.Application.Common.Interfaces;
using PacsViewer.Contracts.Studies;

namespace PacsViewer.Infrastructure.Persistence;

/// <summary>Gọi thủ tục trên DB RIS. Chưa tạo/sửa thủ tục nào: chỉ dùng các thủ tục Web_* sẵn có.</summary>
public sealed class StudyRepository(ISqlConnectionFactory db) : IStudyRepository
{
    public async Task<IReadOnlyList<StudyListItem>> GetStudyListAsync(StudyListQuery q, CancellationToken ct)
    {
        // Thủ tục chỉ nhận 1 loại thiết bị (LIKE): chọn nhiều thì gọi lần lượt từng loại rồi gộp.
        var modalities = (q.Modalities ?? []).Select(m => m.Trim()).Where(m => m.Length > 0).Distinct(StringComparer.OrdinalIgnoreCase).ToList();
        if (modalities.Count == 0) modalities.Add("");

        var all = new Dictionary<int, StudyListItem>();
        foreach (var m in modalities)
            foreach (var item in await CallProcAsync(q, m, ct))
                all.TryAdd(item.StudyId ?? -all.Count - 1, item);

        // Thủ tục không trả Accession Number chuẩn (RIS_STUDY.Acc_Num, dạng yyMMdd.nnnn); MA_PHIEU trống, STUDY_ID chỉ là Study ID ngắn.
        // → bổ sung Acc_Num bằng 1 câu SELECT chỉ đọc theo ID_PHIEU, rồi lọc ở đây.
        var accById = await LoadAccessionNumbersAsync(all.Values.Where(r => r.StudyId.HasValue).Select(r => r.StudyId!.Value).ToList(), ct);
        IEnumerable<StudyListItem> rows = all.Values.Select(r =>
            r.StudyId is int id && accById.TryGetValue(id, out var a) && !string.IsNullOrWhiteSpace(a) ? r with { AccessionNumber = a } : r);
        var acc = q.AccessionNumber?.Trim();
        if (!string.IsNullOrEmpty(acc))
            rows = rows.Where(r => (r.AccessionNumber ?? "").Contains(acc, StringComparison.OrdinalIgnoreCase));

        return rows.OrderByDescending(r => r.CreatedAt).ThenByDescending(r => r.StudyId).ToList();
    }

    private async Task<Dictionary<int, string>> LoadAccessionNumbersAsync(List<int> ids, CancellationToken ct)
    {
        var map = new Dictionary<int, string>();
        await using var conn = db.CreateRis();
        foreach (var chunk in ids.Chunk(1000)) // SQL Server giới hạn ~2100 tham số
        {
            var rows = await conn.QueryAsync<(int Id, string? Acc)>(new CommandDefinition(
                "SELECT ID_PHIEU AS Id, Acc_Num AS Acc FROM dbo.RIS_STUDY WHERE ID_PHIEU IN @ids", new { ids = chunk }, cancellationToken: ct));
            foreach (var (id, acc) in rows) if (acc is not null) map[id] = acc.Trim();
        }
        return map;
    }

    private async Task<IReadOnlyList<StudyListItem>> CallProcAsync(StudyListQuery q, string modality, CancellationToken ct)
    {
        var p = new DynamicParameters();
        p.Add("@FromDate", q.FromDate ?? DateTime.Today);
        p.Add("@ToDate", q.ToDate ?? DateTime.Today);
        // Thủ tục so sánh "= ''" nên các tham số chuỗi phải là chuỗi rỗng (NULL sẽ không trả dòng nào)
        p.Add("@PatientId", q.PatientId?.Trim() ?? "");
        p.Add("@TenBenhNhan", q.PatientName?.Trim() ?? "");
        p.Add("@MaPhieu", "");
        p.Add("@Modality_Name", modality);

        await using var conn = db.CreateRis();
        var rows = await conn.QueryAsync<StudyRow>(new CommandDefinition("dbo.Web_GetStudyList", p, commandType: CommandType.StoredProcedure, cancellationToken: ct));
        return rows.Select(r => new StudyListItem(
            r.ID_PHIEU, string.IsNullOrWhiteSpace(r.STUDY_ID) ? r.MA_PHIEU : r.STUDY_ID, r.ID_BNHAN, r.PID, r.TEN_BNHAN, r.GTINH, r.Tuoi, r.NGAY_SINH, r.DIA_CHI,
            r.Study_Date_Time, r.Study_Description, r.Modality_Name, r.Machine_Name, r.Study_Directory,
            r.Study_Series, r.Study_Images, r.Study_View_Status ?? false, (r.Study_Diagnostic_Id ?? 0) > 0, r.DateCreated)).ToList();
    }

    /// <summary>Đúng tên cột thủ tục trả về (Dapper ánh xạ theo tên).</summary>
    private sealed class StudyRow
    {
        public int? ID_BNHAN { get; set; }
        public string? PID { get; set; }
        public string? TEN_BNHAN { get; set; }
        public string? GTINH { get; set; }
        public int? Tuoi { get; set; }
        public string? DIA_CHI { get; set; }
        public int? ID_PHIEU { get; set; }
        public string? MA_PHIEU { get; set; }
        public string? STUDY_ID { get; set; }
        public string? Study_Date_Time { get; set; }
        public string? NGAY_SINH { get; set; }
        public string? Study_Description { get; set; }
        public string? Study_Directory { get; set; }
        public string? Modality_Name { get; set; }
        public string? Machine_Name { get; set; }
        public int? Study_Series { get; set; }
        public int? Study_Images { get; set; }
        public bool? Study_View_Status { get; set; }
        public int? Study_Diagnostic_Id { get; set; }
        public DateTime? DateCreated { get; set; }
    }
}
