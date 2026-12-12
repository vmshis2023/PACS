import type { AxiosInstance } from 'axios'
import type {
  CatalogFilter, CatalogLookup, CatalogMeta, CatalogRow, CatalogSummary, ImportResult, Order, OrderCreateInput, OrderCreated, OrderFilter, Patient, PatientInput,
  Permission, SystemUser, SystemUserInput,
} from '@/domain/entities'
import type { CatalogRepository, RegistrationRepository, SystemAdminRepository } from '@/domain/repositories/AdminRepository'
import type { ApiResponse } from '@/infrastructure/dtos/AuthDto'

const blank = (s: string | null | undefined) => (s && s.trim() ? s.trim() : null)

export class CatalogApiRepository implements CatalogRepository {
  private readonly http: AxiosInstance
  constructor(http: AxiosInstance) { this.http = http }

  async summaries() { return (await this.http.get<ApiResponse<CatalogSummary[]>>('/dm')).data.data }
  async meta(name: string) { return (await this.http.get<ApiResponse<CatalogMeta>>(`/dm/${name}/meta`)).data.data }
  async list(name: string, f: CatalogFilter) {
    const { data } = await this.http.get<ApiResponse<CatalogRow[]>>(`/dm/${name}`, { params: { keyword: f.keyword || undefined, active: f.active, ...f.filters } })
    return data.data
  }
  async lookups(name: string) { return (await this.http.get<ApiResponse<CatalogLookup[]>>(`/dm/${name}/lookups`)).data.data }
  async save(name: string, key: string | null, row: CatalogRow) {
    if (key === null) await this.http.post(`/dm/${name}`, row)
    else await this.http.put(`/dm/${name}/${encodeURIComponent(key)}`, row)
  }
  async remove(name: string, key: string) { await this.http.delete(`/dm/${name}/${encodeURIComponent(key)}`) }
  async import(name: string, rows: CatalogRow[]) { return (await this.http.post<ApiResponse<ImportResult>>(`/dm/${name}/import`, { rows })).data.data }
}

export class SystemAdminApiRepository implements SystemAdminRepository {
  private readonly http: AxiosInstance
  constructor(http: AxiosInstance) { this.http = http }

  async users(keyword?: string): Promise<SystemUser[]> {
    const { data } = await this.http.get<ApiResponse<(Omit<SystemUser, 'employeeName' | 'coSoName'> & { employeeName: string | null; coSoName: string | null })[]>>('/he-thong/users', { params: { keyword: keyword || undefined } })
    return data.data.map((u) => ({ ...u, employeeName: u.employeeName ?? '', coSoName: u.coSoName ?? '' }))
  }
  async saveUser(id: number | null, input: SystemUserInput) {
    const body = { ...input, password: input.password || null }
    if (id === null) await this.http.post('/he-thong/users', body)
    else await this.http.put(`/he-thong/users/${id}`, body)
  }
  async unlockUser(id: number) { await this.http.post(`/he-thong/users/${id}/unlock`) }
  async removeUser(id: number) { await this.http.delete(`/he-thong/users/${id}`) }
  async permissions() { return (await this.http.get<ApiResponse<Permission[]>>('/he-thong/permissions')).data.data }
  async rolePermissions(roleId: number) { return (await this.http.get<ApiResponse<string[]>>(`/he-thong/roles/${roleId}/permissions`)).data.data }
  async saveRolePermissions(roleId: number, codes: string[]) { await this.http.put(`/he-thong/roles/${roleId}/permissions`, { codes }) }
}

export class RegistrationApiRepository implements RegistrationRepository {
  private readonly http: AxiosInstance
  constructor(http: AxiosInstance) { this.http = http }

  async searchPatients(keyword?: string): Promise<Patient[]> {
    const { data } = await this.http.get<ApiResponse<(Omit<Patient, 'phone' | 'address' | 'cccd' | 'bhyt'> & { phone: string | null; address: string | null; cccd: string | null; bhyt: string | null })[]>>('/tiep-don/patients', { params: { keyword: keyword || undefined } })
    return data.data.map((p) => ({ ...p, phone: p.phone ?? '', address: p.address ?? '', cccd: p.cccd ?? '', bhyt: p.bhyt ?? '' }))
  }
  async savePatient(id: number | null, i: PatientInput) {
    const body = { ...i, patientId: blank(i.patientId), phone: blank(i.phone), address: blank(i.address), cccd: blank(i.cccd), bhyt: blank(i.bhyt) }
    if (id === null) await this.http.post('/tiep-don/patients', body)
    else await this.http.put(`/tiep-don/patients/${id}`, body)
  }
  async removePatient(id: number) { await this.http.delete(`/tiep-don/patients/${id}`) }
  async orders(f: OrderFilter): Promise<Order[]> {
    const { data } = await this.http.get<ApiResponse<(Omit<Order, 'deviceName' | 'clinicalInfo' | 'modalityCode'> & { deviceName: string | null; clinicalInfo: string | null; modalityCode: string | null })[]>>('/tiep-don/orders', { params: f })
    return data.data.map((o) => ({ ...o, deviceName: o.deviceName ?? '', clinicalInfo: o.clinicalInfo ?? '', modalityCode: o.modalityCode ?? '' }))
  }
  async createOrders(input: OrderCreateInput) {
    const { data } = await this.http.post<ApiResponse<OrderCreated[]>>('/tiep-don/orders', {
      patientId: input.patientId,
      lines: input.lines.map((l) => ({ ...l, clinicalInfo: blank(l.clinicalInfo), orderingDoctorName: blank(l.orderingDoctorName), note: blank(l.note) })),
    })
    return data.data
  }
  async cancelOrder(id: number) { await this.http.delete(`/tiep-don/orders/${id}`) }
}
