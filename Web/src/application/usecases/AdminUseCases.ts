import { AppError } from '@/core/errors/AppError'
import type { CatalogFilter, CatalogMeta, CatalogRow, OrderCreateInput, OrderFilter, PatientInput, SystemUserInput } from '@/domain/entities'
import type { CatalogRepository, RegistrationRepository, SystemAdminRepository } from '@/domain/repositories/AdminRepository'

const fail = (m: string): never => {
  throw new AppError(m, 'VALIDATION')
}

/** Danh mục dùng chung: kiểm tra bắt buộc theo mô tả, còn lại do máy chủ kiểm tra lại. */
export class CatalogUseCases {
  private readonly repo: CatalogRepository
  constructor(repo: CatalogRepository) { this.repo = repo }

  summaries() { return this.repo.summaries() }
  meta(name: string) { return this.repo.meta(name) }
  list(name: string, filter: CatalogFilter) { return this.repo.list(name, filter) }
  lookups(name: string) { return this.repo.lookups(name) }
  remove(name: string, key: string) { return this.repo.remove(name, key) }
  import(name: string, rows: CatalogRow[]) { return this.repo.import(name, rows) }

  async save(meta: CatalogMeta, key: string | null, row: CatalogRow): Promise<void> {
    for (const f of meta.fields) {
      if (key !== null && f.readOnlyOnEdit) continue
      const v = row[f.column]
      if (f.required && (v === null || v === undefined || String(v).trim() === '')) fail(`${f.label} là bắt buộc`)
    }
    await this.repo.save(meta.name, key, row)
  }
}

export class SystemAdminUseCases {
  private readonly repo: SystemAdminRepository
  constructor(repo: SystemAdminRepository) { this.repo = repo }

  users(keyword?: string) { return this.repo.users(keyword) }
  unlockUser(id: number) { return this.repo.unlockUser(id) }
  removeUser(id: number) { return this.repo.removeUser(id) }
  permissions() { return this.repo.permissions() }
  rolePermissions(roleId: number) { return this.repo.rolePermissions(roleId) }
  saveRolePermissions(roleId: number, codes: string[]) { return this.repo.saveRolePermissions(roleId, codes) }

  async saveUser(id: number | null, input: SystemUserInput): Promise<void> {
    if (input.username.trim().length < 3) fail('Tên đăng nhập tối thiểu 3 ký tự')
    if (id === null && !input.password) fail('Mật khẩu là bắt buộc khi tạo tài khoản')
    if (input.password && input.password.length < 8) fail('Mật khẩu tối thiểu 8 ký tự')
    await this.repo.saveUser(id, input)
  }
}

export class RegistrationUseCases {
  private readonly repo: RegistrationRepository
  constructor(repo: RegistrationRepository) { this.repo = repo }

  searchPatients(keyword?: string) { return this.repo.searchPatients(keyword) }
  removePatient(id: number) { return this.repo.removePatient(id) }
  orders(filter: OrderFilter) { return this.repo.orders(filter) }
  cancelOrder(id: number) { return this.repo.cancelOrder(id) }

  async savePatient(id: number | null, input: PatientInput): Promise<void> {
    if (!input.fullName.trim()) fail('Họ tên là bắt buộc')
    if (!input.birthDate && !input.birthYear) fail('Nhập ngày sinh hoặc năm sinh')
    await this.repo.savePatient(id, input)
  }

  createOrders(input: OrderCreateInput) {
    if (input.lines.length === 0) fail('Chọn ít nhất một dịch vụ')
    if (input.lines.some((l) => !l.serviceId)) fail('Mỗi dòng phải chọn dịch vụ')
    return this.repo.createOrders(input)
  }
}
