'use client'

import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import Divider from '@mui/material/Divider'
import Typography from '@mui/material/Typography'

import CustomAvatar from '@core/components/mui/Avatar'
import type { UseInstructorDetailsReturn } from '@/hooks/instructor/useInstructorDetails'

type Props = {
  detailsState?: UseInstructorDetailsReturn
}

const ALLOWED_CHIP_COLORS = new Set([
  'primary',
  'secondary',
  'error',
  'warning',
  'info',
  'success'
])

const toChipColor = (color?: string) =>
  color && ALLOWED_CHIP_COLORS.has(color)
    ? (color as 'primary' | 'secondary' | 'error' | 'warning' | 'info' | 'success')
    : 'primary'

const formatEngagementTypeLabel = (type?: string) => {
  switch (type) {
    case 'contract':
      return { label: 'Kontrak', color: 'warning' as const }
    case 'unattached':
      return { label: 'Tidak Terikat', color: 'secondary' as const }
    default:
      return { label: 'Pegawai Tetap', color: 'primary' as const }
  }
}

const formatEngagementStatusLabel = (status?: string) => {
  switch (status) {
    case 'inactive':
      return { label: 'Tidak Aktif', color: 'warning' as const }
    case 'ended':
      return { label: 'Berakhir', color: 'error' as const }
    default:
      return { label: 'Aktif', color: 'success' as const }
  }
}

const formatDateShort = (iso?: string | null) => {
  if (!iso) return null
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return null

  return date.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  })
}

const InstructorDetails = ({ detailsState }: Props) => {
  const detail = detailsState?.detail

  const name = detail?.fullName || '-'
  const username = detail?.username ? `@${detail.username}` : '-'
  const code = detail?.trainerCode || detail?.id || '-'
  const avatar = detail?.avatarUrl || '/images/avatars/default.png'
  const position =
    detail?.professional.position || detail?.professional.specialization || 'Pelatih'
  const isActive = detail?.isActive ?? false

  const totalTrainings = detail?.stats.totalTrainings ?? 0
  const totalParticipants = detail?.stats.totalParticipants ?? 0
  const rating = detail?.stats.rating ?? 0
  const totalReviews = detail?.stats.totalReviews ?? 0
  const expertises = detail?.expertises ?? []

  const engagementType = formatEngagementTypeLabel(detail?.engagement.type)
  const engagementStatus = formatEngagementStatusLabel(detail?.engagement.status)
  const startLabel = formatDateShort(detail?.engagement.startDate)
  const endLabel = formatDateShort(detail?.engagement.endDate)
  const periodText =
    startLabel && endLabel
      ? `${startLabel} — ${endLabel}`
      : startLabel
        ? `Mulai ${startLabel}`
        : '-'

  const organization = detail?.engagement.organization

  return (
    <Card>
      <CardContent className='flex flex-col pbs-10 gap-7'>
        {/* PROFILE */}
        <div className='flex flex-col items-center gap-5'>
          <div className='relative'>
            <div className='absolute -inset-1 rounded-full bg-primary/10 blur-md' />

            <CustomAvatar
              src={avatar}
              variant='rounded'
              alt={name}
              size={116}
              className='relative ring-4 ring-background'
            />
          </div>

          <div className='flex flex-col items-center text-center gap-1.5'>
            <div className='flex flex-wrap items-center justify-center gap-2'>
              <Typography variant='h5'>{name}</Typography>

              <Chip
                label={isActive ? 'Aktif' : 'Nonaktif'}
                variant='tonal'
                color={isActive ? 'success' : 'secondary'}
                size='small'
              />
            </div>

            <Typography variant='body2' color='text.secondary'>
              {username}
            </Typography>

            <Typography variant='body2' color='text.secondary'>
              {position}
            </Typography>

            <Typography variant='caption' color='text.disabled' className='mbe-1'>
              ID Pelatih #{code}
            </Typography>
          </div>
        </div>

        {/* QUICK STATISTICS */}
        <div className='grid grid-cols-3 rounded-lg border border-divider overflow-hidden'>
          <div className='flex flex-col items-center gap-2 p-4'>
            <CustomAvatar variant='rounded' skin='light' color='primary' size={38}>
              <i className='tabler-school text-lg' />
            </CustomAvatar>

            <div className='flex flex-col items-center'>
              <Typography variant='h6'>{totalTrainings}</Typography>
              <Typography variant='caption' color='text.secondary'>
                Pelatihan
              </Typography>
            </div>
          </div>

          <div className='flex flex-col items-center gap-2 p-4 border-is border-divider'>
            <CustomAvatar variant='rounded' skin='light' color='info' size={38}>
              <i className='tabler-users text-lg' />
            </CustomAvatar>

            <div className='flex flex-col items-center'>
              <Typography variant='h6'>{totalParticipants}</Typography>
              <Typography variant='caption' color='text.secondary'>
                Peserta
              </Typography>
            </div>
          </div>

          <div className='flex flex-col items-center gap-2 p-4 border-is border-divider'>
            <CustomAvatar variant='rounded' skin='light' color='warning' size={38}>
              <i className='tabler-star-filled text-lg' />
            </CustomAvatar>

            <div className='flex flex-col items-center'>
              <Typography variant='h6'>{rating.toFixed(1)}</Typography>
              <Typography variant='caption' color='text.secondary'>
                Rating
              </Typography>
            </div>
          </div>
        </div>

        {/* DETAIL PELATIH */}
        <div className='flex flex-col gap-4'>
          <div className='flex items-center justify-between'>
            <Typography variant='h6'>Detail Pelatih</Typography>
            <i className='tabler-user text-textSecondary' />
          </div>

          <Divider />

          <div className='flex flex-col gap-3'>
            <div className='flex items-start justify-between gap-4'>
              <Typography variant='body2' color='text.secondary'>
                Username
              </Typography>
              <Typography variant='body2' className='font-medium text-end'>
                {username}
              </Typography>
            </div>

            <div className='flex items-start justify-between gap-4'>
              <Typography variant='body2' color='text.secondary'>
                Jabatan
              </Typography>
              <Typography variant='body2' className='font-medium text-end'>
                {position}
              </Typography>
            </div>

            <div className='flex items-center justify-between gap-4'>
              <Typography variant='body2' color='text.secondary'>
                Status
              </Typography>
              <Chip
                label={isActive ? 'Aktif' : 'Nonaktif'}
                variant='tonal'
                color={isActive ? 'success' : 'secondary'}
                size='small'
              />
            </div>

            <div className='flex items-center justify-between gap-4'>
              <Typography variant='body2' color='text.secondary'>
                Evaluasi
              </Typography>
              <div className='flex items-center gap-1'>
                <i className='tabler-star-filled text-warning' />
                <Typography variant='body2' className='font-medium'>
                  {rating.toFixed(1)}
                </Typography>
                <Typography variant='caption' color='text.secondary'>
                  ({totalReviews})
                </Typography>
              </div>
            </div>
          </div>
        </div>

        {/* KEAHLIAN */}
        <div className='flex flex-col gap-4'>
          <div className='flex items-center justify-between gap-3'>
            <div>
              <Typography variant='h6'>Keahlian</Typography>
              <Typography variant='caption' color='text.secondary'>
                Kompetensi utama pelatih
              </Typography>
            </div>

            <Chip
              label={`${expertises.length} keahlian`}
              size='small'
              variant='tonal'
              color='primary'
            />
          </div>

          <Divider />

          {expertises.length > 0 ? (
            <div className='flex flex-wrap gap-2'>
              {expertises.map(exp => (
                <Chip
                  key={exp.id}
                  label={exp.name}
                  variant='tonal'
                  color={toChipColor(exp.color)}
                  size='small'
                />
              ))}
            </div>
          ) : (
            <Typography variant='body2' color='text.secondary'>
              Belum ada keahlian terdaftar.
            </Typography>
          )}
        </div>

        {/* KETERIKATAN */}
        <div className='flex flex-col gap-4'>
          <div className='flex items-center justify-between gap-3'>
            <div>
              <Typography variant='h6'>Keterikatan</Typography>
              <Typography variant='caption' color='text.secondary'>
                Hubungan kerja dan kemitraan
              </Typography>
            </div>

            <div className='flex bs-9 is-9 items-center justify-center rounded-lg bg-primary/10'>
              <i className='tabler-briefcase text-primary' />
            </div>
          </div>

          <Divider />

          <div className='flex flex-col gap-3'>
            <div className='flex items-center justify-between gap-4'>
              <Typography variant='body2' color='text.secondary'>
                Jenis Keterikatan
              </Typography>
              <Chip
                label={engagementType.label}
                size='small'
                variant='tonal'
                color={engagementType.color}
              />
            </div>

            <div className='flex items-start justify-between gap-4'>
              <Typography variant='body2' color='text.secondary'>
                Periode
              </Typography>
              <Typography variant='body2' className='font-medium text-end'>
                {periodText}
              </Typography>
            </div>

            <div className='flex items-center justify-between gap-4'>
              <Typography variant='body2' color='text.secondary'>
                Status Keterikatan
              </Typography>
              <Chip
                label={engagementStatus.label}
                size='small'
                variant='tonal'
                color={engagementStatus.color}
              />
            </div>
          </div>

          <div className='flex flex-col gap-3'>
            <Typography variant='body2' className='font-medium'>
              Keterikatan Mitra / Instansi
            </Typography>

            <div className='rounded-lg border border-divider p-3.5'>
              <div className='flex items-start gap-3'>
                <CustomAvatar variant='rounded' skin='light' color='info' size={38}>
                  <i className='tabler-building-skyscraper' />
                </CustomAvatar>

                <div className='flex flex-col gap-1 min-is-0'>
                  <Typography variant='body2' className='font-medium'>
                    {organization?.name || 'Tidak ada mitra / instansi'}
                  </Typography>

                  <Typography variant='caption' color='text.secondary'>
                    {organization
                      ? `${organization.type}${organization.city && organization.city !== '-' ? ` · ${organization.city}` : ''}`
                      : 'Pelatih belum memiliki keterikatan dengan mitra atau instansi.'}
                  </Typography>
                </div>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

export default InstructorDetails
