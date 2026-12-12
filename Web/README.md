# PACS Viewer – Web (React, Clean Architecture)

Chạy: `npm install --legacy-peer-deps` rồi `npm run dev` (http://localhost:5174). Kiểm tra: `npx tsc -b`, `npx oxlint`.

## Tầng (phụ thuộc chỉ đi vào trong)
- `src/domain` – entity + interface repository (không biết React/axios)
- `src/application/usecases` – nghiệp vụ (LoginUseCase)
- `src/infrastructure` – axios, DTO, mapper, repository API + Mock
- `src/di/container.ts` – nơi duy nhất nối implementation vào interface (VITE_USE_MOCK)
- `src/presentation` – React: pages, layouts, providers, hooks, router, theme (Ant Design)
- `src/core` – tiện ích dùng chung (env, AppError, sessionStore, cấu hình đơn vị)

## Đăng nhập
Máy chủ kiểm tra `Sys_Administrator` trước (PK_sAdminID + sPWD), không khớp mới kiểm tra `Sys_Users` (giống EMR_DUC_V2).
API: `POST /api/auth/login {username,password}` → `{ data: { userId, fullName, isAdmin, branchId, accessToken, accessTokenExpiresAt } }`.
Mock (VITE_USE_MOCK=true): `admin/admin` (admin), `bacsi/123456` (nhân viên).

Cấu hình đơn vị/logo: `public/assets/config/thong-tin-don-vi.json`, `public/assets/images/Logo.png`; ảnh nền đăng nhập: thả file `AnhNen_*` vào `public/assets/images`.
