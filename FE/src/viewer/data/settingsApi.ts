/** Cấu hình viewer theo người dùng (lưu ở BE, dùng chung mọi máy) + mặc định cấp hệ thống. */

const API_URL = (import.meta.env.VITE_API_URL as string | undefined) ?? 'http://localhost:5290';
const BASE = `${API_URL}/api/cau-hinh/viewer`;

export interface RemoteSettings {
  /** Mặc định cấp hệ thống (JSON) */
  system: string | null;
  /** Cấu hình cá nhân (JSON) */
  config: string | null;
  hotkeys: string | null;
}

let token: string | null = null;
export const setViewerToken = (t: string | null) => {
  token = t;
};
export const hasViewerToken = () => !!token;

/** Đọc claim IsAdmin trong JWT (chỉ để hiện/ẩn mục quản trị; máy chủ vẫn kiểm tra quyền). */
export function tokenIsAdmin(t: string): boolean {
  try {
    const payload = JSON.parse(atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))) as { IsAdmin?: string };
    return payload.IsAdmin === 'true';
  } catch {
    return false;
  }
}

async function call<T>(method: string, path: string, body?: unknown, tk = token): Promise<T> {
  if (!tk) throw new Error('Chưa đăng nhập');
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: { Authorization: `Bearer ${tk}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    let msg = `Lỗi ${res.status}`;
    try { msg = ((await res.json()) as { title?: string }).title ?? msg; } catch { /* không phải JSON */ }
    throw new Error(msg);
  }
  return ((await res.json()) as { data: T }).data;
}

export const fetchSettings = (tk: string) => call<RemoteSettings>('GET', '', undefined, tk);
export const saveUserSettings = (patch: { config?: string; hotkeys?: string }) => call<boolean>('PUT', '/user', patch);
export const resetUserSettings = () => call<boolean>('DELETE', '/user');
export const saveSystemSettings = (config: string | null) => call<boolean>('PUT', '/system', { config });

/** Gom nhiều lần lưu liên tiếp (kéo thanh trượt, đổi tốc độ cine...) thành một lần gọi BE. */
const pending: { config?: string; hotkeys?: string } = {};
let timer = 0;
export function queueUserSave(patch: { config?: string; hotkeys?: string }, onError?: (e: Error) => void) {
  if (!token) return;
  Object.assign(pending, patch);
  window.clearTimeout(timer);
  timer = window.setTimeout(() => {
    const body = { ...pending };
    delete pending.config;
    delete pending.hotkeys;
    saveUserSettings(body).catch((e: Error) => onError?.(e));
  }, 600);
}

export function parseObject<T extends object>(json: string | null | undefined): Partial<T> | null {
  if (!json) return null;
  try {
    const v = JSON.parse(json) as unknown;
    return v && typeof v === 'object' && !Array.isArray(v) ? (v as Partial<T>) : null;
  } catch {
    return null;
  }
}
