import { createContext, useContext } from 'react'
import type { AuthSession } from '@/domain/entities'

export interface AuthContextValue {
  session: AuthSession | null
  /** Lưu phiên sau khi đăng nhập / đổi mật khẩu thành công. */
  signIn: (session: AuthSession, remember: boolean) => void
  signOut: () => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export const useAuth = (): AuthContextValue => {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth phải được dùng bên trong <AppProviders>')
  return ctx
}

/** Kiểm quyền ở giao diện (máy chủ vẫn kiểm tra lại). Tài khoản quản trị có mọi quyền. */
export const useCan = () => {
  const user = useAuth().session?.user
  return (code: string) => !!user && (user.isAdmin || (user.permissions ?? []).includes(code))
}
