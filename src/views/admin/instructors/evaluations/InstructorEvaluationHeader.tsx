'use client'

import Link from 'next/link'

// MUI Imports
import Avatar from '@mui/material/Avatar'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import Divider from '@mui/material/Divider'
import Rating from '@mui/material/Rating'
import Skeleton from '@mui/material/Skeleton'
import Typography from '@mui/material/Typography'

// Hook Imports
import {
  useInstructorEvaluations,
  type InstructorEvaluationProfileDTO
} from '@/hooks/useInstructorEvaluations'

type Props = {
  instructorId: string
  instructor?: InstructorEvaluationProfileDTO | null
  loading?: boolean
}

const InstructorEvaluationHeader = ({
                                      instructorId,
                                      instructor: instructorProp,
                                      loading: loadingProp
                                    }: Props) => {
  const hookState = useInstructorEvaluations(instructorId, 'peserta')

  const instructor = instructorProp ?? hookState.instructor
  const loading = loadingProp ?? (!instructorProp && hookState.loading)

  if (loading && !instructor) {
    return (
      <Card className='overflow-hidden'>
        <div className='bs-1 bg-primary opacity-80' />
        <CardContent className='p-6 flex flex-col gap-5'>
          <div className='flex items-center gap-5'>
            <Skeleton variant='circular' width={72} height={72} />
            <div className='flex flex-col gap-2 flex-1'>
              <Skeleton variant='text' width={220} height={32} />
              <Skeleton variant='text' width={140} height={20} />
              <Skeleton variant='rounded' width={180} height={24} />
            </div>
          </div>
          <Divider />
          <div className='flex gap-8'>
            <Skeleton variant='rounded' width={130} height={38} />
            <Skeleton variant='rounded' width={110} height={38} />
            <Skeleton variant='rounded' width={110} height={38} />
          </div>
        </CardContent>
      </Card>
    )
  }

  if (!instructor) {
    return (
      <Card className='overflow-hidden'>
        <CardContent className='p-6'>
          <Typography color='text.secondary'>
            Data pelatih tidak ditemukan.
          </Typography>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className='overflow-hidden'>
      <div className='bs-1 bg-primary opacity-80' />

      <CardContent className='p-6'>
        <div className='flex flex-col gap-6'>
          <div className='flex flex-col sm:flex-row sm:items-center gap-5'>
            <div className='relative shrink-0'>
              <div className='absolute -inset-1 rounded-full bg-primary/10' />
              <Avatar
                src={instructor.avatar}
                alt={instructor.name}
                sx={{
                  width: 72,
                  height: 72,
                  position: 'relative',
                  border: '3px solid var(--mui-palette-background-paper)'
                }}
              />
              {instructor.status === 'active' && (
                <span
                  className='absolute bottom-0 end-0 block bs-4 is-4 rounded-full bg-success border-2 border-backgroundPaper'
                  title='Pelatih aktif'
                />
              )}
            </div>

            <div className='flex flex-col gap-1 min-is-0 flex-1'>
              <div className='flex flex-wrap items-center gap-2'>
                <Typography variant='h5' className='font-semibold'>
                  {instructor.name}
                </Typography>

                <Chip
                  label={instructor.status === 'active' ? 'Aktif' : 'Nonaktif'}
                  size='small'
                  variant='tonal'
                  color={instructor.status === 'active' ? 'success' : 'secondary'}
                />
              </div>

              {instructor.username && (
                <Typography variant='body2' color='text.secondary'>
                  {instructor.username}
                </Typography>
              )}

              <div className='flex flex-wrap items-center gap-2 mt-2'>
                <span className='inline-flex items-center gap-1.5 text-sm text-textSecondary'>
                  <i className='tabler-chalkboard text-[17px]' />
                  {instructor.position}
                </span>

                {instructor.expertise.length > 0 && (
                  <>
                    <span className='text-textDisabled'>•</span>
                    {instructor.expertise.map(exp => (
                      <Chip
                        key={exp}
                        label={exp}
                        size='small'
                        variant='tonal'
                        color='primary'
                      />
                    ))}
                  </>
                )}
              </div>
            </div>

            <Link href={`/admin/instructors/${instructor.id}`} className='shrink-0'>
              <Button variant='tonal' startIcon={<i className='tabler-user' />}>
                Lihat Profil
              </Button>
            </Link>
          </div>

          <Divider />

          <div className='flex flex-wrap items-center gap-x-8 gap-y-4'>
            <div className='flex items-center gap-2'>
              <div className='flex items-center justify-center bs-9 is-9 rounded-lg bg-warning/10'>
                <i className='tabler-star-filled text-warning text-[19px]' />
              </div>
              <div className='flex flex-col'>
                <div className='flex items-center gap-1.5'>
                  <Typography variant='body2' className='font-semibold'>
                    {instructor.rating.toFixed(1)}
                  </Typography>
                  <Rating
                    value={instructor.rating}
                    precision={0.1}
                    readOnly
                    size='small'
                    sx={{ '& .MuiRating-icon': { fontSize: '1rem' } }}
                    emptyIcon={<i className='tabler-star-filled text-[16px]' />}
                  />
                </div>
                <Typography variant='caption' color='text.secondary'>
                  {instructor.totalReviews.toLocaleString('id-ID')} evaluasi
                </Typography>
              </div>
            </div>

            <div className='flex items-center gap-2'>
              <div className='flex items-center justify-center bs-9 is-9 rounded-lg bg-primary/10'>
                <i className='tabler-school text-primary text-[19px]' />
              </div>
              <div className='flex flex-col'>
                <Typography variant='body2' className='font-semibold'>
                  {instructor.totalTrainings.toLocaleString('id-ID')}
                </Typography>
                <Typography variant='caption' color='text.secondary'>
                  Pelatihan
                </Typography>
              </div>
            </div>

            <div className='flex items-center gap-2'>
              <div className='flex items-center justify-center bs-9 is-9 rounded-lg bg-info/10'>
                <i className='tabler-users text-info text-[19px]' />
              </div>
              <div className='flex flex-col'>
                <Typography variant='body2' className='font-semibold'>
                  {instructor.totalParticipants.toLocaleString('id-ID')}
                </Typography>
                <Typography variant='caption' color='text.secondary'>
                  Peserta
                </Typography>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

export default InstructorEvaluationHeader
