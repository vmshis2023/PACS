import { useQuery } from '@tanstack/react-query'
import type { StudyFilter } from '@/domain/entities'
import { useDependencies } from '@/presentation/providers/DependencyContext'

export const useStudies = (filter: StudyFilter) => {
  const { getStudies } = useDependencies()
  return useQuery({
    queryKey: ['studies', filter],
    queryFn: () => getStudies.execute(filter),
  })
}
