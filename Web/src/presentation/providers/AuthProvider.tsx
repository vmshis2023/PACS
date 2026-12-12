import { useCallback, useEffect, useMemo, useState, type PropsWithChildren } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { SESSION_EXPIRED_EVENT, sessionStore } from '@/core/auth/sessionStore'
import type { AuthSession } from '@/domain/entities'
import { AuthContext } from './AuthContext'

export const AuthProvider = ({ children }: PropsWithChildren) => {
  const queryClient = useQueryClient()
  const [session, setSession] = useState<AuthSession | null>(() => sessionStore.get())

  const signOut = useCallback(() => {
    sessionStore.clear()
    queryClient.clear()
    setSession(null)
  }, [queryClient])

  const signIn = useCallback((next: AuthSession, remember: boolean) => {
    sessionStore.set(next, remember)
    setSession(next)
  }, [])

  // API trả 401 → đăng xuất
  useEffect(() => {
    window.addEventListener(SESSION_EXPIRED_EVENT, signOut)
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, signOut)
  }, [signOut])

  // Tự đăng xuất khi token hết hạn
  useEffect(() => {
    if (!session) return
    const ms = session.expiresAt.getTime() - Date.now()
    const timer = window.setTimeout(signOut, Math.max(0, Math.min(ms, 2_147_000_000)))
    return () => window.clearTimeout(timer)
  }, [session, signOut])

  const value = useMemo(() => ({ session, signIn, signOut }), [session, signIn, signOut])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
