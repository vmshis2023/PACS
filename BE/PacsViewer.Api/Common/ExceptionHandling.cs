using Microsoft.AspNetCore.Mvc;
using PacsViewer.Domain.Errors;

namespace PacsViewer.Api.Common;

/// <summary>Đổi lỗi nghiệp vụ thành ProblemDetails { title } (FE đọc title); lỗi khác trả 500 chung, ghi log chi tiết.</summary>
public sealed class ExceptionHandlingMiddleware(RequestDelegate next, ILogger<ExceptionHandlingMiddleware> logger)
{
    public async Task InvokeAsync(HttpContext ctx)
    {
        try
        {
            await next(ctx);
        }
        catch (AppException ex)
        {
            await Write(ctx, ex.StatusCode, ex.Message);
        }
        catch (OperationCanceledException) when (ctx.RequestAborted.IsCancellationRequested)
        {
            // client huỷ request
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Lỗi không mong đợi");
            await Write(ctx, 500, "Lỗi máy chủ");
        }
    }

    private static Task Write(HttpContext ctx, int status, string title)
    {
        ctx.Response.StatusCode = status;
        return ctx.Response.WriteAsJsonAsync(new ProblemDetails { Status = status, Title = title });
    }
}
