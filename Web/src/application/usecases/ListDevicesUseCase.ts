import type { Device, DeviceFilter, Modality } from '@/domain/entities'
import type { DeviceRepository } from '@/domain/repositories/DeviceRepository'

export class ListDevicesUseCase {
  private readonly repository: DeviceRepository

  constructor(repository: DeviceRepository) {
    this.repository = repository
  }

  execute(filter: DeviceFilter): Promise<Device[]> {
    return this.repository.list(filter)
  }

  modalities(): Promise<Modality[]> {
    return this.repository.modalities()
  }
}
