import type {
  CatalogFilter, CatalogLookup, CatalogMeta, CatalogRow, CatalogSummary, ImportResult, Order, OrderCreateInput, OrderCreated, OrderFilter, Patient, PatientInput,
  Permission, SystemUser, SystemUserInput,
} from '@/domain/entities'

export interface CatalogRepository {
  summaries(): Promise<CatalogSummary[]>
  meta(name: string): Promise<CatalogMeta>
  list(name: string, filter: CatalogFilter): Promise<CatalogRow[]>
  lookups(name: string): Promise<CatalogLookup[]>
  save(name: string, key: string | null, row: CatalogRow): Promise<void>
  remove(name: string, key: string): Promise<void>
  import(name: string, rows: CatalogRow[]): Promise<ImportResult>
}

export interface SystemAdminRepository {
  users(keyword?: string): Promise<SystemUser[]>
  saveUser(id: number | null, input: SystemUserInput): Promise<void>
  unlockUser(id: number): Promise<void>
  removeUser(id: number): Promise<void>
  permissions(): Promise<Permission[]>
  rolePermissions(roleId: number): Promise<string[]>
  saveRolePermissions(roleId: number, codes: string[]): Promise<void>
}

export interface RegistrationRepository {
  searchPatients(keyword?: string): Promise<Patient[]>
  savePatient(id: number | null, input: PatientInput): Promise<void>
  removePatient(id: number): Promise<void>
  orders(filter: OrderFilter): Promise<Order[]>
  createOrders(input: OrderCreateInput): Promise<OrderCreated[]>
  cancelOrder(id: number): Promise<void>
}
