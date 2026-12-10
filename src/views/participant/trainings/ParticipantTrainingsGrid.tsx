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
import Typography from '@mui/material/Typography'

import type { ParticipantTrainingItem } from '@/services/participant/participantTraining.service'
import type { ThemeColor } from '@core/types'

type Props = {
  trainings: ParticipantTrainingItem[]
  searchValue: string
  loading?: boolean
  error?: string | null
  onRetry?: () => void
}

const PAGE_SIZE = 6

const statusBadgeMap: Record<string, { label: string; color: ThemeColor }> = {
  OPEN: { label: 'Terdaftar', color: 'primary' },
  ONGOING: { label: 'Berlangsung', color: 'info' },
  COMPLETED: { label: 'Selesai', color: 'success' },
  CANCELLED: { label: 'Dibatalkan', color: 'error' },
  DRAFT: { label: 'Draft', color: 'secondary' }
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

const ParticipantTrainingsGrid = ({
                                    trainings,
                                    searchValue,
                                    loading = false,
                                    error = null,
                                    onRetry
                                  }: Props) => {
  const [statusFilter, setStatusFilter] = useState<string>('ALL')
  const [methodFilter, setMethodFilter] = useState<string>('ALL')
  const [activePage, setActivePage] = useState<number>(1)
  const [failedCovers, setFailedCovers] = useState<string[]>([])

  const filtered = useMemo(() => {
    const q = searchValue.trim().toLowerCase()

    return trainings.filter(item => {
      const matchStatus = statusFilter === 'ALL' || item.status === statusFilter
      const matchMethod = methodFilter === 'ALL' || item.method === methodFilter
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

      return matchStatus && matchMethod && matchQuery
    })
  }, [trainings, searchValue, statusFilter, methodFilter])

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))

  useEffect(() => {
    setActivePage(1)
  }, [searchValue, statusFilter, methodFilter])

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

      {/* Filter Sederhana Peserta */}
      <Card>
        <CardContent className='flex flex-wrap items-center justify-between gap-3 py-4'>
          <Typography variant='h6'>Daftar Kelas Pelatihan</Typography>

          <div className='flex flex-wrap items-center gap-3'>
            <FormControl size='small' className='min-is-40'>
              <Select
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value)}
                displayEmpty
              >
                <MenuItem value='ALL'>Semua status</MenuItem>
                <MenuItem value='ONGOING'>Berlangsung</MenuItem>
                <MenuItem value='OPEN'>Terdaftar</MenuItem>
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

            {(statusFilter !== 'ALL' || methodFilter !== 'ALL') && (
              <Button
                size='small'
                variant='text'
                color='secondary'
                onClick={() => {
                  setStatusFilter('ALL')
                  setMethodFilter('ALL')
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

            return (
              <Grid key={item.id} size={{ xs: 12, sm: 6, xl: 4 }}>
                <Card className='flex h-full flex-col overflow-hidden transition-shadow duration-200 hover:shadow-lg'>
                  {/* Cover 16:9 */}
                  <div className='relative aspect-[16/9] overflow-hidden'>
                    <Link
                      href={`/participant/trainings/${item.id}/learning`}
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
                          <div className='flex flex-col items-center gap-1.5 text-center px-4'>
                            <Avatar
                              variant='rounded'
                              className='bs-12 is-12'
                              sx={{
                                bgcolor: 'var(--mui-palette-background-paper)',
                                color: 'var(--mui-palette-primary-main)'
                              }}
                            >
                              <i className='tabler-school text-2xl' />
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
                        href={`/participant/trainings/${item.id}/learning`}
                        className='line-clamp-2 hover:text-primary'
                      >
                        {item.title}
                      </Typography>

                      <Typography
                        variant='body2'
                        color='text.secondary'
                        className='line-clamp-2 min-h-[2.75rem]'
                      >
                        {item.shortDescription || 'Ikuti sesi pembelajaran dan materi di workspace kelas.'}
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
                        <Typography variant='caption' color='text.secondary' className='block truncate'>
                          {leadTrainer?.specialization || 'Instruktur Pelatihan'}
                        </Typography>
                      </div>
                    </div>

                    <Divider />

                    {/* Progres Sesi & Nilai / Sertifikat Ringkas */}
                    <div className='flex flex-col gap-2'>
                      <div className='flex items-center justify-between gap-2'>
                        <Typography variant='caption' color='text.secondary'>
                          Progres Sesi ({item.attendedSessions}/{item.totalSessions || 1})
                        </Typography>
                        <Typography variant='body2' fontWeight={700} color='primary.main'>
                          {item.progressPercent}%
                        </Typography>
                      </div>

                      <LinearProgress
                        variant='determinate'
                        value={item.progressPercent}
                        color={item.progressPercent >= 100 ? 'success' : 'primary'}
                        className='bs-2 rounded'
                      />

                      <div className='flex flex-wrap items-center justify-between gap-2 pt-1'>
                        {item.certificateStatus === 'ISSUED' ? (
                          <Chip
                            size='small'
                            variant='tonal'
                            color='success'
                            icon={<i className='tabler-certificate' />}
                            label='Sertifikat Terbit'
                          />
                        ) : (
                          <Chip
                            size='small'
                            variant='outlined'
                            color='secondary'
                            icon={<i className='tabler-certificate' />}
                            label='Sertifikat menyusul'
                          />
                        )}

                        {item.finalScore !== null && (
                          <Typography variant='caption' fontWeight={600}>
                            Nilai: {item.finalScore}
                            {item.gradeLabel ? ` (${item.gradeLabel})` : ''}
                          </Typography>
                        )}
                      </div>
                    </div>

                    {/* Tombol Utama Masuk Workspace */}
                    <div className='mt-auto pt-2'>
                      <Button
                        component={Link}
                        href={`/participant/trainings/${item.id}/learning`}
                        fullWidth
                        variant='contained'
                        size='small'
                        startIcon={<i className='tabler-door-enter' />}
                        endIcon={<i className='tabler-arrow-right' />}
                      >
                        Masuk Workspace
                      </Button>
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
              <i className='tabler-school-off text-3xl' />
            </Avatar>
            <Typography variant='h6'>Belum Ada Pelatihan Ditemukan</Typography>
            <Typography variant='body2' color='text.secondary'>
              Kamu belum terdaftar pada pelatihan yang sesuai dengan filter ini.
            </Typography>
            <Button
              component={Link}
              href='/participant/catalog'
              variant='contained'
              size='small'
              startIcon={<i className='tabler-compass' />}
            >
              Cari Pelatihan
            </Button>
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

export default ParticipantTrainingsGrid
