import { DeleteDeviceUseCase } from '@/application/usecases/DeleteDeviceUseCase'
import { GetStudiesUseCase } from '@/application/usecases/GetStudiesUseCase'
import { ListDevicesUseCase } from '@/application/usecases/ListDevicesUseCase'
import { LoginUseCase } from '@/application/usecases/LoginUseCase'
import { SaveDeviceUseCase } from '@/application/usecases/SaveDeviceUseCase'
import {
  DeletePrintTemplateUseCase, DeleteSurveyRegionUseCase, ListPrintTemplatesUseCase, ListSurveyRegionsUseCase, SavePrintTemplateUseCase, SaveSurveyRegionUseCase,
} from '@/application/usecases/SurveyUseCases'
import { PrintTemplateApiRepository, SurveyRegionApiRepository } from '@/infrastructure/repositories/SurveyApiRepository'
import { CatalogUseCases, RegistrationUseCases, SystemAdminUseCases } from '@/application/usecases/AdminUseCases'
import { CatalogApiRepository, RegistrationApiRepository, SystemAdminApiRepository } from '@/infrastructure/repositories/AdminApiRepositories'
import { env } from '@/core/config/env'
import type { AuthRepository } from '@/domain/repositories/AuthRepository'
import type { DeviceRepository } from '@/domain/repositories/DeviceRepository'
import type { StudyRepository } from '@/domain/repositories/StudyRepository'
import { httpClient } from '@/infrastructure/http/httpClient'
import { DeviceApiRepository } from '@/infrastructure/repositories/DeviceApiRepository'
import { AuthApiRepository } from '@/infrastructure/repositories/AuthApiRepository'
import { AuthMockRepository } from '@/infrastructure/repositories/AuthMockRepository'
import { StudyApiRepository } from '@/infrastructure/repositories/StudyApiRepository'
import { StudyMockRepository } from '@/infrastructure/repositories/StudyMockRepository'

/**
 * Composition root: nơi duy nhất "nối dây" implementation vào interface.
 * Presentation chỉ biết tới use case, không biết repository cụ thể.
 */
export const createContainer = () => {
  const authRepository: AuthRepository = env.useMock ? new AuthMockRepository() : new AuthApiRepository(httpClient)
  const studyRepository: StudyRepository = env.useMock ? new StudyMockRepository() : new StudyApiRepository(httpClient)
  // Danh mục chưa có bản mock: luôn gọi API thật
  const deviceRepository: DeviceRepository = new DeviceApiRepository(httpClient)
  const printTemplateRepository = new PrintTemplateApiRepository(httpClient)
  const surveyRegionRepository = new SurveyRegionApiRepository(httpClient)
  return {
    login: new LoginUseCase(authRepository),
    getStudies: new GetStudiesUseCase(studyRepository),
    listDevices: new ListDevicesUseCase(deviceRepository),
    saveDevice: new SaveDeviceUseCase(deviceRepository),
    deleteDevice: new DeleteDeviceUseCase(deviceRepository),
    catalogs: new CatalogUseCases(new CatalogApiRepository(httpClient)),
    systemAdmin: new SystemAdminUseCases(new SystemAdminApiRepository(httpClient)),
    registration: new RegistrationUseCases(new RegistrationApiRepository(httpClient)),
    listPrintTemplates: new ListPrintTemplatesUseCase(printTemplateRepository),
    savePrintTemplate: new SavePrintTemplateUseCase(printTemplateRepository),
    deletePrintTemplate: new DeletePrintTemplateUseCase(printTemplateRepository),
    listSurveyRegions: new ListSurveyRegionsUseCase(surveyRegionRepository),
    saveSurveyRegion: new SaveSurveyRegionUseCase(surveyRegionRepository),
    deleteSurveyRegion: new DeleteSurveyRegionUseCase(surveyRegionRepository),
  }
}

export type Container = ReturnType<typeof createContainer>
