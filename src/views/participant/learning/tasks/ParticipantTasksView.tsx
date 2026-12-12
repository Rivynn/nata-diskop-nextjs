'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'

import Link from 'next/link'

import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardActionArea from '@mui/material/CardActionArea'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import Grid from '@mui/material/Grid2'
import LinearProgress from '@mui/material/LinearProgress'
import Skeleton from '@mui/material/Skeleton'
import Tab from '@mui/material/Tab'
import Tabs from '@mui/material/Tabs'
import Typography from '@mui/material/Typography'

import CustomAvatar from '@core/components/mui/Avatar'
import type { AssignmentCategory, AssignmentSubmissionStatus } from '@/generated/prisma/client'
import type { ParticipantTasksPageDTO } from '@/services/training-assignments.service'

type Props = {
  trainingId: string
}

type CategoryStyle = {
  label: string
  shortBadge: string
  color: 'primary' | 'info' | 'warning' | 'error'
  icon: string
  stripeColor: string
  cardBorder: string
  cardBg: string
}

const categoryStyles: Record<AssignmentCategory, CategoryStyle> = {
  FINAL_PROJECT: {
    label: 'Projek Akhir',
    shortBadge: 'PROJEK AKHIR · UTAMA',
    color: 'error',
    icon: 'tabler-rocket',
    stripeColor: 'var(--mui-palette-error-main)',
    cardBorder: 'var(--mui-palette-error-main)',
    cardBg: 'linear-gradient(135deg, rgba(234, 84, 85, 0.06) 0%, rgba(115, 103, 240, 0.03) 100%)'
  },
  PRACTICE: {
    label: 'Praktik',
    shortBadge: 'PRAKTIK KERJA',
    color: 'warning',
    icon: 'tabler-tools',
    stripeColor: 'var(--mui-palette-warning-main)',
    cardBorder: 'var(--mui-palette-warning-lightOpacity)',
    cardBg: 'linear-gradient(135deg, rgba(255, 159, 67, 0.04) 0%, transparent 100%)'
  },
  QUIZ: {
    label: 'Kuis / Latihan',
    shortBadge: 'KUIS',
    color: 'info',
    icon: 'tabler-help-hexagon',
    stripeColor: 'var(--mui-palette-info-main)',
    cardBorder: 'var(--mui-palette-divider)',
    cardBg: 'transparent'
  },
  SMALL_TASK: {
    label: 'Tugas Biasa',
    shortBadge: 'TUGAS',
    color: 'primary',
    icon: 'tabler-notes',
    stripeColor: 'var(--mui-palette-primary-main)',
    cardBorder: 'var(--mui-palette-divider)',
    cardBg: 'transparent'
  }
}

const statusMeta: Record<
  AssignmentSubmissionStatus,
  { label: string; color: 'secondary' | 'info' | 'warning' | 'success'; icon: string }
> = {
  PENDING: { label: 'Ditugaskan', color: 'secondary', icon: 'tabler-clock' },
  SUBMITTED: { label: 'Diserahkan · Menunggu Nilai', color: 'info', icon: 'tabler-send-2' },
  REVISION_REQUESTED: {
    label: 'Dikembalikan Pelatih',
    color: 'warning',
    icon: 'tabler-arrow-back-up'
  },
  GRADED: { label: 'Sudah Dinilai', color: 'success', icon: 'tabler-circle-check' }
}

const formatShortDate = (iso?: string | null) => {
  if (!iso) return 'Tanpa tenggat'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '-'
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  }).format(d)
}

type FilterTab = 'ALL' | 'FINAL_PROJECT' | 'PRACTICE' | 'REGULAR' | 'ACTION_NEEDED'

const ParticipantTasksView = ({ trainingId }: Props) => {
  const [data, setData] = useState<ParticipantTasksPageDTO | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filterTab, setFilterTab] = useState<FilterTab>('ALL')

  const loadTasks = useCallback(async () => {
    if (!trainingId) return
    try {
      setLoading(true)
      setError(null)
      const res = await fetch(
        `/api/participant/trainings/${encodeURIComponent(trainingId)}/learning/tasks`,
        { cache: 'no-store' }
      )
      const json = await res.json().catch(() => null)
      if (!res.ok || !json?.success || !json?.data) {
        throw new Error(json?.message || 'Gagal memuat daftar tugas.')
      }
      setData(json.data as ParticipantTasksPageDTO)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat tugas.')
    } finally {
      setLoading(false)
    }
  }, [trainingId])

  useEffect(() => {
    void loadTasks()
  }, [loadTasks])

  const filteredAssignments = useMemo(() => {
    if (!data) return []
    const items = [...data.assignments].sort((a, b) => {
      // Projek Akhir menonjol di urutan paling atas atau terstruktur rapi sesuai prioritas
      const rank = (cat: AssignmentCategory) =>
        cat === 'FINAL_PROJECT' ? 0 : cat === 'PRACTICE' ? 1 : cat === 'QUIZ' ? 2 : 3
      const diff = rank(a.category) - rank(b.category)
      return diff
    })

    return items.filter(task => {
      const status = task.submission?.status ?? 'PENDING'
      if (filterTab === 'FINAL_PROJECT') return task.category === 'FINAL_PROJECT'
      if (filterTab === 'PRACTICE') return task.category === 'PRACTICE'
      if (filterTab === 'REGULAR') return task.category === 'SMALL_TASK' || task.category === 'QUIZ'
      if (filterTab === 'ACTION_NEEDED') {
        return status === 'PENDING' || status === 'REVISION_REQUESTED'
      }
      return true
    })
  }, [data, filterTab])

  if (loading && !data) {
    return (
      <Grid container spacing={6}>
        <Grid size={{ xs: 12 }}>
          <Skeleton variant='rounded' height={140} />
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <Skeleton variant='rounded' height={110} />
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <Skeleton variant='rounded' height={110} />
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <Skeleton variant='rounded' height={110} />
        </Grid>
        <Grid size={{ xs: 12 }}>
          <Skeleton variant='rounded' height={300} />
        </Grid>
      </Grid>
    )
  }

  if (error || !data) {
    return (
      <Alert
        severity='error'
        action={
          <Button color='inherit' size='small' onClick={() => void loadTasks()}>
            Muat Ulang
          </Button>
        }
      >
        {error || 'Gagal memuat tugas pelatihan.'}
      </Alert>
    )
  }

  const learningBase = `/participant/trainings/${data.training.id}/learning`
  const submittedCount = data.assignments.filter(a => Boolean(a.submission)).length
  const returnedCount = data.assignments.filter(
    a => a.submission?.status === 'REVISION_REQUESTED'
  ).length
  const progressPct =
    data.assignments.length > 0
      ? Math.round((submittedCount / data.assignments.length) * 100)
      : 0

  return (
    <Grid container spacing={6}>
      {/* Banner Header */}
      <Grid size={{ xs: 12 }}>
        <Card className='overflow-hidden border shadow-none'>
          <Box
            className='p-6'
            sx={{
              background:
                'linear-gradient(125deg, var(--mui-palette-primary-lightOpacity) 0%, var(--mui-palette-info-lightOpacity) 50%, var(--mui-palette-background-paper) 100%)'
            }}
          >
            <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-4'>
              <div className='min-w-0'>
                <div className='mb-2 flex flex-wrap items-center gap-2'>
                  <Chip size='small' color='primary' label={data.training.code} />
                  {data.training.batchLabel && (
                    <Chip size='small' variant='tonal' color='secondary' label={data.training.batchLabel} />
                  )}
                  {returnedCount > 0 && (
                    <Chip
                      size='small'
                      color='warning'
                      icon={<i className='tabler-arrow-back-up text-sm' />}
                      label={`${returnedCount} Tugas Dikembalikan`}
                    />
                  )}
                </div>
                <Typography variant='h4' className='font-bold'>
                  Tugas Kelas &amp; Projek Akhir
                </Typography>
                <Typography variant='body2' color='text.secondary' className='mt-1'>
                  {data.training.title} • Pilih tugas untuk melihat instruksi lengkap, diskusi kelas, dan mengumpulkan berkas.
                </Typography>
              </div>

              <div className='flex flex-wrap items-center gap-2.5 shrink-0'>
                <Button
                  component={Link}
                  href={learningBase}
                  variant='tonal'
                  color='secondary'
                  startIcon={<i className='tabler-arrow-left' />}
                >
                  Ruang Belajar
                </Button>
                <Button
                  component={Link}
                  href={`${learningBase}/assessments`}
                  variant='contained'
                  color='primary'
                  startIcon={<i className='tabler-chart-bar' />}
                >
                  Rekap Nilai
                </Button>
              </div>
            </div>
          </Box>
        </Card>
      </Grid>

      {/* Ringkasan 3 Kartu Vuexy */}
      <Grid size={{ xs: 12, sm: 6, md: 4 }}>
        <Card variant='outlined' className='h-full rounded-2xl'>
          <CardContent className='flex items-start justify-between gap-3 p-5'>
            <div className='flex-1 min-w-0'>
              <Typography variant='caption' color='text.secondary' className='font-medium'>
                Progres Pengumpulan
              </Typography>
              <Typography variant='h4' className='font-bold mt-1'>
                {submittedCount} / {data.assignments.length}
              </Typography>
              <LinearProgress
                variant='determinate'
                value={progressPct}
                color='primary'
                className='mt-3 h-2 rounded-full'
              />
            </div>
            <CustomAvatar variant='rounded' skin='light' color='primary' size={44}>
              <i className='tabler-checklist text-xl' />
            </CustomAvatar>
          </CardContent>
        </Card>
      </Grid>

      <Grid size={{ xs: 12, sm: 6, md: 4 }}>
        <Card variant='outlined' className='h-full rounded-2xl'>
          <CardContent className='flex items-start justify-between gap-3 p-5'>
            <div className='min-w-0'>
              <div className='flex items-center gap-2'>
                <Typography variant='caption' color='text.secondary' className='font-medium'>
                  Nilai Tugas Terbobot
                </Typography>
                <Chip size='small' variant='tonal' color='primary' label='Otomatis' />
              </div>
              <Typography variant='h4' color='primary.main' className='font-bold mt-1'>
                {data.scoreSummary.autoTaskScore ?? '—'}
              </Typography>
              <Typography variant='caption' color='text.secondary' className='mt-1 block'>
                Akumulasi {data.weightSummary.publishedCount} tugas aktif ({data.weightSummary.totalPublishedWeight}%)
              </Typography>
            </div>
            <CustomAvatar variant='rounded' skin='light' color='info' size={44}>
              <i className='tabler-calculator text-xl' />
            </CustomAvatar>
          </CardContent>
        </Card>
      </Grid>

      <Grid size={{ xs: 12, md: 4 }}>
        <Card variant='outlined' className='h-full rounded-2xl'>
          <CardContent className='flex items-start justify-between gap-3 p-5'>
            <div className='min-w-0'>
              <div className='flex items-center gap-2'>
                <Typography variant='caption' color='text.secondary' className='font-medium'>
                  Nilai Akhir Pelatihan
                </Typography>
                <Chip
                  size='small'
                  variant='tonal'
                  color={data.scoreSummary.finalScoreSource === 'MANUAL' ? 'warning' : 'success'}
                  label={
                    data.scoreSummary.finalScoreSource === 'MANUAL'
                      ? 'Manual Pelatih'
                      : 'Sistem'
                  }
                />
              </div>
              <Typography variant='h4' className='font-bold mt-1'>
                {data.scoreSummary.finalScore ?? '—'}{' '}
                {data.scoreSummary.gradeLabel ? (
                  <Typography component='span' variant='h6' color='text.secondary'>
                    ({data.scoreSummary.gradeLabel})
                  </Typography>
                ) : null}
              </Typography>
              <Typography variant='caption' color='text.secondary' className='mt-1 block truncate'>
                {data.scoreSummary.finalScoreSource === 'MANUAL' && data.scoreSummary.manualOverrideReason
                  ? data.scoreSummary.manualOverrideReason
                  : `Batas lulus (KKM): ${data.training.passingScore}`}
              </Typography>
            </div>
            <CustomAvatar
              variant='rounded'
              skin='light'
              color={data.scoreSummary.finalScoreSource === 'MANUAL' ? 'warning' : 'success'}
              size={44}
            >
              <i className='tabler-award text-xl' />
            </CustomAvatar>
          </CardContent>
        </Card>
      </Grid>

      {/* Filter Bar & Google Classroom Style Task Stream */}
      <Grid size={{ xs: 12 }}>
        <Card variant='outlined' className='rounded-2xl'>
          <Box className='border-b border-divider px-4 pt-2 flex flex-wrap items-center justify-between gap-2'>
            <Tabs
              value={filterTab}
              onChange={(_, val: FilterTab) => setFilterTab(val)}
              variant='scrollable'
              scrollButtons='auto'
            >
              <Tab value='ALL' label={`Semua (${data.assignments.length})`} />
              <Tab
                value='FINAL_PROJECT'
                label={`Projek Akhir (${data.assignments.filter(a => a.category === 'FINAL_PROJECT').length})`}
              />
              <Tab
                value='PRACTICE'
                label={`Praktik (${data.assignments.filter(a => a.category === 'PRACTICE').length})`}
              />
              <Tab
                value='REGULAR'
                label={`Tugas & Kuis (${data.assignments.filter(a => a.category === 'SMALL_TASK' || a.category === 'QUIZ').length})`}
              />
              <Tab
                value='ACTION_NEEDED'
                label={`Perlu Dikerjakan (${data.assignments.filter(a => !a.submission || a.submission.status === 'REVISION_REQUESTED').length})`}
              />
            </Tabs>
          </Box>

          <CardContent className='p-5'>
            {filteredAssignments.length === 0 ? (
              <Box className='flex flex-col items-center gap-3 py-12 text-center'>
                <CustomAvatar variant='rounded' skin='light' color='secondary' size={56}>
                  <i className='tabler-checklist text-3xl' />
                </CustomAvatar>
                <Typography variant='h6' className='font-semibold'>
                  Tidak Ada Tugas di Kategori Ini
                </Typography>
                <Typography variant='body2' color='text.secondary'>
                  Semua tugas pada filter ini sudah selesai atau belum diterbitkan oleh pelatih.
                </Typography>
              </Box>
            ) : (
              <div className='flex flex-col gap-3.5'>
                {filteredAssignments.map(task => {
                  const style = categoryStyles[task.category]
                  const status = task.submission?.status ?? 'PENDING'
                  const st = statusMeta[status]
                  const totalComments = task.classCommentCount + task.privateCommentCount
                  const detailHref = `${learningBase}/tasks/${task.id}`

                  return (
                    <Card
                      key={task.id}
                      variant='outlined'
                      className='overflow-hidden rounded-xl transition-all hover:shadow-md'
                      sx={{
                        borderColor: style.cardBorder,
                        background: style.cardBg,
                        borderLeftWidth: '5px',
                        borderLeftColor: style.stripeColor
                      }}
                    >
                      <CardActionArea component={Link} href={detailHref} className='p-4 sm:p-5'>
                        <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-4'>
                          {/* Left: Category Avatar & Clean Title/Meta */}
                          <div className='flex items-start gap-3.5 min-w-0 flex-1'>
                            <CustomAvatar
                              variant='rounded'
                              skin={task.category === 'FINAL_PROJECT' ? 'filled' : 'light'}
                              color={style.color}
                              size={46}
                              className='shrink-0 mt-0.5'
                            >
                              <i className={`${style.icon} text-xl`} />
                            </CustomAvatar>

                            <div className='min-w-0 flex-1'>
                              <div className='flex flex-wrap items-center gap-2 mb-1.5'>
                                <Chip
                                  size='small'
                                  variant={task.category === 'FINAL_PROJECT' ? 'filled' : 'tonal'}
                                  color={style.color}
                                  label={style.shortBadge}
                                  sx={{ fontWeight: 700, letterSpacing: '0.3px' }}
                                />
                                <Chip
                                  size='small'
                                  variant='outlined'
                                  color={task.category === 'FINAL_PROJECT' ? 'error' : 'primary'}
                                  label={`Bobot ${task.weightPercent}%`}
                                  sx={{ fontWeight: 600 }}
                                />
                                {task.attachmentUrl && (
                                  <Chip
                                    size='small'
                                    variant='tonal'
                                    color='secondary'
                                    icon={<i className='tabler-paperclip text-xs' />}
                                    label='Lampiran'
                                  />
                                )}
                                {totalComments > 0 && (
                                  <Chip
                                    size='small'
                                    variant='tonal'
                                    color='info'
                                    icon={<i className='tabler-message-circle text-xs' />}
                                    label={`${totalComments} Komentar`}
                                  />
                                )}
                              </div>

                              <Typography
                                variant={task.category === 'FINAL_PROJECT' ? 'h6' : 'subtitle1'}
                                className='font-bold text-textPrimary leading-snug'
                              >
                                {task.title}
                              </Typography>

                              <Typography variant='caption' color='text.secondary' className='mt-1 block'>
                                {task.sessionTitle ? `${task.sessionTitle} • ` : ''}
                                Tenggat: {formatShortDate(task.dueDate)} • Skor Maks: {task.maxScore}
                              </Typography>
                            </div>
                          </div>

                          {/* Right: Status / Nilai & Clear CTA */}
                          <div className='flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0 border-t sm:border-t-0 border-divider pt-3 sm:pt-0'>
                            <div className='flex items-center gap-2'>
                              {task.submission?.score !== null &&
                              task.submission?.score !== undefined ? (
                                <Chip
                                  size='small'
                                  color='success'
                                  icon={<i className='tabler-check text-xs' />}
                                  label={`Nilai: ${task.submission.score}/${task.maxScore}`}
                                  sx={{ fontWeight: 700 }}
                                />
                              ) : (
                                <Chip
                                  size='small'
                                  variant='tonal'
                                  color={st.color}
                                  icon={<i className={`${st.icon} text-xs`} />}
                                  label={st.label}
                                />
                              )}
                            </div>

                            <Typography
                              variant='caption'
                              color={task.category === 'FINAL_PROJECT' ? 'error.main' : 'primary.main'}
                              className='font-semibold flex items-center gap-1'
                            >
                              Buka Detail &amp; Tugas
                              <i className='tabler-chevron-right text-base' />
                            </Typography>
                          </div>
                        </div>
                      </CardActionArea>
                    </Card>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </Grid>
    </Grid>
  )
}

export default ParticipantTasksView
