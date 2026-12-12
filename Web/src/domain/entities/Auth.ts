/** Người dùng đang đăng nhập. */
export interface AuthUser {
  userId: string
  fullName: string
  /** true: đăng nhập bằng tài khoản quản trị (Sys_Administrator), false: nhân viên (Sys_Users) */
  isAdmin: boolean
  branchId: string
  /** Mã quyền được cấp (xem Permissions ở máy chủ), ví dụ CHIDINH.TAO */
  permissions: string[]
}

/** Phiên đăng nhập đang hoạt động. */
export interface AuthSession {
  accessToken: string
  expiresAt: Date
  user: AuthUser
}

export interface LoginCredentials {
  username: string
  password: string
}
