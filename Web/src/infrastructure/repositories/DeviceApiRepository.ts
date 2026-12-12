import type { AxiosInstance } from 'axios'
import type { Device, DeviceFilter, DeviceInput, Modality } from '@/domain/entities'
import type { DeviceRepository } from '@/domain/repositories/DeviceRepository'
import type { ApiResponse } from '@/infrastructure/dtos/AuthDto'
import type { DeviceDto, ModalityDto } from '@/infrastructure/dtos/DeviceDto'
import { toDevice, toDeviceRequest, toModality } from '@/infrastructure/mappers/deviceMapper'

export class DeviceApiRepository implements DeviceRepository {
  private readonly http: AxiosInstance

  constructor(http: AxiosInstance) {
    this.http = http
  }

  async list(filter: DeviceFilter): Promise<Device[]> {
    const { data } = await this.http.get<ApiResponse<DeviceDto[]>>('/catalog/devices', {
      params: { keyword: filter.keyword || undefined, modality: filter.modality || undefined, active: filter.active },
    })
    return data.data.map(toDevice)
  }

  async create(input: DeviceInput): Promise<number> {
    const { data } = await this.http.post<ApiResponse<number>>('/catalog/devices', toDeviceRequest(input))
    return data.data
  }

  async update(id: number, input: DeviceInput): Promise<void> {
    await this.http.put(`/catalog/devices/${id}`, toDeviceRequest(input))
  }

  async remove(id: number): Promise<void> {
    await this.http.delete(`/catalog/devices/${id}`)
  }

  async modalities(): Promise<Modality[]> {
    const { data } = await this.http.get<ApiResponse<ModalityDto[]>>('/catalog/modalities')
    return data.data.map(toModality)
  }
}
