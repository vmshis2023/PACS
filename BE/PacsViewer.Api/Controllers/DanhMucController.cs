using System.Text.Json;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using PacsViewer.Application.Catalogs;
using PacsViewer.Contracts.Catalogs;
using PacsViewer.Contracts.Common;

namespace PacsViewer.Api.Controllers;

/// <summary>Bộ CRUD chung cho các danh mục khai báo trong CatalogRegistry (route api/dm/{name}).</summary>
[ApiController]
[Route("api/dm")]
[Authorize]
public sealed class DanhMucController(GenericCatalogService service) : ControllerBase
{
    private static readonly string[] Reserved = ["keyword", "active"];

    /// <summary>Danh mục nhóm hệ thống (nhóm người dùng, tham số, nhật ký) chỉ dành cho tài khoản quản trị.</summary>
    private void Guard(string name)
    {
        if (GenericCatalogService.Def(name).Group == "he-thong" && !User.HasClaim("IsAdmin", "true")) throw new PacsViewer.Domain.Errors.AppException("Chỉ tài khoản quản trị được dùng chức năng này", 403);
    }

    [HttpGet]
    public ApiResponse<IReadOnlyList<CatalogSummaryDto>> Catalogs() => new(GenericCatalogService.Summaries());

    [HttpGet("{name}/meta")]
    public ApiResponse<CatalogMetaDto> Meta(string name)
    {
        Guard(name);
        return new(GenericCatalogService.Meta(name));
    }

    [Authorize(Policy = "DANHMUC.XEM")]
    [HttpGet("{name}")]
    public async Task<ApiResponse<IReadOnlyList<Dictionary<string, object?>>>> List(string name, [FromQuery] string? keyword, [FromQuery] bool? active, CancellationToken ct)
    {
        Guard(name);
        var filters = Request.Query.Where(q => !Reserved.Contains(q.Key, StringComparer.OrdinalIgnoreCase)).ToDictionary(q => q.Key, q => q.Value.ToString());
        return new(await service.ListAsync(name, new CatalogListQuery(keyword, active, filters), ct));
    }

    [HttpGet("{name}/lookups")]
    public async Task<ApiResponse<IReadOnlyList<CatalogLookupDto>>> Lookups(string name, CancellationToken ct)
    {
        Guard(name);
        return new(await service.LookupsAsync(name, ct));
    }

    [Authorize(Policy = "DANHMUC.SUA")]
    [HttpPost("{name}")]
    public async Task<ApiResponse<string>> Create(string name, [FromBody] Dictionary<string, JsonElement> body, CancellationToken ct)
    {
        Guard(name);
        return new(await service.CreateAsync(name, body, ct), "Đã thêm");
    }

    [Authorize(Policy = "DANHMUC.SUA")]
    [HttpPut("{name}/{key}")]
    public async Task<ApiResponse<string>> Update(string name, string key, [FromBody] Dictionary<string, JsonElement> body, CancellationToken ct)
    {
        Guard(name);
        await service.UpdateAsync(name, key, body, ct);
        return new(key, "Đã lưu");
    }

    [Authorize(Policy = "DANHMUC.SUA")]
    [HttpDelete("{name}/{key}")]
    public async Task<ApiResponse<string>> Delete(string name, string key, CancellationToken ct)
    {
        Guard(name);
        await service.DeleteAsync(name, key, ct);
        return new(key, "Đã xoá");
    }

    [Authorize(Policy = "DANHMUC.SUA")]
    [HttpPost("{name}/import")]
    public async Task<ApiResponse<ImportResult>> Import(string name, [FromBody] CatalogImportRequest request, CancellationToken ct)
    {
        Guard(name);
        return new(await service.ImportAsync(name, request, ct));
    }
}
