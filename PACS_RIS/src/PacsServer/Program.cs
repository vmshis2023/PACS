using FellowOakDicom;
using FellowOakDicom.Network;
using PacsServer;

var builder = Host.CreateApplicationBuilder(args);
builder.Services.AddWindowsService(o => o.ServiceName = "PacsServer");
builder.Services.Configure<ServerOptions>(builder.Configuration.GetSection("Dicom"));
builder.Services.AddFellowOakDicom();
builder.Services.AddSingleton<IngestQueue>();
builder.Services.AddSingleton<AeRegistry>();
builder.Services.AddSingleton<WorklistRepository>();
builder.Services.AddSingleton<QueryRetrieveRepository>();
builder.Services.AddHostedService<DicomServerHost>();
builder.Services.AddHostedService<IngestWorker>();
builder.Build().Run();
