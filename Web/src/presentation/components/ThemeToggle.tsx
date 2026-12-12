import { MoonOutlined, SunOutlined } from '@ant-design/icons'
import { useThemeMode } from '@/presentation/providers/ThemeModeContext'
import './ThemeToggle.css'

/** Công tắc sáng / tối dạng viên thuốc. */
export const ThemeToggle = () => {
  const { mode, setMode } = useThemeMode()
  return (
    <div className="theme-toggle" role="group" aria-label="Chế độ giao diện">
      <button
        type="button"
        className={mode === 'light' ? 'is-active' : undefined}
        aria-pressed={mode === 'light'}
        aria-label="Giao diện sáng"
        onClick={() => setMode('light')}
      >
        <SunOutlined />
      </button>
      <button
        type="button"
        className={mode === 'dark' ? 'is-active' : undefined}
        aria-pressed={mode === 'dark'}
        aria-label="Giao diện tối"
        onClick={() => setMode('dark')}
      >
        <MoonOutlined />
      </button>
    </div>
  )
}
