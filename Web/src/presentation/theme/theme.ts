import { theme as antdTheme, type ThemeConfig } from 'antd'

export type ThemeMode = 'light' | 'dark'

export const BRAND_PRIMARY = '#2f6fb3'

export const getTheme = (mode: ThemeMode): ThemeConfig => ({
  algorithm: mode === 'dark' ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
  token: {
    colorPrimary: BRAND_PRIMARY,
    borderRadius: 8,
    fontFamily: "'Inter', 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
  },
  components: {
    Layout:
      mode === 'dark'
        ? { headerBg: '#141414', bodyBg: '#0b0d10', footerBg: '#0b0d10' }
        : { headerBg: '#ffffff', bodyBg: '#f5f7fa', footerBg: '#f5f7fa' },
    Button: { controlHeightLG: 44 },
    Input: { controlHeightLG: 44 },
  },
})
