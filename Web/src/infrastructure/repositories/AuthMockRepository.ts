import { AppError } from '@/core/errors/AppError'
import type { AuthSession, LoginCredentials } from '@/domain/entities'
import type { AuthRepository } from '@/domain/repositories/AuthRepository'

interface MockAccount {
  userId: string
  password: string
  fullName: string
  branchId: string
}

// Dữ liệu giả lập, chỉ dùng khi VITE_USE_MOCK=true (mô phỏng 2 bảng của HIS)
const SYS_ADMINISTRATOR: MockAccount[] = [{ userId: 'admin', password: 'admin', fullName: 'Quản trị hệ thống', branchId: '01' }]
const SYS_USERS: MockAccount[] = [{ userId: 'bacsi', password: '123456', fullName: 'Bác sĩ chẩn đoán hình ảnh', branchId: '01' }]

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** Mô phỏng đúng quy tắc của máy chủ: tìm trong Sys_Administrator trước, không khớp mới tìm Sys_Users. */
export class AuthMockRepository implements AuthRepository {
  async login({ username, password }: LoginCredentials): Promise<AuthSession> {
    await delay(500)
    const admin = SYS_ADMINISTRATOR.find((a) => a.userId === username && a.password === password)
    const account = admin ?? SYS_USERS.find((u) => u.userId === username && u.password === password)
    if (!account) throw new AppError('Tên đăng nhập hoặc mật khẩu không đúng', 'UNAUTHORIZED', 401)
    return {
      accessToken: `mock-${account.userId}`,
      expiresAt: new Date(Date.now() + 8 * 3600_000),
      user: { userId: account.userId, fullName: account.fullName, isAdmin: Boolean(admin), branchId: account.branchId, permissions: ['BENHNHAN.XEM', 'CHIDINH.XEM', 'CACHUP.XEM', 'DANHMUC.XEM'] },
    }
  }
}
