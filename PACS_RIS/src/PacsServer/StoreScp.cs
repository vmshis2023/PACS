using System.Security.Cryptography;
using System.Text;
using FellowOakDicom;
using FellowOakDicom.Network;
using FellowOakDicom.Network.Client;
using Microsoft.Extensions.Options;

namespace PacsServer;

/// <summary>
/// SCP nhận C-ECHO và C-STORE. Ghi file tạm -> đổi tên nguyên tử vào kho -> báo thành công ->
/// đẩy vào hàng đợi để đánh chỉ mục sau. Không chờ cơ sở dữ liệu trên đường nhận.
/// </summary>
public sealed class StoreScp : DicomService, IDicomServiceProvider, IDicomCStoreProvider, IDicomCEchoProvider, IDicomCFindProvider, IDicomCMoveProvider, IDicomNServiceProvider
{
    private static readonly DicomTransferSyntax[] Uncompressed =
    [
        DicomTransferSyntax.ExplicitVRLittleEndian, DicomTransferSyntax.ImplicitVRLittleEndian,
        DicomTransferSyntax.ExplicitVRBigEndian, DicomTransferSyntax.DeflatedExplicitVRLittleEndian,
    ];

    // Nhận và lưu nguyên dạng (không giải nén/chuyển đổi). Viewer giải mã được: JPEG baseline/lossless, JPEG-LS, JPEG 2000, RLE, HTJ2K.
    private static readonly DicomTransferSyntax[] Compressed =
    [
        DicomTransferSyntax.JPEGProcess1, DicomTransferSyntax.JPEGProcess2_4, DicomTransferSyntax.JPEGProcess14, DicomTransferSyntax.JPEGProcess14SV1,
        DicomTransferSyntax.JPEGLSLossless, DicomTransferSyntax.JPEGLSNearLossless, DicomTransferSyntax.JPEG2000Lossless, DicomTransferSyntax.JPEG2000Lossy,
        DicomTransferSyntax.HTJ2KLossless, DicomTransferSyntax.HTJ2K, DicomTransferSyntax.RLELossless,
        // Video (siêu âm, nội soi)
        DicomTransferSyntax.MPEG2MainProfileHighLevel, DicomTransferSyntax.MPEG2, DicomTransferSyntax.MPEG4AVCH264HighProfileLevel41,
        DicomTransferSyntax.MPEG4AVCH264BDCompatibleHighProfileLevel41, DicomTransferSyntax.MPEG4AVCH264HighProfileLevel42For2DVideo,
    ];

    private DicomTransferSyntax[] Accepted => _o.AcceptCompressed ? [.. Uncompressed, .. Compressed] : Uncompressed;

    private readonly ServerOptions _o;
    private readonly IngestQueue _queue;
    private readonly AeRegistry _ae;
    private readonly ILogger _log;
    private string _callingAe = "";
    private string _ip = "";
    private bool _counted;
    private readonly WorklistRepository _repo;
    private readonly QueryRetrieveRepository _qr;

    public StoreScp(INetworkStream stream, Encoding fallback, ILogger log, DicomServiceDependencies deps,
        IOptions<ServerOptions> o, IngestQueue queue, AeRegistry ae, WorklistRepository repo, QueryRetrieveRepository qr)
        : base(stream, fallback, log, deps) { _o = o.Value; _queue = queue; _ae = ae; _log = log; _repo = repo; _qr = qr; }

    public Task OnReceiveAssociationRequestAsync(DicomAssociation association)
    {
        _callingAe = association.CallingAE;
        _ip = association.RemoteHost;
        if (!_ae.IsAllowed(_callingAe))
        {
            _log.LogWarning("Từ chối AE {Ae} ({Ip}): không có trong danh sách", _callingAe, _ip);
            return SendAssociationRejectAsync(DicomRejectResult.Permanent, DicomRejectSource.ServiceUser, DicomRejectReason.CallingAENotRecognized);
        }
        if (!_ae.TryEnter())
        {
            _log.LogWarning("Từ chối AE {Ae}: quá số kết nối tối đa", _callingAe);
            return SendAssociationRejectAsync(DicomRejectResult.Transient, DicomRejectSource.ServiceProviderACSE, DicomRejectReason.TemporaryCongestion);
        }
        _counted = true;
        foreach (var pc in association.PresentationContexts)
        {
            if (pc.AbstractSyntax == DicomUID.Verification) pc.AcceptTransferSyntaxes(DicomTransferSyntax.ImplicitVRLittleEndian, DicomTransferSyntax.ExplicitVRLittleEndian);
            else if (pc.AbstractSyntax == DicomUID.ModalityWorklistInformationModelFind || pc.AbstractSyntax == DicomUID.StudyRootQueryRetrieveInformationModelFind || pc.AbstractSyntax == DicomUID.StudyRootQueryRetrieveInformationModelMove || pc.AbstractSyntax == DicomUID.ModalityPerformedProcedureStep)
                pc.AcceptTransferSyntaxes(DicomTransferSyntax.ExplicitVRLittleEndian, DicomTransferSyntax.ImplicitVRLittleEndian);
            else if (pc.AbstractSyntax.StorageCategory != DicomStorageCategory.None) pc.AcceptTransferSyntaxes(Accepted);
            else pc.SetResult(DicomPresentationContextResult.RejectAbstractSyntaxNotSupported);
        }
        return SendAssociationAcceptAsync(association);
    }

    public Task OnReceiveAssociationReleaseRequestAsync() => SendAssociationReleaseResponseAsync();
    public void OnReceiveAbort(DicomAbortSource source, DicomAbortReason reason) { }
    public void OnConnectionClosed(Exception? exception)
    {
        if (_counted) { _counted = false; _ae.Leave(); }
        if (exception != null) _log.LogWarning("Kết nối {Ae} đóng do lỗi: {Msg}", _callingAe, exception.Message);
    }

    public Task<DicomCEchoResponse> OnCEchoRequestAsync(DicomCEchoRequest request) =>
        Task.FromResult(new DicomCEchoResponse(request, DicomStatus.Success));

    public async Task<DicomCStoreResponse> OnCStoreRequestAsync(DicomCStoreRequest request)
    {
        var sw = System.Diagnostics.Stopwatch.StartNew();
        try
        {
            var ds = request.Dataset;
            var studyUid = ds.GetSingleValueOrDefault(DicomTag.StudyInstanceUID, "");
            var seriesUid = ds.GetSingleValueOrDefault(DicomTag.SeriesInstanceUID, "");
            var sopUid = request.SOPInstanceUID?.UID ?? ds.GetSingleValueOrDefault(DicomTag.SOPInstanceUID, "");
            if (string.IsNullOrEmpty(studyUid) || string.IsNullOrEmpty(seriesUid) || string.IsNullOrEmpty(sopUid))
                return new DicomCStoreResponse(request, DicomStatus.InvalidAttributeValue);

            var now = DateTime.UtcNow;
            var hash = Convert.ToHexString(SHA1.HashData(Encoding.ASCII.GetBytes(studyUid)))[..2];
            var dir = Path.Combine(_o.StorageRoot, hash, studyUid, seriesUid); // đường dẫn cố định theo UID: gửi lại cùng ảnh sẽ ra đúng chỗ cũ
            var final = Path.Combine(dir, sopUid + ".dcm");
            Directory.CreateDirectory(dir);
            Directory.CreateDirectory(_o.SpoolRoot);
            var tmp = Path.Combine(_o.SpoolRoot, Guid.NewGuid().ToString("N") + ".tmp");

            await new DicomFile(ds).SaveAsync(tmp);
            if (File.Exists(final) && new FileInfo(final).Length != new FileInfo(tmp).Length)
            {
                // Bản gửi lại khác bản đã lưu (ảnh đã sửa): giữ bản cũ trong _Replaced rồi mới thay
                var bak = Path.Combine(_o.StorageRoot, "_Replaced", now.ToString("yyyyMMdd"));
                Directory.CreateDirectory(bak);
                File.Move(final, Path.Combine(bak, sopUid + "_" + now.ToString("HHmmssfff") + ".dcm"), overwrite: true);
            }
            File.Move(tmp, final, overwrite: true); // đổi tên nguyên tử: không có tệp dở dang trong kho
            var size = new FileInfo(final).Length;

            string S(DicomTag t) => ds.GetSingleValueOrDefault(t, "") ?? "";
            int? I(DicomTag t) => ds.TryGetSingleValue<int>(t, out var v) ? v : null;
            await _queue.WriteAsync(new StoredInstance(_callingAe, _ip, studyUid, seriesUid, sopUid,
                request.SOPClassUID.UID, ds.InternalTransferSyntax.UID.UID, final, size, now,
                S(DicomTag.PatientID), S(DicomTag.PatientName), S(DicomTag.PatientSex), ParseDate(S(DicomTag.PatientBirthDate), ""),
                S(DicomTag.AccessionNumber), S(DicomTag.StudyID), ParseDate(S(DicomTag.StudyDate), S(DicomTag.StudyTime)), S(DicomTag.StudyDescription),
                S(DicomTag.Modality), I(DicomTag.SeriesNumber), S(DicomTag.SeriesDescription), S(DicomTag.BodyPartExamined), S(DicomTag.ViewPosition), S(DicomTag.StationName),
                I(DicomTag.InstanceNumber), I(DicomTag.Rows), I(DicomTag.Columns), I(DicomTag.BitsAllocated), S(DicomTag.PhotometricInterpretation),
                I(DicomTag.NumberOfFrames) ?? 1, (int)sw.ElapsedMilliseconds));
            _log.LogDebug("C-STORE {Sop} từ {Ae}: {Size} byte, {Ms} ms", sopUid, _callingAe, size, sw.ElapsedMilliseconds);
            return new DicomCStoreResponse(request, DicomStatus.Success);
        }
        catch (Exception ex)
        {
            _log.LogError(ex, "Lỗi lưu ảnh từ {Ae}", _callingAe);
            return new DicomCStoreResponse(request, DicomStatus.StorageStorageOutOfResources);
        }
    }

    internal static DateTime? ParseDate(string d, string t)
    {
        if (d.Length < 8 || !DateTime.TryParseExact(d[..8], "yyyyMMdd", null, System.Globalization.DateTimeStyles.None, out var dt)) return null;
        if (t.Length >= 6 && int.TryParse(t[..2], out var h) && int.TryParse(t[2..4], out var m) && int.TryParse(t[4..6], out var sec)
            && h < 24 && m < 60 && sec < 60) dt = dt.AddHours(h).AddMinutes(m).AddSeconds(sec);
        return dt;
    }


    // ---- Modality Worklist (C-FIND) ----
    public async IAsyncEnumerable<DicomCFindResponse> OnCFindRequestAsync(DicomCFindRequest request)
    {
        if (request.SOPClassUID == DicomUID.StudyRootQueryRetrieveInformationModelFind)
        { await foreach (var r in FindStudyRootAsync(request)) yield return r; yield break; }
        List<DicomDataset>? rows = null;
        try { rows = await _repo.QueryWorklistAsync(request.Dataset, _callingAe, _ip); }
        catch (Exception ex) { _log.LogError(ex, "Lỗi truy vấn worklist từ {Ae}", _callingAe); }
        if (rows is null) { yield return new DicomCFindResponse(request, DicomStatus.ProcessingFailure); yield break; }
        _log.LogInformation("Worklist: {Ae} nhận {N} dòng", _callingAe, rows.Count);
        foreach (var ds in rows) yield return new DicomCFindResponse(request, DicomStatus.Pending) { Dataset = ds };
        yield return new DicomCFindResponse(request, DicomStatus.Success);
    }


    // ---- Query/Retrieve (Study Root): C-FIND mức Study/Series/Image và C-MOVE ----
    private async IAsyncEnumerable<DicomCFindResponse> FindStudyRootAsync(DicomCFindRequest request)
    {
        List<DicomDataset>? rows = null;
        try { rows = await _qr.FindAsync(request.Level, request.Dataset, _o.AeTitle); }
        catch (Exception ex) { _log.LogError(ex, "Lỗi C-FIND từ {Ae}", _callingAe); }
        if (rows is null) { yield return new DicomCFindResponse(request, DicomStatus.ProcessingFailure); yield break; }
        _log.LogInformation("C-FIND {Level} từ {Ae}: {N} kết quả", request.Level, _callingAe, rows.Count);
        foreach (var ds in rows) yield return new DicomCFindResponse(request, DicomStatus.Pending) { Dataset = ds };
        yield return new DicomCFindResponse(request, DicomStatus.Success);
    }

    public async IAsyncEnumerable<DicomCMoveResponse> OnCMoveRequestAsync(DicomCMoveRequest request)
    {
        var dest = await _qr.ResolveDestinationAsync(request.DestinationAE);
        if (dest is null)
        {
            _log.LogWarning("C-MOVE: không biết địa chỉ AE đích {Ae} (khai báo trong DM_THIET_BI hoặc DICOM_CHUYEN_TIEP)", request.DestinationAE);
            yield return new DicomCMoveResponse(request, DicomStatus.QueryRetrieveMoveDestinationUnknown);
            yield break;
        }
        var files = await _qr.ResolveFilesAsync(request.Dataset);
        if (files.Count == 0) { yield return new DicomCMoveResponse(request, DicomStatus.Success) { Completed = 0 }; yield break; }

        int done = 0, failed = 0;
        var client = DicomClientFactory.Create(dest.Value.Host, dest.Value.Port, false, _o.AeTitle, request.DestinationAE);
        foreach (var f in files)
        {
            if (!File.Exists(f)) { failed++; continue; }
            var st = new DicomCStoreRequest(f);
            st.OnResponseReceived = (_, r) => { if (r.Status == DicomStatus.Success || r.Status.State == DicomState.Warning) Interlocked.Increment(ref done); else Interlocked.Increment(ref failed); };
            await client.AddRequestAsync(st);
        }
        var send = client.SendAsync();
        while (!send.IsCompleted)
        {
            await Task.WhenAny(send, Task.Delay(500));
            yield return new DicomCMoveResponse(request, DicomStatus.Pending) { Remaining = Math.Max(0, files.Count - done - failed), Completed = done, Failures = failed };
        }
        try { await send; } catch (Exception ex) { _log.LogError("C-MOVE gửi tới {Ae} lỗi: {Msg}", request.DestinationAE, ex.Message); failed = files.Count - done; }
        _log.LogInformation("C-MOVE tới {Ae}: {Ok}/{N} ảnh, lỗi {F}", request.DestinationAE, done, files.Count, failed);
        yield return new DicomCMoveResponse(request, failed == 0 ? DicomStatus.Success : DicomStatus.QueryRetrieveSubOpsOneOrMoreFailures) { Completed = done, Failures = failed };
    }
    // ---- MPPS (N-CREATE, N-SET) ----
    public async Task<DicomNCreateResponse> OnNCreateRequestAsync(DicomNCreateRequest request)
    {
        try
        {
            var uid = request.SOPInstanceUID?.UID ?? DicomUIDGenerator.GenerateDerivedFromUUID().UID;
            var st = await _repo.MppsCreateAsync(uid, request.Dataset, _callingAe);
            _log.LogInformation("MPPS N-CREATE {Uid} từ {Ae}: {St}", uid, _callingAe, st);
            return new DicomNCreateResponse(request, st) { Dataset = null };
        }
        catch (Exception ex) { _log.LogError(ex, "Lỗi MPPS N-CREATE"); return new DicomNCreateResponse(request, DicomStatus.ProcessingFailure); }
    }

    public async Task<DicomNSetResponse> OnNSetRequestAsync(DicomNSetRequest request)
    {
        try
        {
            var st = await _repo.MppsSetAsync(request.SOPInstanceUID.UID, request.Dataset);
            _log.LogInformation("MPPS N-SET {Uid} từ {Ae}: {St}", request.SOPInstanceUID.UID, _callingAe, st);
            return new DicomNSetResponse(request, st);
        }
        catch (Exception ex) { _log.LogError(ex, "Lỗi MPPS N-SET"); return new DicomNSetResponse(request, DicomStatus.ProcessingFailure); }
    }

    public Task<DicomNActionResponse> OnNActionRequestAsync(DicomNActionRequest request) => Task.FromResult(new DicomNActionResponse(request, DicomStatus.UnrecognizedOperation));
    public Task<DicomNDeleteResponse> OnNDeleteRequestAsync(DicomNDeleteRequest request) => Task.FromResult(new DicomNDeleteResponse(request, DicomStatus.UnrecognizedOperation));
    public Task<DicomNEventReportResponse> OnNEventReportRequestAsync(DicomNEventReportRequest request) => Task.FromResult(new DicomNEventReportResponse(request, DicomStatus.UnrecognizedOperation));
    public Task<DicomNGetResponse> OnNGetRequestAsync(DicomNGetRequest request) => Task.FromResult(new DicomNGetResponse(request, DicomStatus.UnrecognizedOperation));
    public Task OnCStoreRequestExceptionAsync(string tempFileName, Exception e)
    {
        _log.LogError(e, "Lỗi nhận C-STORE từ {Ae}", _callingAe);
        return Task.CompletedTask;
    }
}
