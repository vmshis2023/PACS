import type { ReactNode } from 'react'
import { Result } from 'antd'
import { useCan } from '@/presentation/providers/AuthContext'

/** Chặn trang khi tài khoản không có quyền (ẩn menu chưa đủ vì người dùng có thể gõ thẳng địa chỉ). */
export const RequirePermission = ({ code, children }: { code: string; children: ReactNode }) => {
  const can = useCan()
  return can(code) ? children : <Result status="403" title="Không có quyền" subTitle="Tài khoản của bạn chưa được cấp quyền dùng chức năng này." />
}
