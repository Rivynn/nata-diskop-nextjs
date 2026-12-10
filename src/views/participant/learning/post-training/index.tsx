'use client'

import { useEffect, useState } from 'react'

import Link from 'next/link'

import Alert from '@mui/material/Alert'
import Avatar from '@mui/material/Avatar'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import Divider from '@mui/material/Divider'
import FormControlLabel from '@mui/material/FormControlLabel'
import Grid from '@mui/material/Grid2'
import MenuItem from '@mui/material/MenuItem'
import Skeleton from '@mui/material/Skeleton'
import Switch from '@mui/material/Switch'
import Typography from '@mui/material/Typography'

import CustomTextField from '@core/components/mui/TextField'
import { useParticipantPostTraining } from '@/hooks/participant/useParticipantPostTraining'
import type {
  ParticipantPostTrainingPageDTO,
  PostTrainingEmploymentStatusValue
} from '@/services/participant/participantPostTraining.service'

type Props = {
  trainingId: string
  initialData?: ParticipantPostTrainingPageDTO | null
}

const EMPLOYMENT_OPTIONS: { value: PostTrainingEmploymentStatusValue; label: string }[] = [
  { value: 'EMPLOYED', label: 'Bekerja (Karyawan / Pegawai)' },
  { value: 'SELF_EMPLOYED', label: 'Berwirausaha / Usaha Mandiri' },
  { value: 'UNEMPLOYED', label: 'Belum Bekerja / Mencari Kerja' },
  { value: 'STUDYING', label: 'Melanjutkan Pendidikan / Pelatihan' }
]

const SESSION_STATUS_LABEL: Record<string, string> = {
  OPEN: 'Dibuka',
  CLOSED: 'Ditutup',
  DRAFT: 'Draft'
}

const formatDate = (value?: string | null) => {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '-'

  return date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  })
}

const toDateInputValue = (value?: string | null) => {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''

  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

const ParticipantLearningPostTrainingView = ({ trainingId, initialData = null }: Props) => {
  const { data, loading, submitting, error, feedback, submitResponse, refetch } =
    useParticipantPostTraining(trainingId, initialData)

  const [employmentStatus, setEmploymentStatus] =
    useState<PostTrainingEmploymentStatusValue>('EMPLOYED')
  const [companyName, setCompanyName] = useState<string>('')
  const [jobTitle, setJobTitle] = useState<string>('')
  const [workSector, setWorkSector] = useState<string>('')
  const [workLocation, setWorkLocation] = useState<string>('')
  const [startedWorkingAt, setStartedWorkingAt] = useState<string>('')
  const [hasObstacle, setHasObstacle] = useState<boolean>(false)
  const [obstacleCategory, setObstacleCategory] = useState<string>('')
  const [obstacleDescription, setObstacleDescription] = useState<string>('')
  const [supportNeeded, setSupportNeeded] = useState<string>('')
  const [additionalNotes, setAdditionalNotes] = useState<string>('')

  const activeSession = data?.activeSession ?? null
  const existingResp = activeSession?.response ?? null

  useEffect(() => {
    if (!activeSession) return

    if (existingResp) {
      setEmploymentStatus(existingResp.employmentStatus)
      setCompanyName(existingResp.companyName ?? '')
      setJobTitle(existingResp.jobTitle ?? '')
      setWorkSector(existingResp.workSector ?? '')
      setWorkLocation(existingResp.workLocation ?? '')
      setStartedWorkingAt(toDateInputValue(existingResp.startedWorkingAt))
      setHasObstacle(existingResp.hasObstacle)
      setObstacleCategory(existingResp.obstacleCategory ?? '')
      setObstacleDescription(existingResp.obstacleDescription ?? '')
      setSupportNeeded(existingResp.supportNeeded ?? '')
      setAdditionalNotes(existingResp.additionalNotes ?? '')
    } else {
      setEmploymentStatus('EMPLOYED')
      setCompanyName('')
      setJobTitle('')
      setWorkSector('')
      setWorkLocation('')
      setStartedWorkingAt('')
      setHasObstacle(false)
      setObstacleCategory('')
      setObstacleDescription('')
      setSupportNeeded('')
      setAdditionalNotes('')
    }
  }, [activeSession, existingResp])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!activeSession || submitting) return

    await submitResponse({
      sessionId: activeSession.id,
      employmentStatus,
      companyName,
      jobTitle,
      workSector,
      workLocation,
      startedWorkingAt: startedWorkingAt || null,
      hasObstacle,
      obstacleCategory,
      obstacleDescription,
      supportNeeded,
      additionalNotes
    })
  }

  if (loading && !data) {
    return (
      <Grid container spacing={6}>
        <Grid size={{ xs: 12 }}>
          <Skeleton variant='rounded' height={150} />
        </Grid>
        <Grid size={{ xs: 12, lg: 8 }}>
          <Skeleton variant='rounded' height={440} />
        </Grid>
        <Grid size={{ xs: 12, lg: 4 }}>
          <Skeleton variant='rounded' height={440} />
        </Grid>
      </Grid>
    )
  }

  if (error || !data) {
    return (
      <Card className='border'>
        <CardContent className='flex flex-col items-center gap-4 py-14 text-center'>
          <Avatar
            variant='rounded'
            className='bs-16 is-16'
            sx={{
              bgcolor: 'var(--mui-palette-error-lightOpacity)',
              color: 'var(--mui-palette-error-main)'
            }}
          >
            <i className='tabler-clipboard-off text-3xl' />
          </Avatar>
          <div className='flex flex-col gap-1'>
            <Typography variant='h5' fontWeight={700}>
              Pascapelatihan Belum Dapat Dimuat
            </Typography>
            <Typography variant='body2' color='text.secondary' className='max-w-[460px]'>
              {error || 'Terjadi kendala saat memuat data pascapelatihan.'}
            </Typography>
          </div>
          <div className='flex flex-wrap items-center justify-center gap-2.5'>
            <Button
              component={Link}
              href={`/participant/trainings/${trainingId}/learning`}
              variant='tonal'
              color='secondary'
              startIcon={<i className='tabler-arrow-left' />}
            >
              Kembali ke Ruang Belajar
            </Button>
            <Button
              variant='contained'
              startIcon={<i className='tabler-refresh' />}
              disabled={loading}
              onClick={() => void refetch()}
            >
              Muat Ulang
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  const learningBasePath = `/participant/trainings/${data.training.id}/learning`
  const isOpen = Boolean(activeSession && activeSession.status === 'OPEN')

  return (
    <Grid container spacing={6}>
      {/* Hero Banner */}
      <Grid size={{ xs: 12 }}>
        <Card className='overflow-hidden border'>
          <Box
            className='p-6'
            sx={{
              background:
                'linear-gradient(125deg, var(--mui-palette-info-lightOpacity) 0%, var(--mui-palette-primary-lightOpacity) 55%, var(--mui-palette-background-paper) 100%)'
            }}
          >
            <div className='flex flex-wrap items-start justify-between gap-4'>
              <div className='flex max-w-[680px] flex-col gap-2'>
                <div className='flex flex-wrap items-center gap-2'>
                  <Chip size='small' color='primary' label={data.training.code} />
                  {data.training.batchLabel && (
                    <Chip
                      size='small'
                      variant='tonal'
                      color='secondary'
                      label={data.training.batchLabel}
                    />
                  )}
                  <Chip
                    size='small'
                    color={isOpen ? 'success' : 'warning'}
                    variant={isOpen ? 'filled' : 'tonal'}
                    icon={<i className={isOpen ? 'tabler-lock-open' : 'tabler-lock'} />}
                    label={isOpen ? 'Sesi Pascapelatihan Dibuka' : 'Belum Dibuka Pegawai/Admin'}
                  />
                </div>

                <Typography variant='h4' fontWeight={700}>
                  Pelacakan Pascapelatihan (Tracer Study)
                </Typography>

                <Typography variant='body2' color='text.secondary'>
                  {data.training.title} • Pendataan kondisi kerja/usaha dan kendala alumni yang
                  dibuka oleh pegawai/admin setelah pelatihan berjalan.
                </Typography>
              </div>

              <div className='flex flex-wrap items-center gap-2'>
                <Button
                  component={Link}
                  href={learningBasePath}
                  variant='tonal'
                  color='secondary'
                  size='small'
                  startIcon={<i className='tabler-arrow-left' />}
                >
                  Ruang Belajar
                </Button>
                <Button
                  size='small'
                  variant='tonal'
                  color='primary'
                  startIcon={<i className='tabler-refresh' />}
                  disabled={loading}
                  onClick={() => void refetch()}
                >
                  Segarkan
                </Button>
              </div>
            </div>
          </Box>
        </Card>
      </Grid>

      {/* Kolom Kiri: Form atau Pemberitahuan Belum Dibuka */}
      <Grid size={{ xs: 12, lg: 8 }}>
        {!isOpen ? (
          <Card className='border'>
            <CardContent className='flex flex-col items-center gap-4 py-12 text-center'>
              <Avatar
                variant='rounded'
                className='bs-16 is-16'
                sx={{
                  bgcolor: 'var(--mui-palette-warning-lightOpacity)',
                  color: 'var(--mui-palette-warning-main)'
                }}
              >
                <i className='tabler-lock text-3xl' />
              </Avatar>
              <div className='flex max-w-[500px] flex-col gap-1.5'>
                <Typography variant='h5' fontWeight={700}>
                  Sesi Pascapelatihan Belum Dibuka
                </Typography>
                <Typography variant='body2' color='text.secondary'>
                  Formulir pascapelatihan baru dapat diisi apabila pegawai atau admin telah{' '}
                  <strong>membuka sesi pelacakan</strong> untuk pelatihan ini (biasanya beberapa
                  bulan setelah pelatihan selesai).
                </Typography>
              </div>
              <Button
                variant='contained'
                startIcon={<i className='tabler-refresh' />}
                disabled={loading}
                onClick={() => void refetch()}
              >
                Cek Status Sesi
              </Button>
            </CardContent>
          </Card>
        ) : (
          <Card className='border'>
            <CardContent className='p-6'>
              <Box component='form' onSubmit={handleSubmit} className='flex flex-col gap-5'>
                <div className='flex flex-wrap items-start justify-between gap-3'>
                  <div>
                    <Typography variant='caption' fontWeight={700} color='success.main'>
                      SESI AKTIF • {activeSession?.code}
                    </Typography>
                    <Typography variant='h5' fontWeight={700}>
                      {activeSession?.title}
                    </Typography>
                    {activeSession?.description && (
                      <Typography variant='body2' color='text.secondary' className='mt-0.5'>
                        {activeSession.description}
                      </Typography>
                    )}
                  </div>

                  {existingResp && (
                    <Chip
                      size='small'
                      color='success'
                      variant='tonal'
                      icon={<i className='tabler-circle-check' />}
                      label={`Terkirim (${formatDate(existingResp.updatedAt)})`}
                    />
                  )}
                </div>

                {feedback && (
                  <Alert severity={feedback.type} variant='filled'>
                    {feedback.text}
                  </Alert>
                )}

                <Divider />

                <Grid container spacing={4}>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <CustomTextField
                      select
                      fullWidth
                      label='Status Kerja / Usaha Saat Ini'
                      value={employmentStatus}
                      disabled={submitting}
                      onChange={e =>
                        setEmploymentStatus(e.target.value as PostTrainingEmploymentStatusValue)
                      }
                    >
                      {EMPLOYMENT_OPTIONS.map(opt => (
                        <MenuItem key={opt.value} value={opt.value}>
                          {opt.label}
                        </MenuItem>
                      ))}
                    </CustomTextField>
                  </Grid>

                  <Grid size={{ xs: 12, sm: 6 }}>
                    <CustomTextField
                      fullWidth
                      type='date'
                      label='Mulai Bekerja / Berusaha (Opsional)'
                      slotProps={{ inputLabel: { shrink: true } }}
                      value={startedWorkingAt}
                      disabled={submitting}
                      onChange={e => setStartedWorkingAt(e.target.value)}
                    />
                  </Grid>

                  <Grid size={{ xs: 12, sm: 6 }}>
                    <CustomTextField
                      fullWidth
                      label='Nama Perusahaan / Tempat Usaha'
                      placeholder='Contoh: UMKM Maju Jaya / PT ...'
                      value={companyName}
                      disabled={submitting}
                      onChange={e => setCompanyName(e.target.value)}
                    />
                  </Grid>

                  <Grid size={{ xs: 12, sm: 6 }}>
                    <CustomTextField
                      fullWidth
                      label='Posisi / Jenis Usaha'
                      placeholder='Contoh: Pemilik Usaha / Operator / Staff'
                      value={jobTitle}
                      disabled={submitting}
                      onChange={e => setJobTitle(e.target.value)}
                    />
                  </Grid>

                  <Grid size={{ xs: 12, sm: 6 }}>
                    <CustomTextField
                      fullWidth
                      label='Sektor / Bidang Usaha'
                      placeholder='Contoh: Kuliner, Kerajinan, Jasa'
                      value={workSector}
                      disabled={submitting}
                      onChange={e => setWorkSector(e.target.value)}
                    />
                  </Grid>

                  <Grid size={{ xs: 12, sm: 6 }}>
                    <CustomTextField
                      fullWidth
                      label='Lokasi Kerja / Usaha'
                      placeholder='Contoh: Banjarbaru / Martapura'
                      value={workLocation}
                      disabled={submitting}
                      onChange={e => setWorkLocation(e.target.value)}
                    />
                  </Grid>
                </Grid>

                <Divider />

                <div className='flex flex-col gap-4'>
                  <FormControlLabel
                    control={
                      <Switch
                        checked={hasObstacle}
                        disabled={submitting}
                        onChange={e => setHasObstacle(e.target.checked)}
                      />
                    }
                    label='Ada kendala dalam bekerja, merintis usaha, atau menerapkan materi pelatihan?'
                  />

                  {hasObstacle && (
                    <Grid container spacing={4}>
                      <Grid size={{ xs: 12, sm: 6 }}>
                        <CustomTextField
                          fullWidth
                          label='Kategori Kendala'
                          placeholder='Contoh: Modal, Pemasaran, Akses Kerja, Alat'
                          value={obstacleCategory}
                          disabled={submitting}
                          onChange={e => setObstacleCategory(e.target.value)}
                        />
                      </Grid>
                      <Grid size={{ xs: 12 }}>
                        <CustomTextField
                          fullWidth
                          multiline
                          minRows={2}
                          label='Uraian Kendala yang Dihadapi'
                          placeholder='Jelaskan kendala utama yang sedang kamu alami...'
                          value={obstacleDescription}
                          disabled={submitting}
                          onChange={e => setObstacleDescription(e.target.value)}
                        />
                      </Grid>
                    </Grid>
                  )}

                  <CustomTextField
                    fullWidth
                    multiline
                    minRows={2}
                    label='Dukungan / Fasilitasi yang Diharapkan dari Dinas/Penyelenggara'
                    placeholder='Contoh: Pendampingan usaha, info lowongan, perizinan, akses pasar...'
                    value={supportNeeded}
                    disabled={submitting}
                    onChange={e => setSupportNeeded(e.target.value)}
                  />

                  <CustomTextField
                    fullWidth
                    multiline
                    minRows={2}
                    label='Catatan Tambahan (Opsional)'
                    value={additionalNotes}
                    disabled={submitting}
                    onChange={e => setAdditionalNotes(e.target.value)}
                  />
                </div>

                <div className='flex justify-end gap-2 pt-2'>
                  <Button
                    type='submit'
                    variant='contained'
                    color='primary'
                    disabled={submitting}
                    startIcon={
                      <i className={existingResp ? 'tabler-device-floppy' : 'tabler-send'} />
                    }
                  >
                    {submitting
                      ? 'Menyimpan...'
                      : existingResp
                        ? 'Perbarui Data Pascapelatihan'
                        : 'Kirim Data Pascapelatihan'}
                  </Button>
                </div>
              </Box>
            </CardContent>
          </Card>
        )}
      </Grid>

      {/* Kolom Kanan: Riwayat Sesi Pascapelatihan */}
      <Grid size={{ xs: 12, lg: 4 }}>
        <Card className='border'>
          <CardContent className='flex flex-col gap-3.5 p-5'>
            <Typography variant='h6' fontWeight={700}>
              Riwayat Sesi Pelacakan
            </Typography>

            {data.sessions.length > 0 ? (
              <div className='flex flex-col gap-2.5'>
                {data.sessions.map(s => (
                  <Box key={s.id} className='flex flex-col gap-1.5 rounded-xl border p-3.5'>
                    <div className='flex items-center justify-between gap-2'>
                      <Typography variant='body2' fontWeight={700}>
                        {s.title}
                      </Typography>
                      <Chip
                        size='small'
                        color={
                          s.status === 'OPEN'
                            ? 'success'
                            : s.status === 'CLOSED'
                              ? 'secondary'
                              : 'warning'
                        }
                        variant='tonal'
                        label={SESSION_STATUS_LABEL[s.status] ?? s.status}
                      />
                    </div>
                    <Typography variant='caption' color='text.secondary'>
                      Dibuka: {formatDate(s.openedAt)}
                      {s.response ? ' • Sudah diisi' : ' • Belum diisi'}
                    </Typography>
                  </Box>
                ))}
              </div>
            ) : (
              <Typography variant='body2' color='text.secondary'>
                Belum ada sesi pascapelatihan yang dibuat untuk pelatihan ini.
              </Typography>
            )}
          </CardContent>
        </Card>
      </Grid>
    </Grid>
  )
}

export default ParticipantLearningPostTrainingView
