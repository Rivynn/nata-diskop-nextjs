'use client'

import { useState } from 'react'

import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import CardHeader from '@mui/material/CardHeader'
import CircularProgress from '@mui/material/CircularProgress'
import Grid from '@mui/material/Grid2'
import IconButton from '@mui/material/IconButton'
import InputAdornment from '@mui/material/InputAdornment'
import Typography from '@mui/material/Typography'

import CustomTextField from '@core/components/mui/TextField'
import { useChangePassword } from '@/hooks/account/useChangePassword'
import type { PasswordForm } from '@/types/password'

const PASSWORD_REQUIREMENTS = [
  'Minimal 8 karakter.',
  'Mengandung huruf besar dan huruf kecil.',
  'Mengandung angka atau karakter khusus.'
]

type Props = {
  onPasswordUpdated?: () => void
}

const ChangePasswordForm = ({ onPasswordUpdated }: Props) => {
  const hookState = useChangePassword() as ReturnType<typeof useChangePassword> & {
    errorMessage?: string
  }

  const {
    formData,
    errors,
    successMessage,
    errorMessage,
    isSubmitting,
    handleChange,
    handleReset,
    handleSubmit
  } = hookState

  const [visibility, setVisibility] = useState<Record<keyof PasswordForm, boolean>>({
    currentPassword: false,
    newPassword: false,
    confirmPassword: false
  })

  const toggleVisibility = (field: keyof PasswordForm) => {
    setVisibility(prev => ({ ...prev, [field]: !prev[field] }))
  }

  const onFormSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    await handleSubmit(event)
    onPasswordUpdated?.()

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('profile:updated'))
    }
  }

  return (
    <Card>
      <CardHeader
        title='Ubah Kata Sandi'
        subheader='Perbarui kata sandi akun Anda secara berkala untuk menjaga keamanan akun.'
      />

      <CardContent>
        {errorMessage && (
          <Alert
            severity='error'
            variant='outlined'
            className='mbe-5'
            icon={<i className='tabler-alert-circle' />}
          >
            {errorMessage}
          </Alert>
        )}

        <form onSubmit={onFormSubmit} noValidate>
          <Grid container spacing={6}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <CustomTextField
                fullWidth
                label='Kata Sandi Saat Ini'
                type={visibility.currentPassword ? 'text' : 'password'}
                value={formData.currentPassword}
                placeholder='Masukkan kata sandi saat ini'
                disabled={isSubmitting}
                error={Boolean(errors.currentPassword)}
                helperText={errors.currentPassword}
                onChange={event => handleChange('currentPassword', event.target.value)}
                slotProps={{
                  input: {
                    endAdornment: (
                      <InputAdornment position='end'>
                        <IconButton
                          edge='end'
                          onClick={() => toggleVisibility('currentPassword')}
                          onMouseDown={event => event.preventDefault()}
                          aria-label={
                            visibility.currentPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'
                          }
                        >
                          <i
                            className={visibility.currentPassword ? 'tabler-eye-off' : 'tabler-eye'}
                          />
                        </IconButton>
                      </InputAdornment>
                    )
                  }
                }}
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 6 }}>
              <CustomTextField
                fullWidth
                label='Kata Sandi Baru'
                type={visibility.newPassword ? 'text' : 'password'}
                value={formData.newPassword}
                placeholder='Masukkan kata sandi baru'
                disabled={isSubmitting}
                error={Boolean(errors.newPassword)}
                helperText={errors.newPassword}
                onChange={event => handleChange('newPassword', event.target.value)}
                slotProps={{
                  input: {
                    endAdornment: (
                      <InputAdornment position='end'>
                        <IconButton
                          edge='end'
                          onClick={() => toggleVisibility('newPassword')}
                          onMouseDown={event => event.preventDefault()}
                          aria-label={
                            visibility.newPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'
                          }
                        >
                          <i className={visibility.newPassword ? 'tabler-eye-off' : 'tabler-eye'} />
                        </IconButton>
                      </InputAdornment>
                    )
                  }
                }}
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 6 }}>
              <CustomTextField
                fullWidth
                label='Konfirmasi Kata Sandi Baru'
                type={visibility.confirmPassword ? 'text' : 'password'}
                value={formData.confirmPassword}
                placeholder='Ulangi kata sandi baru'
                disabled={isSubmitting}
                error={Boolean(errors.confirmPassword)}
                helperText={errors.confirmPassword}
                onChange={event => handleChange('confirmPassword', event.target.value)}
                slotProps={{
                  input: {
                    endAdornment: (
                      <InputAdornment position='end'>
                        <IconButton
                          edge='end'
                          onClick={() => toggleVisibility('confirmPassword')}
                          onMouseDown={event => event.preventDefault()}
                          aria-label={
                            visibility.confirmPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'
                          }
                        >
                          <i
                            className={visibility.confirmPassword ? 'tabler-eye-off' : 'tabler-eye'}
                          />
                        </IconButton>
                      </InputAdornment>
                    )
                  }
                }}
              />
            </Grid>

            <Grid size={{ xs: 12 }}>
              <div className='flex flex-col gap-3'>
                <Typography variant='subtitle1' className='text-textPrimary font-medium'>
                  Persyaratan Kata Sandi
                </Typography>

                <div className='flex flex-col gap-2'>
                  {PASSWORD_REQUIREMENTS.map(req => (
                    <div key={req} className='flex items-center gap-2.5'>
                      <i className='tabler-circle-filled text-[7px]' />
                      <Typography variant='body2'>{req}</Typography>
                    </div>
                  ))}
                </div>
              </div>
            </Grid>

            <Grid size={{ xs: 12 }} className='flex flex-wrap items-center gap-4'>
              <Button
                variant='contained'
                type='submit'
                disabled={isSubmitting}
                startIcon={
                  isSubmitting ? <CircularProgress size={16} color='inherit' /> : undefined
                }
              >
                {isSubmitting ? 'Menyimpan...' : 'Simpan Perubahan'}
              </Button>

              <Button
                variant='tonal'
                color='secondary'
                type='button'
                disabled={isSubmitting}
                onClick={handleReset}
              >
                Reset
              </Button>

              {successMessage && (
                <Typography
                  variant='body2'
                  color='success.main'
                  className='flex items-center gap-1.5'
                >
                  <i className='tabler-circle-check text-lg' />
                  {successMessage}
                </Typography>
              )}
            </Grid>
          </Grid>
        </form>
      </CardContent>
    </Card>
  )
}

export default ChangePasswordForm
