import { useState, type PropsWithChildren } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { App as AntdApp, ConfigProvider } from 'antd'
import viVN from 'antd/locale/vi_VN'
import dayjs from 'dayjs'
import 'dayjs/locale/vi'
import { createContainer } from '@/di/container'
import { getTheme } from '@/presentation/theme/theme'
import { AuthProvider } from './AuthProvider'
import { DependencyContext } from './DependencyContext'
import { useThemeMode } from './ThemeModeContext'
import { ThemeModeProvider } from './ThemeModeProvider'
import { ThongTinDonViProvider } from './ThongTinDonViProvider'

dayjs.locale('vi')

const ThemedAntd = ({ children }: PropsWithChildren) => {
  const { mode } = useThemeMode()
  return (
    <ConfigProvider locale={viVN} theme={getTheme(mode)}>
      <AntdApp>{children}</AntdApp>
    </ConfigProvider>
  )
}

export const AppProviders = ({ children }: PropsWithChildren) => {
  const [container] = useState(createContainer)
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } },
      }),
  )

  return (
    <DependencyContext.Provider value={container}>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <ThemeModeProvider>
            <ThongTinDonViProvider>
              <ThemedAntd>{children}</ThemedAntd>
            </ThongTinDonViProvider>
          </ThemeModeProvider>
        </AuthProvider>
      </QueryClientProvider>
    </DependencyContext.Provider>
  )
}
