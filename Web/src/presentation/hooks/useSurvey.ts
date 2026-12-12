import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { PrintTemplateFilter, PrintTemplateInput, SurveyRegionFilter, SurveyRegionImportRow, SurveyRegionInput } from '@/domain/entities'
import { useDependencies } from '@/presentation/providers/DependencyContext'

export const usePrintTemplates = (filter: PrintTemplateFilter) => {
  const { listPrintTemplates } = useDependencies()
  return useQuery({ queryKey: ['printTemplates', filter], queryFn: () => listPrintTemplates.execute(filter) })
}

export const useSavePrintTemplate = () => {
  const { savePrintTemplate } = useDependencies()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, input }: { id: number | null; input: PrintTemplateInput }) => savePrintTemplate.execute(id, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['printTemplates'] }),
  })
}

export const useImportPrintTemplates = () => {
  const { savePrintTemplate } = useDependencies()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (rows: PrintTemplateInput[]) => savePrintTemplate.import(rows),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['printTemplates'] }),
  })
}

export const useDeletePrintTemplate = () => {
  const { deletePrintTemplate } = useDependencies()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => deletePrintTemplate.execute(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['printTemplates'] }),
  })
}

export const useSurveyRegions = (filter: SurveyRegionFilter) => {
  const { listSurveyRegions } = useDependencies()
  return useQuery({ queryKey: ['surveyRegions', filter], queryFn: () => listSurveyRegions.execute(filter) })
}

export const useServiceGroups = () => {
  const { listSurveyRegions } = useDependencies()
  return useQuery({ queryKey: ['serviceGroups'], queryFn: () => listSurveyRegions.serviceGroups(), staleTime: 5 * 60_000 })
}

export const useSaveSurveyRegion = () => {
  const { saveSurveyRegion } = useDependencies()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, input }: { id: number | null; input: SurveyRegionInput }) => saveSurveyRegion.execute(id, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['surveyRegions'] }),
  })
}

export const useImportSurveyRegions = () => {
  const { saveSurveyRegion } = useDependencies()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (rows: SurveyRegionImportRow[]) => saveSurveyRegion.import(rows),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['surveyRegions'] }),
  })
}

export const useDeleteSurveyRegion = () => {
  const { deleteSurveyRegion } = useDependencies()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => deleteSurveyRegion.execute(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['surveyRegions'] }),
  })
}
