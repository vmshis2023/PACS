/** Thiết bị chụp/thu nhận hình ảnh. AE Title để trống với thiết bị không phải DICOM. */
export interface Device {
  id: number
  code: string
  name: string
  aeTitle: string
  modalityCode: string
  modalityName: string
  stationName: string
  manufacturer: string
  modelName: string
  serialNumber: string
  ipAddress: string
  port: number | null
  hasWorklist: boolean
  hasMpps: boolean
  allowStore: boolean
  active: boolean
  note: string
}

/** Dữ liệu thêm/sửa thiết bị. */
export type DeviceInput = Omit<Device, 'id' | 'modalityName'>

export interface DeviceFilter {
  keyword?: string
  modality?: string
  /** true: đang dùng, false: đã ngưng, undefined: tất cả */
  active?: boolean
}

/** Loại thiết bị theo mã DICOM. source: 1 DICOM, 2 không phải DICOM, 3 dạng sóng. */
export interface Modality {
  code: string
  name: string
  source: number
}
