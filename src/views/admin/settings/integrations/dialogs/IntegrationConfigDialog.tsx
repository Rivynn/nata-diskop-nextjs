'use client'

import type { ReactNode } from 'react'

import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import Divider from '@mui/material/Divider'
import Checkbox from '@mui/material/Checkbox'
import FormControlLabel from '@mui/material/FormControlLabel'
import CircularProgress from '@mui/material/CircularProgress'

import WhatsAppConfig from './WhatsAppConfig'
import TelegramConfig from './TelegramConfig'
import DiscordConfig from './DiscordConfig'
import EmailConfig from './EmailConfig'
import BrowserConfig from './BrowserConfig'
import WebhookConfig from './WebhookConfig'
import type {
  AdminIntegrationItem,
  SystemConfigErrors,
  SystemConfigFormMap,
  TelegramBotProfileState
} from '@/hooks/admin/useSystemIntegrations'

type TelegramDialogMode = 'connect' | 'config'

type Props = {
  integration: AdminIntegrationItem | null
  open: boolean
  telegramMode?: TelegramDialogMode
  botProfile?: TelegramBotProfileState
  isLoadingBotProfile?: boolean
  forms: SystemConfigFormMap
  errors: SystemConfigErrors
  formError: string
  isConfirmed: boolean
  isSaving: boolean
  onFieldChange: <K extends keyof SystemConfigFormMap, F extends keyof SystemConfigFormMap[K]>(
    provider: K,
    field: F,
    value: SystemConfigFormMap[K][F]
  ) => void
  onConfirmChange: (checked: boolean) => void
  onClose: () => void
  onSave: () => void
}

const IntegrationConfigDialog = ({
                                   integration,
                                   open,
                                   telegramMode = 'config',
                                   botProfile = null,
                                   isLoadingBotProfile = false,
                                   forms,
                                   errors,
                                   formError,
                                   isConfirmed,
                                   isSaving,
                                   onFieldChange,
                                   onConfirmChange,
                                   onClose,
                                   onSave
                                 }: Props) => {
  if (!integration) return null

  const isTelegramConnect = integration.id === 'telegram' && telegramMode === 'connect'

  const renderConfig = (): ReactNode => {
    switch (integration.id) {
      case 'whatsapp':
        return (
          <WhatsAppConfig
            values={forms.whatsapp}
            errors={errors}
            disabled={isSaving}
            onChange={(field, val) => onFieldChange('whatsapp', field, val)}
          />
        )

      case 'telegram':
        return (
          <TelegramConfig
            mode={telegramMode}
            values={forms.telegram}
            errors={errors}
            botProfile={botProfile}
            isLoadingBotProfile={isLoadingBotProfile}
            disabled={isSaving}
            onChange={(field, val) => onFieldChange('telegram', field, val)}
          />
        )

      case 'discord':
        return (
          <DiscordConfig
            values={forms.discord}
            errors={errors}
            disabled={isSaving}
            onChange={(field, val) => onFieldChange('discord', field, val)}
          />
        )

      case 'email':
        return (
          <EmailConfig
            values={forms.email}
            errors={errors}
            disabled={isSaving}
            onChange={(field, val) => onFieldChange('email', field, val)}
          />
        )

      case 'browser':
        return (
          <BrowserConfig
            values={forms.browser}
            errors={errors}
            disabled={isSaving}
            onChange={(field, val) => onFieldChange('browser', field, val)}
          />
        )

      case 'webhook':
        return (
          <WebhookConfig
            values={forms.webhook}
            errors={errors}
            disabled={isSaving}
            onChange={(field, val) => onFieldChange('webhook', field, val)}
          />
        )

      default:
        return null
    }
  }

  const dialogTitleText =
    integration.id === 'telegram'
      ? isTelegramConnect
        ? 'Hubungkan Telegram'
        : 'Konfigurasi Global Bot Telegram'
      : integration.connected
        ? `Pengaturan ${integration.title}`
        : `Hubungkan ${integration.title}`

  const dialogSubtitleText =
    integration.id === 'telegram'
      ? isTelegramConnect
        ? 'Hubungkan bot Telegram menggunakan token dari @BotFather.'
        : 'Atur konfigurasi bot Telegram global untuk notifikasi sistem.'
      : integration.connected
        ? 'Kelola konfigurasi integrasi layanan sistem.'
        : 'Masukkan informasi untuk menghubungkan layanan sistem.'

  return (
    <Dialog
      open={open}
      onClose={isSaving ? undefined : onClose}
      fullWidth
      maxWidth='sm'
      PaperProps={{
        className: 'overflow-hidden'
      }}
    >
      <DialogTitle className='px-6 pt-6 pb-5'>
        <div className='flex items-center gap-3'>
          <div className='flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-divider bg-backgroundPaper'>
            <img
              src={integration.logo}
              alt={integration.title}
              width={28}
              height={28}
              className='object-contain'
            />
          </div>

          <div className='min-w-0'>
            <Typography variant='h5' className='text-textPrimary font-semibold'>
              {dialogTitleText}
            </Typography>

            <Typography variant='body2' color='text.secondary' className='mt-0.5'>
              {dialogSubtitleText}
            </Typography>
          </div>
        </div>
      </DialogTitle>

      <Divider />

      <DialogContent className='flex flex-col gap-5 px-6 py-6'>
        {renderConfig()}

        <div className='rounded border border-divider p-3.5'>
          <FormControlLabel
            control={
              <Checkbox
                checked={isConfirmed}
                disabled={isSaving}
                onChange={e => onConfirmChange(e.target.checked)}
              />
            }
            label={
              <Typography variant='body2' color='text.primary'>
                {isTelegramConnect
                  ? 'Saya memastikan Bot Token Telegram yang dimasukkan sudah sesuai dan menyetujui koneksi bot ini.'
                  : `Saya telah memeriksa konfigurasi ${integration.title} dan menyetujui perubahan pengaturan sistem ini.`}
              </Typography>
            }
          />

          {(errors.confirmed || formError) && (
            <Typography variant='caption' color='error' className='mt-1 block'>
              {errors.confirmed || formError}
            </Typography>
          )}
        </div>
      </DialogContent>

      <Divider />

      <DialogActions className='gap-2 px-6 py-4'>
        <Button variant='tonal' color='secondary' disabled={isSaving} onClick={onClose}>
          Batal
        </Button>

        <Button
          variant='contained'
          disabled={isSaving}
          startIcon={isSaving ? <CircularProgress size={16} color='inherit' /> : undefined}
          onClick={onSave}
        >
          {isSaving
            ? 'Menyimpan...'
            : isTelegramConnect
              ? 'Hubungkan Bot'
              : 'Simpan Perubahan'}
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export default IntegrationConfigDialog
