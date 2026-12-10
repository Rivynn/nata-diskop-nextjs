import { useRef, useState } from 'react'

import Avatar from '@mui/material/Avatar'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import CircularProgress from '@mui/material/CircularProgress'
import Typography from '@mui/material/Typography'

import CustomTextField from '@core/components/mui/TextField'
import type {
  SystemConfigErrors,
  SystemConfigFormMap,
  TelegramBotProfileState
} from '@/hooks/admin/useSystemIntegrations'

type TelegramFormWithAvatar = SystemConfigFormMap['telegram'] & {
  avatarUrl?: string
}

type Props = {
  mode?: 'connect' | 'config'
  values: TelegramFormWithAvatar
  errors: SystemConfigErrors & { avatarUrl?: string }
  botProfile?: TelegramBotProfileState & { avatarUrl?: string | null }
  isLoadingBotProfile?: boolean
  disabled?: boolean
  onSyncBotProfile?: () => void
  onChange: <K extends keyof TelegramFormWithAvatar>(
    field: K,
    value: TelegramFormWithAvatar[K]
  ) => void
}

const TELEGRAM_AVATAR_UPLOAD_API = '/api/admin/settings/integrations/telegram/avatar'

const TelegramConfig = ({
                          mode = 'config',
                          values,
                          errors,
                          botProfile,
                          isLoadingBotProfile = false,
                          disabled,
                          onSyncBotProfile,
                          onChange
                        }: Props) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false)
  const [uploadError, setUploadError] = useState('')

  if (mode === 'connect') {
    return (
      <div className='flex flex-col gap-5'>
        <div>
          <Typography className='text-textPrimary font-medium'>Hubungkan Bot Telegram</Typography>
          <Typography variant='body2' color='text.secondary' className='mt-1'>
            Masukkan Token Bot dari @BotFather untuk menghubungkan layanan Telegram.
          </Typography>
        </div>

        <CustomTextField
          fullWidth
          label='Token Bot'
          type='password'
          value={values.botToken}
          disabled={disabled}
          placeholder='123456789:AA...'
          error={Boolean(errors.botToken)}
          helperText={errors.botToken || 'Token akan diperiksa ke Telegram sebelum disimpan.'}
          onChange={e => onChange('botToken', e.target.value)}
        />
      </div>
    )
  }

  const activeAvatar =
    (values.avatarUrl && values.avatarUrl.trim()) ||
    botProfile?.avatarUrl ||
    '/images/logos/telegram.png'

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]

    e.target.value = ''

    if (!file) return

    setIsUploadingAvatar(true)
    setUploadError('')

    try {
      const formData = new FormData()

      formData.append('file', file)

      const response = await fetch(TELEGRAM_AVATAR_UPLOAD_API, {
        method: 'POST',
        body: formData
      })

      const json = (await response.json().catch(() => null)) as {
        success?: boolean
        message?: string
        data?: { url?: string }
      } | null

      if (!response.ok || json?.success === false || !json?.data?.url) {
        throw new Error(json?.message || 'Gagal mengunggah gambar.')
      }

      onChange('avatarUrl', json.data.url)
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Gagal mengunggah gambar.')
    } finally {
      setIsUploadingAvatar(false)
    }
  }

  const isBusy = Boolean(disabled) || isUploadingAvatar

  return (
    <div className='flex flex-col gap-5'>
      <div className='rounded border border-divider p-3.5'>
        <div className='flex items-center justify-between gap-2'>
          <Typography variant='caption' color='text.secondary'>
            Informasi Bot Terhubung
          </Typography>

          {onSyncBotProfile && (
            <Button
              size='small'
              variant='tonal'
              color='secondary'
              disabled={isBusy || isLoadingBotProfile}
              startIcon={
                isLoadingBotProfile ? (
                  <CircularProgress size={14} color='inherit' />
                ) : (
                  <i className='tabler-refresh' />
                )
              }
              onClick={onSyncBotProfile}
            >
              Muat Ulang Info
            </Button>
          )}
        </div>

        <div className='mt-2.5 flex items-center gap-3'>
          <Avatar
            src={activeAvatar}
            alt={botProfile?.firstName || 'Bot Telegram'}
            sx={{ width: 52, height: 52 }}
          />

          <div className='min-w-0 flex-grow'>
            {botProfile ? (
              <>
                <div className='flex flex-wrap items-center gap-2'>
                  <Typography className='text-textPrimary font-medium'>
                    {botProfile.firstName}
                  </Typography>
                  {botProfile.username && (
                    <Chip size='small' label={botProfile.username} color='primary' variant='tonal' />
                  )}
                </div>
                <Typography variant='caption' color='text.secondary'>
                  ID Bot: {botProfile.id}
                </Typography>
              </>
            ) : (
              <Typography variant='body2' color='text.secondary'>
                {isLoadingBotProfile ? 'Sedang memuat informasi bot...' : 'Informasi bot belum dimuat.'}
              </Typography>
            )}

            <div className='mt-2.5 flex flex-wrap items-center gap-2'>
              <input
                ref={fileInputRef}
                type='file'
                accept='image/png,image/jpeg,image/webp,image/gif'
                className='hidden'
                onChange={handleFileChange}
              />

              <Button
                size='small'
                variant='tonal'
                color='primary'
                disabled={isBusy}
                startIcon={
                  isUploadingAvatar ? (
                    <CircularProgress size={14} color='inherit' />
                  ) : (
                    <i className='tabler-upload' />
                  )
                }
                onClick={() => fileInputRef.current?.click()}
              >
                {isUploadingAvatar ? 'Mengunggah...' : 'Upload Foto'}
              </Button>

              {values.avatarUrl && (
                <Button
                  size='small'
                  variant='text'
                  color='secondary'
                  disabled={isBusy}
                  onClick={() => {
                    setUploadError('')
                    onChange('avatarUrl', '')
                  }}
                >
                  Pakai Bawaan
                </Button>
              )}
            </div>

            {(uploadError || errors.avatarUrl) && (
              <Typography variant='caption' color='error' className='mt-1 block'>
                {uploadError || errors.avatarUrl}
              </Typography>
            )}

            <Typography variant='caption' color='text.secondary' className='mt-1 block'>
              Format PNG, JPG, WEBP, atau GIF (maks. 2 MB). Jangan lupa klik Simpan Perubahan di bawah.
            </Typography>
          </div>
        </div>
      </div>

      <CustomTextField
        fullWidth
        label='Nama Bot'
        value={values.displayName}
        disabled={isBusy}
        placeholder='Bot Notifikasi'
        error={Boolean(errors.displayName)}
        helperText={errors.displayName || 'Nama yang tampil saat bot membalas pesan pengguna.'}
        onChange={e => onChange('displayName', e.target.value)}
      />

      <CustomTextField
        fullWidth
        multiline
        rows={2}
        label='Pesan Sambutan'
        value={values.welcomeMessage}
        disabled={isBusy}
        placeholder='Halo! Kirimkan kode tautan dari halaman akun Anda...'
        error={Boolean(errors.welcomeMessage)}
        helperText={errors.welcomeMessage || 'Pesan otomatis saat pengguna mulai mengobrol dengan bot.'}
        onChange={e => onChange('welcomeMessage', e.target.value)}
      />

      <CustomTextField
        fullWidth
        multiline
        rows={2}
        label='Pesan Berhasil Terhubung'
        value={values.linkedSuccessText}
        disabled={isBusy}
        placeholder='Akun Anda sudah berhasil terhubung dengan notifikasi Telegram.'
        error={Boolean(errors.linkedSuccessText)}
        helperText={errors.linkedSuccessText || 'Pesan otomatis setelah kode tautan pengguna cocok.'}
        onChange={e => onChange('linkedSuccessText', e.target.value)}
      />
    </div>
  )
}

export default TelegramConfig
