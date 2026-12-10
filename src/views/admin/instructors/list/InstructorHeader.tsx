'use client'

// MUI Imports
import Card from '@mui/material/Card'
import CardMedia from '@mui/material/CardMedia'
import CardContent from '@mui/material/CardContent'
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import Tooltip from '@mui/material/Tooltip'
import Skeleton from '@mui/material/Skeleton'

// Hook Imports
import { useInstructors, type InstructorHeaderType } from '@/hooks/useInstructors'

export type { InstructorHeaderType }

type InstructorHeaderProps = {
  stats?: InstructorHeaderType
  loading?: boolean
  onResetFilter?: () => void
  onAddInstructor?: () => void
}

const InstructorHeader = ({
                            stats,
                            loading: loadingProp,
                            onResetFilter,
                            onAddInstructor
                          }: InstructorHeaderProps) => {
  const hookState = useInstructors({ skipInitialFetch: Boolean(stats) })

  const data = stats ?? hookState.headerStats
  const loading = loadingProp ?? (!stats && hookState.loading)

  return (
    <Card className='overflow-hidden'>
      {/* Cover */}
      <div className='relative'>
        <CardMedia image={data.coverImg} className='bs-[260px] max-md:bs-[190px]' />

        <div
          className='absolute inset-0 pointer-events-none'
          style={{
            background:
              'linear-gradient(180deg, rgba(0,0,0,0.02) 0%, rgba(0,0,0,0.12) 100%)'
          }}
        />

        <div className='absolute top-4 end-4'>
          <Chip
            size='small'
            variant='filled'
            icon={<i className='tabler-shield-check' />}
            label='DISKOP'
            sx={{
              backgroundColor: 'rgba(255,255,255,0.92)',
              backdropFilter: 'blur(8px)',
              fontWeight: 600,
              boxShadow: '0 4px 14px rgba(0,0,0,0.08)'
            }}
          />
        </div>
      </div>

      {/* Content */}
      <CardContent className='flex gap-5 justify-center flex-col items-center md:items-end md:flex-row !pt-0 md:justify-start'>
        {/* Page Icon */}
        <div className='flex items-center justify-center rounded-bs-md mbs-[-44px] border-[5px] mis-[-5px] border-be-0 border-backgroundPaper bg-backgroundPaper relative z-[1]'>
          <div
            className='flex items-center justify-center bs-[120px] is-[120px] rounded-xl bg-primaryLight'
            style={{
              boxShadow:
                '0 12px 30px rgba(var(--mui-palette-primary-mainChannel) / 0.18)'
            }}
          >
            <div className='flex items-center justify-center bs-[86px] is-[86px] rounded-lg bg-primary'>
              <i className='tabler-chalkboard text-white text-[42px]' />
            </div>
          </div>
        </div>

        {/* Information */}
        <div className='flex is-full justify-start self-end flex-col gap-5 sm:gap-4 sm:flex-row sm:justify-between sm:items-end'>
          <div className='flex flex-col items-center sm:items-start gap-3'>
            <div className='flex items-center gap-2'>
              <Typography variant='h4' className='font-semibold tracking-tight'>
                {data.title}
              </Typography>

              <Tooltip title='Manajemen tenaga pelatih DISKOP'>
                <i className='tabler-info-circle text-textSecondary text-lg cursor-help' />
              </Tooltip>
            </div>

            <div className='flex flex-wrap gap-x-5 gap-y-2 justify-center sm:justify-normal'>
              <div className='flex items-center gap-2'>
                <i className='tabler-map-pin text-textSecondary' />
                <Typography className='font-medium'>{data.location}</Typography>
              </div>

              <div className='flex items-center gap-2'>
                <i className='tabler-school text-textSecondary' />
                <Typography className='font-medium' color='text.secondary'>
                  Tenaga Pelatih DISKOP
                </Typography>
              </div>
            </div>

            <Typography
              variant='body2'
              color='text.secondary'
              className='max-is-[760px] text-center sm:text-start leading-relaxed'
            >
              {data.description}
            </Typography>

            {/* Statistics */}
            {loading ? (
              <div className='flex flex-wrap items-center gap-2 justify-center sm:justify-start'>
                <Skeleton variant='rounded' width={108} height={24} />
                <Skeleton variant='rounded' width={92} height={24} />
                <Skeleton variant='rounded' width={104} height={24} />
                <Skeleton variant='rounded' width={98} height={24} />
                <Skeleton variant='rounded' width={116} height={24} />
              </div>
            ) : (
              <div className='flex flex-wrap items-center gap-2 justify-center sm:justify-start'>
                <Tooltip title='Total tenaga pelatih yang terdaftar'>
                  <Chip
                    size='small'
                    variant='tonal'
                    color='primary'
                    icon={<i className='tabler-users' />}
                    label={`${data.totalInstructors.toLocaleString('id-ID')} Pelatih`}
                    className='font-medium'
                  />
                </Tooltip>

                <Tooltip title='Pelatih yang saat ini aktif'>
                  <Chip
                    size='small'
                    variant='tonal'
                    color='success'
                    icon={<i className='tabler-user-check' />}
                    label={`${data.activeInstructors.toLocaleString('id-ID')} Aktif`}
                    className='font-medium'
                  />
                </Tooltip>

                <Tooltip title='Total bidang keahlian yang tersedia'>
                  <Chip
                    size='small'
                    variant='tonal'
                    color='info'
                    icon={<i className='tabler-sparkles' />}
                    label={`${data.totalExpertise.toLocaleString('id-ID')} Keahlian`}
                    className='font-medium'
                  />
                </Tooltip>

                <Tooltip title={`Rata-rata dari ${data.totalReviews.toLocaleString('id-ID')} evaluasi peserta`}>
                  <Chip
                    size='small'
                    variant='tonal'
                    color='warning'
                    icon={<i className='tabler-star-filled' />}
                    label={`${data.averageRating.toFixed(1)} Rating`}
                    className='font-medium'
                  />
                </Tooltip>

                <Tooltip title='Total pelatihan yang telah ditangani seluruh pelatih'>
                  <Chip
                    size='small'
                    variant='tonal'
                    color='secondary'
                    icon={<i className='tabler-school' />}
                    label={`${data.totalTrainings.toLocaleString('id-ID')} Pelatihan`}
                    className='font-medium'
                  />
                </Tooltip>
              </div>
            )}
          </div>

          {/* Actions */}
          <div className='flex items-center gap-2 self-center sm:self-end'>
            <Button
              variant='outlined'
              color='secondary'
              disabled={loading}
              className='flex gap-2'
              startIcon={<i className='tabler-filter-off' />}
              onClick={onResetFilter}
            >
              Reset Filter
            </Button>

            <Button
              variant='contained'
              disabled={loading}
              className='flex gap-2 shadow-md'
              startIcon={<i className='tabler-user-plus' />}
              onClick={onAddInstructor}
            >
              Tambah Pelatih
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

export default InstructorHeader
