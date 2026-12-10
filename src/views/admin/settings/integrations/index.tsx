'use client'

import Card from '@mui/material/Card'
import CardHeader from '@mui/material/CardHeader'
import CardContent from '@mui/material/CardContent'
import Grid from '@mui/material/Grid2'
import Typography from '@mui/material/Typography'
import Switch from '@mui/material/Switch'
import Skeleton from '@mui/material/Skeleton'

import CustomIconButton from '@core/components/mui/IconButton'
import IntegrationConfigDialog from './dialogs/IntegrationConfigDialog'
import { useSystemIntegrations } from '@/hooks/admin/useSystemIntegrations'
import type { AdminIntegrationItem } from '@/hooks/admin/useSystemIntegrations'

const Integrations = () => {
  const {
    messaging,
    notifications,
    forms,
    selectedIntegration,
    errors,
    formError,
    isConfirmed,
    botDialogOpen,
    botProfile,
    isLoadingBotProfile,
    isLoading,
    isSaving,
    openConfigDialog,
    closeConfigDialog,
    openTelegramBotDialog,
    closeTelegramBotDialog,
    handleFieldChange,
    handleConfirmChange,
    saveIntegrationConfig,
    saveTelegramBotConfig,
    toggleIntegration
  } = useSystemIntegrations()

  const activeDialogIntegration: AdminIntegrationItem | null = botDialogOpen
    ? messaging.find(item => item.id === 'telegram') ?? {
    id: 'telegram',
    key: 'TELEGRAM',
    category: 'messaging',
    title: 'Telegram',
    logo: '/images/logos/telegram.png',
    subtitle: 'Bot Notifikasi',
    connected: true,
    enabled: true
  }
    : selectedIntegration

  const isDialogOpen = Boolean(selectedIntegration) || botDialogOpen
  const activeTelegramMode: 'connect' | 'config' = botDialogOpen ? 'config' : 'connect'

  const handleCloseDialog = () => {
    if (botDialogOpen) {
      closeTelegramBotDialog()

      return
    }
    closeConfigDialog()
  }

  const handleSaveDialog = async () => {
    if (botDialogOpen) {
      await saveTelegramBotConfig()

      return
    }
    await saveIntegrationConfig()
  }

  const renderIntegration = (item: AdminIntegrationItem) => {
    const isTelegram = item.id === 'telegram'

    return (
      <div key={item.id} className='flex items-center justify-between gap-4'>
        <div className='flex min-w-0 flex-grow items-center gap-4'>
          <img
            src={item.logo}
            alt={item.title}
            width={32}
            height={32}
            className='shrink-0 object-contain'
          />

          <div className='min-w-0 flex-grow'>
            <Typography className='text-textPrimary font-medium'>{item.title}</Typography>

            <Typography
              variant='body2'
              color={item.connected ? 'text.secondary' : 'text.disabled'}
              className='truncate'
            >
              {item.connected ? item.subtitle : 'Belum terhubung'}
            </Typography>
          </div>
        </div>

        <div className='flex shrink-0 items-center gap-2'>
          <Switch
            checked={item.connected && item.enabled}
            disabled={!item.connected}
            onChange={() => toggleIntegration(item.id)}
          />

          {isTelegram ? (
            <>
              {/* Tombol 1: Pairing / Hubungkan Token Telegram */}
              <CustomIconButton
                variant='tonal'
                color={item.connected ? 'success' : 'secondary'}
                onClick={() => openConfigDialog(item)}
                aria-label='Pairing Token Telegram'
              >
                <i className={item.connected ? 'tabler-plug-connected' : 'tabler-link'} />
              </CustomIconButton>

              {/* Tombol 2: Konfigurasi Global Bot (di-disable kalau belum terhubung) */}
              <CustomIconButton
                variant='tonal'
                color='primary'
                disabled={!item.connected}
                onClick={() => openTelegramBotDialog(item)}
                aria-label='Konfigurasi Global Bot Telegram'
              >
                <i className='tabler-settings' />
              </CustomIconButton>
            </>
          ) : (
            <CustomIconButton
              variant='tonal'
              color='secondary'
              onClick={() => openConfigDialog(item)}
              aria-label={item.connected ? `Pengaturan ${item.title}` : `Hubungkan ${item.title}`}
            >
              <i className={item.connected ? 'tabler-settings' : 'tabler-link'} />
            </CustomIconButton>
          )}
        </div>
      </div>
    )
  }

  const renderSkeletonList = () => (
    <div className='flex flex-col gap-4'>
      {Array.from({ length: 3 }).map((_, idx) => (
        <div key={idx} className='flex items-center justify-between gap-4'>
          <div className='flex flex-grow items-center gap-4'>
            <Skeleton variant='rounded' width={32} height={32} />
            <div className='flex flex-col gap-1'>
              <Skeleton variant='text' width={110} />
              <Skeleton variant='text' width={160} />
            </div>
          </div>
          <Skeleton variant='rounded' width={76} height={32} />
        </div>
      ))}
    </div>
  )

  return (
    <>
      <Card>
        <Grid container>
          <Grid size={{ xs: 12, md: 6 }}>
            <CardHeader
              title='Pesan & Bot'
              subheader='Kelola layanan pesan untuk mengirim notifikasi otomatis.'
            />

            <CardContent className='flex flex-col gap-4'>
              {isLoading ? renderSkeletonList() : messaging.map(renderIntegration)}
            </CardContent>
          </Grid>

          <Grid size={{ xs: 12, md: 6 }}>
            <CardHeader
              title='Layanan Notifikasi'
              subheader='Kelola layanan yang digunakan untuk mengirim pemberitahuan.'
            />

            <CardContent className='flex flex-col gap-4'>
              {isLoading ? renderSkeletonList() : notifications.map(renderIntegration)}
            </CardContent>
          </Grid>
        </Grid>
      </Card>

      <IntegrationConfigDialog
        integration={activeDialogIntegration}
        open={isDialogOpen}
        telegramMode={activeTelegramMode}
        botProfile={botProfile}
        isLoadingBotProfile={isLoadingBotProfile}
        forms={forms}
        errors={errors}
        formError={formError}
        isConfirmed={isConfirmed}
        isSaving={isSaving}
        onFieldChange={handleFieldChange}
        onConfirmChange={handleConfirmChange}
        onClose={handleCloseDialog}
        onSave={handleSaveDialog}
      />
    </>
  )
}

export default Integrations
