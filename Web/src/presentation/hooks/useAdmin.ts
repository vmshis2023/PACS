import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { CatalogFilter, CatalogMeta, CatalogRow, OrderCreateInput, OrderFilter, PatientInput, SystemUserInput } from '@/domain/entities'
import { useDependencies } from '@/presentation/providers/DependencyContext'

export const useCatalogSummaries = () => {
  const { catalogs } = useDependencies()
  return useQuery({ queryKey: ['dm-summaries'], queryFn: () => catalogs.summaries(), staleTime: 10 * 60_000 })
}

export const useCatalogMeta = (name: string) => {
  const { catalogs } = useDependencies()
  return useQuery({ queryKey: ['dm-meta', name], queryFn: () => catalogs.meta(name), staleTime: 10 * 60_000 })
}

export const useCatalogRows = (name: string, filter: CatalogFilter) => {
  const { catalogs } = useDependencies()
  return useQuery({ queryKey: ['dm', name, filter], queryFn: () => catalogs.list(name, filter) })
}

/** Giá trị chọn khoá ngoại; tự làm mới khi danh mục đó được sửa. */
export const useLookups = (name: string | null | undefined) => {
  const { catalogs } = useDependencies()
  return useQuery({ queryKey: ['dm-lookups', name], queryFn: () => catalogs.lookups(name!), enabled: !!name, staleTime: 60_000 })
}

const refreshCatalog = (qc: ReturnType<typeof useQueryClient>, name: string) => {
  void qc.invalidateQueries({ queryKey: ['dm', name] })
  void qc.invalidateQueries({ queryKey: ['dm-lookups', name] })
}

export const useSaveCatalogRow = (meta: CatalogMeta) => {
  const { catalogs } = useDependencies()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ key, row }: { key: string | null; row: CatalogRow }) => catalogs.save(meta, key, row),
    onSuccess: () => refreshCatalog(qc, meta.name),
  })
}

export const useDeleteCatalogRow = (name: string) => {
  const { catalogs } = useDependencies()
  const qc = useQueryClient()
  return useMutation({ mutationFn: (key: string) => catalogs.remove(name, key), onSuccess: () => refreshCatalog(qc, name) })
}

export const useImportCatalog = (name: string) => {
  const { catalogs } = useDependencies()
  const qc = useQueryClient()
  return useMutation({ mutationFn: (rows: CatalogRow[]) => catalogs.import(name, rows), onSuccess: () => refreshCatalog(qc, name) })
}

// ----- Quản trị -----
export const useSystemUsers = (keyword?: string) => {
  const { systemAdmin } = useDependencies()
  return useQuery({ queryKey: ['users', keyword], queryFn: () => systemAdmin.users(keyword) })
}

export const useSaveUser = () => {
  const { systemAdmin } = useDependencies()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, input }: { id: number | null; input: SystemUserInput }) => systemAdmin.saveUser(id, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['users'] }),
  })
}

export const useUserAction = () => {
  const { systemAdmin } = useDependencies()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, action }: { id: number; action: 'unlock' | 'remove' }) => (action === 'unlock' ? systemAdmin.unlockUser(id) : systemAdmin.removeUser(id)),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['users'] }),
  })
}

export const usePermissions = (enabled = true) => {
  const { systemAdmin } = useDependencies()
  return useQuery({ queryKey: ['permissions'], queryFn: () => systemAdmin.permissions(), staleTime: 10 * 60_000, enabled })
}

export const useRolePermissions = (roleId: number | null) => {
  const { systemAdmin } = useDependencies()
  return useQuery({ queryKey: ['role-permissions', roleId], queryFn: () => systemAdmin.rolePermissions(roleId!), enabled: roleId !== null })
}

export const useSaveRolePermissions = () => {
  const { systemAdmin } = useDependencies()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ roleId, codes }: { roleId: number; codes: string[] }) => systemAdmin.saveRolePermissions(roleId, codes),
    onSuccess: (_, v) => qc.invalidateQueries({ queryKey: ['role-permissions', v.roleId] }),
  })
}

// ----- Tiếp đón -----
export const usePatients = (keyword?: string, enabled = true) => {
  const { registration } = useDependencies()
  return useQuery({ queryKey: ['patients', keyword], queryFn: () => registration.searchPatients(keyword), enabled })
}

export const useSavePatient = () => {
  const { registration } = useDependencies()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, input }: { id: number | null; input: PatientInput }) => registration.savePatient(id, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['patients'] }),
  })
}

export const useDeletePatient = () => {
  const { registration } = useDependencies()
  const qc = useQueryClient()
  return useMutation({ mutationFn: (id: number) => registration.removePatient(id), onSuccess: () => qc.invalidateQueries({ queryKey: ['patients'] }) })
}

export const useOrders = (filter: OrderFilter) => {
  const { registration } = useDependencies()
  return useQuery({ queryKey: ['orders', filter], queryFn: () => registration.orders(filter) })
}

export const useCreateOrders = () => {
  const { registration } = useDependencies()
  const qc = useQueryClient()
  return useMutation({ mutationFn: (input: OrderCreateInput) => registration.createOrders(input), onSuccess: () => qc.invalidateQueries({ queryKey: ['orders'] }) })
}

export const useCancelOrder = () => {
  const { registration } = useDependencies()
  const qc = useQueryClient()
  return useMutation({ mutationFn: (id: number) => registration.cancelOrder(id), onSuccess: () => qc.invalidateQueries({ queryKey: ['orders'] }) })
}
