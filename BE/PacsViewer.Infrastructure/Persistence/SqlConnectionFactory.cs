using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Configuration;

namespace PacsViewer.Infrastructure.Persistence;

/// <summary>Hai CSDL: HIS (tài khoản Sys_Administrator / Sys_Users) và RIS (ảnh PACS).</summary>
public interface ISqlConnectionFactory
{
    SqlConnection CreateHis();
    SqlConnection CreateRis();
    /// <summary>CSDL PACS_RIS mới (danh mục, ca chụp, kết quả).</summary>
    SqlConnection CreatePacs();
    /// <summary>Đã cấu hình chuỗi kết nối PACS_RIS chưa (máy chưa cấu hình thì đăng nhập chỉ dùng tài khoản HIS).</summary>
    bool HasPacs { get; }
}

public sealed class SqlConnectionFactory(IConfiguration config) : ISqlConnectionFactory
{
    public SqlConnection CreateHis() => new(Get("HISConnection"));
    public SqlConnection CreateRis() => new(Get("RISConnection"));
    public SqlConnection CreatePacs() => new(Get("PacsConnection"));
    public bool HasPacs => !string.IsNullOrWhiteSpace(config.GetConnectionString("PacsConnection"));

    private string Get(string name) =>
        config.GetConnectionString(name) is { Length: > 0 } s ? s : throw new InvalidOperationException($"Thiếu ConnectionStrings:{name}.");
}
