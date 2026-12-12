namespace PacsServer;

public sealed class ServerOptions
{
    public string AeTitle { get; set; } = "PACS_RIS";
    public int Port { get; set; } = 11112;
    /// <summary>Thư mục lưu ảnh chính thức (kho).</summary>
    public string StorageRoot { get; set; } = @"D:\PACS_RIS\Storage";
    /// <summary>Thư mục tạm khi đang nhận; cùng ổ với StorageRoot để đổi tên nguyên tử.</summary>
    public string SpoolRoot { get; set; } = @"D:\PACS_RIS\Spool";
    /// <summary>Danh sách AE được phép gửi. Rỗng + AllowAnyAe=true là nhận mọi AE (chỉ dùng khi thử).</summary>
    public string[] AllowedAeTitles { get; set; } = [];
    public bool AllowAnyAe { get; set; } = true;
    /// <summary>Số kết nối đồng thời tối đa; vượt quá thì từ chối association (máy chụp tự thử lại).</summary>
    public int MaxAssociations { get; set; } = 64;
    /// <summary>Sức chứa hàng đợi chỉ mục trong bộ nhớ (backpressure).</summary>
    public int QueueCapacity { get; set; } = 10000;
    public string ConnectionString { get; set; } = @"Server=.\sql2k17;Database=PACS_RIS;Integrated Security=SSPI;TrustServerCertificate=True";
    /// <summary>Ảnh gửi lại có họ tên/ngày sinh/giới tính khác thì cập nhật hồ sơ bệnh nhân (PID không đổi).</summary>
    public bool UpdatePatientFromImages { get; set; } = true;
    /// <summary>Nhận ảnh đã nén (JPEG, JPEG-LS, JPEG2000, RLE, HTJ2K, video). Tắt thì máy chụp phải gửi không nén.</summary>
    public bool AcceptCompressed { get; set; } = true;
    public int BatchSize { get; set; } = 200;
    public int BatchWaitMs { get; set; } = 500;
    /// <summary>Mã cơ sở mặc định và kho mặc định, tự tạo nếu chưa có.</summary>
    public string DefaultCoSo { get; set; } = "CS01";
    public string DefaultKho { get; set; } = "KHO_MAC_DINH";
}
