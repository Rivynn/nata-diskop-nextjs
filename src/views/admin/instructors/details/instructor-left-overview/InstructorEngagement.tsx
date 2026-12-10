'use client'

import Link from 'next/link'

import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import Divider from '@mui/material/Divider'
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'

import type { UseInstructorDetailsReturn } from '@/hooks/instructor/useInstructorDetails'

type Props = {
  instructorId: string
  detailsState: UseInstructorDetailsReturn
}

const formatEngagementType = (type?: string) => {
  switch (type) {
    case 'contract':
      return { label: 'Kontrak', color: 'warning' as const }
    case 'unattached':
      return { label: 'Tidak Terikat', color: 'secondary' as const }
    default:
      return { label: 'Pegawai Tetap', color: 'primary' as const }
  }
}

const formatEngagementStatus = (status?: string) => {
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

const InstructorEngagement = ({ instructorId, detailsState }: Props) => {
  const { detail } = detailsState
  const engagement = detail?.engagement

  const typeCfg = formatEngagementType(engagement?.type)
  const statusCfg = formatEngagementStatus(engagement?.status)

  const startLabel = formatDateShort(engagement?.startDate)
  const endLabel = formatDateShort(engagement?.endDate)
  const periodText =
    startLabel && endLabel
      ? `${startLabel} — ${endLabel}`
      : startLabel
        ? `Mulai ${startLabel}`
        : '-'

  const org = engagement?.organization

  return (
    <Card>
      <CardContent className='flex flex-col gap-6'>
        {/* Header */}
        <div className='flex items-start justify-between gap-4'>
          <div className='flex flex-col gap-1'>
            <Typography variant='h5'>Keterikatan</Typography>
            <Typography variant='body2' color='text.secondary'>
              Informasi hubungan kerja dan keterikatan pelatih.
            </Typography>
          </div>

          <div className='flex bs-10 is-10 items-center justify-center rounded-lg bg-primary/10'>
            <i className='tabler-briefcase text-primary text-xl' />
          </div>
        </div>

        <Divider />

        {/* Employment */}
        <div className='flex flex-col gap-3'>
          <div className='flex items-center justify-between gap-3'>
            <Typography variant='body2' color='text.secondary'>
              Jenis Keterikatan
            </Typography>
            <Chip label={typeCfg.label} size='small' variant='tonal' color={typeCfg.color} />
          </div>

          <div className='flex items-center justify-between gap-3'>
            <Typography variant='body2' color='text.secondary'>
              Periode
            </Typography>
            <Typography variant='body2' className='font-medium'>
              {periodText}
            </Typography>
          </div>

          <div className='flex items-center justify-between gap-3'>
            <Typography variant='body2' color='text.secondary'>
              Status
            </Typography>
            <Chip label={statusCfg.label} size='small' variant='tonal' color={statusCfg.color} />
          </div>
        </div>

        {/* Partner */}
        <div className='flex flex-col gap-3'>
          <Typography variant='body2' className='font-medium'>
            Keterikatan Mitra / Instansi
          </Typography>

          <div className='rounded-lg border border-divider p-4'>
            <div className='flex items-start gap-3'>
              <div className='flex bs-10 is-10 shrink-0 items-center justify-center rounded-lg bg-info/10'>
                <i className='tabler-building-skyscraper text-info text-xl' />
              </div>

              <div className='flex flex-col gap-1 min-is-0'>
                <Typography variant='body2' className='font-medium'>
                  {org?.name || 'Tidak ada mitra / instansi'}
                </Typography>

                <Typography variant='caption' color='text.secondary'>
                  {org
                    ? `${org.type}${org.city && org.city !== '-' ? ` · ${org.city}` : ''}`
                    : 'Pelatih belum memiliki keterikatan dengan mitra atau instansi.'}
                </Typography>
              </div>
            </div>
          </div>
        </div>

        {/* Action */}
        <Button
          component={Link}
          href={`/admin/instructors/${encodeURIComponent(instructorId)}/edit`}
          variant='tonal'
          color='primary'
          startIcon={<i className='tabler-settings' />}
        >
          Kelola Keterikatan
        </Button>
      </CardContent>
    </Card>
  )
}

export default InstructorEngagement
