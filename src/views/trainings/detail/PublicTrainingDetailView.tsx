'use client'

import Link from 'next/link'

import Avatar from '@mui/material/Avatar'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import Divider from '@mui/material/Divider'
import Grid from '@mui/material/Grid2'
import LinearProgress from '@mui/material/LinearProgress'
import Typography from '@mui/material/Typography'

import { notify } from '@/libs/toast'

export type PublicTrainingDetailDTO = {
  id: string
  code: string
  slug: string
  title: string
  batchLabel: string | null
  shortDescription: string
  description: string | null
  categoryName: string | null
  vendorName: string | null
  vendorCity: string | null
  levelLabel: string
  methodLabel: string
  statusBadge: {
    label: string
    color: 'success' | 'warning' | 'error' | 'info' | 'secondary'
  }
  isComingSoon: boolean
  isFull: boolean
  canRegister: boolean
  disabledReason: string | null
  startDate: string | null
  endDate: string | null
  registrationStart: string | null
  registrationEnd: string | null
  waitingListEnabled: boolean
  quota: number
  registeredCount: number
  certificateEnabled: boolean
  coverUrl: string | null
  targetAudience: string | null
  locationSummary: string
  competencies: string[]
  benefits: string[]
  requirements: string[]
  instructors: Array<{
    id: string
    fullName: string
    isLead: boolean
    position: string | null
    specialization: string | null
    organizationName: string | null
    avatarUrl: string | null
  }>
  sessions: Array<{
    id: string
    sessionNumber: number
    title: string
    description: string | null
    sessionDate: string
    location: string | null
    materials: Array<{
      id: string
      type: string
      title: string
      startTime: string
      endTime: string
      durationMinutes: number
    }>
  }>
}

type Props = {
  training: PublicTrainingDetailDTO
}

const formatDateIndo = (iso?: string | null) => {
  if (!iso) return 'Menyesuaikan jadwal'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return 'Menyesuaikan jadwal'

  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }).format(d)
}

const formatDateRange = (start?: string | null, end?: string | null) => {
  if (!start && !end) return 'Menyesuaikan jadwal'
  if (start && !end) return formatDateIndo(start)
  if (!start && end) return formatDateIndo(end)

  const startText = formatDateIndo(start)
  const endText = formatDateIndo(end)
  return startText === endText ? startText : `${startText} s.d. ${endText}`
}

const PublicTrainingDetailView = ({ training }: Props) => {
  const remainingQuota =
    training.quota > 0 ? Math.max(training.quota - training.registeredCount, 0) : null
  const quotaPercent =
    training.quota > 0
      ? Math.min(Math.round((training.registeredCount / training.quota) * 100), 100)
      : 0

  const handleShareLink = async () => {
    if (typeof window === 'undefined') return
    try {
      await navigator.clipboard.writeText(window.location.href)
      notify.success('Tautan detail pelatihan berhasil disalin.')
    } catch {
      notify.error('Gagal menyalin tautan pelatihan.')
    }
  }

  return (
    <div className='min-bs-full bg-backgroundDefault'>
      <div className='mx-auto w-full max-w-[1240px] px-5 py-8 sm:px-6 lg:px-8'>
        {/* Breadcrumb / Back */}
        <div className='mb-6 flex flex-wrap items-center justify-between gap-3'>
          <Button
            component={Link}
            href='/trainings'
            variant='tonal'
            color='secondary'
            size='small'
            startIcon={<i className='tabler-arrow-left text-lg' />}
          >
            Kembali ke Katalog Pelatihan
          </Button>

          <Button
            variant='outlined'
            color='secondary'
            size='small'
            startIcon={<i className='tabler-share text-lg' />}
            onClick={() => void handleShareLink()}
          >
            Bagikan Pelatihan
          </Button>
        </div>

        {/* Hero Banner Card */}
        <Card className='mb-6 overflow-hidden rounded-2xl border border-divider' elevation={0}>
          <div className='relative h-[240px] sm:h-[310px] w-full overflow-hidden bg-gradient-to-br from-slate-900 via-primary-900 to-indigo-800'>
            {training.coverUrl ? (
              <img
                src={training.coverUrl}
                alt={training.title}
                className='h-full w-full object-cover'
              />
            ) : (
              <div className='flex h-full w-full items-center justify-center'>
                <div className='flex h-20 w-20 items-center justify-center rounded-2xl bg-white/15 text-white backdrop-blur-md'>
                  <i className='tabler-school text-4xl' />
                </div>
              </div>
            )}
            <div className='absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent' />

            <div className='absolute inset-x-0 bottom-0 p-5 sm:p-7 text-white'>
              <div className='mb-3 flex flex-wrap items-center gap-2'>
                {training.categoryName && (
                  <Chip
                    size='small'
                    color='primary'
                    label={training.categoryName}
                    className='font-semibold'
                  />
                )}
                <Chip
                  size='small'
                  color={training.statusBadge.color}
                  label={training.statusBadge.label}
                  className='font-semibold'
                />
                {training.batchLabel && (
                  <Chip
                    size='small'
                    label={training.batchLabel}
                    sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }}
                  />
                )}
              </div>

              <Typography variant='h4' className='font-bold text-white leading-snug'>
                {training.title}
              </Typography>
              <Typography variant='body2' className='mt-1.5 text-white/85 max-w-3xl'>
                {training.shortDescription}
              </Typography>
            </div>
          </div>
        </Card>

        {/* Content & Sidebar */}
        <Grid container spacing={6} alignItems='flex-start'>
          {/* Left Main Content */}
          <Grid size={{ xs: 12, lg: 8 }} className='flex flex-col gap-5'>
            {/* Ringkasan & Deskripsi */}
            <Card variant='outlined' className='rounded-2xl'>
              <CardContent className='p-6 flex flex-col gap-5'>
                <div>
                  <Typography variant='h6' className='font-bold mb-2'>
                    Tentang Program Pelatihan
                  </Typography>
                  <Typography variant='body1' color='text.secondary' className='whitespace-pre-line leading-relaxed'>
                    {training.description || training.shortDescription}
                  </Typography>
                </div>

                {training.targetAudience && (
                  <Box className='rounded-xl bg-primary/5 border border-primary/15 p-4'>
                    <Typography variant='subtitle2' className='font-semibold text-primary mb-1'>
                      <i className='tabler-target-arrow mr-1.5 align-middle' />
                      Sasaran Peserta
                    </Typography>
                    <Typography variant='body2' color='text.secondary'>
                      {training.targetAudience}
                    </Typography>
                  </Box>
                )}

                {training.competencies.length > 0 && (
                  <div>
                    <Typography variant='subtitle1' className='font-semibold mb-2.5'>
                      Kompetensi yang Dipelajari
                    </Typography>
                    <div className='flex flex-wrap gap-2'>
                      {training.competencies.map((item, idx) => (
                        <Chip
                          key={`${item}-${idx}`}
                          label={item}
                          variant='tonal'
                          color='primary'
                          size='small'
                        />
                      ))}
                    </div>
                  </div>
                )}

                {training.benefits.length > 0 && (
                  <div>
                    <Typography variant='subtitle1' className='font-semibold mb-2.5'>
                      Manfaat Mengikuti Pelatihan
                    </Typography>
                    <div className='grid grid-cols-1 sm:grid-cols-2 gap-2.5'>
                      {training.benefits.map((benefit, idx) => (
                        <div
                          key={`${benefit}-${idx}`}
                          className='flex items-start gap-2.5 rounded-xl border border-divider p-3'
                        >
                          <i className='tabler-circle-check text-success text-lg mt-0.5 shrink-0' />
                          <Typography variant='body2'>{benefit}</Typography>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {training.requirements.length > 0 && (
                  <div>
                    <Typography variant='subtitle1' className='font-semibold mb-2.5'>
                      Persyaratan Pendaftaran
                    </Typography>
                    <div className='flex flex-col gap-2'>
                      {training.requirements.map((req, idx) => (
                        <div key={`${req}-${idx}`} className='flex items-start gap-2.5'>
                          <i className='tabler-file-check text-primary text-lg mt-0.5 shrink-0' />
                          <Typography variant='body2' color='text.secondary'>
                            {req}
                          </Typography>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Jadwal & Materi Sesi */}
            <Card variant='outlined' className='rounded-2xl'>
              <CardContent className='p-6'>
                <div className='flex items-center justify-between gap-3 mb-4'>
                  <div>
                    <Typography variant='h6' className='font-bold'>
                      Rangkaian Sesi &amp; Kurikulum
                    </Typography>
                    <Typography variant='body2' color='text.secondary'>
                      {training.sessions.length > 0
                        ? `${training.sessions.length} sesi terjadwal`
                        : 'Jadwal detail sesi akan diumumkan setelah pembukaan kelas'}
                    </Typography>
                  </div>
                </div>

                {training.sessions.length === 0 ? (
                  <div className='rounded-xl border border-dashed border-divider p-6 text-center'>
                    <i className='tabler-calendar-time text-3xl text-textSecondary mb-2' />
                    <Typography variant='body2' color='text.secondary'>
                      Susunan sesi pelatihan sedang disiapkan oleh tim pengajar.
                    </Typography>
                  </div>
                ) : (
                  <div className='flex flex-col gap-3.5'>
                    {training.sessions.map(sess => (
                      <div key={sess.id} className='rounded-xl border border-divider p-4'>
                        <div className='flex flex-wrap items-center justify-between gap-2'>
                          <div className='flex items-center gap-2'>
                            <Chip
                              size='small'
                              variant='tonal'
                              color='primary'
                              label={`Sesi ${sess.sessionNumber}`}
                            />
                            <Typography variant='subtitle2' className='font-bold'>
                              {sess.title}
                            </Typography>
                          </div>
                          <Typography variant='caption' color='text.secondary'>
                            {formatDateIndo(sess.sessionDate)}
                          </Typography>
                        </div>

                        {sess.description && (
                          <Typography variant='body2' color='text.secondary' className='mt-1.5'>
                            {sess.description}
                          </Typography>
                        )}

                        {sess.location && (
                          <Typography variant='caption' color='text.secondary' className='mt-1 block'>
                            <i className='tabler-map-pin mr-1 align-middle' />
                            {sess.location}
                          </Typography>
                        )}

                        {sess.materials.length > 0 && (
                          <div className='mt-3 flex flex-col gap-1.5 border-t border-divider pt-2.5'>
                            {sess.materials.map(mat => (
                              <div
                                key={mat.id}
                                className='flex flex-wrap items-center justify-between gap-2 text-xs'
                              >
                                <span className='font-medium text-textPrimary'>
                                  • {mat.title}
                                </span>
                                <span className='text-textSecondary font-mono'>
                                  {mat.startTime} – {mat.endTime} ({mat.durationMinutes} mnt)
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Instruktur */}
            {training.instructors.length > 0 && (
              <Card variant='outlined' className='rounded-2xl'>
                <CardContent className='p-6'>
                  <Typography variant='h6' className='font-bold mb-4'>
                    Tim Pelatih &amp; Narasumber
                  </Typography>
                  <div className='grid grid-cols-1 sm:grid-cols-2 gap-3.5'>
                    {training.instructors.map(inst => (
                      <div
                        key={inst.id}
                        className='flex items-center gap-3 rounded-xl border border-divider p-3.5'
                      >
                        <Avatar
                          src={inst.avatarUrl || undefined}
                          alt={inst.fullName}
                          sx={{ width: 48, height: 48 }}
                        >
                          {inst.fullName.charAt(0)}
                        </Avatar>
                        <div className='min-w-0'>
                          <div className='flex items-center gap-1.5 flex-wrap'>
                            <Typography variant='subtitle2' className='font-bold truncate'>
                              {inst.fullName}
                            </Typography>
                            {inst.isLead && (
                              <Chip size='small' variant='tonal' color='primary' label='Utama' />
                            )}
                          </div>
                          <Typography variant='caption' color='text.secondary' className='block truncate'>
                            {inst.position || inst.specialization || 'Instruktur Pelatihan'}
                          </Typography>
                          {inst.organizationName && (
                            <Typography variant='caption' color='text.disabled' className='block truncate'>
                              {inst.organizationName}
                            </Typography>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </Grid>

          {/* Right Sticky Sidebar */}
          <Grid size={{ xs: 12, lg: 4 }}>
            <Card variant='outlined' className='rounded-2xl lg:sticky lg:top-6'>
              <CardContent className='p-6 flex flex-col gap-4'>
                <div className='flex items-center justify-between gap-2'>
                  <Typography variant='subtitle2' color='text.secondary' className='font-semibold'>
                    KODE PROGRAM
                  </Typography>
                  <Chip size='small' variant='outlined' label={training.code} className='font-mono' />
                </div>

                <Divider />

                <div className='flex flex-col gap-3'>
                  <div className='flex items-start gap-2.5'>
                    <i className='tabler-calendar-event text-primary text-xl mt-0.5' />
                    <div>
                      <Typography variant='caption' color='text.secondary' className='block'>
                        Periode Pelaksanaan
                      </Typography>
                      <Typography variant='body2' className='font-semibold'>
                        {formatDateRange(training.startDate, training.endDate)}
                      </Typography>
                    </div>
                  </div>

                  <div className='flex items-start gap-2.5'>
                    <i className='tabler-clipboard-check text-primary text-xl mt-0.5' />
                    <div>
                      <Typography variant='caption' color='text.secondary' className='block'>
                        Periode Pendaftaran
                      </Typography>
                      <Typography variant='body2' className='font-semibold'>
                        {formatDateRange(training.registrationStart, training.registrationEnd)}
                      </Typography>
                    </div>
                  </div>

                  <div className='flex items-start gap-2.5'>
                    <i className='tabler-map-pin text-primary text-xl mt-0.5' />
                    <div>
                      <Typography variant='caption' color='text.secondary' className='block'>
                        Lokasi &amp; Metode
                      </Typography>
                      <Typography variant='body2' className='font-semibold'>
                        {training.locationSummary} • {training.methodLabel}
                      </Typography>
                    </div>
                  </div>

                  <div className='flex items-start gap-2.5'>
                    <i className='tabler-stairs-up text-primary text-xl mt-0.5' />
                    <div>
                      <Typography variant='caption' color='text.secondary' className='block'>
                        Tingkat &amp; Sertifikat
                      </Typography>
                      <Typography variant='body2' className='font-semibold'>
                        {training.levelLabel} •{' '}
                        {training.certificateEnabled ? 'Bersertifikat Resmi' : 'Non-Sertifikat'}
                      </Typography>
                    </div>
                  </div>

                  {training.vendorName && (
                    <div className='flex items-start gap-2.5'>
                      <i className='tabler-building text-primary text-xl mt-0.5' />
                      <div>
                        <Typography variant='caption' color='text.secondary' className='block'>
                          Mitra Penyelenggara
                        </Typography>
                        <Typography variant='body2' className='font-semibold'>
                          {training.vendorName}
                          {training.vendorCity ? ` (${training.vendorCity})` : ''}
                        </Typography>
                      </div>
                    </div>
                  )}
                </div>

                {training.quota > 0 && (
                  <div className='rounded-xl bg-actionHover/50 p-3.5'>
                    <div className='flex items-center justify-between text-xs mb-1.5'>
                      <span className='text-textSecondary'>Keterisian Kuota</span>
                      <strong className='text-textPrimary'>
                        {training.registeredCount} / {training.quota} peserta
                      </strong>
                    </div>
                    <LinearProgress
                      variant='determinate'
                      value={quotaPercent}
                      color={remainingQuota === 0 ? 'warning' : 'primary'}
                      sx={{ height: 7, borderRadius: 4 }}
                    />
                    <Typography variant='caption' color='text.secondary' className='mt-1.5 block'>
                      {remainingQuota === 0
                        ? training.waitingListEnabled
                          ? 'Kuota utama penuh — tersedia daftar tunggu (waiting list).'
                          : 'Kuota peserta telah terpenuhi.'
                        : `Tersisa ${remainingQuota} kursi lagi.`}
                    </Typography>
                  </div>
                )}

                <Divider />

                {training.canRegister ? (
                  <Button
                    component={Link}
                    href={`/trainings/${encodeURIComponent(training.slug)}/register`}
                    variant='contained'
                    size='large'
                    fullWidth
                    startIcon={<i className='tabler-user-plus text-lg' />}
                  >
                    {training.isFull && training.waitingListEnabled
                      ? 'Daftar Antrean (Waitlist)'
                      : 'Daftar Pelatihan Sekarang'}
                  </Button>
                ) : (
                  <div className='flex flex-col gap-2'>
                    <Button
                      variant='contained'
                      size='large'
                      fullWidth
                      disabled
                      startIcon={
                        <i
                          className={
                            training.isComingSoon ? 'tabler-clock text-lg' : 'tabler-lock text-lg'
                          }
                        />
                      }
                    >
                      {training.isComingSoon ? 'Segera Dibuka (Coming Soon)' : 'Pendaftaran Ditutup'}
                    </Button>
                    {training.disabledReason && (
                      <Typography variant='caption' color='text.secondary' className='text-center'>
                        {training.disabledReason}
                      </Typography>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </div>
    </div>
  )
}

export default PublicTrainingDetailView
