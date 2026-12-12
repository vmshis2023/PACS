namespace PacsViewer.Contracts.Catalogs;

public sealed record PatientDto(
    long Id, string PatientId, string FullName, string Sex, DateOnly? BirthDate, int? BirthYear, string? Phone, string? Address, string? Cccd, string? Bhyt, long? HisPatientId);

/// <summary>PatientId để trống thì hệ thống tự cấp mã. Sex: M nam, F nữ, O khác.</summary>
public sealed record PatientSaveRequest(
    string? PatientId, string FullName, string Sex, DateOnly? BirthDate, int? BirthYear, string? Phone, string? Address, string? Cccd, string? Bhyt);

public sealed record OrderLineRequest(
    int ServiceId, int Priority, string? ClinicalInfo, int? OrderingDepartmentId, int? PerformingDepartmentId, string? OrderingDoctorName, int? DeviceId,
    DateTime? ScheduledAt, string? Note);

public sealed record OrderCreateRequest(long PatientId, IReadOnlyList<OrderLineRequest> Lines);

public sealed record OrderListQuery(DateOnly? From = null, DateOnly? To = null, string? Keyword = null, int? Status = null);

public sealed record OrderDto(
    long Id, string AccessionNumber, long PatientDbId, string PatientId, string PatientName, string ServiceName, string? ModalityCode, int Priority, int Status,
    int? WorklistStatus, DateTime OrderedAt, DateTime? ScheduledAt, string? DeviceName, string? ClinicalInfo);

public sealed record OrderCreatedDto(long Id, string AccessionNumber, string StudyInstanceUid);
