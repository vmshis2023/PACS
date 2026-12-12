using PacsViewer.Contracts.Catalogs;
using PacsViewer.Domain.Catalogs;
using PacsViewer.Domain.Errors;

namespace PacsViewer.Application.Catalogs;

public sealed record ServiceInfo(int Id, string Name, string? Modality, bool Active);
public sealed record DeviceInfo(int Id, string? Ae, string Modality, bool Active);

public interface IRegistrationRepository
{
    Task<IReadOnlyList<PatientDto>> SearchPatientsAsync(string? keyword, string? keywordAscii, CancellationToken ct);
    Task<PatientDto?> GetPatientAsync(long id, CancellationToken ct);
    Task<bool> PatientCodeTakenAsync(string patientId, long? excludeId, CancellationToken ct);
    Task<long> CreatePatientAsync(Patient p, CancellationToken ct);
    Task UpdatePatientAsync(Patient p, CancellationToken ct);
    Task DeletePatientAsync(long id, CancellationToken ct);
    Task<ServiceInfo?> GetServiceAsync(int id, CancellationToken ct);
    Task<DeviceInfo?> GetDeviceAsync(int id, CancellationToken ct);
    /// <summary>Ghi CHI_DINH và WORKLIST cho các dòng trong một giao dịch; số tiếp nhận do CSDL cấp.</summary>
    Task<IReadOnlyList<OrderCreatedDto>> CreateOrdersAsync(Patient patient, IReadOnlyList<OrderLine> lines, CancellationToken ct);
    Task<IReadOnlyList<OrderDto>> ListOrdersAsync(OrderListQuery q, CancellationToken ct);
    Task CancelOrderAsync(long id, CancellationToken ct);
}

/// <summary>Tiếp đón độc lập với HIS: tạo người bệnh, tạo chỉ định, đẩy worklist cho máy chụp.</summary>
public sealed class RegistrationService(IRegistrationRepository repo)
{
    private static string? N(string? s) => string.IsNullOrWhiteSpace(s) ? null : s.Trim();

    private static Patient Build(long id, PatientSaveRequest r)
    {
        var birth = r.BirthDate;
        var p = new Patient(id, N(r.PatientId) ?? "", r.FullName?.Trim() ?? "", r.Sex ?? "O", birth, birth?.Year ?? r.BirthYear, N(r.Phone), N(r.Address), N(r.Cccd), N(r.Bhyt));
        p.EnsureValid();
        return p;
    }

    public Task<IReadOnlyList<PatientDto>> SearchPatientsAsync(string? keyword, CancellationToken ct)
    {
        var k = N(keyword);
        return repo.SearchPatientsAsync(k, k is null ? null : VietnameseText.RemoveDiacritics(k), ct);
    }

    public async Task<long> CreatePatientAsync(PatientSaveRequest r, CancellationToken ct)
    {
        var p = Build(0, r);
        if (p.PatientId != "" && await repo.PatientCodeTakenAsync(p.PatientId, null, ct)) throw new AppException($"Mã người bệnh {p.PatientId} đã tồn tại", 409);
        return await repo.CreatePatientAsync(p, ct);
    }

    public async Task UpdatePatientAsync(long id, PatientSaveRequest r, CancellationToken ct)
    {
        if (await repo.GetPatientAsync(id, ct) is not { } old) throw new AppException("Không tìm thấy người bệnh", 404);
        var p = Build(id, r with { PatientId = old.PatientId }); // mã người bệnh (PID) không đổi vì đã gắn với ảnh
        await repo.UpdatePatientAsync(p, ct);
    }

    public async Task DeletePatientAsync(long id, CancellationToken ct)
    {
        if (await repo.GetPatientAsync(id, ct) is null) throw new AppException("Không tìm thấy người bệnh", 404);
        await repo.DeletePatientAsync(id, ct);
    }

    public async Task<IReadOnlyList<OrderCreatedDto>> CreateOrdersAsync(OrderCreateRequest r, CancellationToken ct)
    {
        if (r.Lines.Count == 0) throw new AppException("Chọn ít nhất một dịch vụ");
        if (r.Lines.Count > 30) throw new AppException("Tối đa 30 dịch vụ mỗi lần");
        var dto = await repo.GetPatientAsync(r.PatientId, ct) ?? throw new AppException("Không tìm thấy người bệnh", 404);
        var patient = new Patient(dto.Id, dto.PatientId, dto.FullName, dto.Sex, dto.BirthDate, dto.BirthYear, dto.Phone, dto.Address, dto.Cccd, dto.Bhyt);
        var lines = new List<OrderLine>();
        foreach (var l in r.Lines)
        {
            var svc = await repo.GetServiceAsync(l.ServiceId, ct) ?? throw new AppException("Dịch vụ không tồn tại");
            if (!svc.Active) throw new AppException($"Dịch vụ {svc.Name} đang ngưng chỉ định");
            if (l.Priority is < 0 or > 2) throw new AppException("Mức ưu tiên không hợp lệ");
            if (string.IsNullOrWhiteSpace(svc.Modality)) throw new AppException($"Dịch vụ {svc.Name} chưa có modality (khai báo ở dịch vụ hoặc loại dịch vụ)");
            string? ae = null;
            var modality = svc.Modality;
            if (l.DeviceId is { } did)
            {
                var dev = await repo.GetDeviceAsync(did, ct) ?? throw new AppException("Thiết bị không tồn tại");
                if (!dev.Active) throw new AppException("Thiết bị đang ngưng sử dụng");
                if (!dev.Modality.Equals(modality, StringComparison.OrdinalIgnoreCase)) throw new AppException($"Thiết bị là loại {dev.Modality}, không khớp dịch vụ {svc.Name} ({modality})");
                ae = dev.Ae;
            }
            var ascii = VietnameseText.RemoveDiacritics(svc.Name);
            lines.Add(new OrderLine(svc.Id, ascii.Length > 64 ? ascii[..64] : ascii, modality, l.Priority, N(l.ClinicalInfo), l.OrderingDepartmentId, l.PerformingDepartmentId,
                N(l.OrderingDoctorName), l.DeviceId, ae, l.ScheduledAt ?? DateTime.Now, N(l.Note)));
        }
        return await repo.CreateOrdersAsync(patient, lines, ct);
    }

    public Task<IReadOnlyList<OrderDto>> ListOrdersAsync(OrderListQuery q, CancellationToken ct) => repo.ListOrdersAsync(q with { Keyword = N(q.Keyword) }, ct);

    public Task CancelOrderAsync(long id, CancellationToken ct) => repo.CancelOrderAsync(id, ct);
}
