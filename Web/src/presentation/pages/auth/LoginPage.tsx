import { Navigate, useNavigate } from 'react-router-dom'
import { DonViLogo } from '@/presentation/components/DonViLogo'
import { ThemeToggle } from '@/presentation/components/ThemeToggle'
import { ThongTinLienHe } from '@/presentation/components/ThongTinLienHe'
import { useLogin } from '@/presentation/hooks/useAuthActions'
import { useAuth } from '@/presentation/providers/AuthContext'
import { useThongTinDonVi } from '@/presentation/providers/ThongTinDonViContext'
import { AuthShowcase } from './components/AuthShowcase'
import { LoginForm, type LoginFormValues } from './components/LoginForm'
import './auth.css'

const CURRENT_YEAR = new Date().getFullYear()

export const LoginPage = () => {
  const donVi = useThongTinDonVi()
  const { session, signIn } = useAuth()
  const navigate = useNavigate()
  const login = useLogin()

  if (session) return <Navigate to="/" replace />

  const handleLogin = (values: LoginFormValues) =>
    login.mutate(
      { username: values.username, password: values.password },
      {
        onSuccess: (next) => {
          signIn(next, values.remember)
          navigate('/', { replace: true })
        },
      },
    )

  return (
    <div className="auth-page">
      <AuthShowcase />

      <main className="auth-panel">
        <div className="auth-panel__toolbar">
          <ThemeToggle />
        </div>

        <div className="auth-panel__body">
          <header className="auth-brand">
            <DonViLogo height={84} className="auth-brand__logo" />
            <p className="auth-brand__app">{donVi.tenUngDung}</p>
          </header>

          <h1 className="auth-title">Chào mừng bạn</h1>
          <p className="auth-subtitle">{donVi.moTaDangNhap}</p>

          <LoginForm loading={login.isPending} error={login.error?.message} onSubmit={handleLogin} />

          <footer className="auth-footer">
            {donVi.huongDanHoTro && <p className="auth-footer__help">{donVi.huongDanHoTro}</p>}
            <ThongTinLienHe />
            <p className="auth-footer__copy">{donVi.banQuyen ?? `© ${CURRENT_YEAR} ${donVi.tenUngDung}`}</p>
          </footer>
        </div>
      </main>
    </div>
  )
}
