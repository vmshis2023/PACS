import type { DeviceRepository } from '@/domain/repositories/DeviceRepository'

export class DeleteDeviceUseCase {
  private readonly repository: DeviceRepository

  constructor(repository: DeviceRepository) {
    this.repository = repository
  }

  execute(id: number): Promise<void> {
    return this.repository.remove(id)
  }
}
