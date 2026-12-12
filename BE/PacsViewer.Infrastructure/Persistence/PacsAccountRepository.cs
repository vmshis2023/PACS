using Dapper;
using PacsViewer.Application.Common.Interfaces;
using PacsViewer.Domain.Entities;

namespace PacsViewer.Infrastructure.Persistence;

/// <summary>HT_NGUOI_DUNG, HT_VAI_TRO_QUYEN và nhật ký đăng nhập trên CSDL PACS_RIS.</summary>
public sealed class PacsAccountRepository(ISqlConnectionFactory db) : IPacsAccountRepository
{
    private sealed record Row(int Id, string Username, string PasswordHash, int Status, DateTime? LockedUntil, string? EmployeeName, string? BranchCode);

    public async Task<PacsAccount?> FindAsync(string username, CancellationToken ct)
    {
        if (!db.HasPacs) return null;
        await using var conn = db.CreatePacs();
        var r = await conn.QueryFirstOrDefaultAsync<Row>(new CommandDefinition("""
            SELECT u.IdTaiKhoan AS Id, u.TenDangNhap AS Username, u.MatKhauHash AS PasswordHash, CAST(u.TrangThai AS int) AS Status, u.KhoaDen AS LockedUntil,
                   n.HoTen AS EmployeeName, c.MaCoSo AS BranchCode
            FROM dbo.HT_NGUOI_DUNG u LEFT JOIN dbo.DM_NHAN_VIEN n ON n.IdNhanVien = u.IdNhanVien JOIN dbo.DM_CO_SO c ON c.IdCoSo = u.IdCoSo
            WHERE u.TenDangNhap = @username
            """, new { username }, cancellationToken: ct));
        if (r is null) return null;
        var perms = (await conn.QueryAsync<string>(new CommandDefinition("""
            SELECT DISTINCT q.MaQuyen FROM dbo.HT_NGUOI_DUNG_VAI_TRO ur
            JOIN dbo.HT_VAI_TRO v ON v.IdVaiTro = ur.IdVaiTro AND v.TrangThai = 1
            JOIN dbo.HT_VAI_TRO_QUYEN q ON q.IdVaiTro = ur.IdVaiTro
            WHERE ur.IdTaiKhoan = @id
            """, new { id = r.Id }, cancellationToken: ct))).ToList();
        return new PacsAccount(r.Id, r.Username, r.PasswordHash, r.Status, r.LockedUntil, r.EmployeeName ?? r.Username, r.BranchCode ?? "", perms);
    }

    public async Task RecordFailureAsync(int id, int maxFailures, TimeSpan lockFor, CancellationToken ct)
    {
        await using var conn = db.CreatePacs();
        await conn.ExecuteAsync(new CommandDefinition("""
            UPDATE dbo.HT_NGUOI_DUNG
            SET KhoaDen = CASE WHEN SoLanSaiMatKhau + 1 >= @max THEN DATEADD(SECOND, @secs, SYSDATETIME()) ELSE KhoaDen END,
                SoLanSaiMatKhau = CASE WHEN SoLanSaiMatKhau + 1 >= @max THEN 0 ELSE SoLanSaiMatKhau + 1 END
            WHERE IdTaiKhoan = @id
            """, new { id, max = maxFailures, secs = (int)lockFor.TotalSeconds }, cancellationToken: ct));
    }

    public async Task RecordSuccessAsync(int id, CancellationToken ct)
    {
        await using var conn = db.CreatePacs();
        await conn.ExecuteAsync(new CommandDefinition("UPDATE dbo.HT_NGUOI_DUNG SET SoLanSaiMatKhau = 0, KhoaDen = NULL, LanDangNhapCuoi = SYSDATETIME() WHERE IdTaiKhoan = @id", new { id }, cancellationToken: ct));
    }

    public async Task WriteAuditAsync(int? accountId, string action, string? detail, CancellationToken ct)
    {
        await using var conn = db.CreatePacs();
        await conn.ExecuteAsync(new CommandDefinition("INSERT dbo.HT_NHAT_KY_TRUY_CAP(IdTaiKhoan, HanhDong, ChiTiet) VALUES(@accountId, @action, @detail)", new { accountId, action, detail }, cancellationToken: ct));
    }
}
