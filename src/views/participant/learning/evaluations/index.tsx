'use client'

import { useEffect, useMemo, useState } from 'react'

import Link from 'next/link'

import Alert from '@mui/material/Alert'
import Avatar from '@mui/material/Avatar'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import Divider from '@mui/material/Divider'
import Grid from '@mui/material/Grid2'
import LinearProgress from '@mui/material/LinearProgress'
import Rating from '@mui/material/Rating'
import Skeleton from '@mui/material/Skeleton'
import Typography from '@mui/material/Typography'

import CustomTextField from '@core/components/mui/TextField'
import { useParticipantEvaluations } from '@/hooks/participant/useParticipantEvaluations'
import type {
  InstructorEvaluationItemDTO,
  ParticipantEvaluationsPageDTO
} from '@/services/participant/participantEvaluations.service'

type Props = {
  trainingId: string
  initialData?: ParticipantEvaluationsPageDTO | null
}

type DraftMap = Record<
  string,
  {
    rating: number
    title: string
    comment: string
  }
>

const ratingLabels: Record<number, string> = {
  1: 'Kurang Memuaskan',
  2: 'Cukup',
  3: 'Baik',
  4: 'Sangat Baik',
  5: 'Luar Biasa'
}

const getInitials = (name?: string | null) => {
  if (!name?.trim()) return '?'

  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(p => p[0])
    .join('')
    .toUpperCase()
}

const buildInitialDrafts = (instructors: InstructorEvaluationItemDTO[]): DraftMap => {
  const map: DraftMap = {}

  for (const inst of instructors) {
    map[inst.trainerProfileId] = {
      rating: inst.existingRating?.rating ?? 5,
      title: inst.existingRating?.title ?? '',
      comment: inst.existingRating?.comment ?? ''
    }
  }

  return map
}

const ParticipantLearningEvaluationsView = ({ trainingId, initialData = null }: Props) => {
  const { data, loading, submittingTrainerId, error, feedback, submitEvaluation, refetch } =
    useParticipantEvaluations(trainingId, initialData)

  const [drafts, setDrafts] = useState<DraftMap>({})

  useEffect(() => {
    if (data?.instructors) {
      setDrafts(buildInitialDrafts(data.instructors))
    }
  }, [data])

  const updateDraft = (
    trainerProfileId: string,
    patch: Partial<{ rating: number; title: string; comment: string }>
  ) => {
    setDrafts(prev => ({
      ...prev,
      [trainerProfileId]: {
        rating: prev[trainerProfileId]?.rating ?? 5,
        title: prev[trainerProfileId]?.title ?? '',
        comment: prev[trainerProfileId]?.comment ?? '',
        ...patch
      }
    }))
  }

  const evaluationStats = useMemo(() => {
    const instructors = data?.instructors ?? []
    const total = instructors.length
    const completed = instructors.filter(i => Boolean(i.existingRating)).length
    const percent = total > 0 ? Math.round((completed / total) * 100) : 0

    return { total, completed, percent }
  }, [data?.instructors])

  if (loading && !data) {
    return (
      <Grid container spacing={6}>
        <Grid size={{ xs: 12 }}>
          <Skeleton variant='rounded' height={155} />
        </Grid>
        <Grid size={{ xs: 12 }}>
          <Skeleton variant='rounded' height={380} />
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
            <i className='tabler-star-off text-3xl' />
          </Avatar>
          <div className='flex flex-col gap-1'>
            <Typography variant='h5' fontWeight={700}>
              Evaluasi Instruktur Belum Dapat Dimuat
            </Typography>
            <Typography variant='body2' color='text.secondary' className='max-w-[460px]'>
              {error || 'Terjadi kendala saat memuat data evaluasi.'}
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
  const canEvaluate = data.training.canEvaluate
  const isSingleInstructor = data.instructors.length === 1

  return (
    <Grid container spacing={6}>
      {/* Hero Banner */}
      <Grid size={{ xs: 12 }}>
        <Card className='overflow-hidden border'>
          <Box
            className='p-6'
            sx={{
              background:
                'linear-gradient(125deg, var(--mui-palette-warning-lightOpacity) 0%, var(--mui-palette-primary-lightOpacity) 52%, var(--mui-palette-background-paper) 100%)'
            }}
          >
            <div className='flex flex-wrap items-start justify-between gap-5'>
              <div className='flex min-w-0 max-w-[680px] flex-1 flex-col gap-2.5'>
                <div className='flex flex-wrap items-center gap-2'>
                  <Chip
                    size='small'
                    color='primary'
                    icon={<i className='tabler-hash' />}
                    label={data.training.code}
                  />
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
                    color={canEvaluate ? 'success' : 'warning'}
                    variant={canEvaluate ? 'filled' : 'tonal'}
                    icon={<i className={canEvaluate ? 'tabler-lock-open' : 'tabler-lock'} />}
                    label={canEvaluate ? 'Evaluasi Dibuka' : 'Terkunci Hingga Selesai'}
                  />
                </div>

                <Typography variant='h4' fontWeight={700}>
                  Evaluasi & Ulasan Instruktur
                </Typography>

                <Typography variant='body2' color='text.secondary'>
                  {data.training.title} • Berikan penilaian objektif dan masukan konstruktif
                  kepada tim instruktur setelah pelatihan selesai.
                </Typography>
              </div>

              {/* Ringkasan Kelengkapan Evaluasi */}
              <Card variant='outlined' className='w-full shrink-0 bg-backgroundPaper sm:w-[320px]'>
                <CardContent className='flex flex-col gap-3 p-4'>
                  <div className='flex items-center justify-between'>
                    <Typography variant='subtitle2' fontWeight={700}>
                      Kelengkapan Ulasan
                    </Typography>
                    <Chip
                      size='small'
                      color={
                        evaluationStats.total > 0 &&
                        evaluationStats.completed === evaluationStats.total
                          ? 'success'
                          : 'primary'
                      }
                      label={`${evaluationStats.completed}/${evaluationStats.total}`}
                    />
                  </div>

                  <LinearProgress
                    variant='determinate'
                    value={evaluationStats.percent}
                    color={
                      evaluationStats.total > 0 &&
                      evaluationStats.completed === evaluationStats.total
                        ? 'success'
                        : 'primary'
                    }
                    className='bs-2.5 rounded-full'
                  />

                  <div className='flex items-center gap-2 pt-0.5'>
                    <Button
                      component={Link}
                      href={learningBasePath}
                      variant='tonal'
                      color='secondary'
                      size='small'
                      fullWidth
                      startIcon={<i className='tabler-book-2' />}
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
                      className='shrink-0'
                    >
                      Segarkan
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          </Box>
        </Card>
      </Grid>

      {/* Banner Status Terkunci Jika Pelatihan Belum Selesai */}
      {!canEvaluate && (
        <Grid size={{ xs: 12 }}>
          <Card
            className='border'
            sx={{
              bgcolor: 'var(--mui-palette-warning-lightOpacity)',
              borderColor: 'var(--mui-palette-warning-main)'
            }}
          >
            <CardContent className='flex flex-wrap items-center justify-between gap-4 p-5'>
              <div className='flex items-start gap-3.5'>
                <Avatar
                  variant='rounded'
                  className='bs-11 is-11 shrink-0'
                  sx={{
                    bgcolor: 'var(--mui-palette-warning-main)',
                    color: 'var(--mui-palette-warning-contrastText)'
                  }}
                >
                  <i className='tabler-lock text-2xl' />
                </Avatar>
                <div className='flex flex-col gap-0.5'>
                  <Typography variant='subtitle1' fontWeight={700}>
                    Pengisian Evaluasi Masih Terkunci
                  </Typography>
                  <Typography variant='body2' color='text.secondary'>
                    Formulir evaluasi instruktur baru dapat diisi setelah seluruh rangkaian
                    pelatihan dinyatakan <strong>Selesai</strong>.
                  </Typography>
                </div>
              </div>

              <Button
                component={Link}
                href={`/participant/trainings/${data.training.id}`}
                size='small'
                variant='outlined'
                color='warning'
              >
                Cek Status Pelatihan
              </Button>
            </CardContent>
          </Card>
        </Grid>
      )}

      {feedback && (
        <Grid size={{ xs: 12 }}>
          <Alert severity={feedback.type} variant='filled'>
            {feedback.text}
          </Alert>
        </Grid>
      )}

      {/* Daftar Kartu Instruktur */}
      {data.instructors.length > 0 ? (
        data.instructors.map(inst => {
          const draft = drafts[inst.trainerProfileId] ?? {
            rating: inst.existingRating?.rating ?? 5,
            title: inst.existingRating?.title ?? '',
            comment: inst.existingRating?.comment ?? ''
          }
          const isSubmitting = submittingTrainerId === inst.trainerProfileId
          const ratingText = ratingLabels[draft.rating] ?? `${draft.rating}/5`

          return (
            <Grid
              key={inst.trainerProfileId}
              size={{ xs: 12, md: isSingleInstructor ? 12 : 6 }}
            >
              <Card
                className='h-full border transition-shadow hover:shadow-md'
                sx={{
                  opacity: canEvaluate ? 1 : 0.92
                }}
              >
                <CardContent className='flex h-full flex-col justify-between gap-5 p-6'>
                  {isSingleInstructor ? (
                    <Grid container spacing={6} alignItems='stretch'>
                      {/* Sisi Kiri: Profil Instruktur & Rating */}
                      <Grid size={{ xs: 12, md: 5 }} className='flex flex-col gap-4'>
                        <div className='flex items-start justify-between gap-3'>
                          <div className='flex items-start gap-3.5'>
                            <Avatar
                              src={inst.avatarUrl || undefined}
                              alt={inst.fullName}
                              className='bs-12 is-12 shrink-0'
                              sx={{
                                bgcolor: 'var(--mui-palette-primary-lightOpacity)',
                                color: 'var(--mui-palette-primary-main)'
                              }}
                            >
                              {getInitials(inst.fullName)}
                            </Avatar>

                            <div className='min-w-0'>
                              <div className='flex flex-wrap items-center gap-1.5'>
                                <Typography variant='h6' fontWeight={700}>
                                  {inst.fullName}
                                </Typography>
                                {inst.isLead && (
                                  <Chip
                                    size='small'
                                    variant='tonal'
                                    color='primary'
                                    label='Koordinator'
                                  />
                                )}
                              </div>
                              <Typography variant='body2' color='text.secondary'>
                                {inst.specialization || inst.position || 'Instruktur Pelatihan'}
                              </Typography>
                              {inst.institution && (
                                <Typography
                                  variant='caption'
                                  color='text.disabled'
                                  className='block'
                                >
                                  {inst.institution}
                                </Typography>
                              )}
                            </div>
                          </div>

                          {inst.existingRating ? (
                            <Chip
                              size='small'
                              color='success'
                              variant='tonal'
                              icon={<i className='tabler-circle-check' />}
                              label={`${inst.existingRating.rating}.0 / 5`}
                            />
                          ) : (
                            <Chip
                              size='small'
                              variant='outlined'
                              color='secondary'
                              label='Belum Dinilai'
                            />
                          )}
                        </div>

                        <Box className='flex flex-1 flex-col justify-between gap-3 rounded-xl border bg-actionHover p-4'>
                          <div className='flex items-center justify-between gap-2'>
                            <Typography variant='caption' fontWeight={600} color='text.secondary'>
                              Penilaian Kualitas Sesi
                            </Typography>
                            <Chip
                              size='small'
                              color='warning'
                              variant='tonal'
                              icon={<i className='tabler-star-filled' />}
                              label={`${draft.rating}/5 • ${ratingText}`}
                            />
                          </div>

                          <Rating
                            name={`rating-${inst.trainerProfileId}`}
                            value={draft.rating}
                            size='large'
                            disabled={!canEvaluate || isSubmitting}
                            onChange={(_e, nextVal) => {
                              if (nextVal && nextVal >= 1) {
                                updateDraft(inst.trainerProfileId, { rating: nextVal })
                              }
                            }}
                          />

                          <Typography variant='caption' color='text.secondary'>
                            Klik bintang untuk menentukan tingkat kepuasan terhadap penyampaian
                            materi dan bimbingan.
                          </Typography>
                        </Box>
                      </Grid>

                      {/* Sisi Kanan: Form Judul & Komentar */}
                      <Grid size={{ xs: 12, md: 7 }} className='flex flex-col gap-4'>
                        <CustomTextField
                          fullWidth
                          label='Ringkasan / Judul Ulasan'
                          placeholder='Contoh: Materinya terstruktur dan mudah dipahami'
                          value={draft.title}
                          disabled={!canEvaluate || isSubmitting}
                          onChange={e =>
                            updateDraft(inst.trainerProfileId, { title: e.target.value })
                          }
                        />

                        <CustomTextField
                          fullWidth
                          multiline
                          minRows={4}
                          label='Komentar & Masukan'
                          placeholder='Bagikan pengalaman belajar, cara penyampaian materi, atau saran untuk instruktur...'
                          value={draft.comment}
                          disabled={!canEvaluate || isSubmitting}
                          onChange={e =>
                            updateDraft(inst.trainerProfileId, { comment: e.target.value })
                          }
                        />
                      </Grid>
                    </Grid>
                  ) : (
                    <div className='flex flex-col gap-4'>
                      <div className='flex items-start justify-between gap-3'>
                        <div className='flex items-start gap-3.5'>
                          <Avatar
                            src={inst.avatarUrl || undefined}
                            alt={inst.fullName}
                            className='bs-12 is-12'
                            sx={{
                              bgcolor: 'var(--mui-palette-primary-lightOpacity)',
                              color: 'var(--mui-palette-primary-main)'
                            }}
                          >
                            {getInitials(inst.fullName)}
                          </Avatar>

                          <div className='min-w-0'>
                            <div className='flex flex-wrap items-center gap-1.5'>
                              <Typography variant='h6' fontWeight={700} className='truncate'>
                                {inst.fullName}
                              </Typography>
                              {inst.isLead && (
                                <Chip
                                  size='small'
                                  variant='tonal'
                                  color='primary'
                                  label='Koordinator'
                                />
                              )}
                            </div>
                            <Typography variant='body2' color='text.secondary'>
                              {inst.specialization || inst.position || 'Instruktur Pelatihan'}
                            </Typography>
                            {inst.institution && (
                              <Typography variant='caption' color='text.disabled' className='block'>
                                {inst.institution}
                              </Typography>
                            )}
                          </div>
                        </div>

                        {inst.existingRating ? (
                          <Chip
                            size='small'
                            color='success'
                            variant='tonal'
                            icon={<i className='tabler-circle-check' />}
                            label={`${inst.existingRating.rating}.0 / 5`}
                          />
                        ) : (
                          <Chip
                            size='small'
                            variant='outlined'
                            color='secondary'
                            label='Belum Dinilai'
                          />
                        )}
                      </div>

                      <Divider />

                      <Box className='flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-actionHover px-4 py-3'>
                        <div>
                          <Typography variant='caption' color='text.secondary' className='block'>
                            Penilaian Kualitas Sesi
                          </Typography>
                          <Rating
                            name={`rating-${inst.trainerProfileId}`}
                            value={draft.rating}
                            size='large'
                            disabled={!canEvaluate || isSubmitting}
                            onChange={(_e, nextVal) => {
                              if (nextVal && nextVal >= 1) {
                                updateDraft(inst.trainerProfileId, { rating: nextVal })
                              }
                            }}
                          />
                        </div>

                        <Chip
                          size='small'
                          color='warning'
                          variant='tonal'
                          icon={<i className='tabler-star-filled' />}
                          label={`${draft.rating}/5 • ${ratingText}`}
                        />
                      </Box>

                      <CustomTextField
                        fullWidth
                        label='Ringkasan / Judul Ulasan'
                        placeholder='Contoh: Materinya terstruktur dan mudah dipahami'
                        value={draft.title}
                        disabled={!canEvaluate || isSubmitting}
                        onChange={e =>
                          updateDraft(inst.trainerProfileId, { title: e.target.value })
                        }
                      />

                      <CustomTextField
                        fullWidth
                        multiline
                        minRows={3}
                        label='Komentar & Masukan'
                        placeholder='Bagikan pengalaman belajar, cara penyampaian materi, atau saran untuk instruktur...'
                        value={draft.comment}
                        disabled={!canEvaluate || isSubmitting}
                        onChange={e =>
                          updateDraft(inst.trainerProfileId, { comment: e.target.value })
                        }
                      />
                    </div>
                  )}

                  <Divider />

                  <div className='flex flex-wrap items-center justify-between gap-3'>
                    <Typography variant='caption' color='text.secondary'>
                      {inst.existingRating
                        ? 'Ulasan sudah tersimpan dan dapat diperbarui.'
                        : canEvaluate
                          ? 'Siap dikirim setelah memilih bintang.'
                          : 'Terkunci hingga pelatihan selesai.'}
                    </Typography>

                    <Button
                      variant='contained'
                      color={canEvaluate ? 'primary' : 'secondary'}
                      disabled={!canEvaluate || isSubmitting}
                      startIcon={
                        <i
                          className={
                            !canEvaluate
                              ? 'tabler-lock'
                              : inst.existingRating
                                ? 'tabler-device-floppy'
                                : 'tabler-send'
                          }
                        />
                      }
                      onClick={() =>
                        void submitEvaluation({
                          trainerProfileId: inst.trainerProfileId,
                          rating: draft.rating,
                          title: draft.title,
                          comment: draft.comment
                        })
                      }
                    >
                      {!canEvaluate
                        ? 'Terkunci'
                        : isSubmitting
                          ? 'Menyimpan...'
                          : inst.existingRating
                            ? 'Simpan Perubahan'
                            : 'Kirim Evaluasi'}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </Grid>
          )
        })
      ) : (
        <Grid size={{ xs: 12 }}>
          <Alert severity='info'>
            Belum ada instruktur yang terdaftar pada pelatihan ini untuk dievaluasi.
          </Alert>
        </Grid>
      )}
    </Grid>
  )
}

export default ParticipantLearningEvaluationsView
