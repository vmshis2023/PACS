using Microsoft.Extensions.Options;

namespace PacsServer;

/// <summary>Danh sách AE được phép. Giai đoạn này lấy từ cấu hình; sau sẽ đọc DM_THIET_BI.</summary>
public sealed class AeRegistry(IOptions<ServerOptions> options)
{
    private readonly ServerOptions _o = options.Value;
    private int _active;
    public bool IsAllowed(string ae) => _o.AllowAnyAe || _o.AllowedAeTitles.Contains(ae, StringComparer.OrdinalIgnoreCase);
    public bool TryEnter() { if (Interlocked.Increment(ref _active) > _o.MaxAssociations) { Interlocked.Decrement(ref _active); return false; } return true; }
    public void Leave() => Interlocked.Decrement(ref _active);
    public int Active => _active;
}
