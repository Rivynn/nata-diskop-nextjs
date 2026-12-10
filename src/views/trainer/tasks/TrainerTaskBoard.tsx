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
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'

// Hook & Type Imports
import {
  useTrainerTasks,
  type TrainerTaskCategory,
  type TrainerTaskUrgency
} from '@/hooks/trainer/useTrainerTasks'
import type { ThemeColor } from '@core/types'

const PAGE_SIZE = 6

const categoryMeta: Record<TrainerTaskCategory, { color: ThemeColor; icon: string }> = {
  SESSION_ATTENDANCE: { color: 'primary', icon: 'tabler-calendar-check' },
  ASSESSMENT: { color: 'info', icon: 'tabler-clipboard-check' },
  CERTIFICATE: { color: 'success', icon: 'tabler-certificate' },
  POST_TRAINING: { color: 'warning', icon: 'tabler-briefcase' }
}

const urgencyColor: Record<TrainerTaskUrgency, ThemeColor> = {
  URGENT: 'error',
  UPCOMING: 'info',
  NORMAL: 'secondary'
}

const formatDateTime = (iso?: string | null) => {
  if (!iso) return null
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return null

  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(date)
}

const TrainerTaskBoard = () => {
  const { tasks, courses, summary, loading, error, refetch } = useTrainerTasks()

  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | TrainerTaskCategory>('ALL')
  const [urgencyFilter, setUrgencyFilter] = useState<'ALL' | TrainerTaskUrgency>('ALL')
  const [courseFilter, setCourseFilter] = useState<string>('ALL')
  const [page, setPage] = useState(1)

  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase()

    return tasks.filter(task => {
      const matchSearch =
        !q ||
        task.title.toLowerCase().includes(q) ||
        task.description.toLowerCase().includes(q) ||
        task.trainingTitle.toLowerCase().includes(q) ||
        task.trainingCode.toLowerCase().includes(q)

      const matchCategory = categoryFilter === 'ALL' || task.category === categoryFilter
      const matchUrgency = urgencyFilter === 'ALL' || task.urgency === urgencyFilter
      const matchCourse = courseFilter === 'ALL' || task.trainingId === courseFilter

      return matchSearch && matchCategory && matchUrgency && matchCourse
    })
  }, [tasks, search, categoryFilter, urgencyFilter, courseFilter])

  const pageCount = Math.max(1, Math.ceil(filteredTasks.length / PAGE_SIZE))

  useEffect(() => {
    setPage(1)
  }, [search, categoryFilter, urgencyFilter, courseFilter])

  useEffect(() => {
    if (page > pageCount) setPage(pageCount)
  }, [page, pageCount])

  const paginatedTasks = filteredTasks.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  const resetFilters = () => {
    setSearch('')
    setCategoryFilter('ALL')
    setUrgencyFilter('ALL')
    setCourseFilter('ALL')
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

      {/* KPI Ringkasan Tugas */}
      <Grid container spacing={4}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card sx={{ height: '100%', borderRadius: 2.5 }}>
            <CardContent className='flex items-center justify-between gap-3'>
              <div>
                <Typography variant='caption' color='text.secondary'>
                  Total Antrean Tugas
                </Typography>
                <Typography variant='h4' fontWeight={700} className='mt-0.5'>
                  {summary.totalTasks}
                </Typography>
              </div>
              <Avatar variant='rounded' sx={{ width: 44, height: 44, bgcolor: 'primary.lightOpacity', color: 'primary.main' }}>
                <i className='tabler-checklist text-2xl' />
              </Avatar>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card sx={{ height: '100%', borderRadius: 2.5 }}>
            <CardContent className='flex items-center justify-between gap-3'>
              <div>
                <Typography variant='caption' color='text.secondary'>
                  Prioritas / Mendesak
                </Typography>
                <Typography variant='h4' fontWeight={700} color='error.main' className='mt-0.5'>
                  {summary.urgentTasks}
                </Typography>
              </div>
              <Avatar variant='rounded' sx={{ width: 44, height: 44, bgcolor: 'error.lightOpacity', color: 'error.main' }}>
                <i className='tabler-alert-circle text-2xl' />
              </Avatar>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card sx={{ height: '100%', borderRadius: 2.5 }}>
            <CardContent className='flex items-center justify-between gap-3'>
              <div>
                <Typography variant='caption' color='text.secondary'>
                  Sesi & Rekap Absensi
                </Typography>
                <Typography variant='h4' fontWeight={700} color='info.main' className='mt-0.5'>
                  {summary.attendanceTasks}
                </Typography>
              </div>
              <Avatar variant='rounded' sx={{ width: 44, height: 44, bgcolor: 'info.lightOpacity', color: 'info.main' }}>
                <i className='tabler-calendar-check text-2xl' />
              </Avatar>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card sx={{ height: '100%', borderRadius: 2.5 }}>
            <CardContent className='flex items-center justify-between gap-3'>
              <div>
                <Typography variant='caption' color='text.secondary'>
                  Nilai & Sertifikat
                </Typography>
                <Typography variant='h4' fontWeight={700} color='success.main' className='mt-0.5'>
                  {summary.assessmentTasks + summary.certificateTasks}
                </Typography>
              </div>
              <Avatar variant='rounded' sx={{ width: 44, height: 44, bgcolor: 'success.lightOpacity', color: 'success.main' }}>
                <i className='tabler-award text-2xl' />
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
              <Typography variant='h6'>Antrean Tugas & Tindak Lanjut</Typography>
              <Typography variant='body2' color='text.secondary'>
                Tindak lanjuti kehadiran sesi, penilaian peserta, sertifikat, dan pasca-pelatihan lintas kelas.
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
                placeholder='Cari sesi, kelas, atau kode program...'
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

            <Grid size={{ xs: 12, sm: 4, md: 3 }}>
              <FormControl fullWidth size='small'>
                <Select
                  value={categoryFilter}
                  onChange={e => setCategoryFilter(e.target.value as 'ALL' | TrainerTaskCategory)}
                  displayEmpty
                >
                  <MenuItem value='ALL'>Semua jenis tugas</MenuItem>
                  <MenuItem value='SESSION_ATTENDANCE'>Sesi & Kehadiran</MenuItem>
                  <MenuItem value='ASSESSMENT'>Penilaian Peserta</MenuItem>
                  <MenuItem value='CERTIFICATE'>Sertifikat Kelulusan</MenuItem>
                  <MenuItem value='POST_TRAINING'>Pasca-Pelatihan</MenuItem>
                </Select>
              </FormControl>
            </Grid>

            <Grid size={{ xs: 12, sm: 4, md: 2 }}>
              <FormControl fullWidth size='small'>
                <Select
                  value={urgencyFilter}
                  onChange={e => setUrgencyFilter(e.target.value as 'ALL' | TrainerTaskUrgency)}
                  displayEmpty
                >
                  <MenuItem value='ALL'>Semua urgensi</MenuItem>
                  <MenuItem value='URGENT'>Prioritas / Mendesak</MenuItem>
                  <MenuItem value='UPCOMING'>Terjadwal</MenuItem>
                  <MenuItem value='NORMAL'>Dalam Proses</MenuItem>
                </Select>
              </FormControl>
            </Grid>

            <Grid size={{ xs: 12, sm: 4, md: 3 }}>
              <FormControl fullWidth size='small'>
                <Select
                  value={courseFilter}
                  onChange={e => setCourseFilter(e.target.value)}
                  displayEmpty
                >
                  <MenuItem value='ALL'>Semua kelas diampu</MenuItem>
                  {courses.map(course => (
                    <MenuItem key={course.id} value={course.id}>
                      {course.code} — {course.title}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {/* Task Cards */}
      {paginatedTasks.length > 0 ? (
        <Grid container spacing={4}>
          {paginatedTasks.map(task => {
            const catMeta = categoryMeta[task.category]
            const dateFormatted = formatDateTime(task.dueDate)

            return (
              <Grid size={{ xs: 12, md: 6, xl: 4 }} key={task.id}>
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
                            width: 38,
                            height: 38,
                            bgcolor: `${catMeta.color}.lightOpacity`,
                            color: `${catMeta.color}.main`
                          }}
                        >
                          <i className={`${catMeta.icon} text-xl`} />
                        </Avatar>
                        <div>
                          <Typography variant='caption' color='text.secondary' display='block'>
                            {task.categoryLabel}
                          </Typography>
                          <Typography variant='caption' fontWeight={600} color='text.primary'>
                            {task.trainingCode} • {task.instructorRole === 'HEAD' || task.isLead ? 'Pelatih Utama' : 'Pelatih Pembantu'}
                          </Typography>
                        </div>
                      </div>

                      <Chip
                        size='small'
                        variant='tonal'
                        color={urgencyColor[task.urgency]}
                        label={task.urgencyLabel}
                      />
                    </div>

                    <div className='flex flex-col gap-1'>
                      <Typography variant='subtitle1' fontWeight={700} sx={{ lineHeight: 1.35 }}>
                        {task.title}
                      </Typography>
                      <Typography variant='caption' color='primary.main' fontWeight={600}>
                        {task.trainingTitle}
                        {task.batchLabel ? ` (${task.batchLabel})` : ''}
                      </Typography>
                      <Typography variant='body2' color='text.secondary' className='mt-1 line-clamp-2'>
                        {task.description}
                      </Typography>
                    </div>

                    {dateFormatted && (
                      <div className='flex items-center gap-2 rounded-lg bg-actionHover px-3 py-2'>
                        <i className='tabler-clock text-base text-textSecondary' />
                        <Typography variant='caption' color='text.secondary'>
                          Waktu Sesi / Jadwal:{' '}
                          <Box component='span' fontWeight={600} color='text.primary'>
                            {dateFormatted}
                          </Box>
                        </Typography>
                      </div>
                    )}

                    <div className='flex flex-col gap-1.5 rounded-lg border p-3'>
                      <div className='flex items-center justify-between gap-2'>
                        <Typography variant='caption' color='text.secondary'>
                          Kelengkapan
                        </Typography>
                        <Typography variant='caption' fontWeight={700} color='text.primary'>
                          {task.progressText} ({task.progressPercent}%)
                        </Typography>
                      </div>
                      <LinearProgress
                        variant='determinate'
                        value={task.progressPercent}
                        color={task.progressPercent === 100 ? 'success' : catMeta.color}
                        sx={{ height: 6, borderRadius: 3 }}
                      />
                    </div>

                    <div className='mt-auto pt-1'>
                      <Button
                        component={Link}
                        href={task.actionHref}
                        fullWidth
                        variant='contained'
                        size='small'
                        endIcon={<i className='tabler-arrow-right' />}
                      >
                        {task.actionLabel}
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
              sx={{ width: 56, height: 56, bgcolor: 'success.lightOpacity', color: 'success.main' }}
            >
              <i className='tabler-circle-check text-3xl' />
            </Avatar>
            <Typography variant='h6'>Tidak Ada Tugas yang Tertunda</Typography>
            <Typography variant='body2' color='text.secondary' sx={{ maxWidth: 420 }}>
              Semua sesi, kehadiran, penilaian, atau filter saat ini sudah tertangani.
            </Typography>
            {(search || categoryFilter !== 'ALL' || urgencyFilter !== 'ALL' || courseFilter !== 'ALL') && (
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
              {filteredTasks.length === 0 ? 0 : (page - 1) * PAGE_SIZE + 1}–
              {Math.min(page * PAGE_SIZE, filteredTasks.length)}
            </Box>{' '}
            dari{' '}
            <Box component='span' fontWeight={600} color='text.primary'>
              {filteredTasks.length}
            </Box>{' '}
            tugas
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

export default TrainerTaskBoard
