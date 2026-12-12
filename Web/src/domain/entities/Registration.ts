export type Sex = 'M' | 'F' | 'O'

export interface Patient {
  id: number
  patientId: string
  fullName: string
  sex: Sex
  /** yyyy-MM-dd */
  birthDate: string | null
  birthYear: number | null
  phone: string
  address: string
  cccd: string
  bhyt: string
  hisPatientId: number | null
}
export type PatientInput = Omit<Patient, 'id' | 'hisPatientId'>

export interface OrderLineInput {
  serviceId: number | null
  priority: number
  clinicalInfo: string
  orderingDepartmentId: number | null
  performingDepartmentId: number | null
  orderingDoctorName: string
  deviceId: number | null
  /** ISO local */
  scheduledAt: string | null
  note: string
}
export interface OrderCreateInput { patientId: number; lines: OrderLineInput[] }
export interface OrderCreated { id: number; accessionNumber: string; studyInstanceUid: string }

export interface Order {
  id: number
  accessionNumber: string
  patientDbId: number
  patientId: string
  patientName: string
  serviceName: string
  modalityCode: string
  priority: number
  status: number
  worklistStatus: number | null
  orderedAt: string
  scheduledAt: string | null
  deviceName: string
  clinicalInfo: string
}
export interface OrderFilter { from?: string; to?: string; keyword?: string; status?: number }

export const ORDER_STATUS: Record<number, string> = { 1: 'Mới', 2: 'Đã tiếp đón', 3: 'Đang chụp', 4: 'Đã chụp', 5: 'Đang đọc', 6: 'Đã trả kết quả', 7: 'Đã duyệt', 9: 'Đã huỷ' }
export const WORKLIST_STATUS: Record<number, string> = { 1: 'Chờ máy lấy', 2: 'Đã đến', 3: 'Đang chụp', 4: 'Hoàn tất', 5: 'Đã huỷ' }
