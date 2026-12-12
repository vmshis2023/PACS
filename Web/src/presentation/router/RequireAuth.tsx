import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '@/presentation/providers/AuthContext'

/** Chặn route khi chưa đăng nhập, chuyển về /login. Đăng nhập xong luôn về Lịch sử khám (không nhớ trang định vào). */
export const RequireAuth = () => {
  const { session } = useAuth()

  if (!session) return <Navigate to="/login" replace />
  return <Outlet />
}
