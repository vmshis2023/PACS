/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string
  readonly VITE_API_TIMEOUT?: string
  readonly VITE_USE_MOCK?: string
  readonly VITE_APP_TITLE?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

/** Tên các file ảnh nền AnhNen_* trong public/assets/images (vite.config.ts quét lúc dev/build). Bản build dùng API quét lúc chạy, đây chỉ là dự phòng. */
declare const __ANH_NEN__: readonly string[]
