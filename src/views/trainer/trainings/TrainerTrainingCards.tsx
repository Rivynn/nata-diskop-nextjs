'use client'

// React Imports
import { useEffect, useMemo, useState } from 'react'
import type { MouseEvent } from 'react'

// Next Imports
import Link from 'next/link'

// MUI Imports
import Grid from '@mui/material/Grid2'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import Avatar from '@mui/material/Avatar'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import ListItemIcon from '@mui/material/ListItemIcon'
import ListItemText from '@mui/material/ListItemText'
import FormControl from '@mui/material/FormControl'
import FormControlLabel from '@mui/material/FormControlLabel'
import LinearProgress from '@mui/material/LinearProgress'
import Pagination from '@mui/material/Pagination'
import Select from '@mui/material/Select'
import Switch from '@mui/material/Switch'
import Typography from '@mui/material/Typography'
import Tooltip from '@mui/material/Tooltip'
import Divider from '@mui/material/Divider'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'

// Type Imports
import type { ThemeColor } from '@core/types'
import type { TrainerCourseItem } from '@/hooks/trainer/useTrainerTrainings'

type Props = {
  courses?: TrainerCourseItem[]
  searchValue: string
  loading?: boolean
  error?: string | null
  onRetry?: () => void
}

const PAGE_SIZE = 6

const statusConfig: Record<string, { label: string; color: ThemeColor }> = {
  DRAFT: { label: 'Draft', color: 'secondary' },
  OPEN: { label: 'Dibuka', color: 'success' },
  ONGOING: { label: 'Berlangsung', color: 'info' },
  COMPLETED: { label: 'Selesai', color: 'warning' },
  CANCELLED: { label: 'Dibatalkan', color: 'error' }
}

const methodLabelMap: Record<string, string> = {
  OFFLINE: 'Tatap Muka',
  ONLINE: 'Daring (Online)',
  HYBRID: 'Hybrid'
}

const levelLabelMap: Record<string, string> = {
  BEGINNER: 'Dasar',
  INTERMEDIATE: 'Menengah',
  ADVANCED: 'Lanjutan'
}

const formatDate = (value?: string | null) => {
  if (!value) return 'Jadwal belum diatur'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return 'Jadwal belum diatur'

  return date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  })
}

const TrainerTrainingCards = ({
                                courses = [],
                                searchValue,
                                loading = false,
                                error = null,
                                onRetry
                              }: Props) => {
  const [statusFilter, setStatusFilter] = useState('All')
  const [roleFilter, setRoleFilter] = useState<'All' | 'HEAD' | 'INSTRUCTOR'>('All')
  const [methodFilter, setMethodFilter] = useState('All')
  const [hideCompleted, setHideCompleted] = useState(false)
  const [headOnly, setHeadOnly] = useState(false)
  const [activePage, setActivePage] = useState(1)
  const [failedCovers, setFailedCovers] = useState<string[]>([])
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null)
  const [selectedCourse, setSelectedCourse] = useState<TrainerCourseItem | null>(null)

  const filteredCourses = useMemo(() => {
    const query = searchValue.trim().toLowerCase()

    return courses.filter(course => {
      const isHead = course.role === 'HEAD' || course.isLead

      const matchesSearch =
        !query ||
        (course.title ?? '').toLowerCase().includes(query) ||
        (course.code ?? '').toLowerCase().includes(query) ||
        (course.batchLabel ?? '').toLowerCase().includes(query) ||
        (course.categoryName ?? '').toLowerCase().includes(query) ||
        (course.vendorName ?? '').toLowerCase().includes(query)

      const matchesStatus = statusFilter === 'All' || course.status === statusFilter
      const matchesRole =
        roleFilter === 'All' ||
        (roleFilter === 'HEAD' && isHead) ||
        (roleFilter === 'INSTRUCTOR' && !isHead)
      const matchesMethod = methodFilter === 'All' || course.method === methodFilter
      const matchesCompleted = !hideCompleted || course.status !== 'COMPLETED'
      const matchesHeadSwitch = !headOnly || isHead

      return (
        matchesSearch &&
        matchesStatus &&
        matchesRole &&
        matchesMethod &&
        matchesCompleted &&
        matchesHeadSwitch
      )
    })
  }, [courses, searchValue, statusFilter, roleFilter, methodFilter, hideCompleted, headOnly])

  const pageCount = Math.max(1, Math.ceil(filteredCourses.length / PAGE_SIZE))

  useEffect(() => {
    setActivePage(1)
  }, [searchValue, statusFilter, roleFilter, methodFilter, hideCompleted, headOnly])

  useEffect(() => {
    if (activePage > pageCount) {
      setActivePage(pageCount)
    }
  }, [activePage, pageCount])

  const paginatedCourses = filteredCourses.slice(
    (activePage - 1) * PAGE_SIZE,
    activePage * PAGE_SIZE
  )

  const openActionMenu = (event: MouseEvent<HTMLElement>, course: TrainerCourseItem) => {
    setMenuAnchor(event.currentTarget)
    setSelectedCourse(course)
  }

  const closeActionMenu = () => {
    setMenuAnchor(null)
    setSelectedCourse(null)
  }

  const markCoverFailed = (id: string) => {
    setFailedCovers(prev => (prev.includes(id) ? prev : [...prev, id]))
  }

  const resetFilters = () => {
    setStatusFilter('All')
    setRoleFilter('All')
    setMethodFilter('All')
    setHideCompleted(false)
    setHeadOnly(false)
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
        <CardContent className='flex flex-col gap-4'>
          <div className='flex items-center justify-between gap-3'>
            <Typography variant='h6'>Penyaringan Kelas</Typography>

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

          <Grid container spacing={3} alignItems='center'>
            <Grid size={{ xs: 12, sm: 4 }}>
              <FormControl fullWidth size='small'>
                <Select
                  value={statusFilter}
                  onChange={e => setStatusFilter(e.target.value)}
                  displayEmpty
                  inputProps={{ 'aria-label': 'Filter status kelas' }}
                >
                  <MenuItem value='All'>Semua status pelaksanaan</MenuItem>
                  {Object.entries(statusConfig).map(([key, cfg]) => (
                    <MenuItem key={key} value={key}>
                      {cfg.label}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>

            <Grid size={{ xs: 12, sm: 4 }}>
              <FormControl fullWidth size='small'>
                <Select
                  value={roleFilter}
                  onChange={e => setRoleFilter(e.target.value as 'All' | 'HEAD' | 'INSTRUCTOR')}
                  displayEmpty
                  inputProps={{ 'aria-label': 'Filter peran instruktur' }}
                >
                  <MenuItem value='All'>Semua penugasan peran</MenuItem>
                  <MenuItem value='HEAD'>Pelatih Utama (Lead)</MenuItem>
                  <MenuItem value='INSTRUCTOR'>Pelatih Pembantu</MenuItem>
                </Select>
              </FormControl>
            </Grid>

            <Grid size={{ xs: 12, sm: 4 }}>
              <FormControl fullWidth size='small'>
                <Select
                  value={methodFilter}
                  onChange={e => setMethodFilter(e.target.value)}
                  displayEmpty
                  inputProps={{ 'aria-label': 'Filter metode pelatihan' }}
                >
                  <MenuItem value='All'>Semua metode</MenuItem>
                  <MenuItem value='OFFLINE'>Tatap Muka</MenuItem>
                  <MenuItem value='ONLINE'>Daring (Online)</MenuItem>
                  <MenuItem value='HYBRID'>Hybrid</MenuItem>
                </Select>
              </FormControl>
            </Grid>
          </Grid>

          <Divider />

          <div className='flex flex-wrap items-center gap-x-6 gap-y-1'>
            <FormControlLabel
              control={
                <Switch
                  size='small'
                  checked={headOnly}
                  onChange={e => setHeadOnly(e.target.checked)}
                />
              }
              label='Fokus Pelatih Utama'
            />

            <FormControlLabel
              control={
                <Switch
                  size='small'
                  checked={hideCompleted}
                  onChange={e => setHideCompleted(e.target.checked)}
                />
              }
              label='Sembunyikan kelas selesai'
            />
          </div>
        </CardContent>
      </Card>

      {/* Cards Grid */}
      {paginatedCourses.length > 0 ? (
        <Grid container spacing={5}>
          {paginatedCourses.map(course => {
            const isHead = course.role === 'HEAD' || course.isLead
            const statusInfo = statusConfig[course.status] ?? {
              label: course.status,
              color: 'default' as ThemeColor
            }
            const progress =
              course.totalSessions > 0
                ? Math.round((course.completedSessions / course.totalSessions) * 100)
                : 0
            const occupancy =
              course.quota > 0 ? Math.min((course.participantCount / course.quota) * 100, 100) : 0

            const coverSrc = course.coverUrl || course.bannerUrl || null
            const hasCover = Boolean(coverSrc) && !failedCovers.includes(course.id)
            const methodText = methodLabelMap[course.method] ?? course.method
            const levelText = course.level ? (levelLabelMap[course.level] ?? course.level) : null

            return (
              <Grid size={{ xs: 12, sm: 6, xl: 4 }} key={course.id}>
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
                      transform: 'translateY(-3px)',
                      boxShadow: 8
                    }
                  }}
                >
                  {/* Header Cover / Editorial Banner */}
                  <Box
                    sx={{
                      position: 'relative',
                      aspectRatio: '16 / 9',
                      overflow: 'hidden',
                      bgcolor: 'action.hover'
                    }}
                  >
                    <Link
                      href={`/trainer/trainings/${course.id}`}
                      style={{ position: 'absolute', inset: 0, display: 'block' }}
                    >
                      {hasCover && coverSrc ? (
                        <img
                          src={coverSrc}
                          alt={course.title}
                          onError={() => markCoverFailed(course.id)}
                          style={{
                            width: '100%',
                            height: '100%',
                            objectFit: 'cover',
                            display: 'block'
                          }}
                        />
                      ) : (
                        <Box
                          sx={{
                            width: '100%',
                            height: '100%',
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'space-between',
                            p: 4,
                            background: isHead
                              ? 'linear-gradient(135deg, rgba(115, 103, 240, 0.16) 0%, rgba(0, 186, 209, 0.14) 100%)'
                              : 'linear-gradient(135deg, rgba(0, 186, 209, 0.16) 0%, rgba(40, 199, 111, 0.12) 100%)'
                          }}
                        >
                          <Box className='flex items-center justify-between'>
                            <Chip
                              size='small'
                              variant='outlined'
                              label={course.code}
                              sx={{ bgcolor: 'background.paper', fontWeight: 600 }}
                            />
                            <Chip
                              size='small'
                              variant='tonal'
                              color={isHead ? 'primary' : 'info'}
                              label={methodText}
                            />
                          </Box>

                          <Box className='flex items-end justify-between gap-2'>
                            <Box>
                              <Typography variant='caption' color='text.secondary' display='block'>
                                {course.categoryName || 'Program Pelatihan'}
                                {course.batchLabel ? ` • ${course.batchLabel}` : ''}
                              </Typography>
                              <Typography variant='subtitle2' fontWeight={700} color='text.primary'>
                                {isHead ? 'Lead Instruction Assignment' : 'Co-Instruction Assignment'}
                              </Typography>
                            </Box>
                            <Avatar
                              variant='rounded'
                              sx={{
                                width: 40,
                                height: 40,
                                bgcolor: 'background.paper',
                                color: isHead ? 'primary.main' : 'info.main',
                                boxShadow: 2
                              }}
                            >
                              <i className={isHead ? 'tabler-award text-xl' : 'tabler-presentation text-xl'} />
                            </Avatar>
                          </Box>
                        </Box>
                      )}
                    </Link>

                    {/* Top-Left Status & Role Chips */}
                    <Box
                      sx={{
                        position: 'absolute',
                        top: 12,
                        left: 12,
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: 1,
                        zIndex: 2
                      }}
                    >
                      <Chip
                        size='small'
                        label={statusInfo.label}
                        color={statusInfo.color}
                        sx={{ fontWeight: 600, boxShadow: 1 }}
                      />
                      <Chip
                        size='small'
                        color={isHead ? 'primary' : 'info'}
                        icon={<i className={isHead ? 'tabler-crown' : 'tabler-user-check'} />}
                        label={isHead ? 'Pelatih Utama' : 'Pelatih Pembantu'}
                        sx={{ fontWeight: 600, boxShadow: 1 }}
                      />
                    </Box>

                    {/* Top-Right Module Action Menu */}
                    <Box sx={{ position: 'absolute', top: 10, right: 10, zIndex: 2 }}>
                      <Tooltip title='Navigasi Modul Kelas'>
                        <IconButton
                          size='small'
                          aria-label={`Navigasi modul ${course.title}`}
                          onClick={e => openActionMenu(e, course)}
                          sx={{
                            bgcolor: 'background.paper',
                            boxShadow: 1,
                            '&:hover': { bgcolor: 'background.paper' }
                          }}
                        >
                          <i className='tabler-dots-vertical text-base' />
                        </IconButton>
                      </Tooltip>
                    </Box>

                    {/* Bottom Gradient Meta Strip */}
                    {hasCover && (
                      <Box
                        sx={{
                          position: 'absolute',
                          insetInline: 0,
                          bottom: 0,
                          px: 3,
                          py: 2,
                          background: 'linear-gradient(to top, rgba(15, 23, 42, 0.78), transparent)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          color: '#fff',
                          pointerEvents: 'none'
                        }}
                      >
                        <Typography variant='caption' sx={{ color: '#fff', fontWeight: 600 }}>
                          {course.code}
                          {course.batchLabel ? ` • ${course.batchLabel}` : ''}
                        </Typography>
                        <Typography variant='caption' sx={{ color: 'rgba(255,255,255,0.9)' }}>
                          {methodText}
                        </Typography>
                      </Box>
                    )}
                  </Box>

                  {/* Card Body */}
                  <CardContent className='flex flex-1 flex-col gap-4 p-5'>
                    {/* Category & Level Row */}
                    <div className='flex items-center justify-between gap-2'>
                      <Chip
                        size='small'
                        variant='tonal'
                        color='secondary'
                        label={course.categoryName || 'Umum'}
                      />
                      {levelText && (
                        <Typography variant='caption' color='text.secondary' fontWeight={500}>
                          Level: {levelText}
                        </Typography>
                      )}
                    </div>

                    {/* Title & Short Description */}
                    <div className='flex flex-col gap-1.5'>
                      <Typography
                        variant='h6'
                        component={Link}
                        href={`/trainer/trainings/${course.id}`}
                        className='line-clamp-2'
                        sx={{
                          textDecoration: 'none',
                          color: 'text.primary',
                          fontWeight: 700,
                          lineHeight: 1.35,
                          '&:hover': { color: 'primary.main' }
                        }}
                      >
                        {course.title}
                      </Typography>

                      <Typography
                        variant='body2'
                        color='text.secondary'
                        className='line-clamp-2'
                        sx={{ minHeight: '2.6rem' }}
                      >
                        {course.shortDescription ||
                          'Kelola jadwal sesi, kehadiran peserta, rekap penilaian, dan penerbitan sertifikat kelas.'}
                      </Typography>
                    </div>

                    {/* Schedule & Partner Info */}
                    <div className='flex flex-col gap-2.5 rounded-lg bg-actionHover p-3'>
                      <div className='flex items-center gap-2.5'>
                        <i className='tabler-calendar-event text-base text-primary shrink-0' />
                        <Typography variant='caption' color='text.secondary'>
                          Periode:{' '}
                          <Box component='span' fontWeight={600} color='text.primary'>
                            {formatDate(course.startDate)} – {formatDate(course.endDate)}
                          </Box>
                        </Typography>
                      </div>

                      <div className='flex items-center gap-2.5'>
                        <i className='tabler-building text-base text-textSecondary shrink-0' />
                        <Typography variant='caption' color='text.secondary' noWrap>
                          Penyelenggara:{' '}
                          <Box component='span' fontWeight={600} color='text.primary'>
                            {course.isCollaborative && course.vendorName
                              ? `Kolaborasi (${course.vendorName})`
                              : 'Internal / Mandiri'}
                          </Box>
                        </Typography>
                      </div>
                    </div>

                    {/* Session Progress & Enrollment Metrics */}
                    <div className='flex flex-col gap-3 rounded-lg border p-3'>
                      <div className='flex flex-col gap-1.5'>
                        <div className='flex items-center justify-between gap-2'>
                          <Typography variant='caption' color='text.secondary' fontWeight={500}>
                            Penyelesaian Sesi
                          </Typography>
                          <Typography variant='caption' fontWeight={700} color='text.primary'>
                            {course.completedSessions}/{course.totalSessions} Sesi ({progress}%)
                          </Typography>
                        </div>
                        <LinearProgress
                          variant='determinate'
                          value={progress}
                          color={progress === 100 ? 'success' : 'primary'}
                          sx={{ height: 6, borderRadius: 3 }}
                        />
                      </div>

                      <div className='flex items-center justify-between gap-2 pt-0.5'>
                        <div className='flex items-center gap-1.5'>
                          <i className='tabler-users text-sm text-textSecondary' />
                          <Typography variant='caption' color='text.secondary'>
                            Peserta Aktif
                          </Typography>
                        </div>
                        <Typography variant='caption' fontWeight={700} color='text.primary'>
                          {course.participantCount} / {course.quota > 0 ? course.quota : '∞'}{' '}
                          {course.quota > 0 ? `(${Math.round(occupancy)}%)` : ''}
                        </Typography>
                      </div>
                    </div>

                    {/* Feature Indicators (Penilaian & Sertifikat) */}
                    <div className='flex flex-wrap gap-1.5'>
                      <Chip
                        size='small'
                        variant='outlined'
                        icon={<i className='tabler-clipboard-check text-sm' />}
                        label={
                          course.assessmentEnabled !== false ? 'Penilaian Aktif' : 'Tanpa Nilai'
                        }
                      />
                      <Chip
                        size='small'
                        variant='outlined'
                        icon={<i className='tabler-certificate text-sm' />}
                        label={
                          course.certificateEnabled !== false ? 'Sertifikat Tersedia' : 'Non-Sertifikat'
                        }
                      />
                    </div>

                    {/* Primary Workspace CTA */}
                    <div className='mt-auto pt-2'>
                      <Button
                        component={Link}
                        href={`/trainer/trainings/${course.id}`}
                        fullWidth
                        variant='contained'
                        size='medium'
                        startIcon={<i className='tabler-layout-dashboard' />}
                        endIcon={<i className='tabler-arrow-right' />}
                      >
                        Buka Workspace Kelas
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
              sx={{
                width: 56,
                height: 56,
                bgcolor: 'primary.lightOpacity',
                color: 'primary.main'
              }}
            >
              <i className='tabler-school-off text-3xl' />
            </Avatar>

            <Typography variant='h6'>
              {courses.length === 0 ? 'Belum Ada Penugasan Kelas' : 'Kelas Tidak Ditemukan'}
            </Typography>

            <Typography variant='body2' color='text.secondary' sx={{ maxWidth: 420 }}>
              {courses.length === 0
                ? 'Kelas pelatihan yang ditetapkan kepada Anda sebagai instruktur akan tampil di halaman ini.'
                : 'Tidak ada kelas yang cocok dengan kata kunci atau kombinasi filter saat ini.'}
            </Typography>

            {courses.length > 0 && (
              <Button
                variant='tonal'
                size='small'
                onClick={resetFilters}
                startIcon={<i className='tabler-filter-off' />}
              >
                Reset Semua Filter
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      {/* Pagination Bar */}
      <Card>
        <CardContent className='flex flex-wrap items-center justify-between gap-4'>
          <Typography variant='body2' color='text.secondary'>
            Menampilkan{' '}
            <Box component='span' fontWeight={600} color='text.primary'>
              {filteredCourses.length === 0 ? 0 : (activePage - 1) * PAGE_SIZE + 1}–
              {Math.min(activePage * PAGE_SIZE, filteredCourses.length)}
            </Box>{' '}
            dari{' '}
            <Box component='span' fontWeight={600} color='text.primary'>
              {filteredCourses.length}
            </Box>{' '}
            kelas pelatihan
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
            siblingCount={1}
            boundaryCount={1}
          />
        </CardContent>
      </Card>

      {/* Workspace Module Quick Menu */}
      <Menu
        anchorEl={menuAnchor}
        open={Boolean(menuAnchor)}
        onClose={closeActionMenu}
        transformOrigin={{ horizontal: 'right', vertical: 'top' }}
        anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
      >
        <MenuItem
          component={Link}
          href={selectedCourse ? `/trainer/trainings/${selectedCourse.id}` : '/trainer/trainings'}
          onClick={closeActionMenu}
        >
          <ListItemIcon>
            <i className='tabler-layout-dashboard text-lg' />
          </ListItemIcon>
          <ListItemText primary='Ringkasan Workspace' />
        </MenuItem>

        <MenuItem
          component={Link}
          href={
            selectedCourse
              ? `/trainer/trainings/${selectedCourse.id}/sessions`
              : '/trainer/trainings'
          }
          onClick={closeActionMenu}
        >
          <ListItemIcon>
            <i className='tabler-calendar-check text-lg' />
          </ListItemIcon>
          <ListItemText primary='Kelola Sesi & Kehadiran' />
        </MenuItem>

        <MenuItem
          component={Link}
          href={
            selectedCourse
              ? `/trainer/trainings/${selectedCourse.id}/participants`
              : '/trainer/trainings'
          }
          onClick={closeActionMenu}
        >
          <ListItemIcon>
            <i className='tabler-users text-lg' />
          </ListItemIcon>
          <ListItemText primary='Direktori Peserta' />
        </MenuItem>

        <MenuItem
          component={Link}
          href={
            selectedCourse
              ? `/trainer/trainings/${selectedCourse.id}/assessments`
              : '/trainer/trainings'
          }
          onClick={closeActionMenu}
        >
          <ListItemIcon>
            <i className='tabler-clipboard-check text-lg' />
          </ListItemIcon>
          <ListItemText primary='Rekap Nilai & Kelulusan' />
        </MenuItem>

        <MenuItem
          component={Link}
          href={
            selectedCourse
              ? `/trainer/trainings/${selectedCourse.id}/certificates`
              : '/trainer/trainings'
          }
          onClick={closeActionMenu}
        >
          <ListItemIcon>
            <i className='tabler-certificate text-lg' />
          </ListItemIcon>
          <ListItemText primary='Penerbitan Sertifikat' />
        </MenuItem>

        <Divider />

        <MenuItem
          component={Link}
          href={
            selectedCourse
              ? `/trainer/trainings/${selectedCourse.id}/post-training`
              : '/trainer/trainings'
          }
          onClick={closeActionMenu}
        >
          <ListItemIcon>
            <i className='tabler-briefcase text-lg' />
          </ListItemIcon>
          <ListItemText primary='Tindak Lanjut Pasca-Pelatihan' />
        </MenuItem>
      </Menu>
    </div>
  )
}

export default TrainerTrainingCards
