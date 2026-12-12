import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { DeviceFilter, DeviceInput } from '@/domain/entities'
import { useDependencies } from '@/presentation/providers/DependencyContext'

export const useDevices = (filter: DeviceFilter) => {
  const { listDevices } = useDependencies()
  return useQuery({ queryKey: ['devices', filter], queryFn: () => listDevices.execute(filter) })
}

export const useModalities = () => {
  const { listDevices } = useDependencies()
  return useQuery({ queryKey: ['modalities'], queryFn: () => listDevices.modalities(), staleTime: 5 * 60_000 })
}

export const useSaveDevice = () => {
  const { saveDevice } = useDependencies()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, input }: { id: number | null; input: DeviceInput }) => saveDevice.execute(id, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['devices'] }),
  })
}

export const useDeleteDevice = () => {
  const { deleteDevice } = useDependencies()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => deleteDevice.execute(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['devices'] }),
  })
}
