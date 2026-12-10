'use client'

import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'
import Divider from '@mui/material/Divider'

import Link from '@components/Link'
import styles from './styles.module.css'

interface LoginSocialSectionProps {
  googleLoading: boolean
  disabled: boolean
  onGoogleLogin: () => void
  registerHref?: string
}

export const LoginSocialSection = ({
                                     googleLoading,
                                     disabled,
                                     onGoogleLogin,
                                     registerHref = '/auth/register'
                                   }: LoginSocialSectionProps) => {
  return (
    <>
      <div className={styles.divider}>
        <Divider className='is-full' />
        <span>atau</span>
        <Divider className='is-full' />
      </div>

      <Button
        fullWidth
        variant='outlined'
        onClick={onGoogleLogin}
        disabled={googleLoading || disabled}
        className={`${styles.googleButton} ${googleLoading ? styles.googleButtonLoading : ''}`}
      >
        <span className={styles.googleButtonInner}>
          <span className={styles.googleLogo}><span className={styles.googleLogoG}>G</span></span>
          <span className={styles.googleButtonText}>
            <strong>{googleLoading ? 'Menghubungkan akun...' : 'Lanjutkan dengan Google'}</strong>
            <small>{googleLoading ? 'Membuka autentikasi peserta' : 'Akses cepat untuk peserta DISKOP'}</small>
          </span>
          <span className={styles.googleArrow}>
            {googleLoading ? <span className={styles.googleSpinner} /> : <i className='tabler-arrow-up-right' />}
          </span>
        </span>
        <span className={styles.googleSweep} />
      </Button>

      <div className={styles.googleInfo}>
        <div className={styles.googleInfoIcon}><i className='tabler-info-circle' /></div>
        <div>
          <span>Login dengan Google</span>
          <small>Tersedia khusus untuk peserta yang telah memiliki akun DISKOP.</small>
        </div>
      </div>

      <div className={styles.registerBox}>
        <div className={styles.registerAccent} />
        <div className={styles.registerIcon}><i className='tabler-sparkles' /></div>
        <div className={styles.registerContent}>
          <Typography className={styles.registerText}>Belum memiliki akun?</Typography>
          <Typography className={styles.registerSubtext}>Daftar dan mulai membangun kompetensi Anda.</Typography>
        </div>
        <Typography component={Link} href={registerHref} className={styles.registerButton}>
          <span>Daftar Peserta</span>
          <span className={styles.registerArrow}><i className='tabler-arrow-up-right' /></span>
        </Typography>
      </div>
    </>
  )
}
