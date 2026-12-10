'use client'

// React Imports
import { useEffect, useMemo, useRef, useState } from 'react'

// Next Imports
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'

// MUI Imports
import Typography from '@mui/material/Typography'
import Chip from '@mui/material/Chip'
import Button from '@mui/material/Button'
import Checkbox from '@mui/material/Checkbox'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Avatar from '@mui/material/Avatar'
import Skeleton from '@mui/material/Skeleton'
import Radio from '@mui/material/Radio'
import Drawer from '@mui/material/Drawer'
import IconButton from '@mui/material/IconButton'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import Tooltip from '@mui/material/Tooltip'

// Hook Imports
import {
  usePublicTrainings,
  type PublicActorRole
} from '@/hooks/usePublicTrainings'

// Style Imports
import styles from './styles.module.css'

// -----------------------------------------------------------------------------
// Constants
// -----------------------------------------------------------------------------

const modes = ['Offline', 'Online', 'Hybrid']
const levels = ['Pemula', 'Menengah', 'Lanjutan']
const durations = ['1–2 Hari', '3–5 Hari', '> 5 Hari']
const statuses = ['Pendaftaran Dibuka', 'Segera Dibuka']

type SortOption = 'newest' | 'quota' | 'certificate'

const SORT_LABELS: Record<SortOption, string> = {
  newest: 'Terbaru',
  quota: 'Sisa Kuota Terbanyak',
  certificate: 'Bersertifikat Dulu'
}

const ROLE_BADGE_META: Record<
  PublicActorRole,
  { label: string; color: 'default' | 'primary' | 'info' | 'warning' | 'success' }
> = {
  guest: { label: 'Mode Pengunjung', color: 'default' },
  peserta: { label: 'Peserta', color: 'primary' },
  pelatih: { label: 'Pelatih (Mode Lihat & Kelola)', color: 'info' },
  pegawai: { label: 'Pegawai (Mode Pantau & Kelola)', color: 'warning' },
  admin: { label: 'Administrator (Mode Kelola)', color: 'success' }
}

// -----------------------------------------------------------------------------
// Component
// -----------------------------------------------------------------------------

const TrainingsPage = () => {
  const searchParams = useSearchParams()
  const loadMoreRef = useRef<HTMLDivElement | null>(null)

  const search = searchParams.get('search') ?? ''

  const {
    trainings,
    loading: loadingTrainings,
    error: fetchError,
    actorRole,
    refetch,
    getTrainingAction
  } = usePublicTrainings({ search })

  const [visibleCount, setVisibleCount] = useState(6)
  const [loadingMore, setLoadingMore] = useState(false)
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false)
  const [sortBy, setSortBy] = useState<SortOption>('newest')
  const [sortAnchorEl, setSortAnchorEl] = useState<null | HTMLElement>(null)

  const [selectedCategories, setSelectedCategories] = useState<string[]>([])
  const [selectedModes, setSelectedModes] = useState<string[]>([])
  const [selectedLevels, setSelectedLevels] = useState<string[]>([])
  const [selectedStatuses, setSelectedStatuses] = useState<string[]>([])
  const [certificateOnly, setCertificateOnly] = useState(false)
  const [duration, setDuration] = useState('')

  const availableCategories = useMemo(() => {
    const unique = Array.from(
      new Set(trainings.map(item => item.category).filter(Boolean))
    )

    return unique.sort((a, b) => a.localeCompare(b, 'id'))
  }, [trainings])

  useEffect(() => {
    const handleOpenFilterEvent = () => {
      setMobileFilterOpen(true)
    }

    window.addEventListener('open-training-filter', handleOpenFilterEvent)

    return () => {
      window.removeEventListener('open-training-filter', handleOpenFilterEvent)
    }
  }, [])

  // ---------------------------------------------------------------------------
  // Filtering & Sorting
  // ---------------------------------------------------------------------------

  const filteredTrainings = useMemo(() => {
    const query = search.toLowerCase().trim()

    const matched = trainings.filter(training => {
      const matchesSearch =
        !query ||
        training.title.toLowerCase().includes(query) ||
        training.category.toLowerCase().includes(query) ||
        training.description.toLowerCase().includes(query) ||
        training.trainer.toLowerCase().includes(query)

      const matchesCategory =
        selectedCategories.length === 0 ||
        selectedCategories.includes(training.category)

      const matchesMode =
        selectedModes.length === 0 ||
        selectedModes.includes(training.mode)

      const matchesLevel =
        selectedLevels.length === 0 ||
        selectedLevels.includes(training.level)

      const matchesStatus =
        selectedStatuses.length === 0 ||
        selectedStatuses.includes(training.status)

      const matchesCertificate =
        !certificateOnly || training.certificate

      let matchesDuration = true
      const dayMatch = training.duration.match(/(\d+)/)
      const days = dayMatch ? Number(dayMatch[1]) : 1

      if (duration === '1–2 Hari') {
        matchesDuration = days >= 1 && days <= 2
      } else if (duration === '3–5 Hari') {
        matchesDuration = days >= 3 && days <= 5
      } else if (duration === '> 5 Hari') {
        matchesDuration = days > 5
      }

      return (
        matchesSearch &&
        matchesCategory &&
        matchesMode &&
        matchesLevel &&
        matchesStatus &&
        matchesCertificate &&
        matchesDuration
      )
    })

    if (sortBy === 'quota') {
      return [...matched].sort(
        (a, b) =>
          Math.max(b.quota - b.registered, 0) -
          Math.max(a.quota - a.registered, 0)
      )
    }

    if (sortBy === 'certificate') {
      return [...matched].sort(
        (a, b) => Number(b.certificate) - Number(a.certificate)
      )
    }

    return matched
  }, [
    trainings,
    search,
    selectedCategories,
    selectedModes,
    selectedLevels,
    selectedStatuses,
    certificateOnly,
    duration,
    sortBy
  ])

  // ---------------------------------------------------------------------------
  // Lazy Loading
  // ---------------------------------------------------------------------------

  const visibleTrainings = filteredTrainings.slice(0, visibleCount)
  const hasMore = visibleCount < filteredTrainings.length

  useEffect(() => {
    setVisibleCount(6)
  }, [
    search,
    selectedCategories,
    selectedModes,
    selectedLevels,
    selectedStatuses,
    certificateOnly,
    duration,
    sortBy
  ])

  useEffect(() => {
    const target = loadMoreRef.current

    if (!target || !hasMore) return

    const observer = new IntersectionObserver(
      entries => {
        if (!entries[0].isIntersecting || loadingMore) return

        setLoadingMore(true)

        setTimeout(() => {
          setVisibleCount(current =>
            Math.min(current + 6, filteredTrainings.length)
          )

          setLoadingMore(false)
        }, 300)
      },
      { rootMargin: '600px 0px' }
    )

    observer.observe(target)

    return () => observer.disconnect()
  }, [hasMore, loadingMore, filteredTrainings.length])

  // ---------------------------------------------------------------------------
  // Helpers
  // ---------------------------------------------------------------------------

  const toggleValue = (
    value: string,
    current: string[],
    setter: React.Dispatch<React.SetStateAction<string[]>>
  ) => {
    setter(
      current.includes(value)
        ? current.filter(item => item !== value)
        : [...current, value]
    )
  }

  const activeFilterCount =
    selectedCategories.length +
    selectedModes.length +
    selectedLevels.length +
    selectedStatuses.length +
    (certificateOnly ? 1 : 0) +
    (duration ? 1 : 0)

  const resetFilters = () => {
    setSelectedCategories([])
    setSelectedModes([])
    setSelectedLevels([])
    setSelectedStatuses([])
    setCertificateOnly(false)
    setDuration('')
  }

  const renderFilterBody = () => (
    <div className={styles.trainingFilter}>
      {availableCategories.length > 0 && (
        <div className={styles.trainingFilterSection}>
          <div className={styles.trainingFilterTitle}>Kategori</div>

          <div className={styles.trainingFilterOptions}>
            {availableCategories.map(category => (
              <label key={category} className={styles.trainingFilterOption}>
                <Checkbox
                  size='small'
                  checked={selectedCategories.includes(category)}
                  onChange={() =>
                    toggleValue(
                      category,
                      selectedCategories,
                      setSelectedCategories
                    )
                  }
                />

                <span>{category}</span>
              </label>
            ))}
          </div>
        </div>
      )}

      <div className={styles.trainingFilterSection}>
        <div className={styles.trainingFilterTitle}>Status</div>

        <div className={styles.trainingFilterOptions}>
          {statuses.map(status => (
            <label key={status} className={styles.trainingFilterOption}>
              <Checkbox
                size='small'
                checked={selectedStatuses.includes(status)}
                onChange={() =>
                  toggleValue(status, selectedStatuses, setSelectedStatuses)
                }
              />

              <span>{status}</span>
            </label>
          ))}
        </div>
      </div>

      <div className={styles.trainingFilterSection}>
        <div className={styles.trainingFilterTitle}>Metode</div>

        <div className={styles.trainingFilterOptions}>
          {modes.map(mode => (
            <label key={mode} className={styles.trainingFilterOption}>
              <Checkbox
                size='small'
                checked={selectedModes.includes(mode)}
                onChange={() =>
                  toggleValue(mode, selectedModes, setSelectedModes)
                }
              />

              <span>{mode}</span>
            </label>
          ))}
        </div>
      </div>

      <div className={styles.trainingFilterSection}>
        <div className={styles.trainingFilterTitle}>Tingkat</div>

        <div className={styles.trainingFilterOptions}>
          {levels.map(level => (
            <label key={level} className={styles.trainingFilterOption}>
              <Checkbox
                size='small'
                checked={selectedLevels.includes(level)}
                onChange={() =>
                  toggleValue(level, selectedLevels, setSelectedLevels)
                }
              />

              <span>{level}</span>
            </label>
          ))}
        </div>
      </div>

      <div className={styles.trainingFilterSection}>
        <div className={styles.trainingFilterTitle}>Durasi</div>

        <div className={styles.trainingFilterOptions}>
          {durations.map(item => (
            <label key={item} className={styles.trainingFilterOption}>
              <Radio
                size='small'
                checked={duration === item}
                onChange={() => setDuration(item)}
              />

              <span>{item}</span>
            </label>
          ))}
        </div>
      </div>

      <div
        className={`${styles.trainingFilterSection} ${styles.trainingFilterLast}`}
      >
        <label className={styles.trainingFilterOption}>
          <Checkbox
            size='small'
            checked={certificateOnly}
            onChange={event => setCertificateOnly(event.target.checked)}
          />

          <span>
            <strong>Sertifikat</strong>
            <small>Tersedia</small>
          </span>
        </label>
      </div>

      {activeFilterCount > 0 && (
        <button
          type='button'
          onClick={resetFilters}
          className={styles.trainingFilterReset}
        >
          <i className='tabler-refresh text-[14px]' />
          Reset semua filter
        </button>
      )}
    </div>
  )

  const roleMeta = ROLE_BADGE_META[actorRole]

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------

  return (
    <div className='min-bs-full bg-backgroundDefault'>
      <section>
        <div className='mx-auto flex w-full max-w-[1240px] gap-7 px-5 py-8 sm:px-6 lg:px-8'>
          <aside className={`${styles.trainingFilterSidebar} hidden lg:block`}>
            {renderFilterBody()}
          </aside>

          <Drawer
            anchor='left'
            open={mobileFilterOpen}
            onClose={() => setMobileFilterOpen(false)}
            PaperProps={{
              className: 'w-[300px] p-4 bg-backgroundDefault'
            }}
          >
            <div className='mb-3 flex items-center justify-between'>
              <Typography variant='subtitle1' className='font-semibold'>
                Filter Pelatihan
              </Typography>

              <IconButton
                size='small'
                onClick={() => setMobileFilterOpen(false)}
                aria-label='Tutup filter'
              >
                <i className='tabler-x' />
              </IconButton>
            </div>

            {renderFilterBody()}
          </Drawer>

          <main className='min-w-0 flex-1'>
            <div className='mb-6 flex flex-wrap items-end justify-between gap-4'>
              <div>
                <div className='flex flex-wrap items-center gap-2.5'>
                  <Typography variant='h5' className='font-semibold'>
                    {search ? `Hasil untuk "${search}"` : 'Semua Pelatihan'}
                  </Typography>

                  <Chip
                    size='small'
                    variant='tonal'
                    color={roleMeta.color}
                    label={roleMeta.label}
                  />
                </div>

                <Typography
                  variant='body2'
                  color='text.secondary'
                  className='mt-1'
                >
                  {loadingTrainings
                    ? 'Memuat daftar program pelatihan dari database...'
                    : `${filteredTrainings.length} program tersedia`}
                </Typography>
              </div>

              <div className='flex items-center gap-2'>
                <Button
                  variant='outlined'
                  size='small'
                  startIcon={<i className='tabler-adjustments-horizontal' />}
                  onClick={() => setMobileFilterOpen(true)}
                  className='lg:hidden'
                >
                  Filter
                </Button>

                <Button
                  variant='outlined'
                  size='small'
                  startIcon={<i className='tabler-arrows-sort' />}
                  onClick={event => setSortAnchorEl(event.currentTarget)}
                >
                  {SORT_LABELS[sortBy]}
                </Button>

                <Menu
                  anchorEl={sortAnchorEl}
                  open={Boolean(sortAnchorEl)}
                  onClose={() => setSortAnchorEl(null)}
                >
                  {(Object.keys(SORT_LABELS) as SortOption[]).map(option => (
                    <MenuItem
                      key={option}
                      selected={sortBy === option}
                      onClick={() => {
                        setSortBy(option)
                        setSortAnchorEl(null)
                      }}
                    >
                      {SORT_LABELS[option]}
                    </MenuItem>
                  ))}
                </Menu>
              </div>
            </div>

            {activeFilterCount > 0 && (
              <div className='mb-5 flex flex-wrap items-center gap-2'>
                <Typography variant='caption' color='text.secondary'>
                  Filter:
                </Typography>

                {[
                  ...selectedCategories,
                  ...selectedModes,
                  ...selectedLevels,
                  ...selectedStatuses,
                  ...(duration ? [duration] : []),
                  ...(certificateOnly ? ['Bersertifikat'] : [])
                ].map(filter => (
                  <Chip
                    key={filter}
                    label={filter}
                    size='small'
                    color='primary'
                    variant='tonal'
                    onDelete={() => {
                      if (selectedCategories.includes(filter)) {
                        toggleValue(
                          filter,
                          selectedCategories,
                          setSelectedCategories
                        )
                      }

                      if (selectedModes.includes(filter)) {
                        toggleValue(filter, selectedModes, setSelectedModes)
                      }

                      if (selectedLevels.includes(filter)) {
                        toggleValue(filter, selectedLevels, setSelectedLevels)
                      }

                      if (selectedStatuses.includes(filter)) {
                        toggleValue(
                          filter,
                          selectedStatuses,
                          setSelectedStatuses
                        )
                      }

                      if (duration === filter) {
                        setDuration('')
                      }

                      if (filter === 'Bersertifikat') {
                        setCertificateOnly(false)
                      }
                    }}
                  />
                ))}
              </div>
            )}

            {loadingTrainings ? (
              <div className='grid grid-cols-1 gap-6 md:grid-cols-2'>
                {[1, 2, 3, 4].map(item => (
                  <Card
                    key={item}
                    elevation={0}
                    className='overflow-hidden rounded-[16px] border border-divider'
                  >
                    <Skeleton variant='rectangular' className='bs-[190px]' />

                    <div className='flex flex-col gap-3 p-5'>
                      <Skeleton width='35%' />
                      <Skeleton width='85%' />
                      <Skeleton width='100%' />
                      <Skeleton width='90%' />
                      <Skeleton variant='rounded' height={70} />
                      <Skeleton width='100%' height={36} />
                    </div>
                  </Card>
                ))}
              </div>
            ) : fetchError ? (
              <Card
                elevation={0}
                className='rounded-[16px] border border-divider'
              >
                <div className='flex flex-col items-center justify-center px-6 py-16 text-center'>
                  <div className='flex items-center justify-center bs-[64px] is-[64px] rounded-[16px] bg-error/10 text-error'>
                    <i className='tabler-database-off text-[28px]' />
                  </div>

                  <Typography variant='h6' className='mt-4 font-semibold'>
                    Gagal memuat data pelatihan
                  </Typography>

                  <Typography
                    variant='body2'
                    color='text.secondary'
                    className='mt-1 max-is-[420px]'
                  >
                    {fetchError}
                  </Typography>

                  <Button
                    variant='outlined'
                    className='mt-5'
                    onClick={() => void refetch()}
                  >
                    Coba Lagi
                  </Button>
                </div>
              </Card>
            ) : filteredTrainings.length === 0 ? (
              <Card
                elevation={0}
                className='rounded-[16px] border border-divider'
              >
                <div className='flex flex-col items-center justify-center px-6 py-16 text-center'>
                  <div className='flex items-center justify-center bs-[64px] is-[64px] rounded-[16px] bg-primary/5 text-primary'>
                    <i className='tabler-search-off text-[28px]' />
                  </div>

                  <Typography variant='h6' className='mt-4 font-semibold'>
                    {trainings.length === 0
                      ? 'Belum ada pelatihan tersedia'
                      : 'Pelatihan tidak ditemukan'}
                  </Typography>

                  <Typography
                    variant='body2'
                    color='text.secondary'
                    className='mt-1 max-is-[420px]'
                  >
                    {trainings.length === 0
                      ? 'Saat ini belum ada program pelatihan yang dipublikasikan di database.'
                      : 'Coba ubah kata kunci atau sesuaikan filter untuk menemukan program pelatihan lainnya.'}
                  </Typography>

                  {activeFilterCount > 0 && (
                    <Button
                      variant='outlined'
                      className='mt-5'
                      onClick={resetFilters}
                    >
                      Reset Filter
                    </Button>
                  )}
                </div>
              </Card>
            ) : (
              <>
                <div className='grid grid-cols-1 gap-6 md:grid-cols-2'>
                  {visibleTrainings.map(training => {
                    const remaining = Math.max(
                      training.quota - training.registered,
                      0
                    )

                    const percentage =
                      training.quota > 0
                        ? Math.min(
                          Math.round(
                            (training.registered / training.quota) * 100
                          ),
                          100
                        )
                        : 0

                    const action = getTrainingAction(training)

                    return (
                      <Card
                        key={training.id}
                        elevation={0}
                        className='group flex h-full flex-col overflow-hidden rounded-[16px] border border-divider transition-all duration-300 hover:-translate-y-1 hover:border-primary/20 hover:shadow-[0_14px_40px_rgba(0,0,0,0.08)]'
                      >
                        <div className='relative bs-[190px] overflow-hidden bg-backgroundDefault'>
                          {training.image ? (
                            <img
                              src={training.image}
                              alt={training.title}
                              className='block bs-full is-full object-cover transition-transform duration-500 group-hover:scale-[1.04]'
                            />
                          ) : (
                            <div className='relative flex bs-full is-full items-center justify-center bg-primary/5'>
                              <div className='absolute -start-12 -top-12 bs-[180px] is-[180px] rounded-full bg-primary/10' />

                              <div className='absolute -end-12 -bottom-20 bs-[180px] is-[180px] rounded-full bg-primary/5' />

                              <div className='relative flex bs-[60px] is-[60px] items-center justify-center rounded-[15px] bg-backgroundPaper text-primary shadow-sm'>
                                <i className='tabler-book-2 text-[27px]' />
                              </div>
                            </div>
                          )}

                          <div className='absolute inset-x-0 top-0 flex items-center justify-between p-3'>
                            <Chip
                              label={training.category}
                              size='small'
                              color='primary'
                              variant='filled'
                            />

                            <Chip
                              label={training.status}
                              size='small'
                              color={
                                training.status === 'Pendaftaran Dibuka'
                                  ? 'success'
                                  : 'warning'
                              }
                              variant='filled'
                            />
                          </div>
                        </div>

                        <CardContent className='flex flex-1 flex-col p-5'>
                          <div className='flex flex-wrap items-center gap-x-3 gap-y-1'>
                            <span className='flex items-center gap-1.5 text-[11px] text-textSecondary'>
                              <i className='tabler-calendar-event text-[15px]' />
                              {training.date}
                            </span>

                            <span className='flex items-center gap-1.5 text-[11px] text-textSecondary'>
                              <i className='tabler-clock text-[15px]' />
                              {training.time}
                            </span>
                          </div>

                          <Typography
                            variant='h6'
                            className='mt-3 line-clamp-2 min-bs-[50px] font-semibold leading-[24px]'
                          >
                            {training.title}
                          </Typography>

                          <Typography
                            variant='body2'
                            color='text.secondary'
                            className='mt-2 line-clamp-2 min-bs-[40px] leading-[20px]'
                          >
                            {training.description}
                          </Typography>

                          <div className='mt-4 grid grid-cols-2 gap-2'>
                            <div className='rounded-[9px] bg-backgroundDefault px-3 py-2.5'>
                              <div className='flex items-center gap-1.5'>
                                <i className='tabler-map-pin text-[15px] text-primary' />

                                <span className='text-[10px] text-textSecondary'>
                                  Lokasi
                                </span>
                              </div>

                              <p className='mt-1 truncate text-[11px] font-medium'>
                                {training.location}
                              </p>
                            </div>

                            <div className='rounded-[9px] bg-backgroundDefault px-3 py-2.5'>
                              <div className='flex items-center gap-1.5'>
                                <i className='tabler-video text-[15px] text-primary' />

                                <span className='text-[10px] text-textSecondary'>
                                  Metode
                                </span>
                              </div>

                              <p className='mt-1 text-[11px] font-medium'>
                                {training.mode}
                              </p>
                            </div>

                            <div className='rounded-[9px] bg-backgroundDefault px-3 py-2.5'>
                              <div className='flex items-center gap-1.5'>
                                <i className='tabler-hourglass text-[15px] text-primary' />

                                <span className='text-[10px] text-textSecondary'>
                                  Durasi
                                </span>
                              </div>

                              <p className='mt-1 text-[11px] font-medium'>
                                {training.duration}
                              </p>
                            </div>

                            <div className='rounded-[9px] bg-backgroundDefault px-3 py-2.5'>
                              <div className='flex items-center gap-1.5'>
                                <i className='tabler-chart-bar text-[15px] text-primary' />

                                <span className='text-[10px] text-textSecondary'>
                                  Tingkat
                                </span>
                              </div>

                              <p className='mt-1 text-[11px] font-medium'>
                                {training.level}
                              </p>
                            </div>
                          </div>

                          <div className='mt-4 flex items-center gap-2.5'>
                            <Avatar
                              className='bs-[34px] is-[34px]'
                              sx={{
                                bgcolor: 'primary.main',
                                color: 'primary.contrastText'
                              }}
                            >
                              <i className='tabler-user text-[17px]' />
                            </Avatar>

                            <div className='min-is-0 flex-1'>
                              <p className='truncate text-[12px] font-semibold'>
                                {training.trainer}
                              </p>

                              <p className='truncate text-[10px] text-textSecondary'>
                                {training.trainerRole}
                              </p>
                            </div>

                            {training.certificate && (
                              <Chip
                                icon={
                                  <i className='tabler-certificate text-[14px]' />
                                }
                                label='Sertifikat'
                                size='small'
                                color='success'
                                variant='tonal'
                                className='shrink-0'
                              />
                            )}
                          </div>

                          <div className='mt-4'>
                            <div className='mb-1.5 flex items-center justify-between'>
                              <span className='text-[10px] text-textSecondary'>
                                Kuota peserta
                              </span>

                              <span className='text-[10px] font-medium'>
                                {training.registered}/{training.quota}
                              </span>
                            </div>

                            <div className='bs-[5px] overflow-hidden rounded-full bg-actionHover'>
                              <div
                                className='bs-full rounded-full bg-primary transition-all'
                                style={{ width: `${percentage}%` }}
                              />
                            </div>

                            <p className='mt-1 text-[10px] text-textDisabled'>
                              {training.quota === 0
                                ? 'Kuota belum ditentukan'
                                : remaining > 0
                                  ? `${remaining} slot tersisa`
                                  : 'Kuota penuh'}
                            </p>
                          </div>

                          <div className='mt-4 flex items-center gap-2 border-bs border-divider pt-3'>
                            <i className='tabler-building-community text-[17px] text-textSecondary' />

                            <span className='truncate text-[10px] text-textSecondary'>
                              {training.organizer}
                            </span>
                          </div>

                          <div className='mt-5 grid grid-cols-[1fr_1.35fr] gap-2'>
                            <Button
                              component={Link}
                              href={`/trainings/${training.slug}`}
                              variant='outlined'
                              color='primary'
                              size='small'
                              endIcon={<i className='tabler-arrow-up-right' />}
                            >
                              Detail
                            </Button>

                            <Tooltip
                              title={action.helperText ?? ''}
                              disableHoverListener={!action.helperText}
                            >
                              <span className='flex w-full'>
                                {action.href && !action.disabled ? (
                                  <Button
                                    component={Link}
                                    href={action.href}
                                    variant={action.variant}
                                    color='primary'
                                    size='small'
                                    fullWidth
                                    startIcon={<i className={action.icon} />}
                                  >
                                    {action.label}
                                  </Button>
                                ) : (
                                  <Button
                                    type='button'
                                    variant={action.variant}
                                    color='primary'
                                    size='small'
                                    fullWidth
                                    disabled
                                    startIcon={<i className={action.icon} />}
                                  >
                                    {action.label}
                                  </Button>
                                )}
                              </span>
                            </Tooltip>
                          </div>
                        </CardContent>
                      </Card>
                    )
                  })}
                </div>

                {hasMore && (
                  <div ref={loadMoreRef} className='py-10'>
                    {loadingMore ? (
                      <div className='grid grid-cols-1 gap-6 md:grid-cols-2'>
                        {[1, 2].map(item => (
                          <Card
                            key={item}
                            elevation={0}
                            className='overflow-hidden rounded-[16px] border border-divider'
                          >
                            <Skeleton
                              variant='rectangular'
                              className='bs-[190px]'
                            />

                            <div className='flex flex-col gap-3 p-5'>
                              <Skeleton width='35%' />
                              <Skeleton width='85%' />
                              <Skeleton width='100%' />
                              <Skeleton width='90%' />
                              <Skeleton variant='rounded' height={70} />
                              <Skeleton width='100%' height={36} />
                            </div>
                          </Card>
                        ))}
                      </div>
                    ) : (
                      <div className='flex justify-center'>
                        <Typography variant='caption' color='text.secondary'>
                          Memuat pelatihan lainnya...
                        </Typography>
                      </div>
                    )}
                  </div>
                )}

                {!hasMore && (
                  <div className='flex justify-center py-12'>
                    <div className='text-center'>
                      <div className='mx-auto flex items-center justify-center bs-[40px] is-[40px] rounded-full bg-actionHover text-textSecondary'>
                        <i className='tabler-check text-[20px]' />
                      </div>

                      <Typography
                        variant='body2'
                        color='text.secondary'
                        className='mt-2'
                      >
                        Semua pelatihan telah ditampilkan.
                      </Typography>
                    </div>
                  </div>
                )}
              </>
            )}
          </main>
        </div>
      </section>
    </div>
  )
}

export default TrainingsPage
