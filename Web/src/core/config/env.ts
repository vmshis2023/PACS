/**
 * Cấu hình môi trường đọc từ biến VITE_*.
 * Chỉ file này được phép truy cập import.meta.env.
 */
export const env = {
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL ?? '/api',
  apiTimeout: Number(import.meta.env.VITE_API_TIMEOUT ?? 15000),
  useMock: (import.meta.env.VITE_USE_MOCK ?? 'true') === 'true',
  /** Địa chỉ app DicomViewer (FE) */
  viewerUrl: (import.meta.env.VITE_VIEWER_URL as string | undefined) ?? 'http://localhost:5273',
  appTitle: import.meta.env.VITE_APP_TITLE ?? 'PACS Viewer',
} as const
