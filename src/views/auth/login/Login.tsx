'use client'

import useMediaQuery from '@mui/material/useMediaQuery'
import { useTheme } from '@mui/material/styles'
import Typography from '@mui/material/Typography'

import type { SystemMode } from '@core/types'

import Link from '@components/Link'
import Logo from '@components/layout/shared/Logo'
import { useSettings } from '@core/hooks/useSettings'


import { LoginBrandPanel } from './LoginBrandPanel'
import { LoginForm } from './LoginForm'
import { LoginSocialSection } from './LoginSocialSection'
import styles from './styles.module.css'
import { useLogin } from '@/hooks/useLogin'

const Login = ({ mode }: { mode: SystemMode }) => {
  const theme = useTheme()
  const { settings } = useSettings()
  const hidden = useMediaQuery(theme.breakpoints.down('md'))
  const login = useLogin()

  // @ts-ignore
  return (
    <div className={`${styles.page} ${settings.skin === 'bordered' ? styles.bordered : ''}`}>
      {!hidden && <LoginBrandPanel mode={mode} />}

      <section className={`${styles.loginPanel} ${settings.skin === 'bordered' ? styles.loginPanelBordered : ''}`}>
        <div className={styles.loginInner}>
          <div className={styles.mobileBrand}>
            <Link href='/'><Logo /></Link>
          </div>

          <div className={styles.topNavigation}>
            <Link href='/' className={styles.backLink}>
              <span className={styles.backIcon}><i className='tabler-arrow-left' /></span>
              <span>Kembali ke beranda</span>
            </Link>
          </div>

          <div className={styles.loginHeader}>
            <div className={styles.loginBadge}>
              <span className={styles.loginBadgeIcon}><i className='tabler-lock' /></span>
              <span>Akses akun</span>
            </div>
            <Typography component='h2' className={styles.loginTitle}>
              Selamat datang kembali.
            </Typography>
            <Typography className={styles.loginDescription}>
              Masuk untuk melanjutkan perjalanan pengembangan kompetensi Anda.
            </Typography>
          </div>

          <LoginForm
            identifier={login.identifier}
            password={login.password}
            rememberMe={login.rememberMe}
            isPasswordShown={login.isPasswordShown}
            identifierError={login.identifierError}
            passwordError={login.passwordError}
            formError={login.formError}
            submitPhase={login.submitPhase}
            isBusy={login.isBusy}
            onIdentifierChange={login.handleIdentifierChange}
            onPasswordChange={login.handlePasswordChange}
            onRememberMeChange={login.setRememberMe}
            onTogglePassword={login.togglePasswordVisibility}
            onSubmit={login.handleSubmit}
          />

          <LoginSocialSection
            googleLoading={login.googleLoading}
            disabled={login.isBusy}
            onGoogleLogin={login.handleGoogleLogin}
            registerHref={
              login.callbackUrl
                ? `/auth/register?callbackUrl=${encodeURIComponent(login.callbackUrl)}`
                : '/auth/register'
            }
          />

          <div className={styles.loginFooter}>
            <span>© {new Date().getFullYear()} DISKOP</span>
            <span className={styles.footerDot} />
            <span>Pemerintah Kota Banjarbaru</span>
          </div>
        </div>
      </section>
    </div>
  )
}

export default Login
