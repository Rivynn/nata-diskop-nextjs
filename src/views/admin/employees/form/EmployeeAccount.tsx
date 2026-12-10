'use client'

import { useRef, useState, ChangeEvent } from 'react'

import Grid from '@mui/material/Grid2'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import Divider from '@mui/material/Divider'
import Alert from '@mui/material/Alert'
import InputAdornment from '@mui/material/InputAdornment'
import IconButton from '@mui/material/IconButton'
import CircularProgress from '@mui/material/CircularProgress'

import CustomTextField from '@core/components/mui/TextField'
import ProfileImageCropDialog from '@/views/admin/employees/form/ProfileImageCropDialog'

import styles from './EmployeeAccount.module.css'

type Props = {
  mode: 'create' | 'edit'
  employeeId?: string
  form: any
}

type UsernameStatus = 'idle' | 'checking' | 'available' | 'unavailable'

const DEFAULT_AVATAR = '/images/avatars/default.png'
const MAX_IMAGE_SIZE = 3 * 1024 * 1024

const EmployeeAccount = ({ mode, employeeId, form }: Props) => {
  const isEdit = mode === 'edit'
  const fileInputRef = useRef<HTMLInputElement>(null)
  const { values, errors, updateField, checkUsername } = form

  const avatarSrc: string = values.avatarUrl || values.avatarDataUrl || DEFAULT_AVATAR
  const originalAvatarSrc: string = values.initialAvatarUrl || DEFAULT_AVATAR

  const [cropOpen, setCropOpen] = useState(false)
  const [selectedImage, setSelectedImage] = useState<string | null>(null)

  const [usernameStatus, setUsernameStatus] = useState<UsernameStatus>('idle')
  const [usernameError, setUsernameError] = useState('')

  const [showPassword, setShowPassword] = useState(false)
  const [showPasswordConfirmation, setShowPasswordConfirmation] = useState(false)

  const username: string = values.username || ''
  const email: string = values.email || ''
  const password: string = values.password || ''
  const passwordConfirmation: string = values.passwordConfirmation || ''

  const handleAvatarChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      alert('Format foto harus JPG, PNG, atau WebP.')
      event.target.value = ''
      return
    }

    if (file.size > MAX_IMAGE_SIZE) {
      alert('Ukuran foto maksimal 3 MB.')
      event.target.value = ''
      return
    }

    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result !== 'string') return
      setSelectedImage(reader.result)
      setCropOpen(true)
    }
    reader.readAsDataURL(file)
    event.target.value = ''
  }

  const handleCropComplete = (croppedDataUrl: string) => {
    updateField('avatarUrl', croppedDataUrl)
    updateField('avatarDataUrl', croppedDataUrl)
    setCropOpen(false)
    setSelectedImage(null)
  }

  const handleCropClose = () => {
    setCropOpen(false)
    setSelectedImage(null)
  }

  const handleResetAvatar = () => {
    updateField('avatarUrl', originalAvatarSrc)
    updateField('avatarDataUrl', '')
  }

  const handleUsernameChange = (event: ChangeEvent<HTMLInputElement>) => {
    if (isEdit) return

    const cleanUsername = event.target.value
      .toLowerCase()
      .replace(/\s/g, '')
      .replace(/[^a-z0-9._]/g, '')

    updateField('username', cleanUsername)
    setUsernameStatus('idle')
    setUsernameError('')
  }

  const checkUsernameAvailability = async () => {
    if (isEdit) return

    const cleanUsername = username.trim()

    if (!cleanUsername) {
      setUsernameError('Username wajib diisi.')
      setUsernameStatus('unavailable')
      return
    }

    if (cleanUsername.length < 4) {
      setUsernameError('Username minimal 4 karakter.')
      setUsernameStatus('unavailable')
      return
    }

    if (cleanUsername.length > 20) {
      setUsernameError('Username maksimal 20 karakter.')
      setUsernameStatus('unavailable')
      return
    }

    if (!/^[a-z0-9._]+$/.test(cleanUsername)) {
      setUsernameError(
        'Username hanya boleh berisi huruf kecil, angka, titik, dan underscore.'
      )
      setUsernameStatus('unavailable')
      return
    }

    setUsernameError('')
    setUsernameStatus('checking')

    try {
      if (typeof checkUsername === 'function') {
        const res = await checkUsername(cleanUsername, values.userId || employeeId)
        if (res?.available) {
          setUsernameStatus('available')
          setUsernameError('')
        } else {
          setUsernameStatus('unavailable')
          setUsernameError(
            res?.message || 'Username sudah digunakan. Silakan pilih username lain.'
          )
        }
        return
      }

      const params = new URLSearchParams({
        username: cleanUsername,
        ...(values.userId ? { excludeUserId: String(values.userId) } : {})
      })
      const response = await fetch(`/api/admin/employees/check-username?${params}`)
      const data = await response.json()

      if (response.ok && data?.available) {
        setUsernameStatus('available')
        setUsernameError('')
      } else {
        setUsernameStatus('unavailable')
        setUsernameError(
          data?.message || 'Username sudah digunakan. Silakan pilih username lain.'
        )
      }
    } catch {
      setUsernameStatus('unavailable')
      setUsernameError('Gagal memeriksa ketersediaan username.')
    }
  }

  const getPasswordStrength = () => {
    if (!password) return 0
    let strength = 0
    if (password.length >= 8) strength++
    if (/[A-Z]/.test(password)) strength++
    if (/[a-z]/.test(password)) strength++
    if (/\d/.test(password)) strength++
    if (/[^A-Za-z0-9]/.test(password)) strength++
    return strength
  }

  const passwordStrength = getPasswordStrength()
  const passwordStrengthLabel =
    passwordStrength <= 1
      ? 'Lemah'
      : passwordStrength === 2
        ? 'Cukup'
        : passwordStrength === 3
          ? 'Baik'
          : 'Kuat'

  const passwordMatch =
    passwordConfirmation.length > 0 && password === passwordConfirmation
  const passwordMismatch =
    passwordConfirmation.length > 0 && password !== passwordConfirmation

  return (
    <>
      <div className={styles.employeeAccountWrapper}>
        {mode === 'create' ? (
          <Alert
            severity='info'
            icon={<i className='tabler-info-circle' />}
            className={styles.employeeAccountAlert}
          >
            Akun pegawai akan digunakan untuk masuk ke sistem DISKOP. Pastikan username
            dan email yang digunakan belum terdaftar.
          </Alert>
        ) : (
          <Alert
            severity='warning'
            icon={<i className='tabler-lock' />}
            className={styles.employeeAccountAlert}
          >
            Pada mode edit, username, email, dan kata sandi dikunci untuk menjaga
            keamanan akses akun.
          </Alert>
        )}

        <Card className={styles.employeeAccountCard}>
          {/* ===================================================
              PROFILE PHOTO
          ==================================================== */}

          <CardContent className={styles.employeeAvatarSection}>
            <div className={styles.employeeAvatarPreviewWrapper}>
              <div className={styles.employeeAvatarGlow} />

              <img
                src={avatarSrc}
                alt='Foto profil pegawai'
                className={styles.employeeAvatarPreview}
              />

              <button
                type='button'
                className={styles.employeeAvatarEditButton}
                onClick={() => fileInputRef.current?.click()}
                aria-label='Ganti foto profil'
              >
                <i className='tabler-camera' />
              </button>
            </div>

            <div className={styles.employeeAvatarContent}>
              <div className={styles.employeeAvatarTitleRow}>
                <Typography variant='h6' className={styles.employeeAvatarTitle}>
                  Foto Profil
                </Typography>

                <Chip
                  size='small'
                  label='Pribadi'
                  icon={<i className='tabler-lock text-sm' />}
                  variant='tonal'
                  color='secondary'
                />
              </div>

              <Typography
                variant='body2'
                color='text.secondary'
                className={styles.employeeAvatarDescription}
              >
                Gunakan foto yang jelas dan mudah dikenali. Foto ini akan digunakan
                sebagai identitas pegawai di sistem DISKOP.
              </Typography>

              <div className={styles.employeeAvatarActions}>
                <Button
                  variant='contained'
                  startIcon={<i className='tabler-upload' />}
                  onClick={() => fileInputRef.current?.click()}
                >
                  Ganti Foto
                </Button>

                <Button
                  variant='tonal'
                  color='secondary'
                  startIcon={<i className='tabler-refresh' />}
                  onClick={handleResetAvatar}
                  disabled={avatarSrc === originalAvatarSrc}
                >
                  Reset
                </Button>

                <input
                  ref={fileInputRef}
                  hidden
                  type='file'
                  accept='image/jpeg,image/png,image/webp'
                  onChange={handleAvatarChange}
                />
              </div>

              <Typography variant='caption' color='text.secondary'>
                JPG, PNG, atau WebP · Maksimal 3 MB · Rasio 1:1
              </Typography>
            </div>
          </CardContent>

          <Divider />

          {/* ===================================================
              ACCOUNT FIELDS
          ==================================================== */}

          <CardContent>
            <Grid container spacing={5}>
              {/* USERNAME */}
              <Grid size={{ xs: 12, md: 6 }}>
                <Typography component='label' className={styles.employeeFieldLabel}>
                  Username{' '}
                  {!isEdit && (
                    <span className={styles.employeeRequiredMark}>*</span>
                  )}
                </Typography>

                <div className={styles.employeeUsernameRow}>
                  <div className={styles.employeeUsernameInputWrapper}>
                    <CustomTextField
                      fullWidth
                      disabled={isEdit}
                      value={username}
                      error={
                        !isEdit &&
                        (Boolean(errors?.username) ||
                          (usernameStatus === 'unavailable' &&
                            Boolean(usernameError)))
                      }
                      placeholder='contoh: ahmad.fauzan'
                      onChange={handleUsernameChange}
                      slotProps={{
                        input: {
                          startAdornment: (
                            <InputAdornment position='start'>
                              <i className='tabler-at' />
                            </InputAdornment>
                          ),
                          endAdornment: isEdit ? (
                            <InputAdornment position='end'>
                              <i className='tabler-lock text-textDisabled' />
                            </InputAdornment>
                          ) : usernameStatus === 'available' ? (
                            <InputAdornment position='end'>
                              <span className={styles.employeeSuccessIndicator}>
                                <i className='tabler-check' />
                              </span>
                            </InputAdornment>
                          ) : usernameStatus === 'unavailable' ? (
                            <InputAdornment position='end'>
                              <span className={styles.employeeErrorIndicator}>
                                <i className='tabler-x' />
                              </span>
                            </InputAdornment>
                          ) : undefined
                        }
                      }}
                    />
                  </div>

                  {!isEdit && (
                    <Button
                      variant='tonal'
                      color={
                        usernameStatus === 'available' ? 'success' : 'primary'
                      }
                      className={
                        usernameStatus === 'checking'
                          ? `${styles.employeeCheckUsernameButton} ${styles.employeeCheckingButton}`
                          : styles.employeeCheckUsernameButton
                      }
                      disabled={
                        usernameStatus === 'checking' || !username.trim()
                      }
                      onClick={() => void checkUsernameAvailability()}
                    >
                      {usernameStatus === 'checking' ? (
                        <>
                          <CircularProgress size={15} color='inherit' />
                          <span>Mengecek</span>
                        </>
                      ) : usernameStatus === 'available' ? (
                        <>
                          <i className='tabler-circle-check' />
                          <span>Tersedia</span>
                        </>
                      ) : (
                        <>
                          <i className='tabler-scan' />
                          <span>Cek Username</span>
                        </>
                      )}
                    </Button>
                  )}
                </div>

                {isEdit ? (
                  <Typography className={styles.employeeHelperText}>
                    Username tidak dapat diubah setelah akun dibuat.
                  </Typography>
                ) : errors?.username || usernameError ? (
                  <Typography className={styles.employeeErrorText}>
                    <i className='tabler-alert-circle' />
                    <span>{errors?.username || usernameError}</span>
                  </Typography>
                ) : usernameStatus === 'available' ? (
                  <Typography className={styles.employeeSuccessText}>
                    <i className='tabler-circle-check' />
                    <span>Username tersedia dan dapat digunakan.</span>
                  </Typography>
                ) : (
                  <Typography className={styles.employeeHelperText}>
                    4–20 karakter · huruf kecil · angka · titik atau underscore
                  </Typography>
                )}
              </Grid>

              {/* EMAIL */}
              <Grid size={{ xs: 12, md: 6 }}>
                <Typography component='label' className={styles.employeeFieldLabel}>
                  Email
                </Typography>

                <CustomTextField
                  fullWidth
                  type='email'
                  disabled={isEdit}
                  value={email}
                  error={!isEdit && Boolean(errors?.email)}
                  helperText={!isEdit ? errors?.email : undefined}
                  placeholder='nama@banjarbarukota.go.id'
                  onChange={event => {
                    if (!isEdit) updateField('email', event.target.value)
                  }}
                  slotProps={{
                    input: {
                      startAdornment: (
                        <InputAdornment position='start'>
                          <i className='tabler-mail' />
                        </InputAdornment>
                      ),
                      ...(isEdit
                        ? {
                          endAdornment: (
                            <InputAdornment position='end'>
                              <i className='tabler-lock text-textDisabled' />
                            </InputAdornment>
                          )
                        }
                        : {})
                    }
                  }}
                />

                <Typography className={styles.employeeHelperText}>
                  {isEdit
                    ? 'Email akun dikunci pada mode edit.'
                    : 'Digunakan untuk komunikasi dan pemulihan akun.'}
                </Typography>
              </Grid>

              {/* PASSWORD */}
              <Grid size={{ xs: 12, md: 6 }}>
                <Typography component='label' className={styles.employeeFieldLabel}>
                  Kata Sandi{' '}
                  {!isEdit && (
                    <span className={styles.employeeRequiredMark}>*</span>
                  )}
                </Typography>

                <CustomTextField
                  fullWidth
                  disabled={isEdit}
                  type={showPassword ? 'text' : 'password'}
                  value={isEdit ? '••••••••••••' : password}
                  error={!isEdit && Boolean(errors?.password)}
                  placeholder={
                    isEdit ? 'Dikunci pada mode edit' : 'Masukkan kata sandi'
                  }
                  helperText={
                    isEdit
                      ? 'Kata sandi dikunci dan tidak dapat diubah di halaman ini.'
                      : errors?.password || 'Minimal 8 karakter.'
                  }
                  onChange={event => {
                    if (!isEdit) updateField('password', event.target.value)
                  }}
                  slotProps={{
                    input: {
                      startAdornment: (
                        <InputAdornment position='start'>
                          <i className='tabler-lock' />
                        </InputAdornment>
                      ),
                      endAdornment: isEdit ? (
                        <InputAdornment position='end'>
                          <i className='tabler-lock text-textDisabled' />
                        </InputAdornment>
                      ) : (
                        <InputAdornment position='end'>
                          <IconButton
                            edge='end'
                            size='small'
                            onClick={() => setShowPassword(prev => !prev)}
                            onMouseDown={event => event.preventDefault()}
                          >
                            <i
                              className={
                                showPassword ? 'tabler-eye-off' : 'tabler-eye'
                              }
                            />
                          </IconButton>
                        </InputAdornment>
                      )
                    }
                  }}
                />

                {!isEdit && password && (
                  <>
                    <div className={styles.employeePasswordStrength}>
                      <div className={styles.employeePasswordStrengthBars}>
                        {[1, 2, 3, 4, 5].map(level => (
                          <span
                            key={level}
                            className={styles.employeePasswordStrengthBar}
                          >
                            <span
                              className={styles.employeePasswordStrengthFill}
                              style={{
                                width:
                                  passwordStrength >= level ? '100%' : '0%',
                                backgroundColor:
                                  passwordStrength <= 1
                                    ? 'var(--mui-palette-error-main)'
                                    : passwordStrength === 2
                                      ? 'var(--mui-palette-warning-main)'
                                      : passwordStrength === 3
                                        ? 'var(--mui-palette-info-main)'
                                        : 'var(--mui-palette-success-main)'
                              }}
                            />
                          </span>
                        ))}
                      </div>

                      <Typography variant='caption' color='text.secondary'>
                        {passwordStrengthLabel}
                      </Typography>
                    </div>

                    <div className={styles.employeePasswordRequirements}>
                      <Typography
                        variant='caption'
                        color={
                          password.length >= 8
                            ? 'success.main'
                            : 'text.secondary'
                        }
                        className={styles.employeePasswordRequirement}
                      >
                        <i
                          className={
                            password.length >= 8
                              ? 'tabler-check'
                              : 'tabler-circle'
                          }
                        />
                        8+ karakter
                      </Typography>

                      <Typography
                        variant='caption'
                        color={
                          /[A-Z]/.test(password)
                            ? 'success.main'
                            : 'text.secondary'
                        }
                        className={styles.employeePasswordRequirement}
                      >
                        <i
                          className={
                            /[A-Z]/.test(password)
                              ? 'tabler-check'
                              : 'tabler-circle'
                          }
                        />
                        Huruf besar
                      </Typography>

                      <Typography
                        variant='caption'
                        color={
                          /\d/.test(password)
                            ? 'success.main'
                            : 'text.secondary'
                        }
                        className={styles.employeePasswordRequirement}
                      >
                        <i
                          className={
                            /\d/.test(password)
                              ? 'tabler-check'
                              : 'tabler-circle'
                          }
                        />
                        Angka
                      </Typography>
                    </div>
                  </>
                )}
              </Grid>

              {/* CONFIRM PASSWORD */}
              <Grid size={{ xs: 12, md: 6 }}>
                <Typography component='label' className={styles.employeeFieldLabel}>
                  Konfirmasi Kata Sandi{' '}
                  {!isEdit && (
                    <span className={styles.employeeRequiredMark}>*</span>
                  )}
                </Typography>

                <CustomTextField
                  fullWidth
                  disabled={isEdit}
                  type={showPasswordConfirmation ? 'text' : 'password'}
                  value={isEdit ? '••••••••••••' : passwordConfirmation}
                  placeholder={
                    isEdit ? 'Dikunci pada mode edit' : 'Ulangi kata sandi'
                  }
                  error={
                    !isEdit &&
                    (Boolean(errors?.passwordConfirmation) || passwordMismatch)
                  }
                  helperText={
                    isEdit
                      ? 'Konfirmasi kata sandi dikunci pada mode edit.'
                      : errors?.passwordConfirmation ||
                      (passwordMismatch
                        ? 'Konfirmasi kata sandi tidak cocok.'
                        : 'Masukkan kembali kata sandi yang sama.')
                  }
                  onChange={event => {
                    if (!isEdit)
                      updateField('passwordConfirmation', event.target.value)
                  }}
                  slotProps={{
                    input: {
                      startAdornment: (
                        <InputAdornment position='start'>
                          <i className='tabler-lock-check' />
                        </InputAdornment>
                      ),
                      endAdornment: isEdit ? (
                        <InputAdornment position='end'>
                          <i className='tabler-lock text-textDisabled' />
                        </InputAdornment>
                      ) : (
                        <InputAdornment position='end'>
                          <IconButton
                            edge='end'
                            size='small'
                            onClick={() =>
                              setShowPasswordConfirmation(prev => !prev)
                            }
                            onMouseDown={event => event.preventDefault()}
                          >
                            <i
                              className={
                                showPasswordConfirmation
                                  ? 'tabler-eye-off'
                                  : 'tabler-eye'
                              }
                            />
                          </IconButton>
                        </InputAdornment>
                      )
                    }
                  }}
                />

                {!isEdit && passwordMatch && (
                  <div className={styles.employeePasswordMatch}>
                    <i className='tabler-circle-check text-success' />
                    <Typography variant='caption' color='success.main'>
                      Kata sandi cocok
                    </Typography>
                  </div>
                )}
              </Grid>
            </Grid>
          </CardContent>
        </Card>
      </div>

      <ProfileImageCropDialog
        open={cropOpen}
        image={selectedImage}
        onClose={handleCropClose}
        onComplete={handleCropComplete}
      />
    </>
  )
}

export default EmployeeAccount
