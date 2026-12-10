'use client'

import Alert from '@mui/material/Alert'
import Card from '@mui/material/Card'
import CardHeader from '@mui/material/CardHeader'
import CardContent from '@mui/material/CardContent'
import Grid from '@mui/material/Grid2'
import Typography from '@mui/material/Typography'
import Switch from '@mui/material/Switch'
import Chip from '@mui/material/Chip'
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import Divider from '@mui/material/Divider'
import CircularProgress from '@mui/material/CircularProgress'

import CustomIconButton from '@core/components/mui/IconButton'
import CustomTextField from '@core/components/mui/TextField'
import { useIntegrations } from '@/hooks/account/useIntegrations'

type AvailabilityAwareItem = {
  systemAvailable?: boolean
}

const UNAVAILABLE_MESSAGE =
  'Layanan ini belum tersedia saat ini. Silakan coba lagi di lain waktu.'

const Integrations = () => {
  const {
    userEmail,
    integrations,
    channels,
    googleAccount,
    googleDialogOpen,
    googleDialogMode,
    googleNotice,
    isGoogleLoading,
    googleError,
    dialogOpen,
    activeItem,
    pairingCode,
    waitingTelegramBot,
    webhookUrl,
    dialogError,
    isConnecting,
    disconnectTarget,
    isDisconnecting,
    setWebhookUrl,
    openConnectDialog,
    closeConnectDialog,
    submitConnect,
    openDisconnectDialog,
    closeDisconnectDialog,
    confirmDisconnect,
    toggleBotEnabled,
    toggleChannelEnabled,
    openGoogleDialog,
    closeGoogleDialog,
    confirmGoogleAction
  } = useIntegrations()

  const gmailChannel = channels.find(item => item.id === 'gmail') as
    | (typeof channels)[number] & AvailabilityAwareItem
    | undefined
  const browserChannel = channels.find(item => item.id === 'browser') as
    | (typeof channels)[number] & AvailabilityAwareItem
    | undefined

  const isGmailAvailable = gmailChannel?.systemAvailable !== false
  const isBrowserAvailable = browserChannel?.systemAvailable !== false

  const activeItemWithAvailability = activeItem as
    | (typeof activeItem & AvailabilityAwareItem)
    | null
  const isActiveItemAvailable = activeItemWithAvailability?.systemAvailable !== false

  const renderBotDialogContent = () => {
    if (!activeItem) return null

    if (!isActiveItemAvailable) {
      return (
        <div className='flex flex-col gap-4'>
          <Alert severity='info' icon={<i className='tabler-info-circle' />}>
            {UNAVAILABLE_MESSAGE}
          </Alert>

          <Typography variant='body2' color='text.secondary'>
            Fitur penghubung untuk <strong>{activeItem.title}</strong> sedang tidak dapat digunakan
            untuk sementara.
          </Typography>
        </div>
      )
    }

    if (activeItem.id === 'telegram') {
      return (
        <div className='flex flex-col gap-5'>
          <div className='flex items-start gap-4 rounded border p-4'>
            <div className='flex shrink-0 items-center justify-center rounded bg-primary/10 p-2'>
              <i className='tabler-brand-telegram text-2xl text-primary' />
            </div>

            <div>
              <Typography className='text-textPrimary font-medium'>Hubungkan Bot Telegram</Typography>
              <Typography variant='body2' color='text.secondary'>
                Kirim kode registrasi ke bot Telegram agar ID akun Anda tersimpan otomatis untuk notifikasi.
              </Typography>
            </div>
          </div>

          {!pairingCode ? (
            <div className='flex flex-col gap-3'>
              <Typography variant='body2' color='text.secondary'>
                Klik tombol di bawah untuk membuat kode registrasi, lalu kirimkan kode tersebut ke bot Telegram resmi
                kami.
              </Typography>

              <div className='flex items-start gap-3 rounded border p-3'>
                <i className='tabler-info-circle mt-0.5 text-textSecondary' />
                <Typography variant='body2' color='text.secondary'>
                  Setelah bot menerima pesan Anda, ID Telegram akan otomatis tersimpan ke database tanpa perlu input
                  manual di web.
                </Typography>
              </div>
            </div>
          ) : (
            <div className='flex flex-col gap-4'>
              <div className='rounded border p-5 text-center'>
                <Typography variant='body2' color='text.secondary'>
                  Kode Registrasi Telegram
                </Typography>
                <Typography variant='h4' className='mt-2 font-semibold tracking-widest'>
                  {pairingCode}
                </Typography>
                <Typography variant='caption' color='text.secondary' className='mt-2 block'>
                  Buka bot Telegram dan kirim pesan: <strong>{pairingCode}</strong>
                </Typography>
              </div>

              {waitingTelegramBot && (
                <div className='flex items-center justify-center gap-2'>
                  <CircularProgress size={16} />
                  <Typography variant='body2' color='text.secondary'>
                    Menunggu pesan registrasi dari bot Telegram...
                  </Typography>
                </div>
              )}
            </div>
          )}

          {dialogError && (
            <Typography variant='body2' color='error'>
              {dialogError}
            </Typography>
          )}
        </div>
      )
    }

    if (activeItem.id === 'whatsapp') {
      return (
        <div className='flex flex-col gap-5'>
          <div className='flex items-start gap-4 rounded border p-4'>
            <div className='flex shrink-0 items-center justify-center rounded bg-success/10 p-2'>
              <i className='tabler-brand-whatsapp text-2xl text-success' />
            </div>

            <div>
              <Typography className='text-textPrimary font-medium'>Hubungkan Bot WhatsApp</Typography>
              <Typography variant='body2' color='text.secondary'>
                Kirim kode penghubung ke bot WhatsApp untuk mengaktifkan notifikasi.
              </Typography>
            </div>
          </div>

          {pairingCode && (
            <div className='rounded border p-5 text-center'>
              <Typography variant='body2' color='text.secondary'>
                Kode Registrasi WhatsApp
              </Typography>
              <Typography variant='h4' className='mt-2 font-semibold tracking-widest'>
                {pairingCode}
              </Typography>
            </div>
          )}
        </div>
      )
    }

    return (
      <div className='flex flex-col gap-5'>
        <div className='flex items-start gap-4 rounded border p-4'>
          <div className='flex shrink-0 items-center justify-center rounded bg-primary/10 p-2'>
            <i className='tabler-brand-discord text-2xl text-primary' />
          </div>

          <div>
            <Typography className='text-textPrimary font-medium'>Hubungkan Discord Webhook</Typography>
            <Typography variant='body2' color='text.secondary'>
              Simpan URL Webhook channel Discord tujuan pengiriman notifikasi.
            </Typography>
          </div>
        </div>

        <CustomTextField
          fullWidth
          label='Discord Webhook URL'
          placeholder='https://discord.com/api/webhooks/...'
          value={webhookUrl}
          error={Boolean(dialogError)}
          helperText={dialogError || 'Masukkan Webhook URL valid dari channel Discord Anda.'}
          onChange={event => setWebhookUrl(event.target.value)}
        />

        <div className='flex items-start gap-3 rounded border p-3'>
          <i className='tabler-shield-check mt-0.5 text-textSecondary' />
          <Typography variant='body2' color='text.secondary'>
            Webhook URL akan disimpan ke database per akun Anda dan digunakan untuk mengirim notifikasi sistem.
          </Typography>
        </div>
      </div>
    )
  }

  return (
    <>
      <Card>
        <Grid container>
          {/* KIRI: CHANNEL NOTIFIKASI */}
          <Grid size={{ xs: 12, md: 6 }}>
            <CardHeader
              title='Connected Accounts'
              subheader='Pilih channel yang ingin digunakan untuk menerima notifikasi.'
            />

            <CardContent className='flex flex-col gap-4'>
              {integrations.map(rawItem => {
                const item = rawItem as typeof rawItem & AvailabilityAwareItem
                const isAvailable = item.systemAvailable !== false

                return (
                  <div key={item.id} className='flex items-center justify-between gap-4'>
                    <div className='flex min-w-0 flex-grow items-center gap-4'>
                      <img
                        height={32}
                        width={32}
                        src={item.logo}
                        alt={item.title}
                        className='shrink-0 object-contain'
                      />

                      <div className='min-w-0 flex-grow'>
                        <div className='flex flex-wrap items-center gap-2'>
                          <Typography className='text-textPrimary font-medium'>{item.title}</Typography>
                          {!isAvailable ? (
                            <Chip size='small' label='Belum tersedia saat ini' color='secondary' variant='tonal' />
                          ) : (
                            item.isConnected && (
                              <Chip size='small' label='Connected' color='success' variant='tonal' />
                            )
                          )}
                        </div>

                        <Typography variant='body2' color='text.secondary' className='truncate'>
                          {!isAvailable
                            ? 'Belum tersedia saat ini'
                            : item.isConnected
                              ? item.accountLabel || 'Terhubung'
                              : item.subtitle}
                        </Typography>
                      </div>
                    </div>

                    <Switch
                      checked={isAvailable && item.isConnected && item.enabled}
                      disabled={!isAvailable || !item.isConnected}
                      onChange={() => toggleBotEnabled(item.id)}
                    />
                  </div>
                )
              })}

              <Divider className='my-1' />

              {/* Gmail Penerima Notif */}
              <div className='flex items-center justify-between gap-4'>
                <div className='flex min-w-0 flex-grow items-center gap-4'>
                  <img
                    height={32}
                    width={32}
                    src='/images/logos/google.png'
                    alt='Gmail'
                    className='shrink-0 object-contain'
                  />

                  <div className='min-w-0 flex-grow'>
                    <div className='flex flex-wrap items-center gap-2'>
                      <Typography className='text-textPrimary font-medium'>Gmail</Typography>
                      {!isGmailAvailable && (
                        <Chip size='small' label='Belum tersedia saat ini' color='secondary' variant='tonal' />
                      )}
                    </div>
                    <Typography variant='body2' color='text.secondary' className='truncate'>
                      {!isGmailAvailable
                        ? 'Belum tersedia saat ini'
                        : userEmail || 'Terima notifikasi melalui email akun'}
                    </Typography>
                  </div>
                </div>

                <Switch
                  checked={isGmailAvailable && (gmailChannel?.enabled ?? true)}
                  disabled={!isGmailAvailable}
                  onChange={() => toggleChannelEnabled('gmail')}
                />
              </div>

              {/* Notifikasi Browser */}
              <div className='flex items-center justify-between gap-4'>
                <div className='flex min-w-0 flex-grow items-center gap-4'>
                  <div className='flex h-8 w-8 shrink-0 items-center justify-center'>
                    <i className='tabler-browser text-2xl text-textSecondary' />
                  </div>

                  <div className='min-w-0 flex-grow'>
                    <div className='flex flex-wrap items-center gap-2'>
                      <Typography className='text-textPrimary font-medium'>Notifikasi Browser</Typography>
                      {!isBrowserAvailable && (
                        <Chip size='small' label='Belum tersedia saat ini' color='secondary' variant='tonal' />
                      )}
                    </div>
                    <Typography variant='body2' color='text.secondary' className='truncate'>
                      {!isBrowserAvailable
                        ? 'Belum tersedia saat ini'
                        : 'Tampilkan notifikasi langsung di browser'}
                    </Typography>
                  </div>
                </div>

                <Switch
                  checked={isBrowserAvailable && (browserChannel?.enabled ?? false)}
                  disabled={!isBrowserAvailable}
                  onChange={() => toggleChannelEnabled('browser')}
                />
              </div>
            </CardContent>
          </Grid>

          {/* KANAN: KONEKSI BOT, WEBHOOK & GOOGLE ID */}
          <Grid size={{ xs: 12, md: 6 }}>
            <CardHeader
              title='Integration Settings'
              subheader='Hubungkan bot, webhook, atau Google ID untuk login.'
            />

            <CardContent className='flex flex-col gap-4'>
              {integrations.map(rawItem => {
                const item = rawItem as typeof rawItem & AvailabilityAwareItem
                const isAvailable = item.systemAvailable !== false

                return (
                  <div key={item.id} className='flex items-center justify-between gap-4'>
                    <div className='flex min-w-0 flex-grow items-center gap-4'>
                      <img
                        height={32}
                        width={32}
                        src={item.logo}
                        alt={item.title}
                        className='shrink-0 object-contain'
                      />

                      <div className='min-w-0 flex-grow'>
                        <Typography className='text-textPrimary font-medium'>{item.title}</Typography>
                        <Typography variant='body2' color='text.secondary' className='truncate'>
                          {!isAvailable
                            ? 'Belum tersedia saat ini'
                            : item.isConnected
                              ? item.accountLabel || 'Connected'
                              : 'Not Connected'}
                        </Typography>
                      </div>
                    </div>

                    {!isAvailable ? (
                      <CustomIconButton
                        variant='tonal'
                        color='secondary'
                        disabled
                        aria-label={`${item.title} belum tersedia saat ini`}
                      >
                        <i className='tabler-lock' />
                      </CustomIconButton>
                    ) : item.isConnected ? (
                      <CustomIconButton
                        variant='tonal'
                        color='error'
                        onClick={() => openDisconnectDialog(item)}
                        aria-label={`Hapus koneksi ${item.title}`}
                      >
                        <i className='tabler-trash' />
                      </CustomIconButton>
                    ) : (
                      <CustomIconButton
                        variant='tonal'
                        color='secondary'
                        onClick={() => openConnectDialog(item)}
                        aria-label={`Hubungkan ${item.title}`}
                      >
                        <i className='tabler-link' />
                      </CustomIconButton>
                    )}
                  </div>
                )
              })}

              {/* Google ID */}
              <div className='flex items-center justify-between gap-4'>
                <div className='flex min-w-0 flex-grow items-center gap-4'>
                  <img
                    height={32}
                    width={32}
                    src='/images/logos/google.png'
                    alt='Google'
                    className='shrink-0 object-contain'
                  />

                  <div className='min-w-0 flex-grow'>
                    <div className='flex flex-wrap items-center gap-2'>
                      <Typography className='text-textPrimary font-medium'>Google</Typography>
                      {googleAccount.isConnected && (
                        <Chip size='small' label='Connected' color='success' variant='tonal' />
                      )}
                    </div>

                    <Typography variant='body2' className='truncate'>
                      {googleAccount.isConnected
                        ? `${googleAccount.email} · Login Google aktif`
                        : googleAccount.email || 'Not Connected'}
                    </Typography>

                    {!googleError && googleNotice && (
                      <Typography variant='caption' color='success.main' className='mt-0.5 block'>
                        {googleNotice}
                      </Typography>
                    )}
                  </div>
                </div>

                {googleAccount.isConnected ? (
                  <CustomIconButton
                    variant='tonal'
                    color='error'
                    disabled={isGoogleLoading}
                    onClick={() => openGoogleDialog('disconnect')}
                    aria-label='Putuskan Google ID'
                  >
                    <i className='tabler-trash' />
                  </CustomIconButton>
                ) : (
                  <CustomIconButton
                    variant='tonal'
                    color='secondary'
                    disabled={isGoogleLoading}
                    onClick={() => openGoogleDialog('connect')}
                    aria-label='Buka pengaturan hubungkan Google ID'
                  >
                    <i className='tabler-link' />
                  </CustomIconButton>
                )}
              </div>
            </CardContent>
          </Grid>
        </Grid>
      </Card>

      {/* DIALOG HUBUNGKAN BOT / DISCORD WEBHOOK */}
      <Dialog open={dialogOpen} onClose={closeConnectDialog} fullWidth maxWidth='sm'>
        <DialogTitle className='px-6 pb-4 pt-5'>
          <div className='flex items-start justify-between gap-4'>
            <div className='flex min-w-0 items-center gap-3'>
              {activeItem && (
                <img
                  src={activeItem.logo}
                  alt={activeItem.title}
                  width={40}
                  height={40}
                  className='shrink-0 object-contain'
                />
              )}

              <div className='min-w-0'>
                <Typography variant='h5' className='text-textPrimary'>
                  {activeItem ? `Hubungkan ${activeItem.title}` : 'Hubungkan Integrasi'}
                </Typography>
                <Typography variant='body2' color='text.secondary' className='mt-1'>
                  {!isActiveItemAvailable
                    ? 'Belum tersedia saat ini'
                    : activeItem?.id === 'discord'
                      ? 'Hubungkan Discord menggunakan Webhook.'
                      : 'Hubungkan bot untuk menerima notifikasi akun Anda.'}
                </Typography>
              </div>
            </div>

            <IconButton
              onClick={closeConnectDialog}
              size='small'
              disabled={isConnecting && !waitingTelegramBot}
              className='shrink-0'
            >
              <i className='tabler-x' />
            </IconButton>
          </div>
        </DialogTitle>

        <DialogContent className='px-6 py-5'>{renderBotDialogContent()}</DialogContent>

        <DialogActions
          className='px-6 py-4'
          sx={{
            borderTop: theme => `1px solid ${theme.palette.divider}`,
            gap: 2
          }}
        >
          <Button
            variant='tonal'
            color='secondary'
            onClick={closeConnectDialog}
            disabled={isConnecting && !waitingTelegramBot}
          >
            {waitingTelegramBot ? 'Tutup' : 'Batal'}
          </Button>

          {isActiveItemAvailable && (
            <Button
              variant='contained'
              onClick={submitConnect}
              disabled={isConnecting}
              startIcon={
                isConnecting ? (
                  <CircularProgress size={16} color='inherit' />
                ) : (
                  <i
                    className={
                      activeItem?.id === 'telegram'
                        ? 'tabler-brand-telegram'
                        : activeItem?.id === 'whatsapp'
                          ? 'tabler-brand-whatsapp'
                          : 'tabler-brand-discord'
                    }
                  />
                )
              }
            >
              {waitingTelegramBot
                ? 'Menunggu Bot...'
                : isConnecting
                  ? 'Menyimpan...'
                  : activeItem?.id === 'telegram'
                    ? 'Buat Kode Registrasi'
                    : activeItem?.id === 'whatsapp'
                      ? 'Buat Kode'
                      : 'Simpan Webhook'}
            </Button>
          )}
        </DialogActions>
      </Dialog>

      {/* DIALOG KONFIRMASI HAPUS KONEKSI BOT / DISCORD WEBHOOK */}
      <Dialog open={Boolean(disconnectTarget)} onClose={closeDisconnectDialog} fullWidth maxWidth='xs'>
        <DialogTitle className='px-6 pb-3 pt-5'>
          <div className='flex items-center justify-between gap-3'>
            <Typography variant='h5' className='text-textPrimary'>
              Hapus Koneksi {disconnectTarget?.title}
            </Typography>
            <IconButton onClick={closeDisconnectDialog} size='small' disabled={isDisconnecting}>
              <i className='tabler-x' />
            </IconButton>
          </div>
        </DialogTitle>

        <DialogContent className='px-6 py-4'>
          <div className='flex flex-col gap-3'>
            <Typography variant='body2' color='text.secondary'>
              Apakah Anda yakin ingin menghapus data koneksi <strong>{disconnectTarget?.title}</strong>?
            </Typography>
            <Typography variant='caption' color='text.secondary'>
              {disconnectTarget?.id === 'discord'
                ? 'Webhook URL yang tersimpan akan dihapus dan notifikasi ke channel Discord akan dihentikan.'
                : 'ID bot dan pengaturan notifikasi untuk channel ini akan dihapus dari akun Anda.'}
            </Typography>
          </div>
        </DialogContent>

        <DialogActions
          className='px-6 py-4'
          sx={{
            borderTop: theme => `1px solid ${theme.palette.divider}`,
            gap: 2
          }}
        >
          <Button variant='tonal' color='secondary' onClick={closeDisconnectDialog} disabled={isDisconnecting}>
            Batal
          </Button>

          <Button
            variant='contained'
            color='error'
            disabled={isDisconnecting}
            onClick={confirmDisconnect}
            startIcon={
              isDisconnecting ? <CircularProgress size={16} color='inherit' /> : <i className='tabler-trash' />
            }
          >
            {isDisconnecting ? 'Menghapus...' : 'Ya, Hapus'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* DIALOG RESMI GOOGLE ID */}
      <Dialog open={googleDialogOpen} onClose={closeGoogleDialog} fullWidth maxWidth='sm'>
        <DialogTitle className='px-6 pb-4 pt-5'>
          <div className='flex items-start justify-between gap-4'>
            <div className='flex min-w-0 items-center gap-3'>
              <img
                src='/images/logos/google.png'
                alt='Google'
                width={40}
                height={40}
                className='shrink-0 object-contain'
              />

              <div className='min-w-0'>
                <Typography variant='h5' className='text-textPrimary'>
                  {googleDialogMode === 'disconnect' ? 'Putuskan Google ID' : 'Hubungkan Google ID'}
                </Typography>
                <Typography variant='body2' color='text.secondary' className='mt-1'>
                  {googleDialogMode === 'disconnect'
                    ? 'Nonaktifkan akses masuk menggunakan akun Google.'
                    : 'Gunakan alamat Gmail terdaftar untuk mengaktifkan login Google.'}
                </Typography>
              </div>
            </div>

            <IconButton onClick={closeGoogleDialog} size='small' disabled={isGoogleLoading} className='shrink-0'>
              <i className='tabler-x' />
            </IconButton>
          </div>
        </DialogTitle>

        <DialogContent className='px-6 py-5'>
          <div className='flex flex-col gap-4'>
            <div className='rounded border p-4'>
              <Typography variant='caption' color='text.secondary'>
                Email Terdaftar di Database
              </Typography>
              <Typography className='text-textPrimary mt-1 font-medium'>
                {googleAccount.email || 'Belum ada email terdaftar'}
              </Typography>
            </div>

            {googleDialogMode === 'connect' ? (
              <div className='flex flex-col gap-3'>
                <div className='flex items-start gap-3 rounded border p-3'>
                  <i className='tabler-info-circle mt-0.5 text-textSecondary' />
                  <Typography variant='body2' color='text.secondary'>
                    Menghubungkan Google ID <strong>wajib menggunakan alamat Gmail yang sama</strong> dengan email akun
                    Anda di database agar dapat digunakan untuk login Google.
                  </Typography>
                </div>

                <div className='flex items-start gap-3 rounded border p-3'>
                  <i className='tabler-alert-triangle mt-0.5 text-warning' />
                  <Typography variant='body2' color='text.secondary'>
                    Jika Anda mengubah alamat email pada profil di kemudian hari, koneksi Google ID akan otomatis
                    terputus demi keamanan akun.
                  </Typography>
                </div>
              </div>
            ) : (
              <div className='flex items-start gap-3 rounded border p-3'>
                <i className='tabler-alert-circle mt-0.5 text-error' />
                <Typography variant='body2' color='text.secondary'>
                  Setelah diputuskan, Anda tidak dapat lagi login menggunakan Google sampai menghubungkannya kembali.
                </Typography>
              </div>
            )}

            {googleError && (
              <Typography variant='body2' color='error'>
                {googleError}
              </Typography>
            )}
          </div>
        </DialogContent>

        <DialogActions
          className='px-6 py-4'
          sx={{
            borderTop: theme => `1px solid ${theme.palette.divider}`,
            gap: 2
          }}
        >
          <Button variant='tonal' color='secondary' onClick={closeGoogleDialog} disabled={isGoogleLoading}>
            Batal
          </Button>

          <Button
            variant='contained'
            color={googleDialogMode === 'disconnect' ? 'error' : 'primary'}
            disabled={isGoogleLoading || (googleDialogMode === 'connect' && !googleAccount.isGmail)}
            onClick={confirmGoogleAction}
            startIcon={
              isGoogleLoading ? (
                <CircularProgress size={16} color='inherit' />
              ) : (
                <i className={googleDialogMode === 'disconnect' ? 'tabler-unlink' : 'tabler-brand-google'} />
              )
            }
          >
            {isGoogleLoading
              ? 'Memproses...'
              : googleDialogMode === 'disconnect'
                ? 'Putuskan Google ID'
                : 'Hubungkan Google ID'}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  )
}

export default Integrations
