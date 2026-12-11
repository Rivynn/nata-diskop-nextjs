'use client'

import { useRef } from 'react'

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

import ProfileImageCropDialog from './ProfileImageCropDialog'
import type { UseInstructorFormReturn } from '@/hooks/instructor/useInstructorForm'

import styles from './InstructorAccount.module.css'

type Props = {
  form: UseInstructorFormReturn
}

const InstructorAccount = ({ form }: Props) => {
  const fileInputRef = useRef<HTMLInputElement>(null)

  const {
    mode,
    isEdit,
    values,
    errors,
    updateField,
    cropOpen,
    selectedImage,
    handleAvatarChange,
    handleCropComplete,
    handleCropClose,
    handleResetAvatar,
    usernameStatus,
    usernameError,
    handleUsernameChange,
    checkUsernameAvailability,
    showPassword,
    setShowPassword,
    showPasswordConfirmation,
    setShowPasswordConfirmation,
    passwordStrength,
    passwordStrengthLabel,
    passwordMatch,
    passwordMismatch
  } = form

  return (
    <>
      <div className={styles.accountWrapper}>
        {mode === 'create' ? (
          <Alert
            severity='info'
            icon={<i className='tabler-info-circle' />}
            className={styles.accountAlert}
          >
            Akun pelatih akan digunakan untuk masuk ke sistem DISKOP. Pastikan username dan email yang
            digunakan belum terdaftar.
          </Alert>
        ) : (
          <Alert
            severity='warning'
            icon={<i className='tabler-lock' />}
            className={styles.accountAlert}
          >
            Pada mode edit, username dan kata sandi dikunci untuk menjaga keamanan akses akun.
          </Alert>
        )}

        <Card className={styles.accountCard}>
          {/* ===================================================
              PROFILE PHOTO
          ==================================================== */}

          <CardContent className={styles.avatarSection}>
            <div className={styles.avatarPreviewWrapper}>
              <div className={styles.avatarGlow} />

              <img
                src={values.avatarSrc}
                alt='Foto profil pelatih'
                className={styles.avatarPreview}
              />

              <button
                type='button'
                className={styles.avatarEditButton}
                onClick={() => fileInputRef.current?.click()}
                aria-label='Ganti foto profil'
              >
                <i className='tabler-camera' />
              </button>
            </div>

            <div className={styles.avatarContent}>
              <div className={styles.avatarTitleRow}>
                <Typography variant='h6' className={styles.avatarTitle}>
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
                className={styles.avatarDescription}
              >
                Gunakan foto yang jelas dan mudah dikenali. Foto ini akan digunakan sebagai identitas
                pelatih di sistem DISKOP.
              </Typography>

              <div className={styles.avatarActions}>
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
                  disabled={values.avatarSrc === values.originalAvatarSrc}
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
                <Typography component='label' className={styles.fieldLabel}>
                  Username{' '}
                  {!isEdit && <span className={styles.requiredMark}>*</span>}
                </Typography>

                <div className={styles.usernameRow}>
                  <div className={styles.usernameInputWrapper}>
                    <CustomTextField
                      fullWidth
                      disabled={isEdit}
                      value={values.username}
                      error={
                        Boolean(errors.username) ||
                        (usernameStatus === 'unavailable' && Boolean(usernameError))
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
                              <span className={styles.successIndicator}>
                                <i className='tabler-check' />
                              </span>
                            </InputAdornment>
                          ) : usernameStatus === 'unavailable' ? (
                            <InputAdornment position='end'>
                              <span className={styles.errorIndicator}>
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
                      color={usernameStatus === 'available' ? 'success' : 'primary'}
                      className={
                        usernameStatus === 'checking'
                          ? `${styles.checkUsernameButton} ${styles.checkingButton}`
                          : styles.checkUsernameButton
                      }
                      disabled={usernameStatus === 'checking' || !values.username.trim()}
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
                  <Typography className={styles.helperText}>
                    Username tidak dapat diubah setelah akun dibuat.
                  </Typography>
                ) : errors.username || usernameError ? (
                  <Typography className={styles.errorText}>
                    <i className='tabler-alert-circle' />
                    <span>{errors.username || usernameError}</span>
                  </Typography>
                ) : usernameStatus === 'available' ? (
                  <Typography className={styles.successText}>
                    <i className='tabler-circle-check' />
                    <span>Username tersedia dan dapat digunakan.</span>
                  </Typography>
                ) : (
                  <Typography className={styles.helperText}>
                    4–20 karakter · huruf kecil · angka · titik atau underscore
                  </Typography>
                )}
              </Grid>

              {/* EMAIL */}
              <Grid size={{ xs: 12, md: 6 }}>
                <Typography component='label' className={styles.fieldLabel}>
                  Email
                </Typography>

                <CustomTextField
                  fullWidth
                  type='email'
                  disabled={isEdit}
                  value={values.email}
                  placeholder='nama@example.com'
                  onChange={event => updateField('email', event.target.value)}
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

                <Typography className={styles.helperText}>
                  {isEdit
                    ? 'Email akun dikunci pada mode edit.'
                    : 'Digunakan untuk komunikasi dan pemulihan akun.'}
                </Typography>
              </Grid>

              {/* PASSWORD */}
              <Grid size={{ xs: 12, md: 6 }}>
                <Typography component='label' className={styles.fieldLabel}>
                  Kata Sandi{' '}
                  {!isEdit && <span className={styles.requiredMark}>*</span>}
                </Typography>

                <CustomTextField
                  fullWidth
                  disabled={isEdit}
                  type={showPassword ? 'text' : 'password'}
                  value={isEdit ? '••••••••••••' : values.password}
                  error={Boolean(errors.password)}
                  placeholder={isEdit ? 'Dikunci pada mode edit' : 'Masukkan kata sandi'}
                  helperText={
                    isEdit
                      ? 'Kata sandi dikunci dan tidak dapat diubah di halaman ini.'
                      : errors.password || 'Minimal 8 karakter.'
                  }
                  onChange={event => updateField('password', event.target.value)}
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
                            <i className={showPassword ? 'tabler-eye-off' : 'tabler-eye'} />
                          </IconButton>
                        </InputAdornment>
                      )
                    }
                  }}
                />

                {!isEdit && values.password && (
                  <>
                    <div className={styles.passwordStrength}>
                      <div className={styles.passwordStrengthBars}>
                        {[1, 2, 3, 4, 5].map(level => (
                          <span key={level} className={styles.passwordStrengthBar}>
                            <span
                              className={styles.passwordStrengthFill}
                              style={{
                                width: passwordStrength >= level ? '100%' : '0%',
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

                      <Typography
                        variant='caption'
                        sx={{
                          fontWeight: 600,
                          color:
                            passwordStrength <= 1
                              ? 'error.main'
                              : passwordStrength === 2
                                ? 'warning.main'
                                : passwordStrength === 3
                                  ? 'info.main'
                                  : 'success.main'
                        }}
                      >
                        {passwordStrengthLabel}
                      </Typography>
                    </div>

                    <div className={styles.passwordRequirements}>
                      <Typography
                        variant='caption'
                        color={values.password.length >= 8 ? 'success.main' : 'text.secondary'}
                        className={styles.passwordRequirement}
                      >
                        <i className={values.password.length >= 8 ? 'tabler-check' : 'tabler-circle'} />
                        8+ karakter
                      </Typography>

                      <Typography
                        variant='caption'
                        color={/[A-Z]/.test(values.password) ? 'success.main' : 'text.secondary'}
                        className={styles.passwordRequirement}
                      >
                        <i
                          className={
                            /[A-Z]/.test(values.password) ? 'tabler-check' : 'tabler-circle'
                          }
                        />
                        Huruf besar
                      </Typography>

                      <Typography
                        variant='caption'
                        color={/[a-z]/.test(values.password) ? 'success.main' : 'text.secondary'}
                        className={styles.passwordRequirement}
                      >
                        <i
                          className={
                            /[a-z]/.test(values.password) ? 'tabler-check' : 'tabler-circle'
                          }
                        />
                        Huruf kecil
                      </Typography>

                      <Typography
                        variant='caption'
                        color={/\d/.test(values.password) ? 'success.main' : 'text.secondary'}
                        className={styles.passwordRequirement}
                      >
                        <i className={/\d/.test(values.password) ? 'tabler-check' : 'tabler-circle'} />
                        Angka
                      </Typography>

                      <Typography
                        variant='caption'
                        color={/[^A-Za-z0-9]/.test(values.password) ? 'success.main' : 'text.secondary'}
                        className={styles.passwordRequirement}
                      >
                        <i
                          className={
                            /[^A-Za-z0-9]/.test(values.password)
                              ? 'tabler-check'
                              : 'tabler-circle'
                          }
                        />
                        Simbol
                      </Typography>
                    </div>
                  </>
                )}
              </Grid>

              {/* CONFIRM PASSWORD */}
              <Grid size={{ xs: 12, md: 6 }}>
                <Typography component='label' className={styles.fieldLabel}>
                  Konfirmasi Kata Sandi{' '}
                  {!isEdit && <span className={styles.requiredMark}>*</span>}
                </Typography>

                <CustomTextField
                  fullWidth
                  disabled={isEdit}
                  type={showPasswordConfirmation ? 'text' : 'password'}
                  value={isEdit ? '••••••••••••' : values.passwordConfirmation}
                  placeholder={isEdit ? 'Dikunci pada mode edit' : 'Ulangi kata sandi'}
                  error={Boolean(errors.passwordConfirmation) || passwordMismatch}
                  helperText={
                    isEdit
                      ? 'Konfirmasi kata sandi dikunci pada mode edit.'
                      : errors.passwordConfirmation ||
                      (passwordMismatch
                        ? 'Konfirmasi kata sandi tidak cocok.'
                        : 'Masukkan kembali kata sandi yang sama.')
                  }
                  onChange={event => updateField('passwordConfirmation', event.target.value)}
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
                            onClick={() => setShowPasswordConfirmation(prev => !prev)}
                            onMouseDown={event => event.preventDefault()}
                          >
                            <i
                              className={
                                showPasswordConfirmation ? 'tabler-eye-off' : 'tabler-eye'
                              }
                            />
                          </IconButton>
                        </InputAdornment>
                      )
                    }
                  }}
                />

                {!isEdit && passwordMatch && (
                  <div className={styles.passwordMatch}>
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

export default InstructorAccount
