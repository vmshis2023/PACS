using Dapper;
using Microsoft.Data.SqlClient;
using PacsViewer.Application.Catalogs;
using PacsViewer.Contracts.Catalogs;
using PacsViewer.Domain.Errors;

namespace PacsViewer.Infrastructure.Persistence;

public sealed class UserAdminRepository(ISqlConnectionFactory db) : IUserAdminRepository
{
    private sealed record Row(int Id, string Username, int? EmployeeId, string? EmployeeName, int CoSoId, string? CoSoName, int Status, DateTime? LastLogin, DateTime? LockedUntil, int FailedCount);

    public async Task<IReadOnlyList<UserDto>> ListAsync(string? keyword, CancellationToken ct)
    {
        await using var conn = db.CreatePacs();
        var kw = keyword is null ? null : "%" + keyword.Replace("[", "[[]").Replace("%", "[%]").Replace("_", "[_]") + "%";
        var rows = (await conn.QueryAsync<Row>(new CommandDefinition("""
            SELECT u.IdTaiKhoan AS Id, u.TenDangNhap AS Username, u.IdNhanVien AS EmployeeId, n.HoTen AS EmployeeName, u.IdCoSo AS CoSoId, c.TenCoSo AS CoSoName,
                   CAST(u.TrangThai AS int) AS Status, u.LanDangNhapCuoi AS LastLogin, u.KhoaDen AS LockedUntil, CAST(u.SoLanSaiMatKhau AS int) AS FailedCount
            FROM dbo.HT_NGUOI_DUNG u LEFT JOIN dbo.DM_NHAN_VIEN n ON n.IdNhanVien = u.IdNhanVien LEFT JOIN dbo.DM_CO_SO c ON c.IdCoSo = u.IdCoSo
            WHERE @kw IS NULL OR u.TenDangNhap LIKE @kw OR n.HoTen LIKE @kw
            ORDER BY u.TenDangNhap
            """, new { kw }, cancellationToken: ct))).AsList();
        var roles = (await conn.QueryAsync<(int IdTaiKhoan, int IdVaiTro)>(new CommandDefinition("SELECT IdTaiKhoan, IdVaiTro FROM dbo.HT_NGUOI_DUNG_VAI_TRO", cancellationToken: ct))).ToLookup(x => x.IdTaiKhoan, x => x.IdVaiTro);
        return rows.Select(r => new UserDto(r.Id, r.Username, r.EmployeeId, r.EmployeeName, r.CoSoId, r.CoSoName, r.Status, r.LastLogin, r.LockedUntil, r.FailedCount, roles[r.Id].ToList())).ToList();
    }

    public async Task<bool> ExistsAsync(int id, CancellationToken ct)
    {
        await using var conn = db.CreatePacs();
        return await conn.ExecuteScalarAsync<int>(new CommandDefinition("SELECT COUNT(*) FROM dbo.HT_NGUOI_DUNG WHERE IdTaiKhoan=@id", new { id }, cancellationToken: ct)) > 0;
    }

    public async Task<bool> UsernameTakenAsync(string username, int? excludeId, CancellationToken ct)
    {
        await using var conn = db.CreatePacs();
        return await conn.ExecuteScalarAsync<int>(new CommandDefinition("SELECT COUNT(*) FROM dbo.HT_NGUOI_DUNG WHERE TenDangNhap=@username AND IdTaiKhoan <> ISNULL(@excludeId,-1)", new { username, excludeId }, cancellationToken: ct)) > 0;
    }

    public async Task<int> CreateAsync(string username, string passwordHash, int? employeeId, int coSoId, int status, CancellationToken ct)
    {
        await using var conn = db.CreatePacs();
        try
        {
            return await conn.ExecuteScalarAsync<int>(new CommandDefinition(
                "INSERT dbo.HT_NGUOI_DUNG(TenDangNhap, MatKhauHash, IdNhanVien, IdCoSo, TrangThai) OUTPUT inserted.IdTaiKhoan VALUES(@username, @passwordHash, @employeeId, @coSoId, @status)",
                new { username, passwordHash, employeeId, coSoId, status }, cancellationToken: ct));
        }
        catch (SqlException ex) when (ex.Number is 2601 or 2627) { throw new AppException($"Tên đăng nhập {username} đã tồn tại", 409); }
        catch (SqlException ex) when (ex.Number == 547) { throw new AppException("Cơ sở hoặc nhân viên không tồn tại", 409); }
    }

    public async Task UpdateAsync(int id, string username, int? employeeId, int coSoId, int status, CancellationToken ct)
    {
        await using var conn = db.CreatePacs();
        try
        {
            await conn.ExecuteAsync(new CommandDefinition(
                "UPDATE dbo.HT_NGUOI_DUNG SET TenDangNhap=@username, IdNhanVien=@employeeId, IdCoSo=@coSoId, TrangThai=@status, NgaySua=SYSDATETIME() WHERE IdTaiKhoan=@id",
                new { id, username, employeeId, coSoId, status }, cancellationToken: ct));
        }
        catch (SqlException ex) when (ex.Number is 2601 or 2627) { throw new AppException($"Tên đăng nhập {username} đã tồn tại", 409); }
        catch (SqlException ex) when (ex.Number == 547) { throw new AppException("Cơ sở hoặc nhân viên không tồn tại", 409); }
    }

    public async Task SetPasswordAsync(int id, string passwordHash, CancellationToken ct)
    {
        await using var conn = db.CreatePacs();
        await conn.ExecuteAsync(new CommandDefinition("UPDATE dbo.HT_NGUOI_DUNG SET MatKhauHash=@passwordHash, SoLanSaiMatKhau=0, KhoaDen=NULL WHERE IdTaiKhoan=@id", new { id, passwordHash }, cancellationToken: ct));
    }

    public async Task UnlockAsync(int id, CancellationToken ct)
    {
        await using var conn = db.CreatePacs();
        await conn.ExecuteAsync(new CommandDefinition("UPDATE dbo.HT_NGUOI_DUNG SET SoLanSaiMatKhau=0, KhoaDen=NULL WHERE IdTaiKhoan=@id", new { id }, cancellationToken: ct));
    }

    public async Task SetRolesAsync(int id, IReadOnlyList<int> roleIds, CancellationToken ct)
    {
        await using var conn = db.CreatePacs();
        await conn.OpenAsync(ct);
        await using var tx = await conn.BeginTransactionAsync(ct);
        try
        {
            await conn.ExecuteAsync(new CommandDefinition("DELETE FROM dbo.HT_NGUOI_DUNG_VAI_TRO WHERE IdTaiKhoan=@id", new { id }, tx, cancellationToken: ct));
            foreach (var r in roleIds.Distinct())
                await conn.ExecuteAsync(new CommandDefinition("INSERT dbo.HT_NGUOI_DUNG_VAI_TRO(IdTaiKhoan, IdVaiTro) VALUES(@id, @r)", new { id, r }, tx, cancellationToken: ct));
            await tx.CommitAsync(ct);
        }
        catch (SqlException ex) when (ex.Number == 547) { throw new AppException("Có nhóm người dùng không tồn tại", 409); }
    }

    public async Task DeleteAsync(int id, CancellationToken ct)
    {
        await using var conn = db.CreatePacs();
        await conn.OpenAsync(ct);
        try
        {
            await using var tx = await conn.BeginTransactionAsync(ct);
            await conn.ExecuteAsync(new CommandDefinition("DELETE FROM dbo.HT_NGUOI_DUNG_VAI_TRO WHERE IdTaiKhoan=@id; DELETE FROM dbo.HT_NGUOI_DUNG WHERE IdTaiKhoan=@id", new { id }, tx, cancellationToken: ct));
            await tx.CommitAsync(ct);
        }
        catch (SqlException ex) when (ex.Number == 547) { throw new AppException("Tài khoản đã có nhật ký/kết quả liên quan nên không xoá được. Hãy chuyển sang Ngưng.", 409); }
    }

    public async Task<IReadOnlyList<string>> RolePermissionsAsync(int roleId, CancellationToken ct)
    {
        await using var conn = db.CreatePacs();
        return (await conn.QueryAsync<string>(new CommandDefinition("SELECT MaQuyen FROM dbo.HT_VAI_TRO_QUYEN WHERE IdVaiTro=@roleId ORDER BY MaQuyen", new { roleId }, cancellationToken: ct))).AsList();
    }

    public async Task SetRolePermissionsAsync(int roleId, IReadOnlyList<string> codes, CancellationToken ct)
    {
        await using var conn = db.CreatePacs();
        await conn.OpenAsync(ct);
        await using var tx = await conn.BeginTransactionAsync(ct);
        await conn.ExecuteAsync(new CommandDefinition("DELETE FROM dbo.HT_VAI_TRO_QUYEN WHERE IdVaiTro=@roleId", new { roleId }, tx, cancellationToken: ct));
        foreach (var c in codes)
            await conn.ExecuteAsync(new CommandDefinition("INSERT dbo.HT_VAI_TRO_QUYEN(IdVaiTro, MaQuyen) VALUES(@roleId, @c)", new { roleId, c }, tx, cancellationToken: ct));
        await tx.CommitAsync(ct);
    }

    public async Task<bool> RoleExistsAsync(int roleId, CancellationToken ct)
    {
        await using var conn = db.CreatePacs();
        return await conn.ExecuteScalarAsync<int>(new CommandDefinition("SELECT COUNT(*) FROM dbo.HT_VAI_TRO WHERE IdVaiTro=@roleId", new { roleId }, cancellationToken: ct)) > 0;
    }
}
