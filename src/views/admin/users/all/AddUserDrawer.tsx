'use client'

// React Imports
import { useEffect, useState } from 'react'

// MUI Imports
import Button from '@mui/material/Button'
import Drawer from '@mui/material/Drawer'
import IconButton from '@mui/material/IconButton'
import MenuItem from '@mui/material/MenuItem'
import Typography from '@mui/material/Typography'
import Divider from '@mui/material/Divider'
import InputAdornment from '@mui/material/InputAdornment'
import Tooltip from '@mui/material/Tooltip'
import CircularProgress from '@mui/material/CircularProgress'

// Third-party Imports
import { useForm, Controller } from 'react-hook-form'
import Swal from 'sweetalert2'

// Type Imports
import type { UsersType } from '@/types/apps/userTypes'

// Component Imports
import CustomTextField from '@core/components/mui/TextField'

type UserWithOptionalIds = UsersType & {
  nip?: string | null
  nik?: string | null
}

type Props = {
  open: boolean
  handleClose: () => void
  userData?: UsersType[]
  setData: (data: UsersType[]) => void
  user?: UserWithOptionalIds | null
  onCreateUser?: (
    payload: Record<string, unknown>
  ) => Promise<{ ok: boolean; message: string; user?: UsersType }>
  onUpdateUser?: (
    userId: string | number,
    payload: Record<string, unknown>
  ) => Promise<{ ok: boolean; message: string; user?: UsersType }>
}

type FormValidateType = {
  fullName: string
  username: string
  email: string
  phone: string
  nip: string
  nik: string
  role: string
  status: 'active' | 'pending'
  password: string
}

const defaultValues: FormValidateType = {
  fullName: '',
  username: '',
  email: '',
  phone: '',
  nip: '',
  nik: '',
  role: '',
  status: 'active',
  password: ''
}

const requiredFieldSx = {
  '& .MuiFormLabel-asterisk': {
    color: 'var(--mui-palette-error-main)'
  }
}

const STRICT_PASSWORD_REGEX =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/

const normalizePhone = (value: string) => {
  let digits = String(value ?? '').replace(/\D/g, '')

  if (digits.startsWith('62')) {
    digits = digits.slice(2)
  }

  if (digits.startsWith('0')) {
    digits = digits.slice(1)
  }

  if (digits && !digits.startsWith('8')) {
    return ''
  }

  return digits.slice(0, 12)
}

const formatPhone = (value: string) => {
  const digits = normalizePhone(value)
  if (!digits) return ''

  const groups: string[] = [digits.slice(0, 4)]
  if (digits.length > 4) groups.push(digits.slice(4, 8))
  if (digits.length > 8) groups.push(digits.slice(8, 12))

  return groups.join(' ')
}

const normalizeDigits = (value: string, maxLength: number) =>
  String(value ?? '')
    .replace(/\D/g, '')
    .slice(0, maxLength)

const UPPER_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ'
const LOWER_CHARS = 'abcdefghijkmnopqrstuvwxyz'
const DIGIT_CHARS = '23456789'
const SYMBOL_CHARS = '!@#$%&*?'
const ALL_STRICT_CHARS = `${UPPER_CHARS}${LOWER_CHARS}${DIGIT_CHARS}${SYMBOL_CHARS}`

const pickRandom = (pool: string) =>
  pool[Math.floor(Math.random() * pool.length)]

const generateStrictPassword = (length = 12) => {
  const safeLength = Math.max(length, 8)
  const mandatory = [
    pickRandom(UPPER_CHARS),
    pickRandom(LOWER_CHARS),
    pickRandom(DIGIT_CHARS),
    pickRandom(SYMBOL_CHARS)
  ]

  const rest = Array.from(
    { length: safeLength - mandatory.length },
    () => pickRandom(ALL_STRICT_CHARS)
  )

  const combined = [...mandatory, ...rest]

  for (let i = combined.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[combined[i], combined[j]] = [combined[j], combined[i]]
  }

  return combined.join('')
}

const AddUserDrawer = ({
                         open,
                         handleClose,
                         userData,
                         setData,
                         user = null,
                         onCreateUser,
                         onUpdateUser
                       }: Props) => {
  const isEditMode = Boolean(user)

  const [showPassword, setShowPassword] = useState(false)
  const [passwordCopied, setPasswordCopied] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const {
    control,
    reset: resetForm,
    handleSubmit,
    setValue,
    formState: { errors }
  } = useForm<FormValidateType>({
    defaultValues,
    mode: 'onTouched'
  })

  useEffect(() => {
    if (!open) return

    if (user) {
      resetForm({
        fullName: user.fullName ?? '',
        username: user.username ?? '',
        email: user.email ?? '',
        phone: normalizePhone(user.phone ?? ''),
        nip: normalizeDigits(user.nip ?? '', 18),
        nik: normalizeDigits(user.nik ?? '', 16),
        role: user.role ?? '',
        status: user.status === 'active' ? 'active' : 'pending',
        password: ''
      })
    } else {
      resetForm(defaultValues)
    }

    setShowPassword(false)
    setPasswordCopied(false)
    setIsSubmitting(false)
  }, [open, user, resetForm])

  const handleReset = () => {
    if (isSubmitting) return
    resetForm(defaultValues)
    setShowPassword(false)
    setPasswordCopied(false)
    handleClose()
  }

  const handleGeneratePassword = () => {
    const nextPassword = generateStrictPassword(12)
    setValue('password', nextPassword, {
      shouldDirty: true,
      shouldValidate: true
    })
    setShowPassword(true)
    setPasswordCopied(false)
  }

  const handleCopyPassword = async (password: string) => {
    if (!password) return

    try {
      await navigator.clipboard.writeText(password)
      setPasswordCopied(true)
      setTimeout(() => setPasswordCopied(false), 2000)
    } catch {
      setPasswordCopied(false)
    }
  }

  const onSubmit = async (formData: FormValidateType) => {
    if (isSubmitting) return

    const cleanNip = normalizeDigits(formData.nip, 18) || null
    const cleanNik = normalizeDigits(formData.nik, 16) || null
    const cleanPhone = normalizePhone(formData.phone)
    const cleanFullName = formData.fullName.trim()
    const cleanUsername = formData.username.trim().toLowerCase()
    const cleanEmail = formData.email.trim().toLowerCase()

    setIsSubmitting(true)

    try {
      if (isEditMode && user) {
        const payload = {
          fullName: cleanFullName,
          username: cleanUsername,
          email: cleanEmail,
          phone: cleanPhone,
          nip: cleanNip,
          nik: cleanNik,
          status: formData.status
        }

        if (onUpdateUser) {
          const res = await onUpdateUser(user.id, payload)
          if (!res.ok) {
            await Swal.fire({
              title: 'Gagal memperbarui pengguna',
              text: res.message,
              icon: 'error',
              confirmButtonText: 'OK',
              confirmButtonColor: '#d32f2f'
            })
            return
          }
        } else {
          const updatedUser: UserWithOptionalIds = {
            ...user,
            ...payload
          }
          setData(
            (userData ?? []).map(item =>
              item.id === user.id ? updatedUser : item
            )
          )
        }

        await Swal.fire({
          title: 'Berhasil diperbarui',
          text: `Data pengguna ${cleanFullName} berhasil disimpan.`,
          icon: 'success',
          confirmButtonText: 'OK',
          confirmButtonColor: '#16805A'
        })

        resetForm(defaultValues)
        setShowPassword(false)
        setPasswordCopied(false)
        handleClose()
        return
      }

      const payload = {
        fullName: cleanFullName,
        username: cleanUsername,
        email: cleanEmail,
        phone: cleanPhone,
        nip: cleanNip,
        nik: cleanNik,
        role: formData.role,
        status: formData.status,
        password: formData.password
      }

      if (onCreateUser) {
        const res = await onCreateUser(payload)
        if (!res.ok) {
          await Swal.fire({
            title: 'Gagal menambah pengguna',
            text: res.message,
            icon: 'error',
            confirmButtonText: 'OK',
            confirmButtonColor: '#d32f2f'
          })
          return
        }
      } else {
        const nextId =
          (userData?.length ?? 0) > 0
            ? Math.max(
            ...(userData ?? []).map(item =>
              typeof item.id === 'number' ? item.id : 0
            )
          ) + 1
            : 1

        const newUser: UserWithOptionalIds = {
          id: nextId,
          avatar: `/images/avatars/${Math.floor(Math.random() * 8) + 1}.png`,
          fullName: cleanFullName,
          username: cleanUsername,
          email: cleanEmail,
          phone: cleanPhone,
          nip: cleanNip,
          nik: cleanNik,
          role: formData.role,
          status: formData.status,
          emailVerifiedAt: null,
          createdAt: new Date().toISOString()
        }

        setData([...(userData ?? []), newUser])
      }

      await Swal.fire({
        title: 'Pengguna ditambahkan',
        text: `Akun ${cleanFullName} berhasil dibuat.`,
        icon: 'success',
        confirmButtonText: 'OK',
        confirmButtonColor: '#16805A'
      })

      resetForm(defaultValues)
      setShowPassword(false)
      setPasswordCopied(false)
      handleClose()
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Drawer
      open={open}
      anchor='right'
      variant='temporary'
      onClose={handleReset}
      ModalProps={{
        keepMounted: true
      }}
      sx={{
        '& .MuiDrawer-paper': {
          width: {
            xs: 320,
            sm: 420
          }
        }
      }}
    >
      <div className='flex items-center justify-between plb-5 pli-6'>
        <div className='flex flex-col'>
          <Typography variant='h5'>
            {isEditMode ? 'Edit Pengguna' : 'Tambah Pengguna'}
          </Typography>

          <Typography variant='body2' color='text.secondary'>
            {isEditMode
              ? 'Perbarui informasi akun pengguna (role & password dikelola terpisah)'
              : 'Buat akun pengguna baru'}
          </Typography>
        </div>

        <IconButton size='small' onClick={handleReset} disabled={isSubmitting}>
          <i className='tabler-x text-2xl text-textPrimary' />
        </IconButton>
      </div>

      <Divider />

      <div className='overflow-y-auto flex-1'>
        <form
          onSubmit={handleSubmit(onSubmit)}
          className='flex flex-col gap-5 p-6'
          noValidate
        >
          {/* NAMA LENGKAP */}
          <Controller
            name='fullName'
            control={control}
            rules={{
              required: 'Nama lengkap wajib diisi.',
              minLength: {
                value: 3,
                message: 'Nama lengkap minimal 3 karakter.'
              }
            }}
            render={({ field }) => (
              <CustomTextField
                {...field}
                fullWidth
                required
                disabled={isSubmitting}
                label='Nama Lengkap'
                placeholder='Contoh: Ahmad Fauzan'
                error={Boolean(errors.fullName)}
                helperText={errors.fullName?.message}
                sx={requiredFieldSx}
              />
            )}
          />

          {/* USERNAME */}
          <Controller
            name='username'
            control={control}
            rules={{
              required: 'Username wajib diisi.',
              minLength: {
                value: 4,
                message: 'Username minimal 4 karakter.'
              },
              pattern: {
                value: /^[a-zA-Z0-9._-]+$/,
                message:
                  'Username hanya boleh berisi huruf, angka, titik, underscore, dan tanda hubung.'
              }
            }}
            render={({ field }) => (
              <CustomTextField
                {...field}
                fullWidth
                required
                disabled={isSubmitting}
                label='Username'
                placeholder='contoh.username'
                error={Boolean(errors.username)}
                helperText={errors.username?.message}
                sx={requiredFieldSx}
              />
            )}
          />

          {/* EMAIL */}
          <Controller
            name='email'
            control={control}
            rules={{
              required: 'Email wajib diisi.',
              pattern: {
                value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                message: 'Format email tidak valid.'
              }
            }}
            render={({ field }) => (
              <CustomTextField
                {...field}
                fullWidth
                required
                disabled={isSubmitting}
                type='email'
                label='Email'
                placeholder='nama@email.com'
                error={Boolean(errors.email)}
                helperText={errors.email?.message}
                sx={requiredFieldSx}
              />
            )}
          />

          {/* NOMOR HP */}
          <Controller
            name='phone'
            control={control}
            rules={{
              required: 'Nomor HP wajib diisi.',
              validate: value => {
                const phone = normalizePhone(value)
                if (!phone) return 'Nomor HP wajib diisi.'
                if (!/^8\d{9,11}$/.test(phone)) {
                  return 'Nomor HP harus diawali 8 dan terdiri dari 10–12 digit.'
                }
                return true
              }
            }}
            render={({ field }) => (
              <CustomTextField
                fullWidth
                required
                disabled={isSubmitting}
                label='Nomor HP'
                placeholder='8513 6373 842'
                value={formatPhone(field.value)}
                onChange={event => {
                  field.onChange(normalizePhone(event.target.value))
                }}
                error={Boolean(errors.phone)}
                helperText={
                  errors.phone?.message ??
                  'Masukkan nomor HP tanpa 0. Contoh: 8513 6373 842'
                }
                sx={requiredFieldSx}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position='start'>
                      <span className='text-textSecondary font-medium'>+62</span>
                    </InputAdornment>
                  )
                }}
              />
            )}
          />

          {/* NIP (OPSIONAL) */}
          <Controller
            name='nip'
            control={control}
            rules={{
              validate: value => {
                if (!value) return true
                if (!/^\d{8,18}$/.test(value)) {
                  return 'NIP harus berupa angka 8–18 digit.'
                }
                return true
              }
            }}
            render={({ field }) => (
              <CustomTextField
                fullWidth
                disabled={isSubmitting}
                label='NIP (Opsional)'
                placeholder='Masukkan NIP jika ada'
                value={field.value}
                onChange={event => {
                  field.onChange(normalizeDigits(event.target.value, 18))
                }}
                error={Boolean(errors.nip)}
                helperText={errors.nip?.message ?? 'Opsional, maksimal 18 digit angka'}
              />
            )}
          />

          {/* NIK (OPSIONAL) */}
          <Controller
            name='nik'
            control={control}
            rules={{
              validate: value => {
                if (!value) return true
                if (!/^\d{16}$/.test(value)) {
                  return 'NIK harus tepat 16 digit angka.'
                }
                return true
              }
            }}
            render={({ field }) => (
              <CustomTextField
                fullWidth
                disabled={isSubmitting}
                label='NIK (Opsional)'
                placeholder='16 digit NIK'
                value={field.value}
                onChange={event => {
                  field.onChange(normalizeDigits(event.target.value, 16))
                }}
                error={Boolean(errors.nik)}
                helperText={errors.nik?.message ?? 'Opsional, 16 digit angka'}
              />
            )}
          />

          {/* ROLE (HANYA SAAT TAMBAH) */}
          {!isEditMode && (
            <Controller
              name='role'
              control={control}
              rules={{
                required: 'Role wajib dipilih.'
              }}
              render={({ field }) => (
                <CustomTextField
                  select
                  fullWidth
                  required
                  disabled={isSubmitting}
                  id='select-role'
                  label='Role'
                  {...field}
                  error={Boolean(errors.role)}
                  helperText={errors.role?.message}
                  sx={requiredFieldSx}
                >
                  <MenuItem value=''>Pilih Role</MenuItem>
                  <MenuItem value='admin'>Administrator</MenuItem>
                  <MenuItem value='pegawai'>Pegawai</MenuItem>
                  <MenuItem value='pelatih'>Pelatih</MenuItem>
                  <MenuItem value='peserta'>Peserta</MenuItem>
                  <MenuItem value='mitra'>Mitra</MenuItem>
                </CustomTextField>
              )}
            />
          )}

          {/* STATUS AKUN */}
          <Controller
            name='status'
            control={control}
            rules={{
              required: 'Status akun wajib dipilih.'
            }}
            render={({ field }) => (
              <CustomTextField
                select
                fullWidth
                required
                disabled={isSubmitting}
                id='select-status'
                label='Status Akun'
                {...field}
                error={Boolean(errors.status)}
                helperText={errors.status?.message}
                sx={requiredFieldSx}
              >
                <MenuItem value='active'>Aktif</MenuItem>
                <MenuItem value='pending'>Menunggu</MenuItem>
              </CustomTextField>
            )}
          />

          {/* PASSWORD STRICT (HANYA SAAT TAMBAH) */}
          {!isEditMode && (
            <Controller
              name='password'
              control={control}
              rules={{
                required: 'Password wajib diisi.',
                validate: value =>
                  STRICT_PASSWORD_REGEX.test(value) ||
                  'Minimal 8 karakter dengan huruf besar, huruf kecil, angka, dan simbol.'
              }}
              render={({ field }) => (
                <div className='flex flex-col gap-2'>
                  <CustomTextField
                    {...field}
                    fullWidth
                    required
                    disabled={isSubmitting}
                    type={showPassword ? 'text' : 'password'}
                    label='Password'
                    placeholder='Contoh: Admin#2026!'
                    error={Boolean(errors.password)}
                    helperText={
                      errors.password?.message ??
                      'Minimal 8 karakter, huruf besar, huruf kecil, angka, & simbol.'
                    }
                    sx={requiredFieldSx}
                    InputProps={{
                      endAdornment: (
                        <InputAdornment position='end'>
                          {field.value && (
                            <Tooltip title={passwordCopied ? 'Tersalin!' : 'Salin password'}>
                              <IconButton
                                size='small'
                                edge='end'
                                type='button'
                                disabled={isSubmitting}
                                onClick={() => handleCopyPassword(field.value)}
                              >
                                <i
                                  className={
                                    passwordCopied
                                      ? 'tabler-check text-success'
                                      : 'tabler-copy'
                                  }
                                />
                              </IconButton>
                            </Tooltip>
                          )}

                          <Tooltip
                            title={
                              showPassword
                                ? 'Sembunyikan password'
                                : 'Tampilkan password'
                            }
                          >
                            <IconButton
                              size='small'
                              edge='end'
                              type='button'
                              disabled={isSubmitting}
                              onClick={() => setShowPassword(previous => !previous)}
                            >
                              <i
                                className={
                                  showPassword ? 'tabler-eye-off' : 'tabler-eye'
                                }
                              />
                            </IconButton>
                          </Tooltip>
                        </InputAdornment>
                      )
                    }}
                  />

                  <div className='flex flex-wrap items-center gap-2'>
                    <Button
                      type='button'
                      size='small'
                      variant='tonal'
                      color='primary'
                      disabled={isSubmitting}
                      startIcon={<i className='tabler-wand' />}
                      onClick={handleGeneratePassword}
                    >
                      Generate Password
                    </Button>

                    {field.value && (
                      <Button
                        type='button'
                        size='small'
                        variant='tonal'
                        color={passwordCopied ? 'success' : 'secondary'}
                        disabled={isSubmitting}
                        startIcon={
                          <i
                            className={
                              passwordCopied ? 'tabler-check' : 'tabler-copy'
                            }
                          />
                        }
                        onClick={() => handleCopyPassword(field.value)}
                      >
                        {passwordCopied ? 'Tersalin' : 'Copy'}
                      </Button>
                    )}
                  </div>
                </div>
              )}
            />
          )}

          {/* ACTION BUTTONS */}
          <div className='flex items-center gap-4 pt-2'>
            <Button
              variant='contained'
              type='submit'
              disabled={isSubmitting}
              startIcon={
                isSubmitting ? (
                  <CircularProgress size={16} color='inherit' />
                ) : (
                  <i
                    className={
                      isEditMode ? 'tabler-device-floppy' : 'tabler-user-plus'
                    }
                  />
                )
              }
            >
              {isSubmitting
                ? 'Menyimpan...'
                : isEditMode
                  ? 'Simpan Perubahan'
                  : 'Tambah Pengguna'}
            </Button>

            <Button
              variant='tonal'
              color='error'
              type='button'
              disabled={isSubmitting}
              onClick={handleReset}
            >
              Batal
            </Button>
          </div>
        </form>
      </div>
    </Drawer>
  )
}

export default AddUserDrawer
