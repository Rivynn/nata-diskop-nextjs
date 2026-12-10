'use client'

import { useEffect, useMemo, useState } from 'react'

import Link from 'next/link'

import Alert from '@mui/material/Alert'
import Avatar from '@mui/material/Avatar'
import AvatarGroup from '@mui/material/AvatarGroup'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import Divider from '@mui/material/Divider'
import FormControl from '@mui/material/FormControl'
import Grid from '@mui/material/Grid2'
import LinearProgress from '@mui/material/LinearProgress'
import MenuItem from '@mui/material/MenuItem'
import Pagination from '@mui/material/Pagination'
import Select from '@mui/material/Select'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'

import type { ThemeColor } from '@core/types'

export type CatalogInstructorItem = {
  id: string
  fullName: string
  specialization?: string | null
  avatarUrl?: string | null
}

export type CatalogTrainingItem = {
  id: string
  code: string
  title: string
  shortDescription?: string | null
  categoryName?: string | null
  level: string
  method: 'OFFLINE' | 'ONLINE' | 'HYBRID' | string
  status: 'OPEN' | 'ONGOING' | 'COMPLETED' | 'CANCELLED' | 'DRAFT' | string
  batchLabel?: string | null
  startDate?: string | null
  endDate?: string | null
  coverUrl?: string | null
  quota?: number | null
  participantCount: number
  isEnrolled?: boolean
  enrollmentStatus?: string | null
  attendanceStatus?: string | null
  instructors: CatalogInstructorItem[]
}

type Props = {
  trainings: CatalogTrainingItem[]
  searchValue: string
  loading?: boolean
  error?: string | null
  onRetry?: () => void
  hasActiveUnfinishedTraining: boolean
  activeUnfinishedTitle?: string
  enrollingId?: string | null
  onEnroll: (trainingId: string) => void | Promise<void>
}

const PAGE_SIZE = 6

const statusBadgeMap: Record<string, { label: string; color: ThemeColor }> = {
  OPEN: { label: 'Pendaftaran Dibuka', color: 'success' },
  ONGOING: { label: 'Berlangsung', color: 'info' },
  COMPLETED: { label: 'Selesai', color: 'secondary' },
  CANCELLED: { label: 'Dibatalkan', color: 'error' },
  DRAFT: { label: 'Segera Hadir', color: 'warning' }
}

const formatDateShort = (value?: string | null) => {
  if (!value) return 'Menyusul'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Menyusul'
  return date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  })
}

const getInitials = (name?: string | null) => {
  if (!name?.trim()) return '?'
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(part => part[0])
    .join('')
    .toUpperCase()
}

const ParticipantCatalogGrid = ({
                                  trainings,
                                  searchValue,
                                  loading = false,
                                  error = null,
                                  onRetry,
                                  hasActiveUnfinishedTraining,
                                  activeUnfinishedTitle,
                                  enrollingId = null,
                                  onEnroll
                                }: Props) => {
  const [statusFilter, setStatusFilter] = useState<string>('ALL')
  const [methodFilter, setMethodFilter] = useState<string>('ALL')
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL')
  const [activePage, setActivePage] = useState<number>(1)
  const [failedCovers, setFailedCovers] = useState<string[]>([])

  const categories = useMemo(() => {
    const set = new Set<string>()
    for (const item of trainings) {
      if (item.categoryName?.trim()) {
        set.add(item.categoryName.trim())
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'id'))
  }, [trainings])

  const filtered = useMemo(() => {
    const q = searchValue.trim().toLowerCase()

    return trainings.filter(item => {
      const matchStatus = statusFilter === 'ALL' || item.status === statusFilter
      const matchMethod = methodFilter === 'ALL' || item.method === methodFilter
      const matchCategory =
        categoryFilter === 'ALL' || (item.categoryName ?? '').trim() === categoryFilter
      const matchTrainer = item.instructors.some(inst =>
        inst.fullName.toLowerCase().includes(q)
      )
      const matchQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.code.toLowerCase().includes(q) ||
        (item.categoryName ?? '').toLowerCase().includes(q) ||
        (item.shortDescription ?? '').toLowerCase().includes(q) ||
        matchTrainer

      return matchStatus && matchMethod && matchCategory && matchQuery
    })
  }, [trainings, searchValue, statusFilter, methodFilter, categoryFilter])

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))

  useEffect(() => {
    setActivePage(1)
  }, [searchValue, statusFilter, methodFilter, categoryFilter])

  useEffect(() => {
    if (activePage > pageCount) setActivePage(pageCount)
  }, [activePage, pageCount])

  const paginated = filtered.slice((activePage - 1) * PAGE_SIZE, activePage * PAGE_SIZE)

  const markCoverFailed = (id: string) => {
    setFailedCovers(prev => (prev.includes(id) ? prev : [...prev, id]))
  }

  return (
    <div className='flex flex-col gap-5'>
      {loading && <LinearProgress />}

      {error && (
        <Alert
          severity='error'
          action={
            onRetry ? (
              <Button color='inherit' size='small' onClick={onRetry}>
                Muat ulang
              </Button>
            ) : undefined
          }
        >
          {error}
        </Alert>
      )}

      {/* Filter Bar */}
      <Card>
        <CardContent className='flex flex-wrap items-center justify-between gap-3 py-4'>
          <Typography variant='h6'>Semua Pelatihan Tersedia</Typography>

          <div className='flex flex-wrap items-center gap-3'>
            <FormControl size='small' className='min-is-40'>
              <Select
                value={categoryFilter}
                onChange={e => setCategoryFilter(e.target.value)}
                displayEmpty
              >
                <MenuItem value='ALL'>Semua kategori</MenuItem>
                {categories.map(cat => (
                  <MenuItem key={cat} value={cat}>
                    {cat}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl size='small' className='min-is-40'>
              <Select
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value)}
                displayEmpty
              >
                <MenuItem value='ALL'>Semua status</MenuItem>
                <MenuItem value='OPEN'>Pendaftaran Dibuka</MenuItem>
                <MenuItem value='ONGOING'>Berlangsung</MenuItem>
                <MenuItem value='COMPLETED'>Selesai</MenuItem>
              </Select>
            </FormControl>

            <FormControl size='small' className='min-is-36'>
              <Select
                value={methodFilter}
                onChange={e => setMethodFilter(e.target.value)}
                displayEmpty
              >
                <MenuItem value='ALL'>Semua metode</MenuItem>
                <MenuItem value='OFFLINE'>Tatap Muka</MenuItem>
                <MenuItem value='ONLINE'>Online</MenuItem>
                <MenuItem value='HYBRID'>Hybrid</MenuItem>
              </Select>
            </FormControl>

            {(statusFilter !== 'ALL' || methodFilter !== 'ALL' || categoryFilter !== 'ALL') && (
              <Button
                size='small'
                variant='text'
                color='secondary'
                onClick={() => {
                  setStatusFilter('ALL')
                  setMethodFilter('ALL')
                  setCategoryFilter('ALL')
                }}
              >
                Reset
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Cards Grid */}
      {paginated.length > 0 ? (
        <Grid container spacing={4}>
          {paginated.map(item => {
            const badge = statusBadgeMap[item.status] ?? {
              label: item.status,
              color: 'secondary' as ThemeColor
            }
            const hasCover = Boolean(item.coverUrl) && !failedCovers.includes(item.id)
            const leadTrainer = item.instructors[0] ?? null

            const quotaNumber = typeof item.quota === 'number' && item.quota > 0 ? item.quota : null
            const isQuotaFull = quotaNumber !== null && item.participantCount >= quotaNumber
            const isOpenForRegistration = item.status === 'OPEN'
            const isAlreadyEnrolled = Boolean(item.isEnrolled)
            const isThisEnrolling = enrollingId === item.id

            // Tombol Daftar tetap ada, namun disabled jika masih ada pelatihan aktif yang belum selesai
            const isEnrollDisabled =
              isAlreadyEnrolled ||
              hasActiveUnfinishedTraining ||
              !isOpenForRegistration ||
              isQuotaFull ||
              Boolean(enrollingId)

            const disabledReason = isAlreadyEnrolled
              ? 'Kamu sudah terdaftar pada pelatihan ini.'
              : hasActiveUnfinishedTraining
                ? `Selesaikan dulu pelatihan aktif kamu${
                  activeUnfinishedTitle ? ` (${activeUnfinishedTitle})` : ''
                }.`
                : !isOpenForRegistration
                  ? 'Pendaftaran untuk pelatihan ini sedang ditutup.'
                  : isQuotaFull
                    ? 'Kuota peserta sudah penuh.'
                    : ''

            return (
              <Grid key={item.id} size={{ xs: 12, sm: 6, xl: 4 }}>
                <Card className='flex h-full flex-col overflow-hidden transition-shadow duration-200 hover:shadow-lg'>
                  {/* Cover 16:9 */}
                  <div className='relative aspect-[16/9] overflow-hidden'>
                    <Link
                      href={
                        isAlreadyEnrolled
                          ? `/participant/trainings/${item.id}`
                          : `/participant/catalog/${item.id}`
                      }
                      className='absolute inset-0 block'
                    >
                      {hasCover ? (
                        <img
                          src={item.coverUrl!}
                          alt={item.title}
                          className='h-full w-full object-cover transition-transform duration-500 hover:scale-105'
                          onError={() => markCoverFailed(item.id)}
                        />
                      ) : (
                        <div className='relative flex h-full w-full items-center justify-center overflow-hidden bg-[linear-gradient(135deg,var(--mui-palette-primary-lightOpacity),var(--mui-palette-info-lightOpacity),var(--mui-palette-background-paper))]'>
                          <div className='flex flex-col items-center gap-1.5 px-4 text-center'>
                            <Avatar
                              variant='rounded'
                              className='bs-12 is-12'
                              sx={{
                                bgcolor: 'var(--mui-palette-background-paper)',
                                color: 'var(--mui-palette-primary-main)'
                              }}
                            >
                              <i className='tabler-books text-2xl' />
                            </Avatar>
                            <Typography variant='caption' fontWeight={700}>
                              {item.categoryName || 'Pelatihan DISKOP'}
                            </Typography>
                            <Typography variant='caption' color='text.secondary'>
                              {item.code}
                            </Typography>
                          </div>
                        </div>
                      )}
                    </Link>

                    <div className='absolute start-3 top-3 flex items-center gap-1.5'>
                      <Chip
                        size='small'
                        label={badge.label}
                        color={badge.color}
                        sx={{ boxShadow: 1 }}
                      />
                      {item.batchLabel && (
                        <Chip
                          size='small'
                          label={item.batchLabel}
                          sx={{
                            bgcolor: 'rgba(255,255,255,0.92)',
                            color: '#1f2937',
                            fontWeight: 600
                          }}
                        />
                      )}
                    </div>

                    <div className='pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-3.5 py-2.5 pt-8'>
                      <Typography variant='caption' sx={{ color: '#fff', opacity: 0.9 }}>
                        {item.code}
                      </Typography>
                      <Typography variant='body2' fontWeight={700} sx={{ color: '#fff' }}>
                        {item.method === 'ONLINE'
                          ? 'Online'
                          : item.method === 'HYBRID'
                            ? 'Hybrid'
                            : 'Tatap Muka'}
                      </Typography>
                    </div>
                  </div>

                  <CardContent className='flex flex-1 flex-col gap-4'>
                    {/* Kategori & Level */}
                    <div className='flex items-center justify-between gap-2'>
                      <Chip
                        size='small'
                        variant='tonal'
                        color='primary'
                        label={item.categoryName || 'Umum'}
                      />
                      <Typography variant='caption' color='text.secondary'>
                        {item.level}
                      </Typography>
                    </div>

                    {/* Judul & Deskripsi */}
                    <div className='flex flex-col gap-1.5'>
                      <Typography
                        variant='h6'
                        component={Link}
                        href={
                          isAlreadyEnrolled
                            ? `/participant/trainings/${item.id}`
                            : `/participant/catalog/${item.id}`
                        }
                        className='line-clamp-2 hover:text-primary'
                      >
                        {item.title}
                      </Typography>

                      <Typography
                        variant='body2'
                        color='text.secondary'
                        className='line-clamp-2 min-h-[2.75rem]'
                      >
                        {item.shortDescription ||
                          'Program pelatihan untuk meningkatkan keterampilan dan kesiapan peserta.'}
                      </Typography>
                    </div>

                    {/* Jadwal */}
                    <div className='flex items-center gap-3 rounded-lg bg-actionHover p-3'>
                      <Avatar
                        variant='rounded'
                        className='bs-8 is-8'
                        sx={{
                          bgcolor: 'var(--mui-palette-background-paper)',
                          color: 'var(--mui-palette-primary-main)'
                        }}
                      >
                        <i className='tabler-calendar-event text-base' />
                      </Avatar>
                      <div className='min-w-0 flex-1'>
                        <Typography variant='caption' color='text.secondary' className='block'>
                          Jadwal Pelaksanaan
                        </Typography>
                        <Typography variant='body2' fontWeight={600} className='truncate'>
                          {formatDateShort(item.startDate)} – {formatDateShort(item.endDate)}
                        </Typography>
                      </div>
                    </div>

                    {/* Pelatih */}
                    <div className='flex items-center gap-3'>
                      <AvatarGroup
                        max={2}
                        sx={{
                          '& .MuiAvatar-root': {
                            width: 34,
                            height: 34,
                            fontSize: '0.75rem'
                          }
                        }}
                      >
                        {item.instructors.length > 0 ? (
                          item.instructors.map(inst => (
                            <Avatar
                              key={inst.id}
                              src={inst.avatarUrl || undefined}
                              alt={inst.fullName}
                            >
                              {getInitials(inst.fullName)}
                            </Avatar>
                          ))
                        ) : (
                          <Avatar>
                            <i className='tabler-user' />
                          </Avatar>
                        )}
                      </AvatarGroup>

                      <div className='min-w-0 flex-1'>
                        <Typography variant='body2' fontWeight={600} className='truncate'>
                          {leadTrainer?.fullName || 'Pelatih menyusul'}
                        </Typography>
                        <Typography
                          variant='caption'
                          color='text.secondary'
                          className='block truncate'
                        >
                          {leadTrainer?.specialization || 'Instruktur Pelatihan'}
                        </Typography>
                      </div>
                    </div>

                    <Divider />

                    {/* Kuota Peserta */}
                    <div className='flex items-center justify-between gap-2'>
                      <Typography variant='caption' color='text.secondary'>
                        Kuota Peserta
                      </Typography>
                      <Typography variant='body2' fontWeight={700}>
                        {quotaNumber !== null
                          ? `${item.participantCount} / ${quotaNumber} Peserta`
                          : `${item.participantCount} Peserta Terdaftar`}
                      </Typography>
                    </div>

                    {/* Aksi: Detail/Buka Kelas & Daftar Pelatihan */}
                    <div className='mt-auto flex flex-col gap-2 pt-2'>
                      <div className='flex items-center gap-2'>
                        <Button
                          component={Link}
                          href={
                            isAlreadyEnrolled
                              ? `/participant/trainings/${item.id}`
                              : `/participant/catalog/${item.id}`
                          }
                          variant='tonal'
                          color='secondary'
                          size='small'
                          className='flex-1'
                        >
                          {isAlreadyEnrolled ? 'Buka Kelas' : 'Detail'}
                        </Button>

                        <Tooltip title={disabledReason || 'Daftar pada pelatihan ini'}>
                          <span className='flex-1'>
                            <Button
                              fullWidth
                              variant='contained'
                              size='small'
                              disabled={isEnrollDisabled}
                              onClick={() => void onEnroll(item.id)}
                              startIcon={
                                isThisEnrolling ? (
                                  <i className='tabler-loader-2 animate-spin' />
                                ) : isAlreadyEnrolled ? (
                                  <i className='tabler-check' />
                                ) : (
                                  <i className='tabler-user-plus' />
                                )
                              }
                            >
                              {isThisEnrolling
                                ? 'Mendaftar...'
                                : isAlreadyEnrolled
                                  ? 'Terdaftar'
                                  : 'Daftar'}
                            </Button>
                          </span>
                        </Tooltip>
                      </div>

                      {!isAlreadyEnrolled && hasActiveUnfinishedTraining && (
                        <Typography variant='caption' color='warning.main' className='text-center'>
                          Selesaikan pelatihan aktif terlebih dahulu
                        </Typography>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </Grid>
            )
          })}
        </Grid>
      ) : (
        <Card>
          <CardContent className='flex flex-col items-center gap-3 px-6 py-12 text-center'>
            <Avatar
              variant='rounded'
              className='bs-14 is-14'
              sx={{
                bgcolor: 'var(--mui-palette-primary-lightOpacity)',
                color: 'var(--mui-palette-primary-main)'
              }}
            >
              <i className='tabler-search-off text-3xl' />
            </Avatar>
            <Typography variant='h6'>Tidak Ada Pelatihan Ditemukan</Typography>
            <Typography variant='body2' color='text.secondary'>
              Coba ubah kata kunci pencarian atau reset filter kategori, status, dan metode.
            </Typography>
          </CardContent>
        </Card>
      )}

      {/* Pagination */}
      <Card>
        <CardContent className='flex flex-wrap items-center justify-between gap-4'>
          <Typography variant='body2' color='text.secondary'>
            Menampilkan{' '}
            {filtered.length === 0 ? 0 : (activePage - 1) * PAGE_SIZE + 1}–
            {Math.min(activePage * PAGE_SIZE, filtered.length)} dari {filtered.length} pelatihan
          </Typography>

          <Pagination
            count={pageCount}
            page={activePage}
            onChange={(_, page) => setActivePage(page)}
            showFirstButton
            showLastButton
            shape='rounded'
            variant='tonal'
            color='primary'
          />
        </CardContent>
      </Card>
    </div>
  )
}

export default ParticipantCatalogGrid
