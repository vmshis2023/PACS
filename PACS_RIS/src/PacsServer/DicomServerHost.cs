using FellowOakDicom.Network;
using Microsoft.Extensions.Options;

namespace PacsServer;

public sealed class DicomServerHost(IOptions<ServerOptions> options, IDicomServerFactory factory, ILogger<DicomServerHost> log) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        var o = options.Value;
        Directory.CreateDirectory(o.StorageRoot);
        Directory.CreateDirectory(o.SpoolRoot);
        using var server = factory.Create<StoreScp>(o.Port);
        log.LogInformation("DICOM SCP '{Ae}' lắng nghe cổng {Port}; kho {Root}", o.AeTitle, o.Port, o.StorageRoot);
        if (!server.IsListening) { log.LogError("Không mở được cổng {Port}: {Err}", o.Port, server.Exception?.Message); return; }
        try { await Task.Delay(Timeout.Infinite, stoppingToken); } catch (OperationCanceledException) { }
    }
}
