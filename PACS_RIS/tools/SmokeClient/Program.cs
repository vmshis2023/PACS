using System.Diagnostics;
using FellowOakDicom;
using FellowOakDicom.Network;
using FellowOakDicom.Network.Client;

if (args.Length > 0 && args[0] is "wl" or "mpps")
{
    // wl   <host> <port> <calledAE> <modality> [stationAE]
    // mpps <host> <port> <calledAE> <spsId> <studyUid> <accession> <callingAE>
    var h = args[1]; var p = int.Parse(args[2]); var called0 = args[3];
    if (args[0] == "wl")
    {
        var cl = DicomClientFactory.Create(h, p, false, "SMOKE_WL", called0);
        var n = 0;
        var req = DicomCFindRequest.CreateWorklistQuery(modality: args[4], stationAE: args.ElementAtOrDefault(5));
        req.OnResponseReceived = (_, r) => { if (r.Status == DicomStatus.Pending && r.Dataset != null) { n++; var d = r.Dataset;
            Console.WriteLine($"  WL: {d.GetSingleValueOrDefault(DicomTag.PatientName, "")} | {d.GetSingleValueOrDefault(DicomTag.PatientID, "")} | acc={d.GetSingleValueOrDefault(DicomTag.AccessionNumber, "")} | study={d.GetSingleValueOrDefault(DicomTag.StudyInstanceUID, "")}"); } else Console.WriteLine("  status " + r.Status); };
        await cl.AddRequestAsync(req); await cl.SendAsync();
        Console.WriteLine($"C-FIND worklist: {n} dong");
    }
    else
    {
        var cl = DicomClientFactory.Create(h, p, false, args[7], called0);
        var uid = DicomUIDGenerator.GenerateDerivedFromUUID();
        var ds = new DicomDataset
        {
            { DicomTag.PerformedStationAETitle, args[7] }, { DicomTag.Modality, "DX" },
            { DicomTag.PerformedProcedureStepStartDate, DateTime.Now.ToString("yyyyMMdd") }, { DicomTag.PerformedProcedureStepStartTime, DateTime.Now.ToString("HHmmss") },
            { DicomTag.PerformedProcedureStepStatus, "IN PROGRESS" },
            new DicomSequence(DicomTag.ScheduledStepAttributesSequence, new DicomDataset { { DicomTag.StudyInstanceUID, args[5] }, { DicomTag.AccessionNumber, args[6] }, { DicomTag.ScheduledProcedureStepID, args[4] } }),
        };
        var c = new DicomNCreateRequest(DicomUID.ModalityPerformedProcedureStep, uid) { Dataset = ds };
        c.OnResponseReceived = (_, r) => Console.WriteLine("  N-CREATE: " + r.Status);
        var set = new DicomDataset
        {
            { DicomTag.PerformedProcedureStepStatus, "COMPLETED" }, { DicomTag.PerformedProcedureStepEndDate, DateTime.Now.ToString("yyyyMMdd") }, { DicomTag.PerformedProcedureStepEndTime, DateTime.Now.ToString("HHmmss") },
            new DicomSequence(DicomTag.PerformedSeriesSequence, new DicomDataset { { DicomTag.SeriesInstanceUID, DicomUIDGenerator.GenerateDerivedFromUUID() },
                new DicomSequence(DicomTag.ReferencedImageSequence,
                    new DicomDataset { { DicomTag.ReferencedSOPClassUID, DicomUID.DigitalXRayImageStorageForPresentation }, { DicomTag.ReferencedSOPInstanceUID, DicomUIDGenerator.GenerateDerivedFromUUID() } },
                    new DicomDataset { { DicomTag.ReferencedSOPClassUID, DicomUID.DigitalXRayImageStorageForPresentation }, { DicomTag.ReferencedSOPInstanceUID, DicomUIDGenerator.GenerateDerivedFromUUID() } }) }),
        };
        var s = new DicomNSetRequest(DicomUID.ModalityPerformedProcedureStep, uid) { Dataset = set };
        s.OnResponseReceived = (_, r) => Console.WriteLine("  N-SET: " + r.Status);
        await cl.AddRequestAsync(c); await cl.SendAsync();
        await cl.AddRequestAsync(s); await cl.SendAsync();
    }
    return 0;
}


if (args.Length > 0 && args[0] is "resend" or "pdf" or "find" or "move")
{
    var h = args[1]; var p = int.Parse(args[2]); var called0 = args[3];
    const string StudyUid = "1.2.826.0.1.3680043.8.498.20000", SeriesUid = "1.2.826.0.1.3680043.8.498.20002", SopUid = "1.2.826.0.1.3680043.8.498.20001";
    DicomDataset Img(int dim, string name, string birth)
    {
        var d = new DicomDataset(DicomTransferSyntax.ExplicitVRLittleEndian)
        {
            { DicomTag.SOPClassUID, DicomUID.DigitalXRayImageStorageForPresentation }, { DicomTag.SOPInstanceUID, SopUid },
            { DicomTag.StudyInstanceUID, StudyUid }, { DicomTag.SeriesInstanceUID, SeriesUid },
            { DicomTag.PatientID, "RSTEST1" }, { DicomTag.PatientName, name }, { DicomTag.PatientBirthDate, birth }, { DicomTag.PatientSex, "M" },
            { DicomTag.Modality, "DX" }, { DicomTag.AccessionNumber, "RS0001" }, { DicomTag.InstanceNumber, "1" },
            { DicomTag.SamplesPerPixel, (ushort)1 }, { DicomTag.PhotometricInterpretation, "MONOCHROME2" }, { DicomTag.Rows, (ushort)dim }, { DicomTag.Columns, (ushort)dim },
            { DicomTag.BitsAllocated, (ushort)16 }, { DicomTag.BitsStored, (ushort)16 }, { DicomTag.HighBit, (ushort)15 }, { DicomTag.PixelRepresentation, (ushort)0 },
        };
        d.Add(new DicomOtherWord(DicomTag.PixelData, new FellowOakDicom.IO.Buffer.MemoryByteBuffer(new byte[dim * dim * 2])));
        return d;
    }
    async Task Send(DicomDataset d, string label)
    {
        var cl = DicomClientFactory.Create(h, p, false, "SMOKE_RS", called0);
        var rq = new DicomCStoreRequest(new DicomFile(d)); rq.OnResponseReceived = (_, r) => Console.WriteLine($"  {label}: {r.Status}");
        await cl.AddRequestAsync(rq); await cl.SendAsync(); await Task.Delay(1500);
    }
    if (args[0] == "resend")
    {
        await Send(Img(64, "OLD^NAME", "19800101"), "gui lan 1 (64px, ten OLD NAME)");
        await Send(Img(96, "NEW^NAME", "19800202"), "gui lai ban da sua (96px, ten NEW NAME, ngay sinh khac)");
        await Send(Img(96, "NEW^NAME", "19800202"), "gui lai y het (trung)");
    }
    else if (args[0] == "pdf")
    {
        var pdf = System.Text.Encoding.ASCII.GetBytes("%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n");
        var d = new DicomDataset(DicomTransferSyntax.ExplicitVRLittleEndian)
        {
            { DicomTag.SOPClassUID, DicomUID.EncapsulatedPDFStorage }, { DicomTag.SOPInstanceUID, DicomUIDGenerator.GenerateDerivedFromUUID() },
            { DicomTag.StudyInstanceUID, StudyUid }, { DicomTag.SeriesInstanceUID, DicomUIDGenerator.GenerateDerivedFromUUID() },
            { DicomTag.PatientID, "RSTEST1" }, { DicomTag.PatientName, "NEW^NAME" }, { DicomTag.Modality, "DOC" }, { DicomTag.AccessionNumber, "RS0001" },
            { DicomTag.InstanceNumber, "1" }, { DicomTag.ConversionType, "WSD" }, { DicomTag.DocumentTitle, "Phieu ket qua" }, { DicomTag.MIMETypeOfEncapsulatedDocument, "application/pdf" },
        };
        d.Add(new DicomOtherByte(DicomTag.EncapsulatedDocument, pdf));
        await Send(d, "Encapsulated PDF");
    }
    else if (args[0] == "find")
    {
        var cl = DicomClientFactory.Create(h, p, false, "SMOKE_QR", called0);
        var q1 = DicomCFindRequest.CreateStudyQuery(patientId: "RSTEST1");
        q1.OnResponseReceived = (_, r) => { if (r.Dataset != null) Console.WriteLine($"  STUDY: {r.Dataset.GetSingleValueOrDefault(DicomTag.PatientName, "")} acc={r.Dataset.GetSingleValueOrDefault(DicomTag.AccessionNumber, "")} series={r.Dataset.GetSingleValueOrDefault(DicomTag.NumberOfStudyRelatedSeries, "")} img={r.Dataset.GetSingleValueOrDefault(DicomTag.NumberOfStudyRelatedInstances, "")} mod={r.Dataset.GetSingleValueOrDefault(DicomTag.ModalitiesInStudy, "")}"); };
        var q2 = DicomCFindRequest.CreateSeriesQuery(StudyUid);
        q2.OnResponseReceived = (_, r) => { if (r.Dataset != null) Console.WriteLine($"  SERIES: {r.Dataset.GetSingleValueOrDefault(DicomTag.Modality, "")} img={r.Dataset.GetSingleValueOrDefault(DicomTag.NumberOfSeriesRelatedInstances, "")}"); };
        var q3 = DicomCFindRequest.CreateImageQuery(StudyUid, SeriesUid);
        q3.OnResponseReceived = (_, r) => { if (r.Dataset != null) Console.WriteLine($"  IMAGE: {r.Dataset.GetSingleValueOrDefault(DicomTag.SOPInstanceUID, "")}"); };
        await cl.AddRequestAsync(q1); await cl.AddRequestAsync(q2); await cl.AddRequestAsync(q3); await cl.SendAsync();
    }
    else
    {
        var cl = DicomClientFactory.Create(h, p, false, "SMOKE_QR", called0);
        var mv = new DicomCMoveRequest(args[4], StudyUid);
        mv.OnResponseReceived = (_, r) => Console.WriteLine($"  C-MOVE: {r.Status} hoanthanh={r.Completed} loi={r.Failures} con={r.Remaining}");
        await cl.AddRequestAsync(mv); await cl.SendAsync();
    }
    return 0;
}
// Dùng: SmokeClient <host> <port> <calledAE> <soKetNoi> <soCa> <anhMoiCa> [kichThuocPixel=512]
var host = args.ElementAtOrDefault(0) ?? "127.0.0.1";
var port = int.Parse(args.ElementAtOrDefault(1) ?? "11112");
var called = args.ElementAtOrDefault(2) ?? "PACS_RIS";
var conns = int.Parse(args.ElementAtOrDefault(3) ?? "4");
var studies = int.Parse(args.ElementAtOrDefault(4) ?? "4");
var perStudy = int.Parse(args.ElementAtOrDefault(5) ?? "20");
var dim = int.Parse(args.ElementAtOrDefault(6) ?? "512");

var echo = DicomClientFactory.Create(host, port, false, "SMOKE_01", called);
var echoOk = false;
await echo.AddRequestAsync(new DicomCEchoRequest { OnResponseReceived = (_, r) => echoOk = r.Status == DicomStatus.Success });
await echo.SendAsync();
Console.WriteLine($"C-ECHO: {(echoOk ? "OK" : "LOI")}");
if (!echoOk) return 1;

DicomDataset Make(string studyUid, string seriesUid, int n, string pid)
{
    var ds = new DicomDataset(DicomTransferSyntax.ExplicitVRLittleEndian)
    {
        { DicomTag.SOPClassUID, DicomUID.CTImageStorage },
        { DicomTag.SOPInstanceUID, DicomUIDGenerator.GenerateDerivedFromUUID() },
        { DicomTag.StudyInstanceUID, studyUid }, { DicomTag.SeriesInstanceUID, seriesUid },
        { DicomTag.PatientID, pid }, { DicomTag.PatientName, "TEST^SMOKE" }, { DicomTag.Modality, "CT" },
        { DicomTag.AccessionNumber, "SMOKE" + pid }, { DicomTag.InstanceNumber, n.ToString() },
        { DicomTag.SamplesPerPixel, (ushort)1 }, { DicomTag.PhotometricInterpretation, "MONOCHROME2" },
        { DicomTag.Rows, (ushort)dim }, { DicomTag.Columns, (ushort)dim },
        { DicomTag.BitsAllocated, (ushort)16 }, { DicomTag.BitsStored, (ushort)16 }, { DicomTag.HighBit, (ushort)15 },
        { DicomTag.PixelRepresentation, (ushort)0 },
    };
    var px = new byte[dim * dim * 2]; Random.Shared.NextBytes(px);
    var buf = new FellowOakDicom.IO.Buffer.MemoryByteBuffer(px);
    ds.Add(new DicomOtherWord(DicomTag.PixelData, buf));
    return ds;
}

var queue = new System.Collections.Concurrent.ConcurrentQueue<(string study, int idx)>();
for (var s = 0; s < studies; s++) { var uid = DicomUIDGenerator.GenerateDerivedFromUUID().UID; for (var i = 1; i <= perStudy; i++) queue.Enqueue((uid, i)); }
long ok = 0, fail = 0; var sw = Stopwatch.StartNew();
var tasks = Enumerable.Range(0, conns).Select(async c =>
{
    var cl = DicomClientFactory.Create(host, port, false, $"SMOKE_{c:00}", called);
    cl.NegotiateAsyncOps(8, 8);
    while (queue.TryDequeue(out var item))
    {
        var req = new DicomCStoreRequest(new DicomFile(Make(item.study, item.study + ".1", item.idx, "P" + Math.Abs(item.study.GetHashCode() % 100000))));
        req.OnResponseReceived = (_, r) => { if (r.Status == DicomStatus.Success) Interlocked.Increment(ref ok); else Interlocked.Increment(ref fail); };
        await cl.AddRequestAsync(req);
        if (queue.IsEmpty || (ok + fail) % 8 == 0) await cl.SendAsync();
    }
    await cl.SendAsync();
}).ToArray();
await Task.WhenAll(tasks);
sw.Stop();
var total = ok + fail; var mb = total * dim * dim * 2 / 1048576.0;
Console.WriteLine($"Gui {total} anh: OK={ok} LOI={fail}; {sw.Elapsed.TotalSeconds:F1}s; {total / sw.Elapsed.TotalSeconds:F0} anh/s; {mb / sw.Elapsed.TotalSeconds:F1} MB/s");
return fail == 0 ? 0 : 2;
