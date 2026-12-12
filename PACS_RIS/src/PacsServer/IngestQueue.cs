using System.Threading.Channels;

namespace PacsServer;

/// <summary>Thông tin một ảnh đã ghi xong ra đĩa, chờ đánh chỉ mục vào cơ sở dữ liệu.</summary>
public sealed record StoredInstance(
    string CallingAe, string Ip, string StudyUid, string SeriesUid, string SopUid, string SopClassUid,
    string TransferSyntaxUid, string FilePath, long Size, DateTime ReceivedUtc,
    string PatientId, string PatientName, string Sex, DateTime? BirthDate,
    string Accession, string StudyId, DateTime? StudyDateTime, string StudyDescription,
    string Modality, int? SeriesNumber, string SeriesDescription, string BodyPart, string ViewPosition, string StationName,
    int? InstanceNumber, int? Rows, int? Columns, int? Bits, string Photometric, int Frames, int ProcessingMs);

public sealed class IngestQueue
{
    private readonly Channel<StoredInstance> _ch;
    public IngestQueue(Microsoft.Extensions.Options.IOptions<ServerOptions> o) =>
        _ch = Channel.CreateBounded<StoredInstance>(new BoundedChannelOptions(o.Value.QueueCapacity)
        { FullMode = BoundedChannelFullMode.Wait, SingleReader = true });
    public ValueTask WriteAsync(StoredInstance i, CancellationToken ct = default) => _ch.Writer.WriteAsync(i, ct);
    public ChannelReader<StoredInstance> Reader => _ch.Reader;
    public int Count => _ch.Reader.Count;
}
