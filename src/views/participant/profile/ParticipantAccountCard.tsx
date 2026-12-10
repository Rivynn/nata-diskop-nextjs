'use client'

import { useRef } from 'react'

import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import Divider from '@mui/material/Divider'
import Grid from '@mui/material/Grid2'
import InputAdornment from '@mui/material/InputAdornment'
import Typography from '@mui/material/Typography'

import CustomTextField from '@core/components/mui/TextField'
// eslint-disable-next-line import/no-unresolved
import ProfileImageCropDialog from './ProfileImageCropDialog'
import type { UseParticipantProfileFormReturn } from '@/hooks/participant/useParticipantProfileForm'

import styles from './ParticipantAccount.module.css'

type Props = {
  form: UseParticipantProfileFormReturn
}

const ParticipantAccountCard = ({ form }: Props) => {
  const fileInputRef = useRef<HTMLInputElement>(null)

  const {
    values,
    cropOpen,
    selectedImage,
    handleAvatarChange,
    handleCropComplete,
    handleCropClose,
    handleResetAvatar
  } = form

  return (
    <>
      <div className={styles.accountWrapper}>
        <Alert
          severity='info'
          icon={<i className='tabler-lock' />}
          className={styles.accountAlert}
        >
          Informasi akun (Username, Email, dan ID Peserta) bersifat read-only. Kamu tetap dapat
          memperbarui foto profil kapan saja.
        </Alert>

        <Card className={styles.accountCard}>
          {/* ===================================================
              FOTO PROFIL
          ==================================================== */}
          <CardContent className={styles.avatarSection}>
            <div className={styles.avatarPreviewWrapper}>
              <div className={styles.avatarGlow} />

              <img
                src={values.avatarSrc}
                alt='Foto profil peserta'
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
                  label='Peserta'
                  icon={<i className='tabler-user-check text-sm' />}
                  variant='tonal'
                  color='primary'
                />
              </div>

              <Typography
                variant='body2'
                color='text.secondary'
                className={styles.avatarDescription}
              >
                Gunakan foto wajah yang jelas dan sopan. Foto ini akan tampil pada profil peserta
                dan kartu keikutsertaan pelatihan.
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
              DATA AKUN READ-ONLY
          ==================================================== */}
          <CardContent>
            <Grid container spacing={5}>
              <Grid size={{ xs: 12, md: 6 }}>
                <Typography component='label' className={styles.fieldLabel}>
                  Username
                </Typography>
                <CustomTextField
                  fullWidth
                  disabled
                  value={values.username || '-'}
                  slotProps={{
                    input: {
                      readOnly: true,
                      startAdornment: (
                        <InputAdornment position='start'>
                          <i className='tabler-at' />
                        </InputAdornment>
                      ),
                      endAdornment: (
                        <InputAdornment position='end'>
                          <i className='tabler-lock text-textDisabled' />
                        </InputAdornment>
                      )
                    }
                  }}
                />
                <Typography className={styles.helperText}>
                  Username dikunci dan tidak dapat diubah.
                </Typography>
              </Grid>

              <Grid size={{ xs: 12, md: 6 }}>
                <Typography component='label' className={styles.fieldLabel}>
                  Email
                </Typography>
                <CustomTextField
                  fullWidth
                  disabled
                  value={values.email || '-'}
                  slotProps={{
                    input: {
                      readOnly: true,
                      startAdornment: (
                        <InputAdornment position='start'>
                          <i className='tabler-mail' />
                        </InputAdornment>
                      ),
                      endAdornment: (
                        <InputAdornment position='end'>
                          <i className='tabler-lock text-textDisabled' />
                        </InputAdornment>
                      )
                    }
                  }}
                />
                <Typography className={styles.helperText}>
                  Email terdaftar akun peserta bersifat read-only.
                </Typography>
              </Grid>

              <Grid size={{ xs: 12 }}>
                <Typography component='label' className={styles.fieldLabel}>
                  ID Peserta
                </Typography>
                <CustomTextField
                  fullWidth
                  disabled
                  value={values.participantCode || 'Akan otomatis terbit / belum ditetapkan'}
                  slotProps={{
                    input: {
                      readOnly: true,
                      startAdornment: (
                        <InputAdornment position='start'>
                          <i className='tabler-id-badge-2' />
                        </InputAdornment>
                      ),
                      endAdornment: (
                        <InputAdornment position='end'>
                          <i className='tabler-lock text-textDisabled' />
                        </InputAdornment>
                      )
                    }
                  }}
                />
                <Typography className={styles.helperText}>
                  Kode identitas resmi peserta di sistem pelatihan.
                </Typography>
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

export default ParticipantAccountCard
