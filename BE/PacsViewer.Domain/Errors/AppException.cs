namespace PacsViewer.Domain.Errors;

/// <summary>Lỗi nghiệp vụ có mã trạng thái HTTP tương ứng; tầng Api đổi thành ProblemDetails.</summary>
public class AppException(string message, int statusCode = 400) : Exception(message)
{
    public int StatusCode { get; } = statusCode;
}

public static class Errors
{
    public static AppException InvalidCredentials() => new("Tên đăng nhập hoặc mật khẩu không đúng", 401);
}
