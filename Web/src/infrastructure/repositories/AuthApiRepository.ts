import type { AxiosInstance } from 'axios'
import type { AuthSession, LoginCredentials } from '@/domain/entities'
import type { AuthRepository } from '@/domain/repositories/AuthRepository'
import type { ApiResponse, AuthenticationResponseDto, LoginRequestDto } from '@/infrastructure/dtos/AuthDto'
import { toAuthSession } from '@/infrastructure/mappers/authMapper'

export class AuthApiRepository implements AuthRepository {
  private readonly http: AxiosInstance

  constructor(http: AxiosInstance) {
    this.http = http
  }

  async login(credentials: LoginCredentials): Promise<AuthSession> {
    const body: LoginRequestDto = credentials
    const { data } = await this.http.post<ApiResponse<AuthenticationResponseDto>>('/auth/login', body)
    return toAuthSession(data.data)
  }
}
