import { createBrowserRouter } from 'react-router-dom'
import { MainLayout } from '@/presentation/layouts/MainLayout'
import { DevicesPage } from '@/presentation/pages/catalog/DevicesPage'
import { PrintTemplatesPage } from '@/presentation/pages/catalog/PrintTemplatesPage'
import { SurveyRegionsPage } from '@/presentation/pages/catalog/SurveyRegionsPage'
import { CatalogRoutePage } from '@/presentation/pages/catalog/CatalogRoutePage'
import { OrdersPage } from '@/presentation/pages/registration/OrdersPage'
import { PatientsPage } from '@/presentation/pages/registration/PatientsPage'
import { UsersPage } from '@/presentation/pages/system/UsersPage'
import { LoginPage } from '@/presentation/pages/auth/LoginPage'
import { StudiesPage } from '@/presentation/pages/studies/StudiesPage'
import { NotFoundPage } from '@/presentation/pages/not-found/NotFoundPage'
import { RequirePermission } from './RequirePermission'
import { RequireAuth } from './RequireAuth'

export const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  {
    element: <RequireAuth />,
    children: [{ path: '/', element: <MainLayout />, children: [
          { index: true, element: <RequirePermission code="CACHUP.XEM"><StudiesPage /></RequirePermission> },
          { path: 'danh-muc/thiet-bi', element: <RequirePermission code="DANHMUC.XEM"><DevicesPage /></RequirePermission> },
          { path: 'danh-muc/mau-in-ket-qua', element: <RequirePermission code="DANHMUC.XEM"><PrintTemplatesPage /></RequirePermission> },
          { path: 'danh-muc/vung-khao-sat', element: <RequirePermission code="DANHMUC.XEM"><SurveyRegionsPage /></RequirePermission> },
          { path: 'danh-muc/:name', element: <RequirePermission code="DANHMUC.XEM"><CatalogRoutePage group="danh-muc" /></RequirePermission> },
          { path: 'tiep-don/nguoi-benh', element: <RequirePermission code="BENHNHAN.XEM"><PatientsPage /></RequirePermission> },
          { path: 'tiep-don/chi-dinh', element: <RequirePermission code="CHIDINH.XEM"><OrdersPage /></RequirePermission> },
          { path: 'he-thong/nguoi-dung', element: <UsersPage /> },
          { path: 'he-thong/:name', element: <CatalogRoutePage group="he-thong" /> },
        ] }],
  },
  { path: '*', element: <NotFoundPage /> },
])
