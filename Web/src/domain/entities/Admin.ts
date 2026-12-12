export type CatalogFieldType = 'Text' | 'TextArea' | 'Int' | 'Decimal' | 'Select' | 'Lookup' | 'DateTime'

export interface CatalogFieldMeta {
  column: string
  label: string
  type: CatalogFieldType
  required: boolean
  maxLength: number
  inList: boolean
  lookup: string | null
  options: { value: string; label: string }[] | null
  default: string | null
  readOnlyOnEdit: boolean
}

/** Mô tả danh mục do máy chủ trả về; giao diện tự dựng bảng và form theo đây. */
export interface CatalogMeta {
  name: string
  title: string
  group: string
  key: string
  keyIsIdentity: boolean
  keyIsText: boolean
  readOnly: boolean
  hasStatus: boolean
  codeColumn: string | null
  labelColumn: string
  fields: CatalogFieldMeta[]
}

export interface CatalogSummary { name: string; title: string; group: string; readOnly: boolean }
export type CatalogRow = Record<string, unknown>
export interface CatalogLookup { value: string; code: string | null; label: string; active: boolean }
export interface CatalogFilter { keyword?: string; active?: boolean; filters?: Record<string, string> }

export interface SystemUser {
  id: number
  username: string
  employeeId: number | null
  employeeName: string
  coSoId: number
  coSoName: string
  status: number
  lastLogin: string | null
  lockedUntil: string | null
  failedCount: number
  roleIds: number[]
}
export interface SystemUserInput {
  username: string
  password: string
  employeeId: number | null
  coSoId: number
  status: number
  roleIds: number[]
}
export interface Permission { code: string; label: string; group: string }
