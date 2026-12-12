import { RouterProvider } from 'react-router-dom'
import { AppProviders } from '@/presentation/providers/AppProviders'
import { router } from '@/presentation/router'

export const App = () => (
  <AppProviders>
    <RouterProvider router={router} />
  </AppProviders>
)
