using Dapper;
using PacsViewer.Application.Settings;
using PacsViewer.Contracts.Settings;
using PacsViewer.Domain.Errors;

namespace PacsViewer.Infrastructure.Persistence;

/// <summary>HT_CAU_HINH_NGUOI_DUNG (cá nhân) và HT_THAM_SO / VIEWER.CAU_HINH_HE_THONG (mặc định hệ thống) trên PACS_RIS.</summary>
public sealed class ViewerSettingsRepository(ISqlConnectionFactory db) : IViewerSettingsRepository
{
    private const string SystemKey = "VIEWER.CAU_HINH_HE_THONG";

    public async Task<ViewerSettingsDto> GetAsync(string username, CancellationToken ct)
    {
        if (!db.HasPacs) return new ViewerSettingsDto(null, null, null);
        await using var conn = db.CreatePacs();
        var system = await conn.QueryFirstOrDefaultAsync<string?>(new CommandDefinition("SELECT GiaTri FROM dbo.HT_THAM_SO WHERE MaThamSo = @SystemKey", new { SystemKey }, cancellationToken: ct));
        var rows = (await conn.QueryAsync<(string Code, string Value)>(new CommandDefinition(
            "SELECT MaCauHinh AS Code, GiaTri AS Value FROM dbo.HT_CAU_HINH_NGUOI_DUNG WHERE TenDangNhap = @username", new { username }, cancellationToken: ct))).ToDictionary(x => x.Code, x => x.Value);
        return new ViewerSettingsDto(system, rows.GetValueOrDefault(ViewerSettingsService.ConfigCode), rows.GetValueOrDefault(ViewerSettingsService.HotkeysCode));
    }

    public async Task SaveUserAsync(string username, string code, string json, CancellationToken ct)
    {
        Require();
        await using var conn = db.CreatePacs();
        await conn.ExecuteAsync(new CommandDefinition("""
            MERGE dbo.HT_CAU_HINH_NGUOI_DUNG AS t
            USING (SELECT @username AS TenDangNhap, @code AS MaCauHinh) AS s ON t.TenDangNhap = s.TenDangNhap AND t.MaCauHinh = s.MaCauHinh
            WHEN MATCHED THEN UPDATE SET GiaTri = @json, NgaySua = SYSDATETIME()
            WHEN NOT MATCHED THEN INSERT (TenDangNhap, MaCauHinh, GiaTri) VALUES (@username, @code, @json);
            """, new { username, code, json }, cancellationToken: ct));
    }

    public async Task DeleteUserAsync(string username, CancellationToken ct)
    {
        Require();
        await using var conn = db.CreatePacs();
        await conn.ExecuteAsync(new CommandDefinition("DELETE FROM dbo.HT_CAU_HINH_NGUOI_DUNG WHERE TenDangNhap = @username", new { username }, cancellationToken: ct));
    }

    public async Task SaveSystemAsync(string? json, CancellationToken ct)
    {
        Require();
        await using var conn = db.CreatePacs();
        if (json is null)
            await conn.ExecuteAsync(new CommandDefinition("DELETE FROM dbo.HT_THAM_SO WHERE MaThamSo = @SystemKey", new { SystemKey }, cancellationToken: ct));
        else
            await conn.ExecuteAsync(new CommandDefinition("""
                MERGE dbo.HT_THAM_SO AS t USING (SELECT @SystemKey AS MaThamSo) AS s ON t.MaThamSo = s.MaThamSo
                WHEN MATCHED THEN UPDATE SET GiaTri = @json, NgaySua = SYSDATETIME()
                WHEN NOT MATCHED THEN INSERT (MaThamSo, GiaTri, MoTa, NgaySua) VALUES (@SystemKey, @json, N'Cấu hình viewer mặc định cho mọi người dùng (JSON)', SYSDATETIME());
                """, new { SystemKey, json }, cancellationToken: ct));
    }

    private void Require()
    {
        if (!db.HasPacs) throw new AppException("Máy chủ chưa cấu hình CSDL PACS_RIS (PacsConnection)");
    }
}
