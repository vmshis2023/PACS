import type { AuthSession, LoginCredentials } from '@/domain/entities'

export interface AuthRepository {
  /**
   * Đăng nhập. Quy tắc (cài ở phía máy chủ, giống EMR): kiểm tra Sys_Administrator trước,
   * không khớp mới kiểm tra Sys_Users.
   */
  login(credentials: LoginCredentials): Promise<AuthSession>
}
