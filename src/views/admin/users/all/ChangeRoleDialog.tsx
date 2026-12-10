'use client'

import type { CSSProperties } from 'react'

import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import IconButton from '@mui/material/IconButton'
import Divider from '@mui/material/Divider'
import Alert from '@mui/material/Alert'
import CircularProgress from '@mui/material/CircularProgress'

import type { UsersType } from '@/types/apps/userTypes'

import styles from './ChangeRoleDialog.module.css'

type Props = {
  open: boolean
  user: UsersType | null
  selectedRole: string
  currentUserId?: string | number | null
  allowedRoles?: string[]
  isSubmitting?: boolean
  onRoleChange: (role: string) => void
  onClose: () => void
  onSubmit: () => void
}

type RoleOption = {
  value: string
  label: string
  description: string
  icon: string
  accent: string
}

const ROLE_OPTIONS: RoleOption[] = [
  {
    value: 'admin',
    label: 'Administrator',
    description: 'Mengelola sistem, pengguna, dan seluruh fitur DISKOP.',
    icon: 'tabler-shield-check',
    accent: 'var(--mui-palette-error-main)'
  },
  {
    value: 'pegawai',
    label: 'Pegawai',
    description: 'Mengelola operasional dan program pelatihan.',
    icon: 'tabler-briefcase-2',
    accent: 'var(--mui-palette-info-main)'
  },
  {
    value: 'pelatih',
    label: 'Pelatih',
    description: 'Mengelola kelas, materi, dan peserta pelatihan.',
    icon: 'tabler-chalkboard',
    accent: 'var(--mui-palette-success-main)'
  },
  {
    value: 'peserta',
    label: 'Peserta',
    description: 'Mengikuti pelatihan dan mengakses pembelajaran.',
    icon: 'tabler-user',
    accent: 'var(--mui-palette-primary-main)'
  },
  {
    value: 'mitra',
    label: 'Mitra',
    description: 'Mengelola kerja sama dan kebutuhan tenaga kerja.',
    icon: 'tabler-building-community',
    accent: 'var(--mui-palette-warning-main)'
  }
]

const VALID_ROLE_SET = new Set(ROLE_OPTIONS.map(item => item.value))

const ChangeRoleDialog = ({
                            open,
                            user,
                            selectedRole,
                            currentUserId,
                            allowedRoles,
                            isSubmitting = false,
                            onRoleChange,
                            onClose,
                            onSubmit
                          }: Props) => {
  const allowedSet =
    allowedRoles && allowedRoles.length > 0
      ? new Set(allowedRoles.map(r => r.trim().toLowerCase()))
      : null

  const availableRoles = ROLE_OPTIONS.filter(
    role => VALID_ROLE_SET.has(role.value) && (!allowedSet || allowedSet.has(role.value))
  )

  const isSelf = Boolean(
    user &&
    currentUserId !== undefined &&
    currentUserId !== null &&
    String(currentUserId).trim() !== '' &&
    String(user.id) === String(currentUserId)
  )

  const currentRole = ROLE_OPTIONS.find(role => role.value === user?.role)
  const selectedRoleData = availableRoles.find(role => role.value === selectedRole)

  const hasChanged = Boolean(
    user &&
    !isSelf &&
    selectedRole &&
    VALID_ROLE_SET.has(selectedRole) &&
    availableRoles.some(r => r.value === selectedRole) &&
    selectedRole !== user.role
  )

  const handleSelectRole = (value: string) => {
    if (isSubmitting || isSelf) return
    if (!VALID_ROLE_SET.has(value)) return
    if (!availableRoles.some(r => r.value === value)) return
    onRoleChange(value)
  }

  const handleClose = (_event: unknown, reason?: 'backdropClick' | 'escapeKeyDown') => {
    if (isSubmitting && (reason === 'backdropClick' || reason === 'escapeKeyDown')) return
    onClose()
  }

  const handleConfirm = () => {
    if (!hasChanged || isSubmitting || isSelf) return
    onSubmit()
  }

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      fullWidth
      maxWidth='sm'
      scroll='paper'
      className={styles.changeRoleDialog}
      PaperProps={{
        className: styles.changeRolePaper
      }}
    >
      <div className={styles.changeRoleAccent} />

      <DialogTitle className={styles.changeRoleHeader}>
        <div className={styles.changeRoleHeaderContent}>
          <div className={styles.changeRoleHeaderLeft}>
            <div className={styles.changeRoleHeaderIcon}>
              <i className='tabler-user-cog' />
            </div>

            <div className={styles.changeRoleHeaderText}>
              <div className={styles.changeRoleEyebrow}>AKSES & KEAMANAN</div>
              <Typography variant='h5' className={styles.changeRoleTitle}>
                Ubah Peran Pengguna
              </Typography>
              <Typography
                variant='body2'
                color='text.secondary'
                className={styles.changeRoleSubtitle}
              >
                Atur peran dan hak akses pengguna dalam sistem DISKOP.
              </Typography>
            </div>
          </div>

          <IconButton
            onClick={onClose}
            disabled={isSubmitting}
            className={styles.changeRoleCloseButton}
            aria-label='Tutup'
          >
            <i className='tabler-x' />
          </IconButton>
        </div>
      </DialogTitle>

      <Divider />

      <DialogContent className={styles.changeRoleContent}>
        {user && (
          <div className={styles.changeRoleContentInner}>
            {isSelf && (
              <Alert severity='warning' variant='outlined'>
                Anda tidak diizinkan mengubah peran akun Anda sendiri.
              </Alert>
            )}

            <div className={styles.changeRoleUserCard}>
              <div className={styles.changeRoleUserGlow} />

              <div className={styles.changeRoleUserAvatar}>
                {user.avatar ? (
                  <img src={user.avatar} alt={user.fullName} />
                ) : (
                  <i className='tabler-user' />
                )}
                <span className={styles.changeRoleUserOnline} />
              </div>

              <div className={styles.changeRoleUserInfo}>
                <Typography variant='subtitle1' className={styles.changeRoleUserName}>
                  {user.fullName}
                </Typography>
                <Typography
                  variant='body2'
                  color='text.secondary'
                  className={styles.changeRoleUsername}
                >
                  @{user.username}
                </Typography>
              </div>

              <div className={styles.changeRoleCurrentRole}>
                <span>PERAN SAAT INI</span>
                <div
                  className={styles.changeRoleCurrentRoleValue}
                  style={
                    {
                      '--role-accent':
                        currentRole?.accent ?? 'var(--mui-palette-primary-main)'
                    } as CSSProperties
                  }
                >
                  <i className={currentRole?.icon ?? 'tabler-user'} />
                  <strong>{currentRole?.label ?? user.role}</strong>
                </div>
              </div>
            </div>

            <div className={styles.changeRoleSectionHeader}>
              <div>
                <Typography variant='h6' className={styles.changeRoleSectionTitle}>
                  Pilih Peran Baru
                </Typography>
                <Typography
                  variant='body2'
                  color='text.secondary'
                  className={styles.changeRoleSectionSubtitle}
                >
                  Pilih peran berdasarkan tanggung jawab pengguna di DISKOP.
                </Typography>
              </div>

              <div className={styles.changeRoleCount}>
                <span>{availableRoles.length}</span>
                <span>PERAN</span>
              </div>
            </div>

            <div className={styles.changeRoleGrid}>
              {availableRoles.map(role => {
                const isSelected = selectedRole === role.value
                const disabledOption = isSubmitting || isSelf

                return (
                  <button
                    key={role.value}
                    type='button'
                    disabled={disabledOption}
                    className={`${styles.changeRoleOption} ${
                      isSelected ? styles.changeRoleOptionSelected : ''
                    }`}
                    style={{ '--role-accent': role.accent } as CSSProperties}
                    onClick={() => handleSelectRole(role.value)}
                  >
                    <span className={styles.changeRoleOptionAccent} />
                    <span className={styles.changeRoleOptionIcon}>
                      <i className={role.icon} />
                    </span>
                    <span className={styles.changeRoleOptionContent}>
                      <span className={styles.changeRoleOptionTitle}>
                        {role.label}
                        {user.role === role.value ? ' (Saat Ini)' : ''}
                      </span>
                      <span className={styles.changeRoleOptionDescription}>
                        {role.description}
                      </span>
                    </span>
                    <span className={styles.changeRoleRadio}>
                      {isSelected && <i className='tabler-check' />}
                    </span>
                  </button>
                )
              })}
            </div>

            {hasChanged && selectedRoleData && (
              <div className={styles.changeRolePreview}>
                <div className={styles.changeRolePreviewIcon}>
                  <i className='tabler-arrows-exchange' />
                </div>

                <div className={styles.changeRolePreviewContent}>
                  <span className={styles.changeRolePreviewLabel}>PERUBAHAN PERAN</span>
                  <div className={styles.changeRolePreviewRoles}>
                    <span>{currentRole?.label ?? user.role}</span>
                    <i className='tabler-arrow-right' />
                    <strong>{selectedRoleData.label}</strong>
                  </div>
                </div>

                <span className={styles.changeRolePreviewCheck}>
                  <i className='tabler-circle-check' />
                </span>
              </div>
            )}

            <div className={styles.changeRoleInfo}>
              <div className={styles.changeRoleInfoIcon}>
                <i className='tabler-info-circle' />
              </div>
              <div className={styles.changeRoleInfoContent}>
                <Typography variant='body2' className={styles.changeRoleInfoTitle}>
                  Perubahan hak akses
                </Typography>
                <Typography
                  variant='caption'
                  color='text.secondary'
                  className={styles.changeRoleInfoText}
                >
                  Perubahan peran akan menentukan menu, fitur, dan tindakan yang dapat diakses oleh
                  pengguna tersebut.
                </Typography>
              </div>
            </div>
          </div>
        )}
      </DialogContent>

      <Divider />

      <DialogActions className={styles.changeRoleFooter}>
        <div className={styles.changeRoleFooterHint}>
          <i className='tabler-shield-lock' />
          <span>Akses pengguna dilindungi oleh sistem otorisasi DISKOP.</span>
        </div>

        <div className={styles.changeRoleFooterActions}>
          <Button
            variant='tonal'
            color='secondary'
            onClick={onClose}
            disabled={isSubmitting}
            className={styles.changeRoleCancelButton}
          >
            Batal
          </Button>

          <Button
            variant='contained'
            onClick={handleConfirm}
            disabled={!hasChanged || isSubmitting || isSelf}
            className={styles.changeRoleSubmitButton}
            startIcon={
              isSubmitting ? (
                <CircularProgress size={16} color='inherit' />
              ) : (
                <i className='tabler-device-floppy' />
              )
            }
          >
            {isSubmitting ? 'Menyimpan...' : 'Simpan'}
          </Button>
        </div>
      </DialogActions>
    </Dialog>
  )
}

export default ChangeRoleDialog
