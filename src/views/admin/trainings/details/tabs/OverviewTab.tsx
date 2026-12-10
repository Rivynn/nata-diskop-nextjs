'use client'

import { useMemo } from 'react'

import Avatar from '@mui/material/Avatar'
import Box from '@mui/material/Box'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import Divider from '@mui/material/Divider'
import Grid from '@mui/material/Grid2'
import LinearProgress from '@mui/material/LinearProgress'
import Typography from '@mui/material/Typography'

import type { TrainingDetailRecord } from '@/services/training-detail.service'

type OverviewTabProps = {
  data: TrainingDetailRecord
}

const formatDate = (value?: string | Date | null) => {
  if (!value) return 'Belum ditentukan'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return String(value)

  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  }).format(date)
}

const formatNumber = (value?: number | null) =>
  new Intl.NumberFormat('id-ID').format(
    typeof value === 'number' && Number.isFinite(value) ? value : 0
  )

const SectionTitle = ({
                        title,
                        description,
                        action
                      }: {
  title: string
  description?: string
  action?: React.ReactNode
}) => (
  <div className='flex items-start justify-between gap-3'>
    <div className='min-w-0'>
      <Typography variant='h6' className='font-semibold'>
        {title}
      </Typography>

      {description && (
        <Typography variant='body2' color='text.secondary' className='mt-1'>
          {description}
        </Typography>
      )}
    </div>

    {action}
  </div>
)

const InfoRow = ({
                   icon,
                   label,
                   value
                 }: {
  icon: string
  label: string
  value: string
}) => (
  <div className='flex items-start gap-3'>
    <i className={`${icon} mt-0.5 text-lg text-textSecondary`} />

    <div className='min-w-0 flex-1'>
      <Typography variant='caption' color='text.secondary'>
        {label}
      </Typography>

      <Typography variant='body2' className='mt-0.5 font-medium'>
        {value}
      </Typography>
    </div>
  </div>
)

const OverviewTab = ({ data }: OverviewTabProps) => {
  const registration = data.registration
  const schedule = data.schedule
  const leadSpeaker =
    data.speakers.find(speaker => speaker.isLead) ?? data.speakers[0] ?? null

  const objectives = useMemo(() => {
    if (data.skills.length > 0) return data.skills
    if (data.outcomes.length > 0) return data.outcomes
    return []
  }, [data.skills, data.outcomes])

  const advantages = useMemo(() => {
    if (data.advantages.length > 0) return data.advantages
    return data.outcomes.map((benefit, index) => ({
      icon:
        index === 0
          ? 'tabler-tool'
          : index === 1
            ? 'tabler-message-circle'
            : 'tabler-file-check',
      title: benefit,
      description:
        data.shortDescription ||
        'Disusun untuk mendukung penerapan kompetensi secara langsung.'
    }))
  }, [data.advantages, data.outcomes, data.shortDescription])

  const progress = useMemo(() => {
    const quota = Number(registration.quota) || 0
    const registered = Number(registration.registered) || 0

    if (quota <= 0) return 0
    return Math.min(Math.max((registered / quota) * 100, 0), 100)
  }, [registration.quota, registration.registered])

  const remaining = useMemo(() => {
    const quota = Number(registration.quota) || 0
    const registered = Number(registration.registered) || 0

    if (quota <= 0) return 0
    return Math.max(quota - registered, 0)
  }, [registration.quota, registration.registered])

  const durationDays = Math.max(1, Number(schedule.durationDays) || 1)

  return (
    <Box className='flex flex-col gap-5'>
      {/* Program header */}
      <Card className='overflow-hidden'>
        <Box className='relative h-48 overflow-hidden bg-actionHover sm:h-60'>
          {data.cover ? (
            <Box
              component='img'
              src={data.cover}
              alt={data.title}
              className='h-full w-full object-cover'
            />
          ) : (
            <div className='flex h-full items-center justify-center bg-primaryLight'>
              <i className='tabler-school text-6xl text-primary' />
            </div>
          )}

          <div className='absolute inset-0 bg-gradient-to-r from-black/85 via-black/50 to-transparent' />

          <div className='absolute inset-0 flex flex-col justify-end p-5 sm:p-7'>
            <div className='mb-3 flex flex-wrap gap-2'>
              <Chip
                size='small'
                label={data.category}
                className='border border-white/20 bg-white/15 text-white'
              />

              <Chip
                size='small'
                label={data.statusLabel}
                color={data.status === 'published' ? 'success' : 'default'}
              />

              {data.featured && (
                <Chip
                  size='small'
                  icon={<i className='tabler-star-filled text-sm' />}
                  label='Unggulan'
                  color='warning'
                />
              )}
            </div>

            <Typography
              variant='h4'
              className='max-w-3xl font-bold leading-tight text-white'
            >
              {data.title}
            </Typography>

            <Typography variant='body2' className='mt-2 text-white/80'>
              {data.subtitle}
            </Typography>
          </div>
        </Box>

        <CardContent className='p-4 sm:p-5'>
          <div className='flex flex-wrap items-center gap-x-5 gap-y-3'>
            <InfoRow icon='tabler-id' label='Kode program' value={data.code} />

            <InfoRow
              icon='tabler-signal'
              label='Tingkat'
              value={data.levelLabel}
            />

            <InfoRow
              icon='tabler-device-laptop'
              label='Metode'
              value={data.formatLabel}
            />
          </div>
        </CardContent>
      </Card>

      {/* Compact program stats */}
      <Grid container spacing={3}>
        <Grid size={{ xs: 12, sm: 4 }}>
          <Card className='h-full'>
            <CardContent className='flex items-center gap-3 p-4'>
              <Avatar
                variant='rounded'
                className='bs-11 is-11 shrink-0 bg-primaryLight text-primary'
              >
                <i className='tabler-users text-2xl' />
              </Avatar>

              <div className='min-w-0'>
                <Typography variant='h5' className='font-bold'>
                  {formatNumber(registration.registered)}
                  <Typography
                    component='span'
                    variant='body2'
                    color='text.secondary'
                  >
                    {' '}/{' '}
                    {registration.quota > 0
                      ? formatNumber(registration.quota)
                      : '0'}
                  </Typography>
                </Typography>

                <Typography variant='body2' color='text.secondary'>
                  Peserta terdaftar
                </Typography>
              </div>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 4 }}>
          <Card className='h-full'>
            <CardContent className='flex items-center gap-3 p-4'>
              <Avatar
                variant='rounded'
                className='bs-11 is-11 shrink-0 bg-warningLight text-warning'
              >
                <i className='tabler-clock text-2xl' />
              </Avatar>

              <div className='min-w-0'>
                <Typography variant='h5' className='font-bold'>
                  {formatNumber(registration.waitingList)}
                </Typography>

                <Typography variant='body2' color='text.secondary'>
                  Daftar tunggu
                </Typography>
              </div>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 4 }}>
          <Card className='h-full'>
            <CardContent className='flex items-center gap-3 p-4'>
              <Avatar
                variant='rounded'
                className='bs-11 is-11 shrink-0 bg-infoLight text-info'
              >
                <i className='tabler-calendar-event text-2xl' />
              </Avatar>

              <div className='min-w-0'>
                <Typography variant='h5' className='font-bold'>
                  {durationDays} hari
                </Typography>

                <Typography variant='body2' color='text.secondary'>
                  Periode pelatihan
                </Typography>
              </div>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Content */}
      <Grid container spacing={4} alignItems='flex-start'>
        <Grid size={{ xs: 12, lg: 8 }}>
          <div className='flex flex-col gap-5'>
            {/* About */}
            <Card>
              <CardContent className='flex flex-col gap-4 p-5 sm:p-6'>
                <SectionTitle title='Tentang Program' />

                <Typography
                  variant='body1'
                  color='text.secondary'
                  className='leading-8'
                >
                  {data.description ||
                    data.shortDescription ||
                    'Deskripsi program belum tersedia.'}
                </Typography>

                <Divider />

                <SectionTitle title='Fokus Pembelajaran' />

                {objectives.length > 0 ? (
                  <div className='flex flex-col gap-3'>
                    {objectives.map((objective, index) => (
                      <div
                        key={`${objective}-${index}`}
                        className='flex items-start gap-3'
                      >
                        <Avatar
                          variant='rounded'
                          className='bs-8 is-8 shrink-0 bg-primaryLight text-primary'
                        >
                          <Typography variant='caption' className='font-bold'>
                            {index + 1}
                          </Typography>
                        </Avatar>

                        <Typography
                          variant='body2'
                          className='flex-1 pt-1 leading-relaxed'
                        >
                          {objective}
                        </Typography>
                      </div>
                    ))}
                  </div>
                ) : (
                  <Typography variant='body2' color='text.secondary'>
                    Fokus pembelajaran belum ditambahkan.
                  </Typography>
                )}
              </CardContent>
            </Card>

            {/* Advantages */}
            <Card>
              <CardContent className='flex flex-col gap-4 p-5 sm:p-6'>
                <SectionTitle
                  title='Keunggulan Program'
                  description='Pendekatan yang membedakan pengalaman pelatihan ini.'
                />

                {advantages.length > 0 ? (
                  <div className='flex flex-col'>
                    {advantages.map((item, index) => (
                      <div key={`${item.title}-${index}`}>
                        {index > 0 && <Divider className='my-3' />}

                        <div className='flex items-start gap-3'>
                          <Avatar
                            variant='rounded'
                            className='bs-10 is-10 shrink-0 bg-actionHover text-primary'
                          >
                            <i className={`${item.icon} text-xl`} />
                          </Avatar>

                          <div className='min-w-0 flex-1'>
                            <Typography
                              variant='body2'
                              className='font-semibold'
                            >
                              {item.title}
                            </Typography>

                            <Typography
                              variant='body2'
                              color='text.secondary'
                              className='mt-1 leading-relaxed'
                            >
                              {item.description}
                            </Typography>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <Typography variant='body2' color='text.secondary'>
                    Keunggulan program belum ditambahkan.
                  </Typography>
                )}
              </CardContent>
            </Card>

            {/* Target */}
            <Card>
              <CardContent className='flex flex-col gap-4 p-5 sm:p-6'>
                <SectionTitle title='Target & Persyaratan Peserta' />

                <Typography
                  variant='body2'
                  color='text.secondary'
                  className='leading-relaxed'
                >
                  {data.target.audience ||
                    'Sasaran peserta belum ditentukan secara khusus.'}
                </Typography>

                <Divider />

                {data.target.requirements.length > 0 ? (
                  data.target.requirements.map((requirement, index) => (
                    <div
                      key={`${requirement}-${index}`}
                      className='flex items-start gap-2.5'
                    >
                      <i className='tabler-circle-check mt-0.5 text-lg text-success' />

                      <Typography variant='body2' className='leading-relaxed'>
                        {requirement}
                      </Typography>
                    </div>
                  ))
                ) : (
                  <Typography variant='body2' color='text.secondary'>
                    Persyaratan peserta belum ditambahkan.
                  </Typography>
                )}
              </CardContent>
            </Card>
          </div>
        </Grid>

        {/* Right column */}
        <Grid size={{ xs: 12, lg: 4 }}>
          <div className='flex flex-col gap-5'>
            {/* Instructor */}
            <Card>
              <CardContent className='flex flex-col gap-4 p-5'>
                <SectionTitle title='Instruktur Utama' />

                {leadSpeaker ? (
                  <>
                    <div className='flex items-start gap-3'>
                      <Avatar
                        src={leadSpeaker.avatar || undefined}
                        alt={leadSpeaker.name}
                        className='bs-[68px] is-[68px] shrink-0'
                      >
                        {leadSpeaker.name?.charAt(0)}
                      </Avatar>

                      <div className='min-w-0 flex-1'>
                        <Typography variant='subtitle1' className='font-bold'>
                          {leadSpeaker.name}
                        </Typography>

                        <Typography
                          variant='body2'
                          color='text.secondary'
                          className='mt-1'
                        >
                          {leadSpeaker.position || 'Instruktur Pelatihan'}
                        </Typography>

                        {leadSpeaker.organization && (
                          <Typography variant='caption' color='text.secondary'>
                            {leadSpeaker.organization}
                          </Typography>
                        )}
                      </div>
                    </div>

                    {leadSpeaker.rating != null && (
                      <div className='flex flex-wrap items-center gap-2'>
                        <div className='flex items-center gap-1 rounded-lg bg-warningLight px-2.5 py-1.5 text-warning'>
                          <i className='tabler-star-filled text-sm' />

                          <Typography variant='body2' className='font-bold'>
                            {Number(leadSpeaker.rating).toFixed(1)}
                          </Typography>
                        </div>

                        <Typography variant='caption' color='text.secondary'>
                          {formatNumber(leadSpeaker.reviewCount)} ulasan
                        </Typography>
                      </div>
                    )}

                    {leadSpeaker.expertise.length > 0 && (
                      <>
                        <Divider />

                        <div className='flex flex-wrap gap-2'>
                          {leadSpeaker.expertise.map(item => (
                            <Chip
                              key={item}
                              size='small'
                              variant='outlined'
                              label={item}
                            />
                          ))}
                        </div>
                      </>
                    )}
                  </>
                ) : (
                  <Typography variant='body2' color='text.secondary'>
                    Belum ada instruktur utama yang ditetapkan.
                  </Typography>
                )}
              </CardContent>
            </Card>

            {/* Schedule */}
            <Card>
              <CardContent className='flex flex-col gap-4 p-5'>
                <SectionTitle title='Jadwal Pelatihan' />

                <div className='rounded-xl bg-primaryLight p-4'>
                  <Typography
                    variant='caption'
                    className='font-semibold uppercase tracking-wider text-primary'
                  >
                    Periode
                  </Typography>

                  <Typography
                    variant='h6'
                    className='mt-1 font-bold text-primary'
                  >
                    {formatDate(schedule.startDate)}
                  </Typography>

                  <Typography variant='body2' color='text.secondary'>
                    sampai {formatDate(schedule.endDate)}
                  </Typography>
                </div>

                <InfoRow
                  icon='tabler-clock'
                  label='Jam pelaksanaan'
                  value={`${schedule.startTime || 'Belum ditentukan'}–${schedule.endTime || 'Belum ditentukan'}${schedule.timezone ? ` ${schedule.timezone}` : ''}`}
                />

                <InfoRow
                  icon='tabler-device-laptop'
                  label='Metode'
                  value={data.formatLabel}
                />

                <InfoRow
                  icon='tabler-map-pin'
                  label='Lokasi'
                  value={schedule.venue || 'Belum ditentukan'}
                />
              </CardContent>
            </Card>

            {/* Registration */}
            <Card>
              <CardContent className='flex flex-col gap-4 p-5'>
                <SectionTitle
                  title='Pendaftaran'
                  action={
                    <Chip
                      size='small'
                      color={registration.isOpen ? 'success' : 'default'}
                      variant='tonal'
                      label={registration.isOpen ? 'Dibuka' : 'Ditutup'}
                    />
                  }
                />

                <div className='flex items-end justify-between gap-3'>
                  <div>
                    <Typography variant='h4' className='font-bold'>
                      {formatNumber(registration.registered)}
                      <Typography
                        component='span'
                        variant='body2'
                        color='text.secondary'
                      >
                        {' '}/{' '}
                        {registration.quota > 0
                          ? formatNumber(registration.quota)
                          : '0'}
                      </Typography>
                    </Typography>

                    <Typography variant='caption' color='text.secondary'>
                      Kuota peserta terisi
                    </Typography>
                  </div>

                  <Typography
                    variant='body2'
                    className='font-semibold text-primary'
                  >
                    {Math.round(progress)}%
                  </Typography>
                </div>

                <LinearProgress
                  variant='determinate'
                  value={progress}
                  className='h-2 rounded-full'
                />

                <div className='flex items-center justify-between gap-3'>
                  <div className='flex items-center gap-2'>
                    <i className='tabler-user-check text-lg text-success' />

                    <Typography variant='caption' color='text.secondary'>
                      {registration.quota > 0
                        ? `${remaining} kuota tersisa`
                        : 'Kuota belum diatur'}
                    </Typography>
                  </div>

                  <div className='flex items-center gap-2'>
                    <i className='tabler-user-clock text-lg text-warning' />

                    <Typography variant='caption' color='text.secondary'>
                      {registration.waitingList} antrean
                    </Typography>
                  </div>
                </div>

                <Divider />

                <InfoRow
                  icon='tabler-calendar-time'
                  label='Batas pendaftaran'
                  value={formatDate(registration.closeAt)}
                />
              </CardContent>
            </Card>
          </div>
        </Grid>
      </Grid>
    </Box>
  )
}

export default OverviewTab
