import { AppError } from '@/core/errors/AppError'
import type { DeviceInput } from '@/domain/entities'
import type { DeviceRepository } from '@/domain/repositories/DeviceRepository'

/** Thêm mới (id rỗng) hoặc sửa thiết bị; kiểm tra nhanh phía client, máy chủ vẫn kiểm tra lại. */
export class SaveDeviceUseCase {
  private readonly repository: DeviceRepository

  constructor(repository: DeviceRepository) {
    this.repository = repository
  }

  async execute(id: number | null, input: DeviceInput): Promise<void> {
    const fail = (m: string) => {
      throw new AppError(m, 'VALIDATION')
    }
    if (!input.code.trim()) fail('Mã thiết bị là bắt buộc')
    if (!input.name.trim()) fail('Tên thiết bị là bắt buộc')
    if (!input.modalityCode) fail('Phải chọn loại thiết bị')
    const ae = input.aeTitle.trim()
    if (ae.length > 16) fail('AE Title tối đa 16 ký tự')
    if ((input.hasWorklist || input.hasMpps) && !ae) fail('Thiết bị dùng worklist/MPPS phải có AE Title')
    if (input.port !== null && (input.port < 1 || input.port > 65535)) fail('Cổng phải từ 1 đến 65535')
    if (id === null) await this.repository.create(input)
    else await this.repository.update(id, input)
  }
}
