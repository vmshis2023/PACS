/** Mẫu in kết quả CĐHA. extraInfo dạng "100x200;300x400": kích thước (rộng x cao) của từng ảnh trên mẫu. */
export interface PrintTemplate {
  id: number
  code: string
  name: string
  order: number
  extraInfo: string
  imageCount: number
  active: boolean
}
export type PrintTemplateInput = Omit<PrintTemplate, 'id' | 'imageCount'>
export interface PrintTemplateFilter { keyword?: string; active?: boolean }

export interface SurveyRegionTemplate { printTemplateId: number; isDefault: boolean }

/** Vùng khảo sát: mẫu nội dung kỹ thuật/mô tả/kết luận/đề nghị có sẵn. */
export interface SurveyRegion {
  id: number
  code: string
  name: string
  serviceGroupId: number | null
  serviceGroupName: string
  imageSize: string
  technique: string
  description: string
  conclusion: string
  recommendation: string
  /** Mã vùng khảo sát bên HIS, dùng đồng bộ danh mục */
  hisCode: string
  allowContinuous: boolean
  showConclusion: boolean
  order: number
  active: boolean
  templates: SurveyRegionTemplate[]
}
export type SurveyRegionInput = Omit<SurveyRegion, 'id' | 'serviceGroupName'>
export interface SurveyRegionFilter { keyword?: string; serviceGroupId?: number; printTemplateId?: number; active?: boolean }

export interface ServiceGroup { id: number; code: string; name: string }

export interface ImportResult { created: number; updated: number; errors: { row: number; message: string }[] }

/** Dòng import vùng khảo sát: nhóm dịch vụ và mẫu in theo mã (mẫu in cách nhau dấu chấm phẩy, mẫu đầu là mặc định). */
export interface SurveyRegionImportRow extends Omit<SurveyRegionInput, 'serviceGroupId' | 'templates' | 'hisCode'> {
  serviceGroupCode: string
  templateCodes: string
}
