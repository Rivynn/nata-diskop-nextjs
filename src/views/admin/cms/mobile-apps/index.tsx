'use client'

import { useCallback, useEffect, useState, type SyntheticEvent } from 'react'
import Link from 'next/link'

import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import CardHeader from '@mui/material/CardHeader'
import Chip from '@mui/material/Chip'
import Divider from '@mui/material/Divider'
import FormControlLabel from '@mui/material/FormControlLabel'
import Grid from '@mui/material/Grid2'
import IconButton from '@mui/material/IconButton'
import InputAdornment from '@mui/material/InputAdornment'
import Skeleton from '@mui/material/Skeleton'
import Switch from '@mui/material/Switch'
import Tab from '@mui/material/Tab'
import Typography from '@mui/material/Typography'
import TabContext from '@mui/lab/TabContext'
import TabPanel from '@mui/lab/TabPanel'

import CustomAvatar from '@core/components/mui/Avatar'
import CustomTabList from '@core/components/mui/TabList'
import CustomTextField from '@core/components/mui/TextField'
import type { ThemeColor } from '@core/types'
import { notify } from '@/libs/toast'
import {
  DEFAULT_LANDING_DATA,
  type MobileAppEntryCms,
  type MobileAppReleaseStatus,
  type MobileAppsCmsData
} from '@/views/front-pages/landing-page/defaultLandingData'

const STATUS_OPTIONS: {
  value: MobileAppReleaseStatus
  label: string
  shortDesc: string
  color: ThemeColor
  icon: string
}[] = [
  {
    value: 'DEMO',
    label: 'Versi Demo / Beta',
    shortDesc: 'Tombol unduh APK aktif dengan label Versi Demo',
    color: 'info',
    icon: 'tabler-flask'
  },
  {
    value: 'LIVE',
    label: 'Rilis Resmi (Aktif)',
    shortDesc: 'Siap diunduh penuh sebagai aplikasi produksi',
    color: 'success',
    icon: 'tabler-rocket'
  },
  {
    value: 'MAINTENANCE',
    label: 'Maintenance',
    shortDesc: 'Unduhan ditutup sementara karena pemeliharaan',
    color: 'warning',
    icon: 'tabler-tool'
  },
  {
    value: 'COMING_SOON',
    label: 'Coming Soon',
    shortDesc: 'Menampilkan teaser Segera Hadir tanpa tombol download',
    color: 'primary',
    icon: 'tabler-clock-hour-4'
  },
  {
    value: 'DISABLED',
    label: 'Disembunyikan',
    shortDesc: 'Kartu aplikasi tidak ditampilkan di landing & footer',
    color: 'secondary',
    icon: 'tabler-eye-off'
  }
]

function getStatusMeta(status: MobileAppReleaseStatus) {
  return STATUS_OPTIONS.find(s => s.value === status) ?? STATUS_OPTIONS[0]
}

function isLikelyGithubBlobUrl(url: string): boolean {
  return /github\.com\/[^/]+\/[^/]+\/blob\//i.test(url)
}

type AppEditorPanelProps = {
  entry: MobileAppEntryCms
  accent: 'primary' | 'success'
  onChange: (next: MobileAppEntryCms) => void
}

const AppEditorPanel = ({ entry, accent, onChange }: AppEditorPanelProps) => {
  const [newFeature, setNewFeature] = useState('')
  const isBlobUrl = isLikelyGithubBlobUrl(entry.apkDownloadUrl)
  const isDownloadableStatus = entry.status === 'LIVE' || entry.status === 'DEMO'

  const updateField = <K extends keyof MobileAppEntryCms>(field: K, value: MobileAppEntryCms[K]) => {
    onChange({ ...entry, [field]: value })
  }

  const handleAddFeature = () => {
    const clean = newFeature.trim()
    if (!clean) return
    if (entry.features.length >= 8) {
      notify.info('Maksimal 8 poin keunggulan per aplikasi.')
      return
    }
    updateField('features', [...entry.features, clean])
    setNewFeature('')
  }

  const handleUpdateFeature = (index: number, val: string) => {
    const next = [...entry.features]
    next[index] = val
    updateField('features', next)
  }

  const handleRemoveFeature = (index: number) => {
    if (entry.features.length <= 1) {
      notify.info('Minimal sisakan 1 poin fitur unggulan.')
      return
    }
    updateField(
      'features',
      entry.features.filter((_, idx) => idx !== index)
    )
  }

  return (
    <div className='flex flex-col gap-6'>
      {/* Header Banner App */}
      <Card
        variant='outlined'
        className='rounded-2xl'
        sx={{
          borderColor: accent === 'primary' ? 'primary.main' : 'success.main',
          background:
            accent === 'primary'
              ? 'linear-gradient(125deg, rgba(115, 103, 240, 0.08) 0%, transparent 100%)'
              : 'linear-gradient(125deg, rgba(40, 199, 111, 0.08) 0%, transparent 100%)'
        }}
      >
        <CardContent className='p-5 flex flex-wrap items-center justify-between gap-4'>
          <div className='flex items-center gap-3.5'>
            <CustomAvatar variant='rounded' skin='filled' color={accent} size={52}>
              <i
                className={
                  entry.appId === 'natata' ? 'tabler-device-mobile text-2xl' : 'tabler-chalkboard text-2xl'
                }
              />
            </CustomAvatar>
            <div>
              <div className='flex flex-wrap items-center gap-2'>
                <Typography variant='h6' className='font-bold'>
                  {entry.name || (entry.appId === 'natata' ? 'NataTa' : 'NataTih')}
                </Typography>
                <Chip size='small' color={accent} variant='tonal' label={entry.targetAudience} />
              </div>
              <Typography variant='body2' color='text.secondary'>
                {entry.subtitle} · {entry.acronymMeaning}
              </Typography>
            </div>
          </div>

          <FormControlLabel
            control={
              <Switch
                checked={entry.enabled}
                onChange={e => updateField('enabled', e.target.checked)}
              />
            }
            label={entry.enabled ? 'Aktif Ditampilkan' : 'Nonaktif'}
          />
        </CardContent>
      </Card>

      {/* Selector Status Rilis */}
      <Card variant='outlined' className='rounded-2xl'>
        <CardHeader
          title='Status Rilis Aplikasi'
          subheader='Pilih status sesuai kondisi build APK Anda saat ini (Demo, Rilis Resmi, Maintenance, atau Coming Soon)'
        />
        <Divider />
        <CardContent className='p-5'>
          <Grid container spacing={3}>
            {STATUS_OPTIONS.map(opt => {
              const selected = entry.status === opt.value
              return (
                <Grid key={opt.value} size={{ xs: 12, sm: 6, md: 4, lg: 2.4 }}>
                  <Box
                    role='button'
                    tabIndex={0}
                    onClick={() => updateField('status', opt.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        updateField('status', opt.value)
                      }
                    }}
                    className='h-full cursor-pointer rounded-xl border p-3.5 transition-all'
                    sx={{
                      borderWidth: selected ? 2 : 1,
                      borderColor: selected ? `${opt.color}.main` : 'divider',
                      bgcolor: selected ? `rgba(var(--mui-palette-${opt.color}-mainChannel) / 0.08)` : 'transparent'
                    }}
                  >
                    <div className='flex items-center justify-between gap-2 mb-1.5'>
                      <CustomAvatar variant='rounded' skin='light' color={opt.color} size={32}>
                        <i className={`${opt.icon} text-lg`} />
                      </CustomAvatar>
                      {selected && <Chip size='small' color={opt.color} label='Dipilih' />}
                    </div>
                    <Typography variant='subtitle2' className='font-bold'>
                      {opt.label}
                    </Typography>
                    <Typography variant='caption' color='text.secondary' className='block mt-0.5 leading-snug'>
                      {opt.shortDesc}
                    </Typography>
                  </Box>
                </Grid>
              )
            })}
          </Grid>
        </CardContent>
      </Card>

      {/* URL Download APK & Versi */}
      <Card variant='outlined' className='rounded-2xl'>
        <CardHeader
          title='Tautan Unduhan Langsung File .APK (GitHub Releases / Direct URL)'
          subheader='Saat pengunjung klik tombol Download di landing page, navbar Product, atau footer, file aplikasi langsung terunduh ke perangkat pengguna.'
        />
        <Divider />
        <CardContent className='p-5 flex flex-col gap-4'>
          <Alert severity='info' icon={<i className='tabler-brand-github text-xl' />}>
            <strong>Tips Hosting GitHub Release:</strong> Unggah berkas aplikasi (<code>.apk</code>) ke{' '}
            <strong>GitHub Releases</strong> repositori Anda, lalu tempel URL{' '}
            <code>https://github.com/username/repo/releases/download/v1.0.0/{entry.appId}.apk</code> agar langsung
            terunduh otomatis saat tombol diklik!
          </Alert>

          {isBlobUrl && (
            <Alert severity='warning'>
              URL yang dimasukkan mengarah ke halaman web GitHub (<code>/blob/</code>), bukan file unduhan langsung.
              Gunakan URL dari <strong>Releases</strong> (<code>/releases/download/.../*.apk</code>) agar tombol
              langsung mendownload file `.apk`.
            </Alert>
          )}

          {isDownloadableStatus && !entry.apkDownloadUrl.trim() && (
            <Alert severity='warning'>
              Status saat ini <strong>{getStatusMeta(entry.status).label}</strong>, namun{' '}
              <strong>URL Download .APK</strong> masih kosong. Isi URL terlebih dahulu agar tombol unduh dapat
              diklik oleh pengunjung.
            </Alert>
          )}

          <Grid container spacing={4}>
            <Grid size={{ xs: 12, lg: 8 }}>
              <CustomTextField
                fullWidth
                label='URL Download Langsung .APK (GitHub Releases / CDN)'
                placeholder={`https://github.com/diskop-banjarbaru/mobile-releases/releases/download/v1.0.0/${entry.appId}.apk`}
                value={entry.apkDownloadUrl}
                onChange={e => updateField('apkDownloadUrl', e.target.value)}
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position='start'>
                        <i className='tabler-link text-lg' />
                      </InputAdornment>
                    ),
                    endAdornment: entry.apkDownloadUrl.trim() ? (
                      <InputAdornment position='end'>
                        <Button
                          size='small'
                          variant='tonal'
                          color='primary'
                          component='a'
                          href={entry.apkDownloadUrl}
                          target='_blank'
                          rel='noopener noreferrer'
                          startIcon={<i className='tabler-download text-base' />}
                        >
                          Tes Unduh
                        </Button>
                      </InputAdornment>
                    ) : undefined
                  }
                }}
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 4, lg: 4 }}>
              <CustomTextField
                fullWidth
                label='Teks Tombol CTA'
                placeholder={`Unduh ${entry.name} .APK`}
                value={entry.ctaLabel}
                onChange={e => updateField('ctaLabel', e.target.value)}
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 4 }}>
              <CustomTextField
                fullWidth
                label='Versi / Tag Rilis'
                placeholder='v1.0.0 Preview'
                value={entry.versionLabel}
                onChange={e => updateField('versionLabel', e.target.value)}
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 4 }}>
              <CustomTextField
                fullWidth
                label='Perkiraan Ukuran File'
                placeholder='~45 MB'
                value={entry.fileSizeLabel}
                onChange={e => updateField('fileSizeLabel', e.target.value)}
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 4 }}>
              <CustomTextField
                fullWidth
                label='URL Foto Pratinjau Mockup (Opsional)'
                placeholder='/images/front-pages/natata-app-product.png'
                value={entry.previewImageUrl}
                onChange={e => updateField('previewImageUrl', e.target.value)}
              />
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {/* Copy Marketing & Fitur */}
      <Card variant='outlined' className='rounded-2xl'>
        <CardHeader
          title='Copywriting Pemasaran & Fitur Unggulan'
          subheader='Sesuaikan judul promosi, keterangan status, catatan rilis, dan poin keunggulan yang tampil di kartu promo.'
        />
        <Divider />
        <CardContent className='p-5 flex flex-col gap-4'>
          <Grid container spacing={4}>
            <Grid size={{ xs: 12, sm: 4 }}>
              <CustomTextField
                fullWidth
                label='Nama Aplikasi'
                value={entry.name}
                onChange={e => updateField('name', e.target.value)}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <CustomTextField
                fullWidth
                label='Subjudul Peran'
                value={entry.subtitle}
                onChange={e => updateField('subtitle', e.target.value)}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <CustomTextField
                fullWidth
                label='Badge Sasaran'
                value={entry.badge}
                onChange={e => updateField('badge', e.target.value)}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <CustomTextField
                fullWidth
                label='Arti Nama / Akronim Singkat'
                placeholder='Nata (Navigation and Training) + Ta (Peserta)'
                value={entry.acronymMeaning}
                onChange={e => updateField('acronymMeaning', e.target.value)}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <CustomTextField
                fullWidth
                label='Sasaran Pengguna'
                value={entry.targetAudience}
                onChange={e => updateField('targetAudience', e.target.value)}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <CustomTextField
                fullWidth
                multiline
                minRows={3}
                label='Deskripsi Promosi Utama'
                value={entry.description}
                onChange={e => updateField('description', e.target.value)}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <CustomTextField
                fullWidth
                label='Arti Nama / Akronim Singkat'
                placeholder='Nata (Navigation and Training) + Ta (Peserta)'
                value={entry.acronymMeaning}
                onChange={e => updateField('acronymMeaning', e.target.value)}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <CustomTextField
                fullWidth
                label='Sasaran Pengguna'
                value={entry.targetAudience}
                onChange={e => updateField('targetAudience', e.target.value)}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <CustomTextField
                fullWidth
                multiline
                minRows={3}
                label='Pesan Status (Tampil saat Demo / Maintenance / Coming Soon)'
                value={entry.statusMessage}
                onChange={e => updateField('statusMessage', e.target.value)}
              />
            </Grid>
            <Grid size={{ xs: 12 }}>
              <CustomTextField
                fullWidth
                label='Catatan Rilis (Release Notes / Changelog Singkat)'
                value={entry.releaseNotes}
                onChange={e => updateField('releaseNotes', e.target.value)}
              />
            </Grid>
          </Grid>

          <Divider className='my-1' />

          <div>
            <Typography variant='subtitle2' className='font-bold mb-2'>
              Poin Fitur Unggulan ({entry.features.length}/8)
            </Typography>
            <div className='flex flex-col gap-2.5'>
              {entry.features.map((feat, idx) => (
                <div key={idx} className='flex items-center gap-2'>
                  <CustomTextField
                    fullWidth
                    size='small'
                    value={feat}
                    onChange={e => handleUpdateFeature(idx, e.target.value)}
                  />
                  <IconButton
                    size='small'
                    color='error'
                    aria-label='Hapus fitur'
                    onClick={() => handleRemoveFeature(idx)}
                  >
                    <i className='tabler-trash text-lg' />
                  </IconButton>
                </div>
              ))}
              <div className='flex items-center gap-2 mt-1'>
                <CustomTextField
                  fullWidth
                  size='small'
                  placeholder='Tambah poin keunggulan baru...'
                  value={newFeature}
                  onChange={e => setNewFeature(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      handleAddFeature()
                    }
                  }}
                />
                <Button
                  size='small'
                  variant='tonal'
                  color={accent}
                  startIcon={<i className='tabler-plus' />}
                  onClick={handleAddFeature}
                >
                  Tambah
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

const AdminMobileAppsCmsView = () => {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [activeTab, setActiveTab] = useState<'natata' | 'natatih' | 'copy'>('natata')
  const [mobileAppsEnabled, setMobileAppsEnabled] = useState(true)
  const [formData, setFormData] = useState<MobileAppsCmsData>(DEFAULT_LANDING_DATA.mobileApps)
  const [updatedAt, setUpdatedAt] = useState<string | null>(null)

  const loadConfig = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/cms/mobile-apps', { cache: 'no-store' })
      const json = await res.json().catch(() => null)
      if (!res.ok || !json?.success || !json?.data) {
        throw new Error(json?.message || 'Gagal memuat konfigurasi Aplikasi Mobile.')
      }
      setMobileAppsEnabled(Boolean(json.data.mobileAppsEnabled ?? true))
      setFormData(json.data.mobileApps as MobileAppsCmsData)
      setUpdatedAt(typeof json.data.updatedAt === 'string' ? json.data.updatedAt : null)
    } catch (err) {
      notify.error(err instanceof Error ? err.message : 'Gagal memuat konfigurasi Aplikasi Mobile.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadConfig()
  }, [loadConfig])

  const handleSave = async () => {
    setSaving(true)
    try {
      const res = await fetch('/api/cms/mobile-apps', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mobileAppsEnabled,
          mobileApps: formData
        })
      })
      const json = await res.json().catch(() => null)
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || 'Gagal menyimpan konfigurasi.')
      }
      if (json.data?.mobileApps) {
        setFormData(json.data.mobileApps as MobileAppsCmsData)
      }
      if (typeof json.data?.updatedAt === 'string') {
        setUpdatedAt(json.data.updatedAt)
      }
      notify.success(json.message || 'Konfigurasi NataTa & NataTih berhasil disimpan!')
    } catch (err) {
      notify.error(err instanceof Error ? err.message : 'Gagal menyimpan konfigurasi.')
    } finally {
      setSaving(false)
    }
  }

  const handleResetDefault = () => {
    setMobileAppsEnabled(true)
    setFormData(DEFAULT_LANDING_DATA.mobileApps)
    notify.info('Form dikembalikan ke copy bawaan. Klik Simpan Perubahan untuk menerapkan.')
  }

  if (loading) {
    return (
      <div className='flex flex-col gap-5'>
        <Skeleton variant='rounded' height={110} />
        <Skeleton variant='rounded' height={420} />
      </div>
    )
  }

  const natataMeta = getStatusMeta(formData.natata.status)
  const natatihMeta = getStatusMeta(formData.natatih.status)

  return (
    <div className='flex flex-col gap-6'>
      {/* Header Control Bar */}
      <Card>
        <CardContent className='p-5 flex flex-wrap items-center justify-between gap-4'>
          <div>
            <div className='flex flex-wrap items-center gap-2 mb-1'>
              <Typography variant='h5' className='font-bold'>
                CMS Aplikasi Mobile · NataTa &amp; NataTih
              </Typography>
              <Chip
                size='small'
                color={natataMeta.color}
                variant='tonal'
                label={`NataTa: ${natataMeta.label}`}
              />
              <Chip
                size='small'
                color={natatihMeta.color}
                variant='tonal'
                label={`NataTih: ${natatihMeta.label}`}
              />
            </div>
            <Typography variant='body2' color='text.secondary'>
              Kelola tautan unduhan GitHub, status rilis (Demo / Rilis / Maintenance / Coming Soon), foto pratinjau,
              serta copy promosi di landing page, menu Product, &amp; footer.{' '}
              {updatedAt ? `Terakhir disimpan: ${new Date(updatedAt).toLocaleString('id-ID')}` : ''}
            </Typography>
          </div>

          <div className='flex flex-wrap items-center gap-2.5'>
            <Button
              variant='tonal'
              color='info'
              component={Link}
              href='/#mobile-apps'
              target='_blank'
              startIcon={<i className='tabler-external-link' />}
            >
              Lihat di Landing Page
            </Button>
            <Button
              variant='tonal'
              color='secondary'
              startIcon={<i className='tabler-rotate-clockwise' />}
              onClick={handleResetDefault}
              disabled={saving}
            >
              Reset Copy
            </Button>
            <Button
              variant='contained'
              color='primary'
              startIcon={<i className='tabler-device-floppy' />}
              onClick={() => void handleSave()}
              disabled={saving}
            >
              {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Global Visibility Toggles */}
      <Card>
        <CardContent className='p-4 flex flex-wrap items-center justify-between gap-4'>
          <FormControlLabel
            control={
              <Switch
                checked={mobileAppsEnabled}
                onChange={e => setMobileAppsEnabled(e.target.checked)}
              />
            }
            label={
              <div>
                <Typography variant='subtitle2' className='font-bold'>
                  Tampilkan Section Promosi NataTa &amp; NataTih di Landing Page
                </Typography>
                <Typography variant='caption' color='text.secondary'>
                  Menampilkan section pengenalan NataTa &amp; NataTih lengkap dengan pratinjau aplikasi, QR scan, &amp;
                  tombol unduh
                </Typography>
              </div>
            }
          />

          <FormControlLabel
            control={
              <Switch
                checked={formData.showInFooter}
                onChange={e => setFormData(prev => ({ ...prev, showInFooter: e.target.checked }))}
              />
            }
            label={
              <div>
                <Typography variant='subtitle2' className='font-bold'>
                  Tampilkan Tombol Unduh di Footer Website
                </Typography>
                <Typography variant='caption' color='text.secondary'>
                  Memunculkan pintasan unduh NataTa &amp; NataTih pada bagian bawah (Footer) halaman publik
                </Typography>
              </div>
            }
          />
        </CardContent>
      </Card>

      {/* Tab Editor */}
      <TabContext value={activeTab}>
        <Card>
          <Box className='px-4 pt-2 border-b border-divider'>
            <CustomTabList
              onChange={(_: SyntheticEvent, v: 'natata' | 'natatih' | 'copy') => setActiveTab(v)}
            >
              <Tab
                value='natata'
                label='NataTa (Peserta)'
                icon={<i className='tabler-device-mobile' />}
                iconPosition='start'
              />
              <Tab
                value='natatih'
                label='NataTih (Pelatih)'
                icon={<i className='tabler-chalkboard' />}
                iconPosition='start'
              />
              <Tab
                value='copy'
                label='Banner Promosi & Panduan'
                icon={<i className='tabler-speakerphone' />}
                iconPosition='start'
              />
            </CustomTabList>
          </Box>

          <CardContent className='p-5'>
            <TabPanel value='natata' className='p-0'>
              <AppEditorPanel
                entry={formData.natata}
                accent='primary'
                onChange={next => setFormData(prev => ({ ...prev, natata: next }))}
              />
            </TabPanel>

            <TabPanel value='natatih' className='p-0'>
              <AppEditorPanel
                entry={formData.natatih}
                accent='success'
                onChange={next => setFormData(prev => ({ ...prev, natatih: next }))}
              />
            </TabPanel>

            <TabPanel value='copy' className='p-0'>
              <Grid container spacing={4}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <CustomTextField
                    fullWidth
                    label='Badge Header Section'
                    value={formData.badge}
                    onChange={e => setFormData(prev => ({ ...prev, badge: e.target.value }))}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <CustomTextField
                    fullWidth
                    label='Teks Awal Headline'
                    value={formData.headingPrefix}
                    onChange={e => setFormData(prev => ({ ...prev, headingPrefix: e.target.value }))}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <CustomTextField
                    fullWidth
                    label='Highlight Headline (Gradient)'
                    value={formData.headingHighlight}
                    onChange={e =>
                      setFormData(prev => ({ ...prev, headingHighlight: e.target.value }))
                    }
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <CustomTextField
                    fullWidth
                    label='Judul Status Pengembangan Play Store'
                    value={formData.distributionTitle}
                    onChange={e =>
                      setFormData(prev => ({ ...prev, distributionTitle: e.target.value }))
                    }
                  />
                </Grid>
                <Grid size={{ xs: 12 }}>
                  <CustomTextField
                    fullWidth
                    multiline
                    minRows={2}
                    label='Subjudul Promosi Section'
                    value={formData.subheading}
                    onChange={e => setFormData(prev => ({ ...prev, subheading: e.target.value }))}
                  />
                </Grid>
                <Grid size={{ xs: 12 }}>
                  <CustomTextField
                    fullWidth
                    multiline
                    minRows={2}
                    label='Pemberitahuan Resmi Proses Pengembangan (Play Store / App Store)'
                    value={formData.distributionNotice}
                    onChange={e =>
                      setFormData(prev => ({ ...prev, distributionNotice: e.target.value }))
                    }
                  />
                </Grid>

                <Grid size={{ xs: 12 }}>
                  <Divider className='my-1' />
                  <Typography variant='subtitle2' className='font-bold my-2'>
                    Langkah Cara Pemasangan Aplikasi ({formData.installSteps.length} langkah)
                  </Typography>
                  <div className='flex flex-col gap-2.5'>
                    {formData.installSteps.map((step, idx) => (
                      <CustomTextField
                        key={idx}
                        fullWidth
                        size='small'
                        label={`Langkah ${idx + 1}`}
                        value={step}
                        onChange={e => {
                          const next = [...formData.installSteps]
                          next[idx] = e.target.value
                          setFormData(prev => ({ ...prev, installSteps: next }))
                        }}
                      />
                    ))}
                  </div>
                </Grid>
              </Grid>
            </TabPanel>
          </CardContent>
        </Card>
      </TabContext>
    </div>
  )
}

export default AdminMobileAppsCmsView
