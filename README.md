# PACS Viewer Web

Web-based PACS viewer thay cho viewer WinForms LEADTOOLS cũ, nhúng vào app "Tra cứu KQ KCB Online".

- **FE**: React 19 + Vite + antd 6 + Cornerstone3D (`@cornerstonejs/*`), loader `wadouri`.
- **BE** (làm sau): .NET 10 clean architecture, fo-dicom; trả cây Study→Series→Images từ DB RIS + endpoint stream file `.dcm` theo SOP Instance UID (có kiểm quyền). DB RIS xem `memory/ris-pacs-db.md`.

## v1 (đang làm)
Viewer 2D cho XQ/US/nội soi/CT/MR + công cụ cơ bản. Hiện là **mockup**: load ảnh DICOM từ folder local (nút Browse) để test công cụ, chưa nối BE.

## FE — cấu trúc (hướng clean architecture)
```
FE/src/
  app/                 # vỏ ứng dụng, providers, style toàn cục
  viewer/
    core/              # hạ tầng: init Cornerstone, wrapper rendering engine
    data/              # nguồn dữ liệu: adapter load ảnh (local file / sau này là API)
    model/             # logic ứng dụng: hooks, state viewer
    ui/                # trình bày: component React (Toolbar, Viewport, Thumbnails...)
    tools/             # cấu hình bộ công cụ Cornerstone
  shared/              # tiện ích dùng chung
```
Nguyên tắc: `ui` phụ thuộc `model`, `model` phụ thuộc `core`/`data` qua interface; đổi nguồn dữ liệu (local → API) chỉ sửa tầng `data`, không đụng `ui`.

## Chạy FE
```
cd FE
npm install
npm run dev
```
