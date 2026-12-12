import type { AuthSession } from '@/domain/entities'
import type { AuthenticationResponseDto } from '@/infrastructure/dtos/AuthDto'

/** BE trả thời gian UTC không kèm "Z" → thêm vào để Date hiểu đúng. */
const parseUtc = (value: string) => new Date(/[zZ]|[+-]\d\d:\d\d$/.test(value) ? value : `${value}Z`)

export const toAuthSession = (dto: AuthenticationResponseDto): AuthSession => ({
  accessToken: dto.accessToken,
  expiresAt: parseUtc(dto.accessTokenExpiresAt),
  user: { userId: dto.userId, fullName: dto.fullName, isAdmin: dto.isAdmin, branchId: dto.branchId, permissions: dto.permissions ?? [] },
})
