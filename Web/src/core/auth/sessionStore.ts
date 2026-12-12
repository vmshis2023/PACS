import type { AuthSession } from '@/domain/entities'

/**
 * Lưu phiên đăng nhập.
 * - "Ghi nhớ đăng nhập": localStorage (giữ sau khi đóng trình duyệt, tới khi token hết hạn)
 * - Không ghi nhớ: sessionStorage (mất khi đóng tab)
 * Mọi truy cập storage đều bọc try/catch vì có thể bị chặn (chế độ riêng tư...).
 */
const KEY = 'pacs.session'

interface StoredSession {
  accessToken: string
  expiresAt: string
  user: AuthSession['user']
}

const safe = <T>(fn: () => T, fallback: T): T => {
  try {
    return fn()
  } catch {
    return fallback
  }
}

const read = (storage: Storage): AuthSession | null =>
  safe(() => {
    const raw = storage.getItem(KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as StoredSession
    const session: AuthSession = { ...parsed, expiresAt: new Date(parsed.expiresAt) }
    return session.expiresAt.getTime() > Date.now() ? session : null
  }, null)

let current: AuthSession | null = safe(() => read(sessionStorage) ?? read(localStorage), null)

export const sessionStore = {
  get: (): AuthSession | null => {
    if (current && current.expiresAt.getTime() <= Date.now()) sessionStore.clear()
    return current
  },

  set: (session: AuthSession, remember: boolean) => {
    current = session
    const data: StoredSession = { ...session, expiresAt: session.expiresAt.toISOString() }
    safe(() => {
      sessionStorage.removeItem(KEY)
      localStorage.removeItem(KEY)
      ;(remember ? localStorage : sessionStorage).setItem(KEY, JSON.stringify(data))
    }, undefined)
  },

  clear: () => {
    current = null
    safe(() => {
      sessionStorage.removeItem(KEY)
      localStorage.removeItem(KEY)
    }, undefined)
  },
}

/** Sự kiện phát ra khi API trả 401 (token hết hạn/không hợp lệ). */
export const SESSION_EXPIRED_EVENT = 'pacs:session-expired'
