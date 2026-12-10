'use client'

import { useState } from 'react'

// MUI Imports
import Grid from '@mui/material/Grid2'
import InputAdornment from '@mui/material/InputAdornment'
import IconButton from '@mui/material/IconButton'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import MenuItem from '@mui/material/MenuItem'

// Component Imports
import CustomTextField from '@core/components/mui/TextField'
import DirectionalIcon from '@components/DirectionalIcon'

// Styled Component Imports
import AppReactDatepicker from '@/libs/styles/AppReactDatepicker'

// Type Imports
import type { RegisterFormData } from '@/types/register'
import type { RegisterFieldErrors } from '@/hooks/useParticipantRegister'

// Style Imports
import styles from './styles.module.css'

type PersonalFormData = RegisterFormData['personal']

type PersonalErrors = {
  nik?: string
  fullName?: string
  birthPlace?: string
  birthDate?: string
  gender?: string
}

type StepPersonalInfoProps = {
  value: PersonalFormData
  onChange: (data: Partial<PersonalFormData>) => void
  handleNext: () => void
  handlePrev: () => void
  externalErrors?: RegisterFieldErrors
  clearExternalError?: (field: keyof RegisterFieldErrors) => void
}

const RequiredLabel = ({ children }: { children: React.ReactNode }) => (
  <span>
    {children}
    <span className={styles.personalInfoRequired}>*</span>
  </span>
)

const StepPersonalInfo = ({
                            value,
                            onChange,
                            handleNext,
                            handlePrev,
                            externalErrors,
                            clearExternalError
                          }: StepPersonalInfoProps) => {
  const [showNik, setShowNik] = useState(false)
  const [errors, setErrors] = useState<PersonalErrors>({})

  const displayedErrors: PersonalErrors = {
    nik: errors.nik ?? externalErrors?.nik,
    fullName: errors.fullName ?? externalErrors?.fullName,
    birthPlace: errors.birthPlace ?? externalErrors?.birthPlace,
    birthDate: errors.birthDate ?? externalErrors?.birthDate,
    gender: errors.gender ?? externalErrors?.gender
  }

  const clearError = (field: keyof PersonalErrors) => {
    setErrors(prev => {
      if (!prev[field]) return prev
      const next = { ...prev }
      delete next[field]
      return next
    })
    clearExternalError?.(field)
  }

  const handleNikChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const nik = event.target.value.replace(/\D/g, '').slice(0, 16)
    onChange({ nik })
    clearError('nik')
  }

  const validateForm = () => {
    const newErrors: PersonalErrors = {}

    if (!/^\d{16}$/.test(value.nik)) {
      newErrors.nik = 'NIK harus terdiri dari 16 digit angka.'
    }

    if (!value.fullName.trim()) {
      newErrors.fullName = 'Nama lengkap wajib diisi.'
    }

    if (!value.birthPlace.trim()) {
      newErrors.birthPlace = 'Tempat lahir wajib diisi.'
    }

    if (!value.birthDate) {
      newErrors.birthDate = 'Tanggal lahir wajib dipilih.'
    }

    if (!value.gender) {
      newErrors.gender = 'Jenis kelamin wajib dipilih.'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handlePersonalNext = () => {
    if (!validateForm()) return
    handleNext()
  }

  return (
    <div className={styles.personalInfoWrapper}>
      <div className={styles.personalInfoHeader}>
        <div className={styles.personalInfoHeaderIcon}>
          <i className='tabler-id' />
        </div>

        <div className={styles.personalInfoHeaderContent}>
          <Typography variant='h4' className={styles.personalInfoTitle}>
            Data Pribadi
          </Typography>

          <Typography
            variant='body2'
            color='text.secondary'
            className={styles.personalInfoSubtitle}
          >
            Data identitas peserta
          </Typography>
        </div>
      </div>

      <Typography color='text.secondary' className={styles.personalInfoDescription}>
        Lengkapi data pribadi Anda sesuai identitas resmi. Data ini digunakan untuk
        keperluan administrasi dan verifikasi peserta.
      </Typography>

      <Grid container spacing={5}>
        <Grid size={{ xs: 12 }}>
          <div className={styles.personalInfoIdentityCard}>
            <div className={styles.personalInfoIdentityGlow} />

            <div className={styles.personalInfoIdentityHeader}>
              <div className={styles.personalInfoIdentityIcon}>
                <i className='tabler-shield-lock' />
              </div>

              <div className={styles.personalInfoIdentityInfo}>
                <div className='flex items-center gap-2'>
                  <Typography
                    variant='body1'
                    className={styles.personalInfoIdentityTitle}
                  >
                    Nomor Induk Kependudukan
                  </Typography>

                  <span className={styles.personalInfoPrivateBadge}>
                    <i className='tabler-lock' />
                    Privat
                  </span>
                </div>

                <Typography
                  variant='body2'
                  color='text.secondary'
                  className={styles.personalInfoIdentityDescription}
                >
                  Digunakan untuk verifikasi identitas peserta dan disimpan secara aman.
                </Typography>
              </div>
            </div>

            <div className={styles.personalInfoNikWrapper}>
              <CustomTextField
                fullWidth
                label={
                  <RequiredLabel>NIK</RequiredLabel>
                }
                placeholder='Masukkan 16 digit NIK'
                type={showNik ? 'text' : 'password'}
                value={value.nik}
                error={Boolean(displayedErrors.nik)}
                onChange={handleNikChange}
                className={styles.personalInfoField}
                slotProps={{
                  htmlInput: {
                    inputMode: 'numeric',
                    pattern: '[0-9]*',
                    maxLength: 16
                  },
                  input: {
                    endAdornment: (
                      <InputAdornment position='end'>
                        <IconButton
                          edge='end'
                          className={styles.personalInfoVisibilityButton}
                          onClick={() => setShowNik(prev => !prev)}
                          onMouseDown={event => event.preventDefault()}
                          aria-label={showNik ? 'Sembunyikan NIK' : 'Tampilkan NIK'}
                        >
                          <i className={showNik ? 'tabler-eye-off' : 'tabler-eye'} />
                        </IconButton>
                      </InputAdornment>
                    )
                  }
                }}
                helperText={
                  displayedErrors.nik ? (
                    displayedErrors.nik
                  ) : (
                    <span className={styles.personalInfoHelper}>
                      <i className='tabler-lock' />
                      <span>
                        NIK bersifat privat dan tidak digunakan sebagai username atau nomor
                        peserta.
                      </span>
                    </span>
                  )
                }
              />

              <div className={styles.personalInfoNikCounter}>
                <span
                  className={
                    value.nik.length === 16
                      ? styles.personalInfoCounterComplete
                      : undefined
                  }
                >
                  {value.nik.length}
                </span>
                <span>/16 digit</span>
              </div>
            </div>
          </div>
        </Grid>

        <Grid size={{ xs: 12 }}>
          <div className={styles.personalInfoFieldGroup}>
            <CustomTextField
              fullWidth
              label={
                <RequiredLabel>Nama Lengkap</RequiredLabel>
              }
              placeholder='Sesuai identitas resmi'
              value={value.fullName}
              error={Boolean(displayedErrors.fullName)}
              onChange={event => {
                onChange({ fullName: event.target.value })
                clearError('fullName')
              }}
              className={styles.personalInfoField}
              helperText={
                displayedErrors.fullName ??
                'Gunakan nama lengkap sesuai dokumen identitas.'
              }
            />
          </div>
        </Grid>

        <Grid size={{ xs: 12, sm: 6 }}>
          <div className={styles.personalInfoFieldGroup}>
            <CustomTextField
              fullWidth
              label={
                <RequiredLabel>Tempat Lahir</RequiredLabel>
              }
              placeholder='Contoh: Banjarbaru'
              value={value.birthPlace}
              error={Boolean(displayedErrors.birthPlace)}
              onChange={event => {
                onChange({ birthPlace: event.target.value })
                clearError('birthPlace')
              }}
              className={styles.personalInfoField}
              helperText={displayedErrors.birthPlace}
            />
          </div>
        </Grid>

        <Grid size={{ xs: 12, sm: 6 }}>
          <div className={styles.personalInfoFieldGroup}>
            <AppReactDatepicker
              selected={value.birthDate}
              placeholderText='DD/MM/YYYY'
              dateFormat='dd/MM/yyyy'
              maxDate={
                new Date(new Date().setFullYear(new Date().getFullYear() - 17))
              }
              showMonthDropdown
              showYearDropdown
              dropdownMode='select'
              onChange={(date: Date | null) => {
                onChange({ birthDate: date })
                clearError('birthDate')
              }}
              customInput={
                <CustomTextField
                  fullWidth
                  error={Boolean(displayedErrors.birthDate)}
                  helperText={displayedErrors.birthDate}
                  label={
                    <>
                      Tanggal Lahir{' '}
                      <span className={styles.personalInfoRequired}>*</span>
                    </>
                  }
                />
              }
            />
          </div>
        </Grid>

        <Grid size={{ xs: 12 }}>
          <div className={styles.personalInfoFieldGroup}>
            <CustomTextField
              select
              fullWidth
              label={
                <RequiredLabel>Jenis Kelamin</RequiredLabel>
              }
              value={value.gender}
              error={Boolean(displayedErrors.gender)}
              onChange={event => {
                onChange({ gender: event.target.value })
                clearError('gender')
              }}
              className={styles.personalInfoField}
              helperText={
                displayedErrors.gender ?? 'Pilih sesuai identitas Anda.'
              }
              slotProps={{
                select: {
                  displayEmpty: true
                }
              }}
            >
              <MenuItem value='' disabled>
                Pilih jenis kelamin
              </MenuItem>

              <MenuItem value='male'>
                <div className='flex items-center gap-2.5'>
                  <i className='tabler-gender-male text-lg' />
                  <span>Laki-laki</span>
                </div>
              </MenuItem>

              <MenuItem value='female'>
                <div className='flex items-center gap-2.5'>
                  <i className='tabler-gender-female text-lg' />
                  <span>Perempuan</span>
                </div>
              </MenuItem>
            </CustomTextField>
          </div>
        </Grid>

        <Grid size={{ xs: 12 }}>
          <div className='flex items-center justify-between'>
            <Button
              variant='tonal'
              color='secondary'
              onClick={handlePrev}
              className={styles.personalInfoBackButton}
              startIcon={
                <DirectionalIcon
                  ltrIconClass='tabler-arrow-left'
                  rtlIconClass='tabler-arrow-right'
                />
              }
            >
              Kembali
            </Button>

            <Button
              variant='contained'
              onClick={handlePersonalNext}
              className={styles.personalInfoNextButton}
              endIcon={
                <DirectionalIcon
                  ltrIconClass='tabler-arrow-right'
                  rtlIconClass='tabler-arrow-left'
                />
              }
            >
              Lanjutkan
            </Button>
          </div>
        </Grid>
      </Grid>
    </div>
  )
}

export default StepPersonalInfo
