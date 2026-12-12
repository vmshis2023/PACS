/** Hợp đồng API đăng nhập (BE .NET sẽ làm theo). */
export interface ApiResponse<T> {
  data: T
  message?: string
}

export interface LoginRequestDto {
  username: string
  password: string
}

export interface AuthenticationResponseDto {
  userId: string
  fullName: string
  isAdmin: boolean
  branchId: string
  accessToken: string
  /** UTC, có thể không kèm "Z" */
  accessTokenExpiresAt: string
  permissions?: string[]
}
