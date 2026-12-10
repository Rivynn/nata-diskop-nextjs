'use client'

// React & Next Imports
import { useMemo, useState } from 'react'
import Link from 'next/link'

// MUI Imports
import Grid from '@mui/material/Grid2'
import Card from '@mui/material/Card'
import CardHeader from '@mui/material/CardHeader'
import CardContent from '@mui/material/CardContent'
import Typography from '@mui/material/Typography'
import Chip from '@mui/material/Chip'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import Avatar from '@mui/material/Avatar'
import TextField from '@mui/material/TextField'
import InputAdornment from '@mui/material/InputAdornment'
import FormControl from '@mui/material/FormControl'
import Select from '@mui/material/Select'
import MenuItem from '@mui/material/MenuItem'
import LinearProgress from '@mui/material/LinearProgress'
import Divider from '@mui/material/Divider'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Tooltip from '@mui/material/Tooltip'

// Hook & Type Imports
import { useTrainerSchedules, type TrainerScheduleItem } from '@/hooks/trainer/useTrainerSchedules'
import type { ThemeColor } from '@core/types'

const sessionStatusMap: Record<string, { label: string; color: ThemeColor }> = {
  ONGOING: { label: 'Berlangsung', color: 'success' },
  SCHEDULED: { label: 'Terjadwal', color: 'primary' },
  COMPLETED: { label: 'Selesai', color: 'secondary' },
  CANCELLED: { label: 'Dibatalkan', color: 'error' }
}

const methodLabelMap: Record<string, string> = {
  OFFLINE: 'Tatap Muka',
  ONLINE: 'Daring',
  HYBRID: 'Hybrid'
}

const DAYS_HEADER = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab']

const toDateKey = (date: Date) => {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')

  return `${y}-${m}-${d}`
}

const formatFullDate = (dateKey: string) => {
  const [y, m, d] = dateKey.split('-').map(Number)
  const date = new Date(y, (m || 1) - 1, d || 1)

  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }).format(date)
}

const formatClock = (iso: string) => {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '--:--'

  return new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit'
  }).format(date)
}

const TrainerScheduleAgenda = () => {
  const { schedules, courses, summary, loading, error, refetch } = useTrainerSchedules()

  const today = useMemo(() => new Date(), [])
  const todayKey = useMemo(() => toDateKey(today), [today])

  const [currentMonth, setCurrentMonth] = useState<Date>(
    () => new Date(today.getFullYear(), today.getMonth(), 1)
  )
  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(null)
  const [courseFilter, setCourseFilter] = useState<string>('ALL')
  const [statusFilter, setStatusFilter] = useState<string>('ALL')
  const [search, setSearch] = useState<string>('')

  // Filter dasar lintas kelas & status (dipakai juga untuk penanda titik di kalender)
  const baseFilteredSchedules = useMemo(() => {
    const q = search.trim().toLowerCase()

    return schedules.filter(item => {
      const matchCourse = courseFilter === 'ALL' || item.trainingId === courseFilter
      const matchStatus = statusFilter === 'ALL' || item.status === statusFilter
      const matchSearch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.trainingTitle.toLowerCase().includes(q) ||
        item.trainingCode.toLowerCase().includes(q) ||
        (item.location ?? '').toLowerCase().includes(q)

      return matchCourse && matchStatus && matchSearch
    })
  }, [schedules, courseFilter, statusFilter, search])

  // Map tanggal -> jumlah & status sesi untuk kalender
  const sessionsByDateMap = useMemo(() => {
    const map = new Map<string, TrainerScheduleItem[]>()

    for (const item of baseFilteredSchedules) {
      const d = new Date(item.sessionDate)
      if (Number.isNaN(d.getTime())) continue
      const key = toDateKey(d)
      const existing = map.get(key) ?? []
      existing.push(item)
      map.set(key, existing)
    }

    return map
  }, [baseFilteredSchedules])

  // Daftar sesi yang tampil di panel agenda kanan
  const visibleSchedules = useMemo(() => {
    if (selectedDateKey) {
      return sessionsByDateMap.get(selectedDateKey) ?? []
    }

    return baseFilteredSchedules
  }, [selectedDateKey, sessionsByDateMap, baseFilteredSchedules])

  // Kelompokkan agenda berdasarkan tanggal (kronologis)
  const groupedAgenda = useMemo(() => {
    const groups: Array<{ dateKey: string; items: TrainerScheduleItem[] }> = []
    const indexMap = new Map<string, number>()

    const sorted = [...visibleSchedules].sort(
      (a, b) => new Date(a.sessionDate).getTime() - new Date(b.sessionDate).getTime()
    )

    for (const item of sorted) {
      const d = new Date(item.sessionDate)
      if (Number.isNaN(d.getTime())) continue
      const key = toDateKey(d)
      const idx = indexMap.get(key)

      if (idx === undefined) {
        indexMap.set(key, groups.length)
        groups.push({ dateKey: key, items: [item] })
      } else {
        groups[idx].items.push(item)
      }
    }

    return groups
  }, [visibleSchedules])

  // Generate grid hari pada bulan kalender aktif
  const calendarDays = useMemo(() => {
    const year = currentMonth.getFullYear()
    const month = currentMonth.getMonth()
    const firstDayOfWeek = new Date(year, month, 1).getDay()
    const daysInMonth = new Date(year, month + 1, 0).getDate()

    const cells: Array<{ date: Date | null; dateKey: string | null }> = []

    for (let i = 0; i < firstDayOfWeek; i++) {
      cells.push({ date: null, dateKey: null })
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(year, month, day)
      cells.push({ date, dateKey: toDateKey(date) })
    }

    return cells
  }, [currentMonth])

  const monthTitle = useMemo(
    () =>
      new Intl.DateTimeFormat('id-ID', {
        month: 'long',
        year: 'numeric'
      }).format(currentMonth),
    [currentMonth]
  )

  const handlePrevMonth = () => {
    setCurrentMonth(prev => new Date(prev.getFullYear(), prev.getMonth() - 1, 1))
  }

  const handleNextMonth = () => {
    setCurrentMonth(prev => new Date(prev.getFullYear(), prev.getMonth() + 1, 1))
  }

  const handleJumpToday = () => {
    setCurrentMonth(new Date(today.getFullYear(), today.getMonth(), 1))
    setSelectedDateKey(todayKey)
  }

  return (
    <div className='flex flex-col gap-5'>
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

      {/* Header Ringkas & Filter */}
      <Card sx={{ borderRadius: 2.5 }}>
        <CardContent className='flex flex-col gap-4'>
          <div className='flex flex-wrap items-center justify-between gap-3'>
            <div>
              <div className='flex items-center gap-2.5 flex-wrap'>
                <Typography variant='h5'>Jadwal Mengajar</Typography>
                <Chip
                  size='small'
                  variant='tonal'
                  color='primary'
                  label={`${summary.totalSessions} Total Sesi`}
                />
                {summary.ongoingSessions > 0 && (
                  <Chip
                    size='small'
                    variant='tonal'
                    color='success'
                    label={`${summary.ongoingSessions} Berlangsung`}
                  />
                )}
                <Chip
                  size='small'
                  variant='tonal'
                  color='info'
                  label={`${summary.scheduledSessions} Terjadwal`}
                />
              </div>
              <Typography variant='body2' color='text.secondary' className='mt-1'>
                Kalender dan rundown sesi mengajar Anda di seluruh kelas yang diampu.
              </Typography>
            </div>

            <div className='flex items-center gap-2'>
              <Button size='small' variant='tonal' onClick={handleJumpToday}>
                Hari Ini
              </Button>
              {selectedDateKey && (
                <Button
                  size='small'
                  variant='outlined'
                  color='secondary'
                  onClick={() => setSelectedDateKey(null)}
                >
                  Semua Tanggal
                </Button>
              )}
            </div>
          </div>

          <Grid container spacing={3}>
            <Grid size={{ xs: 12, md: 5 }}>
              <TextField
                fullWidth
                size='small'
                placeholder='Cari judul sesi, kelas, atau lokasi...'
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

            <Grid size={{ xs: 12, sm: 6, md: 4 }}>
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

            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <FormControl fullWidth size='small'>
                <Select
                  value={statusFilter}
                  onChange={e => setStatusFilter(e.target.value)}
                  displayEmpty
                >
                  <MenuItem value='ALL'>Semua status sesi</MenuItem>
                  {Object.entries(sessionStatusMap).map(([key, cfg]) => (
                    <MenuItem key={key} value={key}>
                      {cfg.label}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {/* Split Layout: Kalender Bulanan (Kiri) & Agenda Timeline (Kanan) */}
      <Grid container spacing={5} alignItems='flex-start'>
        {/* Panel Kiri: Kalender */}
        <Grid size={{ xs: 12, lg: 4 }}>
          <Card sx={{ borderRadius: 2.5 }}>
            <CardHeader
              title={
                <Typography variant='h6' sx={{ textTransform: 'capitalize' }}>
                  {monthTitle}
                </Typography>
              }
              action={
                <div className='flex items-center gap-1'>
                  <IconButton size='small' onClick={handlePrevMonth} aria-label='Bulan sebelumnya'>
                    <i className='tabler-chevron-left text-lg' />
                  </IconButton>
                  <IconButton size='small' onClick={handleNextMonth} aria-label='Bulan berikutnya'>
                    <i className='tabler-chevron-right text-lg' />
                  </IconButton>
                </div>
              }
            />
            <CardContent className='pt-0'>
              {/* Header Nama Hari */}
              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(7, 1fr)',
                  textAlign: 'center',
                  mb: 1.5
                }}
              >
                {DAYS_HEADER.map(dayName => (
                  <Typography
                    key={dayName}
                    variant='caption'
                    fontWeight={700}
                    color='text.secondary'
                  >
                    {dayName}
                  </Typography>
                ))}
              </Box>

              {/* Grid Tanggal */}
              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(7, 1fr)',
                  gap: 0.75
                }}
              >
                {calendarDays.map((cell, idx) => {
                  if (!cell.date || !cell.dateKey) {
                    return <Box key={`empty-${idx}`} sx={{ height: 42 }} />
                  }

                  const daySessions = sessionsByDateMap.get(cell.dateKey) ?? []
                  const hasSessions = daySessions.length > 0
                  const isToday = cell.dateKey === todayKey
                  const isSelected = cell.dateKey === selectedDateKey

                  return (
                    <Tooltip
                      key={cell.dateKey}
                      title={
                        hasSessions
                          ? `${daySessions.length} sesi mengajar`
                          : 'Tidak ada jadwal'
                      }
                    >
                      <Box
                        onClick={() =>
                          setSelectedDateKey(prev =>
                            prev === cell.dateKey ? null : cell.dateKey
                          )
                        }
                        sx={{
                          height: 42,
                          borderRadius: 1.5,
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'pointer',
                          position: 'relative',
                          border: '1px solid',
                          borderColor: isSelected
                            ? 'primary.main'
                            : isToday
                              ? 'primary.light'
                              : 'transparent',
                          bgcolor: isSelected
                            ? 'primary.main'
                            : hasSessions
                              ? 'primary.lightOpacity'
                              : 'transparent',
                          color: isSelected ? 'primary.contrastText' : 'text.primary',
                          transition: 'all 0.15s ease',
                          '&:hover': {
                            bgcolor: isSelected ? 'primary.dark' : 'action.hover'
                          }
                        }}
                      >
                        <Typography
                          variant='body2'
                          fontWeight={isToday || hasSessions ? 700 : 400}
                          sx={{ color: 'inherit', lineHeight: 1 }}
                        >
                          {cell.date.getDate()}
                        </Typography>

                        {hasSessions && (
                          <Box
                            sx={{
                              mt: 0.5,
                              width: 5,
                              height: 5,
                              borderRadius: '50%',
                              bgcolor: isSelected ? 'common.white' : 'primary.main'
                            }}
                          />
                        )}
                      </Box>
                    </Tooltip>
                  )
                })}
              </Box>

              <Divider className='my-4' />

              <div className='flex items-center justify-between text-xs'>
                <div className='flex items-center gap-2'>
                  <Box
                    sx={{
                      width: 10,
                      height: 10,
                      borderRadius: '50%',
                      bgcolor: 'primary.main'
                    }}
                  />
                  <Typography variant='caption' color='text.secondary'>
                    Ada jadwal mengajar
                  </Typography>
                </div>

                {selectedDateKey && (
                  <Button
                    size='small'
                    variant='text'
                    sx={{ p: 0, minWidth: 'auto', fontSize: '0.75rem' }}
                    onClick={() => setSelectedDateKey(null)}
                  >
                    Tampilkan semua
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </Grid>

        {/* Panel Kanan: Daftar Agenda / Timeline */}
        <Grid size={{ xs: 12, lg: 8 }}>
          <Card sx={{ borderRadius: 2.5 }}>
            <CardHeader
              title={
                selectedDateKey
                  ? `Agenda Tanggal: ${formatFullDate(selectedDateKey)}`
                  : 'Rundown Jadwal Mengajar'
              }
              subheader={
                selectedDateKey
                  ? `${visibleSchedules.length} sesi pada tanggal terpilih`
                  : `Menampilkan ${visibleSchedules.length} sesi lintas kelas`
              }
            />
            <CardContent className='flex flex-col gap-6 pt-0'>
              {groupedAgenda.length === 0 ? (
                <Box className='flex flex-col items-center gap-2 py-10 text-center'>
                  <Avatar
                    variant='rounded'
                    sx={{
                      width: 48,
                      height: 48,
                      bgcolor: 'primary.lightOpacity',
                      color: 'primary.main'
                    }}
                  >
                    <i className='tabler-calendar-off text-2xl' />
                  </Avatar>
                  <Typography variant='subtitle1' fontWeight={600}>
                    Tidak Ada Jadwal Mengajar
                  </Typography>
                  <Typography variant='body2' color='text.secondary'>
                    {selectedDateKey
                      ? 'Tidak ada sesi mengajar pada tanggal yang dipilih.'
                      : 'Belum ada jadwal sesi mengajar yang tercatat.'}
                  </Typography>
                </Box>
              ) : (
                groupedAgenda.map(group => {
                  const isTodayGroup = group.dateKey === todayKey

                  return (
                    <div key={group.dateKey} className='flex flex-col gap-3'>
                      {/* Tanggal Header */}
                      <div className='flex items-center gap-2'>
                        <Typography variant='subtitle2' fontWeight={700} color='text.primary'>
                          {formatFullDate(group.dateKey)}
                        </Typography>
                        {isTodayGroup && (
                          <Chip size='small' color='primary' variant='tonal' label='Hari Ini' />
                        )}
                      </div>

                      {/* Daftar Sesi pada Tanggal Tersebut */}
                      <div className='flex flex-col gap-2.5'>
                        {group.items.map(session => {
                          const statusCfg = sessionStatusMap[session.status] ?? {
                            label: session.status,
                            color: 'default' as ThemeColor
                          }
                          const isHead = session.instructorRole === 'HEAD' || session.isLead
                          const timeDisplay =
                            session.timeRangeLabel || formatClock(session.sessionDate)
                          const methodText =
                            methodLabelMap[session.trainingMethod] ?? session.trainingMethod

                          return (
                            <Box
                              key={session.id}
                              sx={{
                                display: 'flex',
                                flexDirection: { xs: 'column', sm: 'row' },
                                alignItems: { xs: 'stretch', sm: 'center' },
                                justifyContent: 'space-between',
                                gap: 3,
                                p: 3,
                                borderRadius: 2,
                                border: '1px solid',
                                borderColor: isTodayGroup ? 'primary.light' : 'divider',
                                bgcolor: 'background.paper',
                                transition: 'background-color 0.15s ease',
                                '&:hover': {
                                  bgcolor: 'action.hover'
                                }
                              }}
                            >
                              {/* Kolom Jam */}
                              <Box
                                sx={{
                                  minWidth: { sm: 125 },
                                  pr: { sm: 2 },
                                  borderRight: { sm: '1px solid' },
                                  borderColor: { sm: 'divider' }
                                }}
                              >
                                <Typography variant='subtitle2' fontWeight={700} color='primary.main'>
                                  {timeDisplay}
                                </Typography>
                                <Typography variant='caption' color='text.secondary'>
                                  Sesi #{session.sessionNumber} • {methodText}
                                </Typography>
                              </Box>

                              {/* Kolom Detail Sesi & Kelas */}
                              <Box className='flex-1 min-w-0'>
                                <div className='flex flex-wrap items-center gap-1.5 mb-1'>
                                  <Chip
                                    size='small'
                                    variant='tonal'
                                    color={statusCfg.color}
                                    label={statusCfg.label}
                                  />
                                  <Chip
                                    size='small'
                                    variant='outlined'
                                    color={isHead ? 'primary' : 'info'}
                                    label={isHead ? 'Pelatih Utama' : 'Pelatih Pembantu'}
                                  />
                                  <Typography variant='caption' color='text.secondary'>
                                    {session.trainingCode}
                                  </Typography>
                                </div>

                                <Typography variant='subtitle1' fontWeight={700}>
                                  {session.title}
                                </Typography>

                                <Typography variant='body2' color='text.secondary'>
                                  {session.trainingTitle}
                                  {session.batchLabel ? ` (${session.batchLabel})` : ''}
                                </Typography>

                                <div className='flex flex-wrap items-center gap-x-4 gap-y-1 mt-1.5'>
                                  <Typography variant='caption' color='text.secondary'>
                                    <i className='tabler-map-pin text-sm align-text-bottom mr-1' />
                                    {session.location || 'Lokasi belum diatur'}
                                  </Typography>
                                  <Typography variant='caption' color='text.secondary'>
                                    <i className='tabler-users text-sm align-text-bottom mr-1' />
                                    Kehadiran: {session.attendanceCount}/{session.participantCount}
                                  </Typography>
                                  {session.materials.length > 0 && (
                                    <Typography variant='caption' color='text.secondary'>
                                      <i className='tabler-notes text-sm align-text-bottom mr-1' />
                                      {session.materials.length} topik materi
                                    </Typography>
                                  )}
                                </div>
                              </Box>

                              {/* Kolom Aksi */}
                              <Box className='shrink-0'>
                                <Button
                                  component={Link}
                                  href={`/trainer/trainings/${session.trainingId}/sessions`}
                                  size='small'
                                  variant='tonal'
                                  endIcon={<i className='tabler-arrow-right' />}
                                >
                                  Kelola Sesi
                                </Button>
                              </Box>
                            </Box>
                          )
                        })}
                      </div>
                    </div>
                  )
                })
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </div>
  )
}

export default TrainerScheduleAgenda
