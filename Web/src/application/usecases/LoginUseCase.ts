import { AppError } from '@/core/errors/AppError'
import type { AuthSession, LoginCredentials } from '@/domain/entities'
import type { AuthRepository } from '@/domain/repositories/AuthRepository'

export class LoginUseCase {
  private readonly repository: AuthRepository

  constructor(repository: AuthRepository) {
    this.repository = repository
  }

  execute({ username, password }: LoginCredentials): Promise<AuthSession> {
    const normalized = username.trim()
    if (!normalized) throw new AppError('Vui lòng nhập tên đăng nhập', 'VALIDATION')
    if (!password) throw new AppError('Vui lòng nhập mật khẩu', 'VALIDATION')
    return this.repository.login({ username: normalized, password })
  }
}
