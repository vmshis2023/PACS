/** Khớp PacsViewer.Contracts.Catalogs.DeviceDto / DeviceSaveRequest / ModalityDto (camelCase). */
export interface DeviceDto {
  id: number
  code: string
  name: string
  aeTitle: string | null
  modalityCode: string
  modalityName: string | null
  stationName: string | null
  manufacturer: string | null
  modelName: string | null
  serialNumber: string | null
  ipAddress: string | null
  port: number | null
  hasWorklist: boolean
  hasMpps: boolean
  allowStore: boolean
  active: boolean
  note: string | null
}

export type DeviceSaveRequestDto = Omit<DeviceDto, 'id' | 'modalityName'>

export interface ModalityDto {
  code: string
  name: string
  source: number
}
