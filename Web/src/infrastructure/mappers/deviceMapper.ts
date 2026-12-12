import type { Device, DeviceInput, Modality } from '@/domain/entities'
import type { DeviceDto, DeviceSaveRequestDto, ModalityDto } from '@/infrastructure/dtos/DeviceDto'

export const toDevice = (d: DeviceDto): Device => ({
  id: d.id,
  code: d.code,
  name: d.name,
  aeTitle: d.aeTitle ?? '',
  modalityCode: d.modalityCode,
  modalityName: d.modalityName ?? d.modalityCode,
  stationName: d.stationName ?? '',
  manufacturer: d.manufacturer ?? '',
  modelName: d.modelName ?? '',
  serialNumber: d.serialNumber ?? '',
  ipAddress: d.ipAddress ?? '',
  port: d.port,
  hasWorklist: d.hasWorklist,
  hasMpps: d.hasMpps,
  allowStore: d.allowStore,
  active: d.active,
  note: d.note ?? '',
})

const orNull = (s: string) => (s.trim() ? s.trim() : null)

export const toDeviceRequest = (i: DeviceInput): DeviceSaveRequestDto => ({
  code: i.code.trim(),
  name: i.name.trim(),
  aeTitle: orNull(i.aeTitle),
  modalityCode: i.modalityCode,
  stationName: orNull(i.stationName),
  manufacturer: orNull(i.manufacturer),
  modelName: orNull(i.modelName),
  serialNumber: orNull(i.serialNumber),
  ipAddress: orNull(i.ipAddress),
  port: i.port,
  hasWorklist: i.hasWorklist,
  hasMpps: i.hasMpps,
  allowStore: i.allowStore,
  active: i.active,
  note: orNull(i.note),
})

export const toModality = (m: ModalityDto): Modality => ({ code: m.code, name: m.name, source: m.source })
