export type AppErrorCode = 'NETWORK' | 'UNAUTHORIZED' | 'NOT_FOUND' | 'VALIDATION' | 'SERVER' | 'UNKNOWN'

/** Lỗi chuẩn hoá dùng xuyên suốt các tầng. */
export class AppError extends Error {
  readonly code: AppErrorCode
  readonly status?: number

  constructor(message: string, code: AppErrorCode = 'UNKNOWN', status?: number) {
    super(message)
    this.name = 'AppError'
    this.code = code
    this.status = status
  }
}
