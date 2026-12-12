# PACS Viewer – Backend (.NET 10, Clean Architecture)

```
PacsViewer.Domain          entity + lỗi nghiệp vụ (không phụ thuộc gì)
PacsViewer.Contracts       request/response của API (dùng chung với FE về hình dạng JSON)
PacsViewer.Application     use case (LoginHandler, GetStudyListHandler) + interface (IUserRepository, IStudyRepository...)
PacsViewer.Infrastructure  Dapper + SqlClient (gọi thủ tục), PasswordHasher (thuật toán HIS), JWT
PacsViewer.Api             controller, JWT bearer, CORS, middleware lỗi → ProblemDetails
```

## Chạy
```
cd BE/PacsViewer.Api
$env:ASPNETCORE_ENVIRONMENT='Development'; dotnet run --no-launch-profile --urls http://localhost:5290
```
Cấu hình bí mật (không nằm trong repo) dùng **user-secrets**: `ConnectionStrings:HISConnection`, `ConnectionStrings:RISConnection`,
`HisAccess:LegacyPassphrase`, `HisAccess:LegacyDataFile` (file 32 byte salt+IV của HIS), `JwtSettings:Secret`.

## API
- `GET /api/health`
- `POST /api/auth/login {username,password}` – kiểm tra **Sys_Administrator trước**, không khớp mới **Sys_Users** (DB HIS)
- `GET /api/studies?fromDate&toDate&patientId&patientName&accessionNumber&modality` – gọi `dbo.Web_GetStudyList` (DB RIS), cần Bearer token

Nguyên tắc DB: chỉ đọc / gọi thủ tục có sẵn; thêm hoặc sửa thủ tục theo quy trình backup trong CLAUDE.md.
