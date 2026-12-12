import type { Device, DeviceFilter, DeviceInput, Modality } from '@/domain/entities'

export interface DeviceRepository {
  list(filter: DeviceFilter): Promise<Device[]>
  create(input: DeviceInput): Promise<number>
  update(id: number, input: DeviceInput): Promise<void>
  remove(id: number): Promise<void>
  modalities(): Promise<Modality[]>
}
