'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import type { SyntheticEvent } from 'react'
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
import LinearProgress from '@mui/material/LinearProgress'
import MenuItem from '@mui/material/MenuItem'
import Skeleton from '@mui/material/Skeleton'
import Switch from '@mui/material/Switch'
import Tab from '@mui/material/Tab'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'
import TabContext from '@mui/lab/TabContext'
import TabPanel from '@mui/lab/TabPanel'

import CustomAvatar from '@core/components/mui/Avatar'
import CustomTabList from '@core/components/mui/TabList'
import CustomTextField from '@core/components/mui/TextField'
import type { ThemeColor } from '@core/types'
import { notify } from '@/libs/toast'
import type {
  ShowcaseAdminTrainingOption,
  TrainingsShowcaseAdminDTO
} from '@/services/landing-page.service'
import {
  DEFAULT_LANDING_DATA,
  mergeLandingData,
  type FeaturedTrainingCmsData,
  type FeaturedTrainingItemCms,
  type PromotionCmsData,
  type ShowcaseStatusMode,
  type ShowcaseTrainingConfigItem
} from '@/views/front-pages/landing-page/defaultLandingData'

type CatalogFilter = 'ALL' | 'SELECTED' | 'UNSELECTED' | 'OPEN' | 'COMING_SOON_CANDIDATE'

const TRAINING_STATUS_META: Record<string, { label: string; color: ThemeColor }> = {
  OPEN: { label: 'Pendaftaran Dibuka', color: 'success' },
  ONGOING: { label: 'Berlangsung', color: 'info' },
  DRAFT: { label: 'Draft / Persiapan', color: 'warning' },
  COMPLETED: { label: 'Selesai', color: 'secondary' },
  CANCELLED: { label: 'Dibatalkan', color: 'error' }
}

const FEATURED_ICON_OPTIONS: { value: FeaturedTrainingItemCms['iconKey']; label: string }[] = [
  { value: 'laptop', label: 'Laptop / Teknologi' },
  { value: 'rocket', label: 'Roket / Wirausaha' },
  { value: 'paper', label: 'Dokumen / Manajemen' },
  { value: 'check', label: 'Centang / Digital' },
  { value: 'user', label: 'Pengguna / Industri' },
  { value: 'document', label: 'Berkas / Kompetensi' }
]

const toLocalInput = (iso?: string | null): string => {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`
}

const fromLocalInput = (value: string): string | null => {
  const trimmed = value.trim()
  if (!trimmed) return null
  const d = new Date(trimmed)
  return Number.isNaN(d.getTime()) ? null : d.toISOString()
}

const formatDisplayDate = (iso?: string | null) => {
  if (!iso) return 'Jadwal menyusul'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return 'Jadwal menyusul'
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  }).format(d)
}

function getScheduleLiveStatus(item: ShowcaseTrainingConfigItem): {
  label: string
  color: ThemeColor
  isLiveNow: boolean
} {
  if (!item.enabled) {
    return { label: 'Nonaktif', color: 'secondary', isLiveNow: false }
  }

  const now = Date.now()
  if (item.publishStartAt) {
    const startMs = new Date(item.publishStartAt).getTime()
    if (!Number.isNaN(startMs) && now < startMs) {
      return { label: 'Terjadwal Tayang', color: 'info', isLiveNow: false }
    }
  }

  if (item.publishEndAt) {
    const endMs = new Date(item.publishEndAt).getTime()
    if (!Number.isNaN(endMs) && now > endMs) {
      return { label: 'Masa Tayang Berakhir', color: 'error', isLiveNow: false }
    }
  }

  return { label: 'Sedang Tayang', color: 'success', isLiveNow: true }
}

function buildDefaultShowcaseFromDb(
  trainings: ShowcaseAdminTrainingOption[]
): ShowcaseTrainingConfigItem[] {
  const candidates = trainings.filter(
    t => t.isPublished && t.isFeatured && (t.status === 'OPEN' || t.status === 'ONGOING')
  )

  return candidates.slice(0, 6).map((t, idx) => ({
    trainingId: t.id,
    enabled: true,
    sortOrder: idx,
    showcaseStatus: 'AUTO',
    promoBadge: '',
    customDescription: '',
    publishStartAt: null,
    publishEndAt: null,
    comingSoonReleaseAt: t.registrationStart || t.startDate || null,
    ctaLabel: ''
  }))
}

export default function TrainingsShowcaseView() {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState('showcase')
  const [isUsingDefaultFallback, setIsUsingDefaultFallback] = useState(false)

  const [allTrainings, setAllTrainings] = useState<ShowcaseAdminTrainingOption[]>([])
  const [featuredEnabled, setFeaturedEnabled] = useState<boolean>(
    DEFAULT_LANDING_DATA.sections.featuredTraining
  )
  const [promotionEnabled, setPromotionEnabled] = useState<boolean>(
    DEFAULT_LANDING_DATA.sections.promotion
  )
  const [featuredData, setFeaturedData] = useState<FeaturedTrainingCmsData>(
    DEFAULT_LANDING_DATA.featuredTraining
  )
  const [promotionData, setPromotionData] = useState<PromotionCmsData>(
    DEFAULT_LANDING_DATA.promotion
  )
  const [showcaseItems, setShowcaseItems] = useState<ShowcaseTrainingConfigItem[]>([])
  const [syncFeaturedFlag, setSyncFeaturedFlag] = useState(true)

  // Filter & Search Katalog Card
  const [catalogSearch, setCatalogSearch] = useState('')
  const [catalogFilter, setCatalogFilter] = useState<CatalogFilter>('ALL')

  const applyPayload = useCallback((dto: TrainingsShowcaseAdminDTO) => {
    const merged = mergeLandingData(dto.landingData)
    const dbTrainings = dto.allTrainings || []
    const storedItems = Array.isArray(merged.promotion.showcaseItems)
      ? merged.promotion.showcaseItems
      : []

    setAllTrainings(dbTrainings)
    setFeaturedEnabled(merged.sections.featuredTraining)
    setPromotionEnabled(merged.sections.promotion)
    setFeaturedData(merged.featuredTraining)
    setPromotionData(merged.promotion)

    if (storedItems.length > 0) {
      setShowcaseItems(storedItems)
      setIsUsingDefaultFallback(false)
    } else {
      const defaults = buildDefaultShowcaseFromDb(dbTrainings)
      setShowcaseItems(defaults)
      setIsUsingDefaultFallback(defaults.length > 0)
    }
  }, [])

  const fetchData = useCallback(async () => {
    try {
      setLoading(true)
      setErrorMessage(null)
      const res = await fetch('/api/admin/cms/trainings-showcase', {
        cache: 'no-store',
        credentials: 'include'
      })
      const json = await res.json().catch(() => null)

      if (!res.ok || !json?.success || !json?.data) {
        throw new Error(json?.message || 'Gagal memuat data showcase pelatihan.')
      }

      applyPayload(json.data as TrainingsShowcaseAdminDTO)
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal memuat data showcase pelatihan.'
      setErrorMessage(msg)
    } finally {
      setLoading(false)
    }
  }, [applyPayload])

  useEffect(() => {
    void fetchData()
  }, [fetchData])

  const trainingMap = useMemo(() => {
    return new Map(allTrainings.map(t => [t.id, t]))
  }, [allTrainings])

  const showcaseMap = useMemo(() => {
    return new Map(showcaseItems.map(item => [item.trainingId, item]))
  }, [showcaseItems])

  const selectedIds = useMemo(() => new Set(showcaseItems.map(i => i.trainingId)), [showcaseItems])

  const filteredCatalogTrainings = useMemo(() => {
    const keyword = catalogSearch.trim().toLowerCase()

    return allTrainings.filter(t => {
      const isSelected = selectedIds.has(t.id)

      if (catalogFilter === 'SELECTED' && !isSelected) return false
      if (catalogFilter === 'UNSELECTED' && isSelected) return false
      if (catalogFilter === 'OPEN' && !(t.status === 'OPEN' && t.registrationOpen)) return false
      if (
        catalogFilter === 'COMING_SOON_CANDIDATE' &&
        t.status !== 'DRAFT' &&
        showcaseMap.get(t.id)?.showcaseStatus !== 'COMING_SOON'
      ) {
        return false
      }

      if (!keyword) return true

      return [t.title, t.code, t.categoryName, t.trainerName, t.batchLabel]
        .filter(Boolean)
        .some(val => String(val).toLowerCase().includes(keyword))
    })
  }, [allTrainings, catalogFilter, catalogSearch, selectedIds, showcaseMap])

  const stats = useMemo(() => {
    let liveNow = 0
    let comingSoon = 0
    let scheduled = 0

    for (const item of showcaseItems) {
      const sched = getScheduleLiveStatus(item)
      if (sched.isLiveNow) liveNow++
      if (sched.label === 'Terjadwal Tayang') scheduled++

      const t = trainingMap.get(item.trainingId)
      const isComingSoon =
        item.showcaseStatus === 'COMING_SOON' ||
        (item.showcaseStatus === 'AUTO' && !(t?.status === 'OPEN' && t?.registrationOpen))
      if (item.enabled && isComingSoon) comingSoon++
    }

    return {
      total: showcaseItems.length,
      liveNow,
      comingSoon,
      scheduled
    }
  }, [showcaseItems, trainingMap])

  const handleAddTraining = (
    training: ShowcaseAdminTrainingOption,
    mode?: ShowcaseStatusMode
  ) => {
    const existing = showcaseMap.get(training.id)
    const targetMode: ShowcaseStatusMode =
      mode || (training.status === 'DRAFT' ? 'COMING_SOON' : 'AUTO')

    if (existing) {
      handleUpdateItem(training.id, {
        enabled: true,
        showcaseStatus: targetMode,
        promoBadge:
          targetMode === 'COMING_SOON' && !existing.promoBadge
            ? 'Segera Hadir'
            : existing.promoBadge
      })
      notify.success(`"${training.title}" diperbarui ke mode ${targetMode === 'COMING_SOON' ? 'Coming Soon' : 'Promosi'}.`)
      return
    }

    const newItem: ShowcaseTrainingConfigItem = {
      trainingId: training.id,
      enabled: true,
      sortOrder: showcaseItems.length,
      showcaseStatus: targetMode,
      promoBadge: targetMode === 'COMING_SOON' ? 'Segera Hadir' : '',
      customDescription: '',
      publishStartAt: null,
      publishEndAt: null,
      comingSoonReleaseAt: training.registrationStart || training.startDate || null,
      ctaLabel: ''
    }

    setShowcaseItems(prev => [...prev, newItem])
    notify.success(
      `"${training.title}" ditambahkan ke showcase${targetMode === 'COMING_SOON' ? ' (Coming Soon)' : ''}. Klik Simpan Showcase untuk menerapkan.`
    )
  }

  const handleUpdateItem = (
    trainingId: string,
    patch: Partial<ShowcaseTrainingConfigItem>
  ) => {
    setShowcaseItems(prev =>
      prev.map(item => (item.trainingId === trainingId ? { ...item, ...patch } : item))
    )
  }

  const handleMoveItem = (index: number, direction: -1 | 1) => {
    const nextIndex = index + direction
    if (nextIndex < 0 || nextIndex >= showcaseItems.length) return

    setShowcaseItems(prev => {
      const copy = [...prev]
      const [moved] = copy.splice(index, 1)
      copy.splice(nextIndex, 0, moved)
      return copy.map((item, idx) => ({ ...item, sortOrder: idx }))
    })
  }

  const handleRemoveItem = (trainingId: string) => {
    const t = trainingMap.get(trainingId)
    setShowcaseItems(prev =>
      prev
        .filter(item => item.trainingId !== trainingId)
        .map((item, idx) => ({ ...item, sortOrder: idx }))
    )
    if (t) {
      notify.info(`"${t.title}" dilepas dari daftar showcase.`)
    }
  }

  const handleUpdateFeaturedCard = (
    index: number,
    patch: Partial<FeaturedTrainingItemCms>
  ) => {
    setFeaturedData(prev => ({
      ...prev,
      items: prev.items.map((item, idx) => (idx === index ? { ...item, ...patch } : item))
    }))
  }

  const handleSave = async () => {
    try {
      setSaving(true)
      const res = await fetch('/api/admin/cms/trainings-showcase', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          featuredTrainingEnabled: featuredEnabled,
          promotionEnabled,
          featuredTraining: featuredData,
          promotion: {
            ...promotionData,
            showcaseItems
          },
          showcaseItems,
          syncFeaturedFlag
        })
      })

      const json = await res.json().catch(() => null)
      if (!res.ok || !json?.success || !json?.data) {
        throw new Error(json?.message || 'Gagal menyimpan konfigurasi showcase.')
      }

      applyPayload(json.data as TrainingsShowcaseAdminDTO)
      setIsUsingDefaultFallback(false)
      notify.success(
        json.message || 'Konfigurasi showcase pelatihan & jadwal tayang berhasil disimpan.'
      )
    } catch (err) {
      notify.error(err instanceof Error ? err.message : 'Gagal menyimpan konfigurasi showcase.')
    } finally {
      setSaving(false)
    }
  }

  const handleTabChange = (_event: SyntheticEvent, value: string) => {
    setActiveTab(value)
  }

  if (loading) {
    return (
      <Grid container spacing={6}>
        <Grid size={{ xs: 12 }}>
          <Skeleton variant='rounded' height={110} />
        </Grid>
        <Grid size={{ xs: 12 }}>
          <Skeleton variant='rounded' height={460} />
        </Grid>
      </Grid>
    )
  }

  return (
    <Grid container spacing={6}>
      {/* HEADER */}
      <Grid size={{ xs: 12 }}>
        <Card>
          <CardContent className='flex flex-wrap items-center justify-between gap-4'>
            <div>
              <Typography variant='h5' fontWeight={700}>
                Pelatihan & Promosi Landing Page
              </Typography>
              <Typography variant='body2' color='text.secondary'>
                Pilih pelatihan langsung lewat kartu di bawah untuk tampil di beranda, atur status{' '}
                <strong>Coming Soon (Segera Hadir)</strong>, badge promo, dan tanggal tayangnya.
              </Typography>
            </div>

            <div className='flex flex-wrap items-center gap-2.5'>
              <Button
                component={Link}
                href='/#promotion'
                target='_blank'
                variant='tonal'
                color='secondary'
                startIcon={<i className='tabler-external-link' />}
              >
                Lihat Landing Page
              </Button>
              <Button
                variant='contained'
                disabled={saving}
                onClick={() => void handleSave()}
                startIcon={<i className='tabler-device-floppy' />}
              >
                {saving ? 'Menyimpan...' : 'Simpan Showcase'}
              </Button>
            </div>
          </CardContent>
          {saving && <LinearProgress />}
        </Card>
      </Grid>

      {errorMessage && (
        <Grid size={{ xs: 12 }}>
          <Alert
            severity='error'
            action={
              <Button color='inherit' size='small' onClick={() => void fetchData()}>
                Muat Ulang
              </Button>
            }
          >
            {errorMessage}
          </Alert>
        </Grid>
      )}

      {isUsingDefaultFallback && (
        <Grid size={{ xs: 12 }}>
          <Alert severity='info' variant='outlined'>
            Daftar showcase di bawah otomatis menampilkan pelatihan yang saat ini aktif sebagai{' '}
            <strong>Unggulan & Terpublikasi</strong> di Landing Page. Ubah pilihan kartu, tambah
            item <strong>Coming Soon</strong>, atau atur tanggal tayangnya lalu klik{' '}
            <strong>Simpan Showcase</strong>.
          </Alert>
        </Grid>
      )}

      {/* STATISTIK RINGKAS */}
      <Grid size={{ xs: 12, sm: 6, md: 3 }}>
        <Card>
          <CardContent className='flex items-center justify-between gap-3'>
            <div>
              <Typography variant='body2' color='text.secondary'>
                Terpilih di Showcase
              </Typography>
              <Typography variant='h4' fontWeight={700}>
                {stats.total}
              </Typography>
            </div>
            <CustomAvatar skin='light' color='primary' variant='rounded' size={44}>
              <i className='tabler-layout-cards text-[22px]' />
            </CustomAvatar>
          </CardContent>
        </Card>
      </Grid>

      <Grid size={{ xs: 12, sm: 6, md: 3 }}>
        <Card>
          <CardContent className='flex items-center justify-between gap-3'>
            <div>
              <Typography variant='body2' color='text.secondary'>
                Sedang Tayang Aktif
              </Typography>
              <Typography variant='h4' fontWeight={700} color='success.main'>
                {stats.liveNow}
              </Typography>
            </div>
            <CustomAvatar skin='light' color='success' variant='rounded' size={44}>
              <i className='tabler-broadcast text-[22px]' />
            </CustomAvatar>
          </CardContent>
        </Card>
      </Grid>

      <Grid size={{ xs: 12, sm: 6, md: 3 }}>
        <Card>
          <CardContent className='flex items-center justify-between gap-3'>
            <div>
              <Typography variant='body2' color='text.secondary'>
                Mode Coming Soon
              </Typography>
              <Typography variant='h4' fontWeight={700} color='warning.main'>
                {stats.comingSoon}
              </Typography>
            </div>
            <CustomAvatar skin='light' color='warning' variant='rounded' size={44}>
              <i className='tabler-hourglass-high text-[22px]' />
            </CustomAvatar>
          </CardContent>
        </Card>
      </Grid>

      <Grid size={{ xs: 12, sm: 6, md: 3 }}>
        <Card>
          <CardContent className='flex items-center justify-between gap-3'>
            <div>
              <Typography variant='body2' color='text.secondary'>
                Terjadwal Tayang
              </Typography>
              <Typography variant='h4' fontWeight={700} color='info.main'>
                {stats.scheduled}
              </Typography>
            </div>
            <CustomAvatar skin='light' color='info' variant='rounded' size={44}>
              <i className='tabler-calendar-clock text-[22px]' />
            </CustomAvatar>
          </CardContent>
        </Card>
      </Grid>

      {/* KONTEN TABS */}
      <Grid size={{ xs: 12 }}>
        <TabContext value={activeTab}>
          <Card>
            <CardContent>
              <CustomTabList onChange={handleTabChange} pill='true' variant='scrollable'>
                <Tab
                  value='showcase'
                  label={`Katalog & Pengaturan Tayang (${showcaseItems.length})`}
                  icon={<i className='tabler-sparkles' />}
                  iconPosition='start'
                />
                <Tab
                  value='sections'
                  label='Header Section & Kategori Pilihan'
                  icon={<i className='tabler-layout-navbar' />}
                  iconPosition='start'
                />
              </CustomTabList>

              {/* TAB 1: KATALOG CARD PILIHAN + PENGATURAN JADWAL TAYANG */}
              <TabPanel value='showcase' className='px-0 pb-0 pt-5'>
                <div className='flex flex-col gap-6'>
                  {/* BAGIAN A: KATALOG CARD DATABASE */}
                  <Box className='rounded-xl border border-divider p-4 sm:p-5'>
                    <div className='flex flex-wrap items-center justify-between gap-3 mb-4'>
                      <div>
                        <Typography variant='h6' fontWeight={700}>
                          Pilih Pelatihan dari Database ({allTrainings.length})
                        </Typography>
                        <Typography variant='body2' color='text.secondary'>
                          Klik tombol pada kartu pelatihan untuk menampilkan di beranda atau
                          jadikan promo <strong>Coming Soon</strong>.
                        </Typography>
                      </div>

                      <FormControlLabel
                        control={
                          <Switch
                            size='small'
                            checked={syncFeaturedFlag}
                            onChange={e => setSyncFeaturedFlag(e.target.checked)}
                          />
                        }
                        label={
                          <Typography variant='caption'>
                            Tandai Unggulan di tabel Pelatihan
                          </Typography>
                        }
                      />
                    </div>

                    {/* Search & Filter Pills */}
                    <div className='flex flex-col md:flex-row md:items-center justify-between gap-3 mb-5'>
                      <CustomTextField
                        size='small'
                        value={catalogSearch}
                        onChange={e => setCatalogSearch(e.target.value)}
                        placeholder='Cari judul, kode, kategori, atau nama pelatih...'
                        className='min-is-[280px] md:max-is-[380px]'
                        InputProps={{
                          startAdornment: (
                            <InputAdornment position='start'>
                              <i className='tabler-search text-[18px]' />
                            </InputAdornment>
                          )
                        }}
                      />

                      <div className='flex flex-wrap items-center gap-2'>
                        {(
                          [
                            { key: 'ALL', label: `Semua (${allTrainings.length})` },
                            { key: 'SELECTED', label: `Terpilih (${selectedIds.size})` },
                            {
                              key: 'UNSELECTED',
                              label: `Belum Dipilih (${Math.max(0, allTrainings.length - selectedIds.size)})`
                            },
                            { key: 'OPEN', label: 'Pendaftaran Dibuka' },
                            { key: 'COMING_SOON_CANDIDATE', label: 'Draft / Coming Soon' }
                          ] as { key: CatalogFilter; label: string }[]
                        ).map(filter => (
                          <Chip
                            key={filter.key}
                            clickable
                            size='small'
                            label={filter.label}
                            color={catalogFilter === filter.key ? 'primary' : 'default'}
                            variant={catalogFilter === filter.key ? 'filled' : 'outlined'}
                            onClick={() => setCatalogFilter(filter.key)}
                          />
                        ))}
                      </div>
                    </div>

                    {filteredCatalogTrainings.length === 0 ? (
                      <Alert severity='info' variant='outlined'>
                        Tidak ada pelatihan yang cocok dengan filter atau pencarian tersebut.
                      </Alert>
                    ) : (
                      <Grid container spacing={4}>
                        {filteredCatalogTrainings.map(training => {
                          const selectedItem = showcaseMap.get(training.id)
                          const isSelected = Boolean(selectedItem)
                          const isComingSoonSelected =
                            selectedItem?.showcaseStatus === 'COMING_SOON'
                          const imgSrc = (training.bannerUrl || training.coverUrl || '').trim()
                          const statusMeta = TRAINING_STATUS_META[training.status] || {
                            label: training.status,
                            color: 'secondary' as ThemeColor
                          }

                          return (
                            <Grid key={training.id} size={{ xs: 12, sm: 6, lg: 4 }}>
                              <Card
                                variant='outlined'
                                sx={{
                                  height: '100%',
                                  display: 'flex',
                                  flexDirection: 'column',
                                  borderWidth: isSelected ? 2 : 1,
                                  borderColor: isSelected
                                    ? isComingSoonSelected
                                      ? 'warning.main'
                                      : 'primary.main'
                                    : 'divider',
                                  transition: 'all 180ms ease'
                                }}
                              >
                                {/* Gambar / Fallback Cover */}
                                <Box className='relative bs-[148px] bg-actionHover overflow-hidden'>
                                  {imgSrc ? (
                                    <img
                                      src={imgSrc}
                                      alt={training.title}
                                      className='is-full bs-full object-cover'
                                    />
                                  ) : (
                                    <div className='flex flex-col items-center justify-center is-full bs-full gap-1.5 text-textSecondary'>
                                      <i className='tabler-school text-[34px] opacity-60' />
                                      <Typography variant='caption'>
                                        {training.categoryName || 'Pelatihan DISKOP'}
                                      </Typography>
                                    </div>
                                  )}

                                  <div className='absolute top-2.5 start-2.5 flex flex-wrap gap-1.5'>
                                    <Chip
                                      size='small'
                                      color={statusMeta.color}
                                      label={statusMeta.label}
                                    />
                                    {training.categoryName && (
                                      <Chip
                                        size='small'
                                        variant='filled'
                                        color='primary'
                                        label={training.categoryName}
                                      />
                                    )}
                                  </div>

                                  {isSelected && (
                                    <div className='absolute bottom-2.5 end-2.5'>
                                      <Chip
                                        size='small'
                                        color={isComingSoonSelected ? 'warning' : 'success'}
                                        icon={
                                          <i
                                            className={
                                              isComingSoonSelected
                                                ? 'tabler-hourglass-high text-sm'
                                                : 'tabler-check text-sm'
                                            }
                                          />
                                        }
                                        label={
                                          isComingSoonSelected
                                            ? 'Terpilih • Coming Soon'
                                            : 'Terpilih di Beranda'
                                        }
                                      />
                                    </div>
                                  )}
                                </Box>

                                <CardContent className='flex flex-col gap-2.5 flex-1'>
                                  <div>
                                    <Typography
                                      variant='subtitle1'
                                      fontWeight={700}
                                      className='line-clamp-2'
                                    >
                                      {training.title}
                                    </Typography>
                                    <Typography variant='caption' color='text.secondary'>
                                      {training.code}
                                      {training.batchLabel ? ` · ${training.batchLabel}` : ''}
                                    </Typography>
                                  </div>

                                  <Typography
                                    variant='body2'
                                    color='text.secondary'
                                    className='line-clamp-2'
                                  >
                                    {training.promotionDescription || training.shortDescription}
                                  </Typography>

                                  <div className='flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-textSecondary mt-auto pt-1'>
                                    <span className='inline-flex items-center gap-1'>
                                      <i className='tabler-calendar text-[14px]' />
                                      {formatDisplayDate(training.startDate)}
                                    </span>
                                    <span className='inline-flex items-center gap-1'>
                                      <i className='tabler-users text-[14px]' />
                                      {training.registeredCount}/{training.quota}
                                    </span>
                                    {training.trainerName && (
                                      <span className='inline-flex items-center gap-1 truncate'>
                                        <i className='tabler-user text-[14px]' />
                                        {training.trainerName}
                                      </span>
                                    )}
                                  </div>

                                  <Divider className='my-1' />

                                  <div className='flex items-center gap-2'>
                                    {isSelected ? (
                                      <>
                                        <Button
                                          size='small'
                                          fullWidth
                                          variant='tonal'
                                          color={isComingSoonSelected ? 'primary' : 'warning'}
                                          onClick={() =>
                                            handleAddTraining(
                                              training,
                                              isComingSoonSelected ? 'OPEN' : 'COMING_SOON'
                                            )
                                          }
                                          startIcon={
                                            <i
                                              className={
                                                isComingSoonSelected
                                                  ? 'tabler-bolt'
                                                  : 'tabler-hourglass'
                                              }
                                            />
                                          }
                                        >
                                          {isComingSoonSelected ? 'Jadikan Aktif' : 'Set Coming Soon'}
                                        </Button>
                                        <Button
                                          size='small'
                                          variant='outlined'
                                          color='error'
                                          onClick={() => handleRemoveItem(training.id)}
                                          startIcon={<i className='tabler-x' />}
                                        >
                                          Lepas
                                        </Button>
                                      </>
                                    ) : (
                                      <>
                                        <Button
                                          size='small'
                                          fullWidth
                                          variant='contained'
                                          onClick={() => handleAddTraining(training, 'AUTO')}
                                          startIcon={<i className='tabler-plus' />}
                                        >
                                          Tampilkan
                                        </Button>
                                        <Button
                                          size='small'
                                          variant='tonal'
                                          color='warning'
                                          onClick={() =>
                                            handleAddTraining(training, 'COMING_SOON')
                                          }
                                          startIcon={<i className='tabler-hourglass' />}
                                        >
                                          Coming Soon
                                        </Button>
                                      </>
                                    )}
                                  </div>
                                </CardContent>
                              </Card>
                            </Grid>
                          )
                        })}
                      </Grid>
                    )}
                  </Box>

                  {/* BAGIAN B: PENGATURAN DETAIL ITEM TERPILIH (COMING SOON & JADWAL TAYANG) */}
                  <div className='flex flex-col gap-3'>
                    <div className='flex flex-wrap items-center justify-between gap-2'>
                      <div>
                        <Typography variant='h6' fontWeight={700}>
                          Pengaturan Urutan, Mode Coming Soon & Tanggal Tayang ({showcaseItems.length})
                        </Typography>
                        <Typography variant='body2' color='text.secondary'>
                          Atur urutan tampil kartu di carousel beranda, badge promosi, tanggal rilis
                          Coming Soon, serta kapan kartu mulai dan selesai ditayangkan.
                        </Typography>
                      </div>
                    </div>

                    {showcaseItems.length === 0 ? (
                      <Alert severity='warning' variant='outlined'>
                        Belum ada pelatihan terpilih di atas. Klik <strong>Tampilkan</strong> atau{' '}
                        <strong>Coming Soon</strong> pada salah satu kartu pelatihan untuk
                        mengatur jadwal tayang dan promosinya.
                      </Alert>
                    ) : (
                      <div className='flex flex-col gap-4'>
                        {showcaseItems.map((item, idx) => {
                          const training = trainingMap.get(item.trainingId)
                          const scheduleState = getScheduleLiveStatus(item)
                          const imgSrc = training?.bannerUrl || training?.coverUrl || ''
                          const statusMeta = training
                            ? TRAINING_STATUS_META[training.status] || {
                                label: training.status,
                                color: 'secondary' as ThemeColor
                              }
                            : { label: 'Tidak Ditemukan', color: 'error' as ThemeColor }

                          return (
                            <Card key={item.trainingId} variant='outlined'>
                              <CardContent className='flex flex-col gap-4'>
                                <div className='flex flex-wrap items-start justify-between gap-3'>
                                  <div className='flex items-start gap-3 min-w-0 flex-1'>
                                    {imgSrc ? (
                                      <img
                                        src={imgSrc}
                                        alt={training?.title || 'Preview'}
                                        className='bs-16 is-24 rounded-lg object-cover border border-divider shrink-0'
                                      />
                                    ) : (
                                      <CustomAvatar
                                        skin='light'
                                        color='primary'
                                        variant='rounded'
                                        sx={{ width: 96, height: 64 }}
                                      >
                                        <i className='tabler-school text-[26px]' />
                                      </CustomAvatar>
                                    )}

                                    <div className='min-w-0'>
                                      <div className='flex flex-wrap items-center gap-2'>
                                        <Chip
                                          size='small'
                                          color='primary'
                                          variant='tonal'
                                          label={`Urutan #${idx + 1}`}
                                        />
                                        <Chip
                                          size='small'
                                          color={scheduleState.color}
                                          variant='tonal'
                                          label={scheduleState.label}
                                        />
                                        <Chip
                                          size='small'
                                          color={statusMeta.color}
                                          variant='outlined'
                                          label={`DB: ${statusMeta.label}`}
                                        />
                                        {item.showcaseStatus === 'COMING_SOON' && (
                                          <Chip
                                            size='small'
                                            color='warning'
                                            label={item.promoBadge || 'Segera Hadir'}
                                          />
                                        )}
                                      </div>

                                      <Typography variant='h6' className='mt-1'>
                                        {training?.title || `Pelatihan (${item.trainingId})`}
                                      </Typography>

                                      <Typography variant='caption' color='text.secondary'>
                                        {training?.code || item.trainingId}
                                        {training?.categoryName ? ` · ${training.categoryName}` : ''}
                                        {training?.trainerName
                                          ? ` · Pelatih: ${training.trainerName}`
                                          : ''}
                                      </Typography>
                                    </div>
                                  </div>

                                  <div className='flex items-center gap-1'>
                                    <FormControlLabel
                                      control={
                                        <Switch
                                          size='small'
                                          checked={item.enabled}
                                          onChange={e =>
                                            handleUpdateItem(item.trainingId, {
                                              enabled: e.target.checked
                                            })
                                          }
                                        />
                                      }
                                      label={<Typography variant='caption'>Tayang</Typography>}
                                    />
                                    <Tooltip title='Geser Naik'>
                                      <span>
                                        <IconButton
                                          size='small'
                                          disabled={idx === 0}
                                          onClick={() => handleMoveItem(idx, -1)}
                                        >
                                          <i className='tabler-arrow-up' />
                                        </IconButton>
                                      </span>
                                    </Tooltip>
                                    <Tooltip title='Geser Turun'>
                                      <span>
                                        <IconButton
                                          size='small'
                                          disabled={idx === showcaseItems.length - 1}
                                          onClick={() => handleMoveItem(idx, 1)}
                                        >
                                          <i className='tabler-arrow-down' />
                                        </IconButton>
                                      </span>
                                    </Tooltip>
                                    <Tooltip title='Lepas dari Showcase'>
                                      <IconButton
                                        size='small'
                                        color='error'
                                        onClick={() => handleRemoveItem(item.trainingId)}
                                      >
                                        <i className='tabler-trash' />
                                      </IconButton>
                                    </Tooltip>
                                  </div>
                                </div>

                                <Divider />

                                <Grid container spacing={3}>
                                  <Grid size={{ xs: 12, md: 4 }}>
                                    <CustomTextField
                                      select
                                      fullWidth
                                      size='small'
                                      label='Mode Promosi di Landing Page'
                                      value={item.showcaseStatus}
                                      onChange={e => {
                                        const nextMode = e.target.value as ShowcaseStatusMode
                                        handleUpdateItem(item.trainingId, {
                                          showcaseStatus: nextMode,
                                          promoBadge:
                                            nextMode === 'COMING_SOON' && !item.promoBadge
                                              ? 'Segera Hadir'
                                              : item.promoBadge
                                        })
                                      }}
                                    >
                                      <MenuItem value='AUTO'>
                                        Otomatis (Ikuti Status Database)
                                      </MenuItem>
                                      <MenuItem value='OPEN'>
                                        Promosi Aktif (Pendaftaran Dibuka)
                                      </MenuItem>
                                      <MenuItem value='COMING_SOON'>
                                        Coming Soon (Segera Hadir / Teaser)
                                      </MenuItem>
                                    </CustomTextField>
                                  </Grid>

                                  <Grid size={{ xs: 12, md: 4 }}>
                                    <CustomTextField
                                      fullWidth
                                      size='small'
                                      label='Label Badge Kartu (Opsional)'
                                      placeholder={
                                        item.showcaseStatus === 'COMING_SOON'
                                          ? 'Segera Hadir'
                                          : 'Pendaftaran Dibuka / Batch Baru'
                                      }
                                      value={item.promoBadge}
                                      onChange={e =>
                                        handleUpdateItem(item.trainingId, {
                                          promoBadge: e.target.value
                                        })
                                      }
                                    />
                                  </Grid>

                                  <Grid size={{ xs: 12, md: 4 }}>
                                    <CustomTextField
                                      fullWidth
                                      size='small'
                                      label='Label Tombol CTA (Opsional)'
                                      placeholder={
                                        item.showcaseStatus === 'COMING_SOON'
                                          ? 'Info & Jadwal Rilis'
                                          : 'Daftar Sekarang'
                                      }
                                      value={item.ctaLabel}
                                      onChange={e =>
                                        handleUpdateItem(item.trainingId, {
                                          ctaLabel: e.target.value
                                        })
                                      }
                                    />
                                  </Grid>

                                  <Grid size={{ xs: 12, md: 4 }}>
                                    <CustomTextField
                                      fullWidth
                                      size='small'
                                      type='datetime-local'
                                      label='Mulai Tayang di Landing Page'
                                      value={toLocalInput(item.publishStartAt)}
                                      onChange={e =>
                                        handleUpdateItem(item.trainingId, {
                                          publishStartAt: fromLocalInput(e.target.value)
                                        })
                                      }
                                      InputLabelProps={{ shrink: true }}
                                      helperText='Kosongkan jika langsung tayang'
                                    />
                                  </Grid>

                                  <Grid size={{ xs: 12, md: 4 }}>
                                    <CustomTextField
                                      fullWidth
                                      size='small'
                                      type='datetime-local'
                                      label='Selesai Tayang di Landing Page'
                                      value={toLocalInput(item.publishEndAt)}
                                      onChange={e =>
                                        handleUpdateItem(item.trainingId, {
                                          publishEndAt: fromLocalInput(e.target.value)
                                        })
                                      }
                                      InputLabelProps={{ shrink: true }}
                                      helperText='Otomatis sembunyi setelah tanggal ini'
                                    />
                                  </Grid>

                                  <Grid size={{ xs: 12, md: 4 }}>
                                    <CustomTextField
                                      fullWidth
                                      size='small'
                                      type='datetime-local'
                                      label='Perkiraan Tanggal Rilis (Coming Soon)'
                                      value={toLocalInput(item.comingSoonReleaseAt)}
                                      onChange={e =>
                                        handleUpdateItem(item.trainingId, {
                                          comingSoonReleaseAt: fromLocalInput(e.target.value)
                                        })
                                      }
                                      InputLabelProps={{ shrink: true }}
                                      helperText='Tampil sebagai "Rilis ..." saat mode Coming Soon'
                                    />
                                  </Grid>

                                  <Grid size={{ xs: 12 }}>
                                    <CustomTextField
                                      fullWidth
                                      size='small'
                                      multiline
                                      minRows={2}
                                      label='Deskripsi Promosi Kustom (Opsional)'
                                      placeholder={
                                        training?.promotionDescription ||
                                        training?.shortDescription ||
                                        'Ringkasan promosi singkat yang tampil di kartu beranda...'
                                      }
                                      value={item.customDescription}
                                      onChange={e =>
                                        handleUpdateItem(item.trainingId, {
                                          customDescription: e.target.value
                                        })
                                      }
                                    />
                                  </Grid>
                                </Grid>
                              </CardContent>
                            </Card>
                          )
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </TabPanel>

              {/* TAB 2: PENGATURAN HEADER SECTION & KATEGORI PILIHAN */}
              <TabPanel value='sections' className='px-0 pb-0 pt-5'>
                <div className='flex flex-col gap-6'>
                  <Card variant='outlined'>
                    <CardHeader
                      title='Section Carousel Pelatihan & Promosi'
                      subheader='Atur visibilitas, teks headline, autoplay slider, dan tombol lihat semua'
                      action={
                        <FormControlLabel
                          control={
                            <Switch
                              checked={promotionEnabled}
                              onChange={e => setPromotionEnabled(e.target.checked)}
                            />
                          }
                          label={promotionEnabled ? 'Section Aktif' : 'Disembunyikan'}
                        />
                      }
                    />
                    <Divider />
                    <CardContent>
                      <Grid container spacing={4}>
                        <Grid size={{ xs: 12, md: 4 }}>
                          <CustomTextField
                            fullWidth
                            label='Badge Section'
                            value={promotionData.badge}
                            onChange={e =>
                              setPromotionData(prev => ({ ...prev, badge: e.target.value }))
                            }
                          />
                        </Grid>
                        <Grid size={{ xs: 12, md: 4 }}>
                          <CustomTextField
                            fullWidth
                            label='Judul Highlight'
                            value={promotionData.headingHighlight}
                            onChange={e =>
                              setPromotionData(prev => ({
                                ...prev,
                                headingHighlight: e.target.value
                              }))
                            }
                          />
                        </Grid>
                        <Grid size={{ xs: 12, md: 4 }}>
                          <CustomTextField
                            fullWidth
                            label='Judul Suffix'
                            value={promotionData.headingSuffix}
                            onChange={e =>
                              setPromotionData(prev => ({ ...prev, headingSuffix: e.target.value }))
                            }
                          />
                        </Grid>
                        <Grid size={{ xs: 12 }}>
                          <CustomTextField
                            fullWidth
                            multiline
                            minRows={2}
                            label='Subjudul Section'
                            value={promotionData.subheading}
                            onChange={e =>
                              setPromotionData(prev => ({ ...prev, subheading: e.target.value }))
                            }
                          />
                        </Grid>
                        <Grid size={{ xs: 12, md: 4 }}>
                          <CustomTextField
                            fullWidth
                            label='Label Tombol Lihat Semua'
                            value={promotionData.viewAllLabel}
                            onChange={e =>
                              setPromotionData(prev => ({ ...prev, viewAllLabel: e.target.value }))
                            }
                          />
                        </Grid>
                        <Grid size={{ xs: 12, md: 4 }}>
                          <CustomTextField
                            fullWidth
                            label='URL Tombol Lihat Semua'
                            value={promotionData.viewAllHref}
                            onChange={e =>
                              setPromotionData(prev => ({ ...prev, viewAllHref: e.target.value }))
                            }
                          />
                        </Grid>
                        <Grid size={{ xs: 12, md: 4 }} className='flex items-center'>
                          <FormControlLabel
                            control={
                              <Switch
                                checked={promotionData.autoplay}
                                onChange={e =>
                                  setPromotionData(prev => ({ ...prev, autoplay: e.target.checked }))
                                }
                              />
                            }
                            label='Autoplay Carousel Otomatis'
                          />
                        </Grid>
                      </Grid>
                    </CardContent>
                  </Card>

                  <Card variant='outlined'>
                    <CardHeader
                      title='Section Kategori / Pelatihan Pilihan'
                      subheader='Kartu ikon bidang pelatihan utama yang tampil sebelum carousel promosi'
                      action={
                        <FormControlLabel
                          control={
                            <Switch
                              checked={featuredEnabled}
                              onChange={e => setFeaturedEnabled(e.target.checked)}
                            />
                          }
                          label={featuredEnabled ? 'Section Aktif' : 'Disembunyikan'}
                        />
                      }
                    />
                    <Divider />
                    <CardContent className='flex flex-col gap-5'>
                      <Grid container spacing={4}>
                        <Grid size={{ xs: 12, md: 3 }}>
                          <CustomTextField
                            fullWidth
                            label='Badge'
                            value={featuredData.badge}
                            onChange={e =>
                              setFeaturedData(prev => ({ ...prev, badge: e.target.value }))
                            }
                          />
                        </Grid>
                        <Grid size={{ xs: 12, md: 3 }}>
                          <CustomTextField
                            fullWidth
                            label='Judul Prefix'
                            value={featuredData.headingPrefix}
                            onChange={e =>
                              setFeaturedData(prev => ({ ...prev, headingPrefix: e.target.value }))
                            }
                          />
                        </Grid>
                        <Grid size={{ xs: 12, md: 3 }}>
                          <CustomTextField
                            fullWidth
                            label='Judul Highlight'
                            value={featuredData.headingHighlight}
                            onChange={e =>
                              setFeaturedData(prev => ({
                                ...prev,
                                headingHighlight: e.target.value
                              }))
                            }
                          />
                        </Grid>
                        <Grid size={{ xs: 12, md: 3 }}>
                          <CustomTextField
                            fullWidth
                            label='Judul Suffix'
                            value={featuredData.headingSuffix}
                            onChange={e =>
                              setFeaturedData(prev => ({ ...prev, headingSuffix: e.target.value }))
                            }
                          />
                        </Grid>
                        <Grid size={{ xs: 12 }}>
                          <CustomTextField
                            fullWidth
                            label='Subjudul'
                            value={featuredData.subheading}
                            onChange={e =>
                              setFeaturedData(prev => ({ ...prev, subheading: e.target.value }))
                            }
                          />
                        </Grid>
                      </Grid>

                      <Divider />

                      <Grid container spacing={4}>
                        {featuredData.items.map((card, idx) => (
                          <Grid key={idx} size={{ xs: 12, md: 6 }}>
                            <Box className='rounded-lg border border-divider p-3.5 flex flex-col gap-3'>
                              <Typography variant='subtitle2' fontWeight={600}>
                                Kartu Bidang #{idx + 1}
                              </Typography>
                              <CustomTextField
                                select
                                fullWidth
                                size='small'
                                label='Ikon'
                                value={card.iconKey}
                                onChange={e =>
                                  handleUpdateFeaturedCard(idx, {
                                    iconKey: e.target.value as FeaturedTrainingItemCms['iconKey']
                                  })
                                }
                              >
                                {FEATURED_ICON_OPTIONS.map(opt => (
                                  <MenuItem key={opt.value} value={opt.value}>
                                    {opt.label}
                                  </MenuItem>
                                ))}
                              </CustomTextField>
                              <CustomTextField
                                fullWidth
                                size='small'
                                label='Judul Kartu'
                                value={card.title}
                                onChange={e =>
                                  handleUpdateFeaturedCard(idx, { title: e.target.value })
                                }
                              />
                              <CustomTextField
                                fullWidth
                                size='small'
                                multiline
                                minRows={2}
                                label='Deskripsi Singkat'
                                value={card.description}
                                onChange={e =>
                                  handleUpdateFeaturedCard(idx, { description: e.target.value })
                                }
                              />
                            </Box>
                          </Grid>
                        ))}
                      </Grid>
                    </CardContent>
                  </Card>
                </div>
              </TabPanel>
            </CardContent>
          </Card>
        </TabContext>
      </Grid>
    </Grid>
  )
}
