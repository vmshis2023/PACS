using Dapper;
using PacsViewer.Application.Common.Interfaces;
using PacsViewer.Domain.Entities;

namespace PacsViewer.Infrastructure.Persistence;

/// <summary>Chỉ ĐỌC. Bảng của HIS: dbo.Sys_Administrator, dbo.Sys_Users.</summary>
public sealed class UserRepository(ISqlConnectionFactory db) : IUserRepository
{
    public async Task<IReadOnlyList<AdministratorAccount>> GetAdministratorsAsync(string adminId, CancellationToken ct)
    {
        const string sql = """
            SELECT PK_sAdminID AS AdminId, FP_sBranchID AS BranchId, sPWD AS EncryptedPassword
            FROM dbo.Sys_Administrator
            WHERE PK_sAdminID = @id
            ORDER BY FP_sBranchID
            """;
        await using var conn = db.CreateHis();
        var rows = await conn.QueryAsync<AdministratorAccount>(new CommandDefinition(sql, new { id = adminId }, cancellationToken: ct));
        return rows.AsList();
    }

    public async Task<UserAccount?> GetUserAsync(string userId, CancellationToken ct)
    {
        const string sql = """
            SELECT TOP (1) PK_sUID AS UserId, FP_sBranchID AS BranchId, sFullName AS FullName, sPwd AS EncryptedPassword
            FROM dbo.Sys_Users
            WHERE PK_sUID = @id
            """;
        await using var conn = db.CreateHis();
        return await conn.QueryFirstOrDefaultAsync<UserAccount>(new CommandDefinition(sql, new { id = userId }, cancellationToken: ct));
    }
}
