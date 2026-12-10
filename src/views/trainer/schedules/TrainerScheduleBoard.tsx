'use client'

// React & Next Imports
import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'

// MUI Imports
import Grid from '@mui/material/Grid2'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Typography from '@mui/material/Typography'
import Chip from '@mui/material/Chip'
import Button from '@mui/material/Button'
import Avatar from '@mui/material/Avatar'
import TextField from '@mui/material/TextField'
import InputAdornment from '@mui/material/InputAdornment'
import FormControl from '@mui/material/FormControl'
import Select from '@mui/material/Select'
import MenuItem from '@mui/material/MenuItem'
import LinearProgress from '@mui/material/LinearProgress'
import Pagination from '@mui/material/Pagination'
import Divider from '@mui/material/Divider'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'

// Hook & Type Imports
import { useTrainerSchedules, type TrainerScheduleItem } from '@/hooks/trainer/useTrainerSchedules'
import type { ThemeColor } from '@core/types'

const PAGE_SIZE = 6

const sessionStatusMap: Record<string, { label: string; color: ThemeColor }> = {
  ONGOING: { label: 'Sedang Berlangsung', color: 'success' },
  SCHEDULED: { label: 'Terjadwal', color: 'primary' },
  COMPLETED: { label: 'Selesai', color: 'secondary' },
  CANCELLED: { label: 'Dibatalkan', color: 'error' }
}

const methodLabelMap: Record<string, string> = {
  OFFLINE: 'Tatap Muka',
  ONLINE: 'Daring',
  HYBRID: 'Hybrid'
}

const formatDateLabel = (iso: string) => {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return 'Jadwal belum diatur'

  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  }).format(date)
}

const formatClockLabel = (iso: string) => {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''

  return new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit'
  }).format(date)
}

const isSameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() &&
  a.getDate() === b.getDate()

const TrainerScheduleBoard = () => {
  const { schedules, courses, summary, loading, error, refetch } = useTrainerSchedules()

  const [search, setSearch] = useState('')
  const [courseFilter, setCourseFilter] = useState('ALL')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [timeFilter, setTimeFilter] = useState<'ALL' | 'TODAY' | 'UPCOMING' | 'PAST'>('ALL')
  const [roleFilter, setRoleFilter] = useState<'ALL' | 'HEAD' | 'INSTRUCTOR'>('ALL')
  const [page, setPage] = useState(1)

  const filteredSchedules = useMemo(() => {
    const q = search.trim().toLowerCase()
    const now = new Date()

    return schedules.filter((item: TrainerScheduleItem) => {
      const isHead = item.instructorRole === 'HEAD' || item.isLead
      const sessionDate = new Date(item.sessionDate)

      const matchSearch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        (item.description ?? '').toLowerCase().includes(q) ||
        item.trainingTitle.toLowerCase().includes(q) ||
        item.trainingCode.toLowerCase().includes(q) ||
        (item.location ?? '').toLowerCase().includes(q) ||
        item.materials.some(m => m.title.toLowerCase().includes(q))

      const matchCourse = courseFilter === 'ALL' || item.trainingId === courseFilter
      const matchStatus = statusFilter === 'ALL' || item.status === statusFilter
      const matchRole =
        roleFilter === 'ALL' ||
        (roleFilter === 'HEAD' && isHead) ||
        (roleFilter === 'INSTRUCTOR' && !isHead)

      const matchTime =
        timeFilter === 'ALL' ||
        (timeFilter === 'TODAY' && isSameDay(sessionDate, now)) ||
        (timeFilter === 'UPCOMING' && sessionDate > now && !isSameDay(sessionDate, now)) ||
        (timeFilter === 'PAST' && sessionDate < now && !isSameDay(sessionDate, now))

      return matchSearch && matchCourse && matchStatus && matchRole && matchTime
    })
  }, [schedules, search, courseFilter, statusFilter, timeFilter, roleFilter])

  const pageCount = Math.max(1, Math.ceil(filteredSchedules.length / PAGE_SIZE))

  useEffect(() => {
    setPage(1)
  }, [search, courseFilter, statusFilter, timeFilter, roleFilter])

  useEffect(() => {
    if (page > pageCount) setPage(pageCount)
  }, [page, pageCount])

  const paginatedSchedules = filteredSchedules.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  const resetFilters = () => {
    setSearch('')
    setCourseFilter('ALL')
    setStatusFilter('ALL')
    setTimeFilter('ALL')
    setRoleFilter('ALL')
  }

  return (
    <div className='flex flex-col gap-6'>
      {loading && <LinearProgress />}

      {error && (
        <Alert
          severity='error'
          action={
            <Button color='inherit' size='small' onClick={refetch}>
              Muat ulang
            </Button>
          }
        >
          {error}
        </Alert>
      )}

      {/* KPI Ringkasan Jadwal */}
      <Grid container spacing={4}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card sx={{ height: '100%', borderRadius: 2.5 }}>
            <CardContent className='flex items-center justify-between gap-3'>
              <div>
                <Typography variant='caption' color='text.secondary'>
                  Total Sesi Terjadwal
                </Typography>
                <Typography variant='h4' fontWeight={700} className='mt-0.5'>
                  {summary.totalSessions}
                </Typography>
              </div>
              <Avatar
                variant='rounded'
                sx={{ width: 44, height: 44, bgcolor: 'primary.lightOpacity', color: 'primary.main' }}
              >
                <i className='tabler-calendar-event text-2xl' />
              </Avatar>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card sx={{ height: '100%', borderRadius: 2.5 }}>
            <CardContent className='flex items-center justify-between gap-3'>
              <div>
                <Typography variant='caption' color='text.secondary'>
                  Sedang Berlangsung
                </Typography>
                <Typography variant='h4' fontWeight={700} color='success.main' className='mt-0.5'>
                  {summary.ongoingSessions}
                </Typography>
              </div>
              <Avatar
                variant='rounded'
                sx={{ width: 44, height: 44, bgcolor: 'success.lightOpacity', color: 'success.main' }}
              >
                <i className='tabler-player-play text-2xl' />
              </Avatar>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card sx={{ height: '100%', borderRadius: 2.5 }}>
            <CardContent className='flex items-center justify-between gap-3'>
              <div>
                <Typography variant='caption' color='text.secondary'>
                  Akan Datang
                </Typography>
                <Typography variant='h4' fontWeight={700} color='info.main' className='mt-0.5'>
                  {summary.scheduledSessions}
                </Typography>
              </div>
              <Avatar
                variant='rounded'
                sx={{ width: 44, height: 44, bgcolor: 'info.lightOpacity', color: 'info.main' }}
              >
                <i className='tabler-clock text-2xl' />
              </Avatar>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card sx={{ height: '100%', borderRadius: 2.5 }}>
            <CardContent className='flex items-center justify-between gap-3'>
              <div>
                <Typography variant='caption' color='text.secondary'>
                  Sesi Selesai
                </Typography>
                <Typography variant='h4' fontWeight={700} color='secondary.main' className='mt-0.5'>
                  {summary.completedSessions}
                </Typography>
              </div>
              <Avatar
                variant='rounded'
                sx={{ width: 44, height: 44, bgcolor: 'secondary.lightOpacity', color: 'secondary.main' }}
              >
                <i className='tabler-circle-check text-2xl' />
              </Avatar>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Filter Bar */}
      <Card sx={{ borderRadius: 2.5 }}>
        <CardContent className='flex flex-col gap-4'>
          <div className='flex flex-wrap items-center justify-between gap-3'>
            <div>
              <Typography variant='h6'>Jadwal Mengajar & Sesi Pelatihan</Typography>
              <Typography variant='body2' color='text.secondary'>
                Pantau seluruh jadwal sesi, waktu pelaksanaan, ruang/tautan, dan susunan materi di tiap kelas.
              </Typography>
            </div>

            <Button
              variant='text'
              color='secondary'
              size='small'
              startIcon={<i className='tabler-filter-off' />}
              onClick={resetFilters}
            >
              Reset Filter
            </Button>
          </div>

          <Grid container spacing={3}>
            <Grid size={{ xs: 12, md: 4 }}>
              <TextField
                fullWidth
                size='small'
                placeholder='Cari sesi, materi, kelas, atau lokasi...'
                value={search}
                onChange={e => setSearch(e.target.value)}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position='start'>
                      <i className='tabler-search text-lg text-textSecondary' />
                    </InputAdornment>
                  )
                }}
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <FormControl fullWidth size='small'>
                <Select
                  value={courseFilter}
                  onChange={e => setCourseFilter(e.target.value)}
                  displayEmpty
                >
                  <MenuItem value='ALL'>Semua kelas diampu</MenuItem>
                  {courses.map(c => (
                    <MenuItem key={c.id} value={c.id}>
                      {c.code} — {c.title}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>

            <Grid size={{ xs: 12, sm: 6, md: 2 }}>
              <FormControl fullWidth size='small'>
                <Select
                  value={statusFilter}
                  onChange={e => setStatusFilter(e.target.value)}
                  displayEmpty
                >
                  <MenuItem value='ALL'>Semua status</MenuItem>
                  {Object.entries(sessionStatusMap).map(([key, cfg]) => (
                    <MenuItem key={key} value={key}>
                      {cfg.label}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>

            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <FormControl fullWidth size='small'>
                <Select
                  value={timeFilter}
                  onChange={e => setTimeFilter(e.target.value as 'ALL' | 'TODAY' | 'UPCOMING' | 'PAST')}
                  displayEmpty
                >
                  <MenuItem value='ALL'>Semua rentang waktu</MenuItem>
                  <MenuItem value='TODAY'>Hari Ini</MenuItem>
                  <MenuItem value='UPCOMING'>Mendatang</MenuItem>
                  <MenuItem value='PAST'>Sudah Lewat</MenuItem>
                </Select>
              </FormControl>
            </Grid>
          </Grid>

          <Divider />

          <div className='flex flex-wrap items-center justify-between gap-3'>
            <div className='flex flex-wrap items-center gap-2'>
              <Chip
                size='small'
                variant={roleFilter === 'ALL' ? 'filled' : 'tonal'}
                color='primary'
                label='Semua Peran'
                onClick={() => setRoleFilter('ALL')}
              />
              <Chip
                size='small'
                variant={roleFilter === 'HEAD' ? 'filled' : 'tonal'}
                color='primary'
                label='Pelatih Utama'
                onClick={() => setRoleFilter('HEAD')}
              />
              <Chip
                size='small'
                variant={roleFilter === 'INSTRUCTOR' ? 'filled' : 'tonal'}
                color='info'
                label='Pelatih Pembantu'
                onClick={() => setRoleFilter('INSTRUCTOR')}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Schedule Cards */}
      {paginatedSchedules.length > 0 ? (
        <Grid container spacing={4}>
          {paginatedSchedules.map(item => {
            const isHead = item.instructorRole === 'HEAD' || item.isLead
            const statusCfg = sessionStatusMap[item.status] ?? {
              label: item.status,
              color: 'default' as ThemeColor
            }
            const dateLabel = formatDateLabel(item.sessionDate)
            const clockLabel = formatClockLabel(item.sessionDate)
            const methodText = methodLabelMap[item.trainingMethod] ?? item.trainingMethod

            return (
              <Grid size={{ xs: 12, md: 6, xl: 4 }} key={item.id}>
                <Card
                  sx={{
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    borderRadius: 2.5,
                    border: '1px solid',
                    borderColor: 'divider',
                    transition: 'transform 0.2s ease, box-shadow 0.2s ease',
                    '&:hover': {
                      transform: 'translateY(-2px)',
                      boxShadow: 6
                    }
                  }}
                >
                  <CardContent className='flex flex-1 flex-col gap-4 p-5'>
                    <div className='flex items-start justify-between gap-2'>
                      <div className='flex items-center gap-2.5'>
                        <Avatar
                          variant='rounded'
                          sx={{
                            width: 40,
                            height: 40,
                            bgcolor: `${statusCfg.color}.lightOpacity`,
                            color: `${statusCfg.color}.main`,
                            fontWeight: 700,
                            fontSize: '0.85rem'
                          }}
                        >
                          S{item.sessionNumber}
                        </Avatar>
                        <div>
                          <Typography variant='caption' color='text.secondary' display='block'>
                            {item.trainingCode} • {methodText}
                          </Typography>
                          <Chip
                            size='small'
                            variant='tonal'
                            color={isHead ? 'primary' : 'info'}
                            label={isHead ? 'Pelatih Utama' : 'Pelatih Pembantu'}
                            sx={{ mt: 0.5 }}
                          />
                        </div>
                      </div>

                      <Chip
                        size='small'
                        label={statusCfg.label}
                        color={statusCfg.color}
                        sx={{ fontWeight: 600 }}
                      />
                    </div>

                    <div className='flex flex-col gap-1'>
                      <Typography variant='h6' fontWeight={700} sx={{ lineHeight: 1.35 }}>
                        {item.title}
                      </Typography>
                      <Typography variant='caption' color='primary.main' fontWeight={600}>
                        {item.trainingTitle}
                        {item.batchLabel ? ` (${item.batchLabel})` : ''}
                      </Typography>
                      {item.description && (
                        <Typography variant='body2' color='text.secondary' className='mt-1 line-clamp-2'>
                          {item.description}
                        </Typography>
                      )}
                    </div>

                    {/* Waktu & Lokasi */}
                    <div className='flex flex-col gap-2 rounded-lg bg-actionHover p-3'>
                      <div className='flex items-center gap-2'>
                        <i className='tabler-calendar text-base text-primary shrink-0' />
                        <Typography variant='caption' color='text.secondary'>
                          Tanggal:{' '}
                          <Box component='span' fontWeight={600} color='text.primary'>
                            {dateLabel}
                            {clockLabel ? ` • ${clockLabel}` : ''}
                          </Box>
                        </Typography>
                      </div>

                      <div className='flex items-center gap-2'>
                        <i className='tabler-clock-hour-4 text-base text-textSecondary shrink-0' />
                        <Typography variant='caption' color='text.secondary'>
                          Rentang Sesi:{' '}
                          <Box component='span' fontWeight={600} color='text.primary'>
                            {item.timeRangeLabel || 'Mengikuti jadwal sesi'}
                            {item.totalDurationMinutes > 0
                              ? ` (${item.totalDurationMinutes} mnt)`
                              : ''}
                          </Box>
                        </Typography>
                      </div>

                      <div className='flex items-center gap-2'>
                        <i className='tabler-map-pin text-base text-textSecondary shrink-0' />
                        <Typography variant='caption' color='text.secondary' noWrap>
                          Lokasi / Ruang:{' '}
                          <Box component='span' fontWeight={600} color='text.primary'>
                            {item.location || 'Belum ditentukan'}
                          </Box>
                        </Typography>
                      </div>
                    </div>

                    {/* Ringkasan Materi / Agenda */}
                    {item.materials.length > 0 && (
                      <div className='flex flex-col gap-1.5 rounded-lg border p-3'>
                        <Typography variant='caption' fontWeight={700} color='text.secondary'>
                          AGENDA / MATERI ({item.materials.length})
                        </Typography>
                        {item.materials.slice(0, 2).map(mat => (
                          <div key={mat.id} className='flex items-center justify-between gap-2'>
                            <Typography variant='caption' color='text.primary' noWrap>
                              • {mat.title}
                            </Typography>
                            <Typography variant='caption' color='text.secondary' className='shrink-0'>
                              {mat.startTime}–{mat.endTime}
                            </Typography>
                          </div>
                        ))}
                        {item.materials.length > 2 && (
                          <Typography variant='caption' color='text.secondary'>
                            +{item.materials.length - 2} agenda lainnya
                          </Typography>
                        )}
                      </div>
                    )}

                    {/* Info Kehadiran & Tombol Aksi */}
                    <div className='mt-auto flex flex-col gap-2 pt-1'>
                      <div className='flex items-center justify-between px-1'>
                        <Typography variant='caption' color='text.secondary'>
                          Kehadiran Tercatat
                        </Typography>
                        <Typography variant='caption' fontWeight={700} color='text.primary'>
                          {item.attendanceCount} / {item.participantCount} Peserta
                        </Typography>
                      </div>

                      <Button
                        component={Link}
                        href={`/trainer/trainings/${item.trainingId}/sessions`}
                        fullWidth
                        variant='contained'
                        size='small'
                        endIcon={<i className='tabler-arrow-right' />}
                      >
                        Buka Sesi & Kehadiran
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </Grid>
            )
          })}
        </Grid>
      ) : (
        <Card sx={{ borderRadius: 2.5 }}>
          <CardContent className='flex flex-col items-center gap-3 px-6 py-12 text-center'>
            <Avatar
              variant='rounded'
              sx={{ width: 56, height: 56, bgcolor: 'primary.lightOpacity', color: 'primary.main' }}
            >
              <i className='tabler-calendar-off text-3xl' />
            </Avatar>
            <Typography variant='h6'>Tidak Ada Jadwal Sesi Ditemukan</Typography>
            <Typography variant='body2' color='text.secondary' sx={{ maxWidth: 420 }}>
              Belum ada jadwal mengajar yang sesuai dengan kata kunci atau filter yang dipilih.
            </Typography>
            {(search ||
              courseFilter !== 'ALL' ||
              statusFilter !== 'ALL' ||
              timeFilter !== 'ALL' ||
              roleFilter !== 'ALL') && (
              <Button variant='tonal' size='small' onClick={resetFilters}>
                Reset Filter
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      {/* Pagination */}
      <Card sx={{ borderRadius: 2.5 }}>
        <CardContent className='flex flex-wrap items-center justify-between gap-4'>
          <Typography variant='body2' color='text.secondary'>
            Menampilkan{' '}
            <Box component='span' fontWeight={600} color='text.primary'>
              {filteredSchedules.length === 0 ? 0 : (page - 1) * PAGE_SIZE + 1}–
              {Math.min(page * PAGE_SIZE, filteredSchedules.length)}
            </Box>{' '}
            dari{' '}
            <Box component='span' fontWeight={600} color='text.primary'>
              {filteredSchedules.length}
            </Box>{' '}
            sesi jadwal
          </Typography>

          <Pagination
            count={pageCount}
            page={page}
            onChange={(_, nextPage) => setPage(nextPage)}
            showFirstButton
            showLastButton
            shape='rounded'
            variant='tonal'
            color='primary'
            siblingCount={1}
            boundaryCount={1}
          />
        </CardContent>
      </Card>
    </div>
  )
}

export default TrainerScheduleBoard
