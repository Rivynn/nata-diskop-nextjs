'use client'

import Typography from '@mui/material/Typography'
import IconButton from '@mui/material/IconButton'
import InputAdornment from '@mui/material/InputAdornment'
import Checkbox from '@mui/material/Checkbox'
import Button from '@mui/material/Button'
import FormControlLabel from '@mui/material/FormControlLabel'

import Link from '@components/Link'
import CustomTextField from '@core/components/mui/TextField'

import type { SubmitPhase } from './useLoginForm'
import styles from './styles.module.css'

interface LoginFormProps {
  identifier: string
  password: string
  rememberMe: boolean
  isPasswordShown: boolean
  identifierError: string
  passwordError: string
  formError: string
  submitPhase: SubmitPhase
  isBusy: boolean
  onIdentifierChange: (value: string) => void
  onPasswordChange: (value: string) => void
  onRememberMeChange: (checked: boolean) => void
  onTogglePassword: () => void
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void
}

const SubmitButtonLabel = ({ submitPhase }: { submitPhase: SubmitPhase }) => {
  if (submitPhase === 'submitting') {
    return (
      <>
        <span className={styles.loginOrbit}><span /><span /><span /></span>
        <span>Memverifikasi akun...</span>
      </>
    )
  }

  if (submitPhase === 'redirecting') {
    return (
      <>
        <span className={styles.loginOrbit}><span /><span /><span /></span>
        <span>Berhasil, mengalihkan...</span>
      </>
    )
  }

  return (
    <>
      <span>Masuk ke Akun</span>
      <span className={styles.loginArrow}><i className='tabler-arrow-right' /></span>
    </>
  )
}

export const LoginForm = ({
                            identifier,
                            password,
                            rememberMe,
                            isPasswordShown,
                            identifierError,
                            passwordError,
                            formError,
                            submitPhase,
                            isBusy,
                            onIdentifierChange,
                            onPasswordChange,
                            onRememberMeChange,
                            onTogglePassword,
                            onSubmit
                          }: LoginFormProps) => {
  return (
    <form noValidate autoComplete='off' onSubmit={onSubmit} className={styles.form}>
      {formError && (
        <div className='bg-red-50 text-red-600 p-3 rounded text-sm flex items-center gap-2 mb-4'>
          <i className='tabler-alert-circle text-lg' />
          <span>{formError}</span>
        </div>
      )}

      <div className={styles.fieldGroup}>
        <CustomTextField
          autoFocus
          fullWidth
          disabled={isBusy}
          label='Username, Email, atau NIP'
          placeholder='Masukkan username, email, atau NIP'
          value={identifier}
          onChange={e => onIdentifierChange(e.target.value)}
          error={Boolean(identifierError)}
          helperText={identifierError}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position='start'>
                  <i className='tabler-user text-[19px]' />
                </InputAdornment>
              )
            }
          }}
        />
        {!identifierError && (
          <span className={styles.fieldHint}>Gunakan akun yang terdaftar di DISKOP.</span>
        )}
      </div>

      <div className={styles.fieldGroup}>
        <CustomTextField
          fullWidth
          disabled={isBusy}
          label='Password'
          placeholder='Masukkan password'
          value={password}
          onChange={e => onPasswordChange(e.target.value)}
          type={isPasswordShown ? 'text' : 'password'}
          error={Boolean(passwordError)}
          helperText={passwordError}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position='start'>
                  <i className='tabler-lock text-[19px]' />
                </InputAdornment>
              ),
              endAdornment: (
                <InputAdornment position='end'>
                  <IconButton
                    edge='end'
                    disabled={isBusy}
                    onClick={onTogglePassword}
                    onMouseDown={e => e.preventDefault()}
                    className={styles.passwordButton}
                  >
                    <i className={isPasswordShown ? 'tabler-eye-off' : 'tabler-eye'} />
                  </IconButton>
                </InputAdornment>
              )
            }
          }}
        />
      </div>

      <div className={styles.formOptions}>
        <FormControlLabel
          control={
            <Checkbox
              size='small'
              disabled={isBusy}
              checked={rememberMe}
              onChange={e => onRememberMeChange(e.target.checked)}
            />
          }
          label={<span className={styles.rememberLabel}>Ingat saya</span>}
        />
        <Typography component={Link} href='/auth/forgot-password' className={styles.forgotLink}>
          Lupa password?
        </Typography>
      </div>

      <Button
        fullWidth
        variant='contained'
        type='submit'
        disabled={isBusy}
        className={`${styles.loginButton} ${isBusy ? styles.loginButtonLoading : ''} ${submitPhase === 'redirecting' ? styles.loginButtonSuccess : ''}`}
      >
        <span className={styles.loginButtonContent}>
          <SubmitButtonLabel submitPhase={submitPhase} />
        </span>
        <span className={styles.loginButtonSweep} />
        <span className={styles.loginButtonGlow} />
      </Button>
    </form>
  )
}
