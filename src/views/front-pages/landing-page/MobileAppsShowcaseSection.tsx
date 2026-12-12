'use client'

import { useEffect, useState } from 'react'

import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import Divider from '@mui/material/Divider'
import Grid from '@mui/material/Grid2'
import IconButton from '@mui/material/IconButton'
import Typography from '@mui/material/Typography'

import { motion } from 'framer-motion'
import QRCode from 'qrcode'

import CustomAvatar from '@core/components/mui/Avatar'
import type { ThemeColor } from '@core/types'
import { useLandingPageCms } from '@/hooks/useLandingPageCms'
import frontCommonStyles from '@views/front-pages/styles.module.css'
import {
  AmbientGlowBackdrop,
  MotionReveal,
  springSnappy
} from './MotionPrimitives'
import type {
  MobileAppEntryCms,
  MobileAppReleaseStatus
} from './defaultLandingData'

const STATUS_BADGE_MAP: Record<
  MobileAppReleaseStatus,
  { label: string; color: ThemeColor; icon: string }
> = {
  DEMO: { label: 'Versi Demo · Siap Dicoba', color: 'info', icon: 'tabler-sparkles' },
  LIVE: { label: 'Rilis Resmi · Siap Unduh', color: 'success', icon: 'tabler-circle-check' },
  MAINTENANCE: { label: 'Sedang Pemeliharaan', color: 'warning', icon: 'tabler-tool' },
  COMING_SOON: { label: 'Segera Hadir', color: 'primary', icon: 'tabler-lock' },
  DISABLED: { label: 'Nonaktif', color: 'secondary', icon: 'tabler-eye-off' }
}

const PhoneShowcaseBanner = ({
  entry,
  onPreviewImage
}: {
  entry: MobileAppEntryCms
  onPreviewImage: (src: string, title: string) => void
}) => {
  const isParticipant = entry.appId === 'natata'
  const gradientBg = isParticipant
    ? 'linear-gradient(135deg, #0D9488 0%, #16805A 52%, #0EA5E9 100%)'
    : 'linear-gradient(135deg, #4F46E5 0%, #7367F0 55%, #00CFE8 100%)'

  const tiles = isParticipant
    ? [
        { icon: 'tabler-qrcode', label: 'Absen' },
        { icon: 'tabler-book-2', label: 'Kelas' },
        { icon: 'tabler-clipboard-check', label: 'Tugas' },
        { icon: 'tabler-certificate', label: 'Sertif' }
      ]
    : [
        { icon: 'tabler-scan', label: 'Sesi QR' },
        { icon: 'tabler-checks', label: 'Nilai' },
        { icon: 'tabler-speakerphone', label: 'Siaran' },
        { icon: 'tabler-chart-bar', label: 'Rekap' }
      ]

  const hasPreviewImage = Boolean(entry.previewImageUrl?.trim())

  return (
    <Box
      className='relative overflow-hidden rounded-2xl p-5 text-white'
      sx={{ background: gradientBg }}
    >
      <div className='absolute -right-8 -top-8 h-32 w-32 rounded-full bg-white/15 blur-xl pointer-events-none' />
      <div className='absolute -left-8 -bottom-10 h-28 w-28 rounded-full bg-black/15 blur-xl pointer-events-none' />

      <div className='relative z-[1] flex items-center justify-between gap-4'>
        <div className='flex-1 min-w-0'>
          <div className='inline-flex items-center gap-1.5 rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-bold tracking-wide uppercase backdrop-blur-sm'>
            <i className='tabler-device-mobile text-sm' />
            <span>{entry.badge}</span>
          </div>

          <Typography variant='h3' className='mt-2 font-extrabold text-white tracking-tight'>
            {entry.name}
          </Typography>
          <Typography variant='body2' className='text-white/95 font-medium'>
            {entry.subtitle}
          </Typography>
          {entry.acronymMeaning && (
            <Typography variant='caption' className='block mt-1 text-white/80'>
              {entry.acronymMeaning}
            </Typography>
          )}

          <div className='mt-3 flex flex-wrap items-center gap-1.5 text-[11px]'>
            {entry.versionLabel && (
              <span className='rounded-md bg-black/20 px-2.5 py-0.5 font-semibold'>
                {entry.versionLabel}
              </span>
            )}
            {entry.fileSizeLabel && (
              <span className='rounded-md bg-black/20 px-2.5 py-0.5 font-semibold'>
                {entry.fileSizeLabel}
              </span>
            )}
          </div>
        </div>

        {/* Real Product Screenshot Frame or Clean Stylized Phone Frame */}
        <motion.div
          animate={{ y: [0, -5, 0] }}
          transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
          className='shrink-0'
        >
          {hasPreviewImage ? (
            <button
              type='button'
              onClick={() => onPreviewImage(entry.previewImageUrl, entry.name)}
              title={`Lihat tampilan aplikasi ${entry.name}`}
              className='group relative block w-[112px] sm:w-[126px] overflow-hidden rounded-[22px] border-[3px] border-white/60 bg-white shadow-2xl transition-transform hover:scale-[1.03] cursor-pointer p-0'
            >
              <img
                src={entry.previewImageUrl}
                alt={`Tampilan aplikasi ${entry.name}`}
                className='h-[205px] sm:h-[230px] w-full object-cover object-top block'
              />
              <div className='absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/65 via-black/20 to-transparent p-1.5 opacity-0 transition-opacity group-hover:opacity-100 text-center'>
                <span className='text-[10px] font-semibold text-white inline-flex items-center gap-1'>
                  <i className='tabler-zoom-in text-xs' />
                  Perbesar
                </span>
              </div>
            </button>
          ) : (
            <div className='hidden sm:flex w-[122px] flex-col rounded-2xl border-2 border-white/40 bg-slate-950/85 p-2 shadow-2xl backdrop-blur-md'>
              <div className='mx-auto mb-1.5 h-1 w-8 rounded-full bg-white/35' />
              <div className='rounded-lg bg-white/10 p-1.5 mb-1.5'>
                <div className='text-[9.5px] font-bold text-white/95 truncate'>{entry.name}</div>
                <div className='text-[8px] text-white/75 truncate'>{entry.subtitle}</div>
              </div>
              <div className='grid grid-cols-2 gap-1'>
                {tiles.map(tile => (
                  <div
                    key={tile.label}
                    className='flex flex-col items-center justify-center rounded-md bg-white/10 py-1.5 px-1 text-center'
                  >
                    <i className={`${tile.icon} text-xs text-white`} />
                    <span className='mt-0.5 text-[7.5px] font-medium text-white/90 leading-none'>
                      {tile.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </motion.div>
      </div>
    </Box>
  )
}

const MobileAppsShowcaseSection = () => {
  const { data } = useLandingPageCms()
  const mobile = data.mobileApps

  const [qrTarget, setQrTarget] = useState<MobileAppEntryCms | null>(null)
  const [qrDataUrl, setQrDataUrl] = useState<string>('')
  const [installGuideOpen, setInstallGuideOpen] = useState(false)
  const [imagePreview, setImagePreview] = useState<{ src: string; title: string } | null>(null)

  useEffect(() => {
    if (!qrTarget || !qrTarget.apkDownloadUrl.trim()) {
      setQrDataUrl('')
      return
    }
    let active = true
    void QRCode.toDataURL(qrTarget.apkDownloadUrl.trim(), {
      width: 260,
      margin: 2
    })
      .then(url => {
        if (active) setQrDataUrl(url)
      })
      .catch(() => {
        if (active) setQrDataUrl('')
      })
    return () => {
      active = false
    }
  }, [qrTarget])

  const apps = [mobile.natata, mobile.natatih].filter(
    app => app.enabled && app.status !== 'DISABLED'
  )

  if (!data.sections.mobileApps || apps.length === 0) {
    return null
  }

  return (
    <section
      id='mobile-apps'
      className='relative overflow-hidden py-16 md:py-24 bg-backgroundDefault'
    >
      <AmbientGlowBackdrop />

      <div className={classnamesSafe(frontCommonStyles.layoutSpacing, 'relative z-[1]')}>
        {/* Heroic Header Copy + Acronym Explainer */}
        <MotionReveal>
          <div className='mx-auto max-w-3xl text-center mb-10'>
            <Chip
              size='small'
              color='primary'
              variant='tonal'
              icon={<i className='tabler-apps text-base' />}
              label={mobile.badge}
              className='mb-3 font-bold tracking-wide'
            />
            <Typography variant='h3' className='font-extrabold tracking-tight leading-tight'>
              {mobile.headingPrefix}{' '}
              <span
                style={{
                  background: 'linear-gradient(90deg, #16805A 0%, #0EA5E9 52%, #7367F0 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent'
                }}
              >
                {mobile.headingHighlight}
              </span>
            </Typography>
            <Typography variant='body1' color='text.secondary' className='mt-3 text-base leading-relaxed'>
              {mobile.subheading}
            </Typography>

            {/* Simple Nata = Navigation and Training Pills */}
            <div className='mt-5 flex flex-wrap items-center justify-center gap-2.5'>
              <Chip
                variant='tonal'
                color='primary'
                icon={<i className='tabler-compass text-base' />}
                label='Nata = Navigation and Training'
                sx={{ fontWeight: 700 }}
              />
              <Chip
                variant='tonal'
                color='success'
                icon={<i className='tabler-user text-base' />}
                label='NataTa (Ta = Peserta)'
                sx={{ fontWeight: 600 }}
              />
              <Chip
                variant='tonal'
                color='info'
                icon={<i className='tabler-chalkboard text-base' />}
                label='NataTih (Tih = Pelatih)'
                sx={{ fontWeight: 600 }}
              />
            </div>
          </div>
        </MotionReveal>

        {/* Warm & Reassuring In-Development Notice */}
        <MotionReveal delay={0.08}>
          <Box
            className='mb-10 rounded-2xl border p-4 md:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4'
            sx={{
              borderColor: 'primary.main',
              background:
                'linear-gradient(120deg, rgba(22, 128, 90, 0.08) 0%, rgba(115, 103, 240, 0.06) 100%)'
            }}
          >
            <div className='flex items-start gap-3.5'>
              <CustomAvatar variant='rounded' skin='filled' color='primary' size={44}>
                <i className='tabler-shield-check text-xl' />
              </CustomAvatar>
              <div>
                <div className='flex flex-wrap items-center gap-2'>
                  <Typography variant='subtitle1' className='font-bold'>
                    {mobile.distributionTitle}
                  </Typography>
                  <Chip
                    size='small'
                    color='success'
                    variant='tonal'
                    icon={<i className='tabler-rosette-discount-check text-sm' />}
                    label='Resmi & Aman'
                  />
                </div>
                <Typography variant='body2' color='text.secondary' className='mt-0.5 leading-relaxed'>
                  {mobile.distributionNotice}
                </Typography>
              </div>
            </div>

            <Button
              size='small'
              variant='tonal'
              color='primary'
              onClick={() => setInstallGuideOpen(true)}
              startIcon={<i className='tabler-help-circle' />}
              className='shrink-0 self-start md:self-center'
            >
              Panduan Pasang
            </Button>
          </Box>
        </MotionReveal>

        {/* Dual Spotlight App Cards */}
        <Grid container spacing={6} alignItems='stretch'>
          {apps.map((app, index) => {
            const statusMeta = STATUS_BADGE_MAP[app.status]
            const hasUrl = Boolean(app.apkDownloadUrl.trim())
            const isDownloadable = (app.status === 'LIVE' || app.status === 'DEMO') && hasUrl
            const isParticipant = app.appId === 'natata'
            const cardAccent = isParticipant ? 'success' : 'primary'

            return (
              <Grid key={app.appId} size={{ xs: 12, lg: apps.length === 1 ? 12 : 6 }}>
                <motion.div
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                  whileHover={{ y: -4, transition: springSnappy }}
                  className='h-full'
                >
                  <Card
                    className='h-full rounded-3xl border shadow-lg transition-shadow hover:shadow-2xl flex flex-col'
                    sx={{
                      borderColor: isDownloadable ? `${cardAccent}.main` : 'divider'
                    }}
                  >
                    <CardContent className='p-5 md:p-6 flex flex-col gap-5 flex-1'>
                      <PhoneShowcaseBanner
                        entry={app}
                        onPreviewImage={(src, title) => setImagePreview({ src, title })}
                      />

                      {/* Status Pill + Target Audience */}
                      <div className='flex flex-wrap items-center justify-between gap-2'>
                        <Chip
                          size='small'
                          color={statusMeta.color}
                          icon={<i className={`${statusMeta.icon} text-base`} />}
                          label={statusMeta.label}
                          sx={{ fontWeight: 700 }}
                        />
                        <Typography variant='caption' color='text.secondary' className='font-medium'>
                          {app.targetAudience}
                        </Typography>
                      </div>

                      <Typography variant='body1' color='text.primary' className='leading-relaxed'>
                        {app.description}
                      </Typography>

                      {/* Status Message Callout */}
                      {(app.status !== 'LIVE' || !hasUrl) && app.statusMessage && (
                        <Alert
                          severity={app.status === 'MAINTENANCE' ? 'warning' : 'info'}
                          className='rounded-xl'
                        >
                          {app.statusMessage}
                        </Alert>
                      )}

                      {/* Feature Bullets */}
                      <div className='flex flex-col gap-2.5'>
                        <Typography
                          variant='caption'
                          color='text.secondary'
                          className='font-bold uppercase tracking-wider'
                        >
                          Keunggulan {app.name}
                        </Typography>
                        {app.features.map((feat, idx) => (
                          <div key={idx} className='flex items-start gap-2.5'>
                            <CustomAvatar
                              variant='circular'
                              skin='light'
                              color={cardAccent}
                              size={22}
                              className='mt-0.5 shrink-0'
                            >
                              <i className='tabler-check text-xs' />
                            </CustomAvatar>
                            <Typography variant='body2' color='text.primary'>
                              {feat}
                            </Typography>
                          </div>
                        ))}
                      </div>

                      {app.releaseNotes && (
                        <Box className='rounded-xl bg-actionHover/50 px-3.5 py-2.5 text-xs text-textSecondary'>
                          <strong className='text-textPrimary'>Info Rilis ({app.versionLabel}):</strong>{' '}
                          {app.releaseNotes}
                        </Box>
                      )}

                      <Divider className='mt-auto' />

                      {/* CTA Actions */}
                      <div className='flex flex-wrap items-center gap-3'>
                        {isDownloadable ? (
                          <>
                            <Button
                              component='a'
                              href={app.apkDownloadUrl}
                              download={`${app.appId}-${app.versionLabel || 'latest'}.apk`}
                              target='_blank'
                              rel='noopener noreferrer'
                              variant='contained'
                              color={cardAccent}
                              size='large'
                              startIcon={<i className='tabler-download text-xl' />}
                              className='flex-1 font-bold shadow-md'
                            >
                              {app.ctaLabel || `Download ${app.name}`}
                            </Button>

                            <Button
                              variant='tonal'
                              color={cardAccent}
                              size='large'
                              startIcon={<i className='tabler-qrcode text-xl' />}
                              onClick={() => setQrTarget(app)}
                            >
                              Scan QR
                            </Button>
                          </>
                        ) : (
                          <Button
                            fullWidth
                            disabled
                            variant='tonal'
                            color={statusMeta.color}
                            size='large'
                            startIcon={
                              <i
                                className={`${app.status === 'MAINTENANCE' ? 'tabler-tool' : 'tabler-lock'} text-xl`}
                              />
                            }
                          >
                            {app.status === 'MAINTENANCE'
                              ? `${app.name} Sedang Pemeliharaan`
                              : `${app.name} Segera Hadir`}
                          </Button>
                        )}
                      </div>

                      <Typography variant='caption' color='text.secondary' className='text-center block -mt-2'>
                        Rilis resmi DISKOP · Dalam proses pengembangan menuju Play Store &amp; App Store
                      </Typography>
                    </CardContent>
                  </Card>
                </motion.div>
              </Grid>
            )
          })}
        </Grid>
      </div>

      {/* Modal QR Code Scan */}
      <Dialog open={Boolean(qrTarget)} onClose={() => setQrTarget(null)} maxWidth='xs' fullWidth>
        <DialogTitle className='flex items-center justify-between gap-2 pb-2'>
          <span>Scan QR Unduh {qrTarget?.name}</span>
          <IconButton size='small' onClick={() => setQrTarget(null)}>
            <i className='tabler-x' />
          </IconButton>
        </DialogTitle>
        <DialogContent className='flex flex-col items-center gap-3 pt-2 text-center'>
          <Typography variant='body2' color='text.secondary'>
            Arahkan kamera ponsel Anda ke QR Code ini untuk mengunduh <strong>{qrTarget?.name}</strong> (
            {qrTarget?.versionLabel}) secara langsung.
          </Typography>
          {qrDataUrl ? (
            <Box className='rounded-2xl border border-divider bg-white p-3 shadow-sm'>
              <img src={qrDataUrl} alt={`QR ${qrTarget?.name}`} className='h-56 w-56 object-contain' />
            </Box>
          ) : null}
          <Typography variant='caption' color='text.secondary'>
            Unduhan resmi &amp; aman dari DISKOP Banjarbaru
          </Typography>
        </DialogContent>
        <DialogActions>
          {qrTarget?.apkDownloadUrl && (
            <Button
              component='a'
              href={qrTarget.apkDownloadUrl}
              download
              target='_blank'
              rel='noopener noreferrer'
              variant='contained'
              startIcon={<i className='tabler-download' />}
            >
              Unduh di Perangkat Ini
            </Button>
          )}
          <Button onClick={() => setQrTarget(null)}>Tutup</Button>
        </DialogActions>
      </Dialog>

      {/* Modal Panduan Pasang Aplikasi */}
      <Dialog
        open={installGuideOpen}
        onClose={() => setInstallGuideOpen(false)}
        maxWidth='sm'
        fullWidth
      >
        <DialogTitle className='flex items-center justify-between gap-2 pb-2'>
          <span>Panduan Pemasangan {mobile.natata.name} &amp; {mobile.natatih.name}</span>
          <IconButton size='small' onClick={() => setInstallGuideOpen(false)}>
            <i className='tabler-x' />
          </IconButton>
        </DialogTitle>
        <DialogContent className='flex flex-col gap-3 pt-2'>
          <Alert severity='info'>
            Sambil menunggu proses review dan perilisan di Google Play Store &amp; App Store, Anda tetap dapat
            memasang aplikasi versi pengembangan resmi DISKOP dengan 3 langkah mudah berikut:
          </Alert>
          {mobile.installSteps.map((step, idx) => (
            <Box key={idx} className='flex items-start gap-3 rounded-xl border border-divider p-3'>
              <CustomAvatar variant='circular' color='primary' size={28} className='shrink-0 font-bold'>
                {idx + 1}
              </CustomAvatar>
              <Typography variant='body2' className='leading-relaxed'>
                {step}
              </Typography>
            </Box>
          ))}
        </DialogContent>
        <DialogActions>
          <Button variant='contained' onClick={() => setInstallGuideOpen(false)}>
            Mengerti
          </Button>
        </DialogActions>
      </Dialog>

      {/* Modal Preview Screenshot Aplikasi */}
      <Dialog
        open={Boolean(imagePreview)}
        onClose={() => setImagePreview(null)}
        maxWidth='xs'
        fullWidth
      >
        <DialogTitle className='flex items-center justify-between gap-2 pb-2'>
          <span>Pratinjau Aplikasi {imagePreview?.title}</span>
          <IconButton size='small' onClick={() => setImagePreview(null)}>
            <i className='tabler-x' />
          </IconButton>
        </DialogTitle>
        <DialogContent className='flex justify-center pt-2 pb-4'>
          {imagePreview && (
            <Box className='overflow-hidden rounded-[26px] border-4 border-slate-800 bg-white shadow-xl max-w-[280px]'>
              <img
                src={imagePreview.src}
                alt={`Preview ${imagePreview.title}`}
                className='w-full h-auto block'
              />
            </Box>
          )}
        </DialogContent>
      </Dialog>
    </section>
  )
}

function classnamesSafe(...classes: (string | undefined | false)[]) {
  return classes.filter(Boolean).join(' ')
}

export default MobileAppsShowcaseSection
