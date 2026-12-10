'use client'

import { useMemo, useState } from 'react'

import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardHeader from '@mui/material/CardHeader'
import Chip from '@mui/material/Chip'
import Grid from '@mui/material/Grid2'
import MenuItem from '@mui/material/MenuItem'
import Rating from '@mui/material/Rating'
import Skeleton from '@mui/material/Skeleton'
import Typography from '@mui/material/Typography'

import CustomAvatar from '@core/components/mui/Avatar'
import CustomTextField from '@core/components/mui/TextField'
import HorizontalWithSubtitle from '@components/card-statistics/HorizontalWithSubtitle'
import type { UserDataType } from '@components/card-statistics/HorizontalWithSubtitle'
import { useTrainerTrainingEvaluations } from '@/hooks/trainer/useTrainerTrainingEvaluations'
import { getInitials } from '@/utils/getInitials'
import tableStyles from '@core/styles/table.module.css'

type Props = {
  trainingId: string
}

const formatDate = (value: string) => {
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return '-'
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  }).format(d)
}

const TrainingEvaluationsView = ({ trainingId }: Props) => {
  const { training, stats, evaluations, loading, error, setError, refetch } =
    useTrainerTrainingEvaluations(trainingId)

  const [ratingFilter, setRatingFilter] = useState<string>('all')
  const [search, setSearch] = useState('')

  const filteredEvaluations = useMemo(() => {
    const q = search.trim().toLowerCase()
    return evaluations.filter(item => {
      if (ratingFilter !== 'all' && Math.round(item.overallRating) !== Number(ratingFilter)) {
        return false
      }
      if (!q) return true

      return [
        item.participantName,
        item.participantCode ?? '',
        item.comment ?? '',
        item.suggestion ?? ''
      ]
        .join(' ')
        .toLowerCase()
        .includes(q)
    })
  }, [evaluations, ratingFilter, search])

  const cards: UserDataType[] = [
    {
      title: 'Rating Keseluruhan',
      stats: `${stats.averageOverallRating} / 5`,
      avatarIcon: 'tabler-star',
      avatarColor: 'warning',
      trend: stats.averageOverallRating >= 4 ? 'positive' : 'negative',
      trendNumber: `${stats.totalRespondents} ulasan`,
      subtitle: 'Rata-rata kepuasan peserta'
    },
    {
      title: 'Rating Instruktur',
      stats: `${stats.averageInstructorRating} / 5`,
      avatarIcon: 'tabler-user-star',
      avatarColor: 'primary',
      trend: 'positive',
      trendNumber: 'Penyampaian',
      subtitle: 'Penilaian penyampaian pelatih'
    },
    {
      title: 'Rating Materi',
      stats: `${stats.averageMaterialRating} / 5`,
      avatarIcon: 'tabler-book-2',
      avatarColor: 'info',
      trend: 'positive',
      trendNumber: 'Kurikulum',
      subtitle: 'Kualitas modul & materi ajar'
    },
    {
      title: 'Tingkat Partisipasi',
      stats: `${stats.responseRate}%`,
      avatarIcon: 'tabler-message-check',
      avatarColor: 'success',
      trend: 'positive',
      trendNumber: `${stats.totalRespondents}/${stats.totalParticipants}`,
      subtitle: 'Peserta mengisi evaluasi'
    }
  ]

  if (loading) {
    return (
      <div className='flex flex-col gap-6'>
        <div className='grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6'>
          {[1, 2, 3, 4].map(i => (
            <Skeleton key={i} variant='rounded' height={104} />
          ))}
        </div>
        <Skeleton variant='rounded' height={380} />
      </div>
    )
  }

  return (
    <div className='flex flex-col gap-6'>
      {error && (
        <Alert
          severity='error'
          onClose={() => setError(null)}
          action={
            <Button color='inherit' size='small' onClick={refetch}>
              Muat Ulang
            </Button>
          }
        >
          {error}
        </Alert>
      )}

      <Grid container spacing={6}>
        {cards.map((item, i) => (
          <Grid key={i} size={{ xs: 12, sm: 6, md: 3 }}>
            <HorizontalWithSubtitle {...item} />
          </Grid>
        ))}
      </Grid>

      <Card
        sx={{
          '& td': {
            whiteSpace: 'normal',
            verticalAlign: 'top'
          },
          '& th': {
            whiteSpace: 'nowrap'
          }
        }}
      >
        <CardHeader
          title='Evaluasi & Umpan Balik Peserta'
          subheader={
            training
              ? `${training.code} • ${training.title}${
                training.batchLabel ? ` (${training.batchLabel})` : ''
              }`
              : undefined
          }
          action={
            <Button
              size='small'
              variant='outlined'
              color='secondary'
              startIcon={<i className='tabler-refresh' />}
              onClick={refetch}
            >
              Segarkan
            </Button>
          }
        />

        <div className='flex flex-col sm:flex-row gap-4 px-6 pb-4'>
          <CustomTextField
            size='small'
            placeholder='Cari peserta, komentar, atau saran...'
            value={search}
            onChange={e => setSearch(e.target.value)}
            className='sm:is-[280px]'
          />

          <CustomTextField
            select
            size='small'
            value={ratingFilter}
            onChange={e => setRatingFilter(e.target.value)}
            className='sm:is-[180px]'
          >
            <MenuItem value='all'>Semua Rating</MenuItem>
            <MenuItem value='5'>5 Bintang</MenuItem>
            <MenuItem value='4'>4 Bintang</MenuItem>
            <MenuItem value='3'>3 Bintang</MenuItem>
            <MenuItem value='2'>2 Bintang</MenuItem>
            <MenuItem value='1'>1 Bintang</MenuItem>
          </CustomTextField>
        </div>

        <div className='overflow-x-auto'>
          <table className={tableStyles.table}>
            <thead>
            <tr>
              <th>Peserta</th>
              <th>Rating</th>
              <th>Rincian</th>
              <th>Komentar & Saran</th>
              <th>Tanggal</th>
            </tr>
            </thead>
            <tbody>
            {filteredEvaluations.length === 0 ? (
              <tr>
                <td colSpan={5} className='text-center'>
                  Belum ada ulasan evaluasi dari peserta
                </td>
              </tr>
            ) : (
              filteredEvaluations.map(ev => (
                <tr key={ev.id}>
                  <td className='py-4'>
                    <div className='flex items-center gap-3 min-is-[200px] max-is-[250px]'>
                      <CustomAvatar src={ev.avatarUrl ?? undefined} size={34} className='shrink-0'>
                        {getInitials(ev.participantName)}
                      </CustomAvatar>
                      <div className='flex flex-col min-w-0'>
                        <Typography
                          color='text.primary'
                          className='font-medium'
                          sx={{ overflowWrap: 'anywhere' }}
                        >
                          {ev.participantName}
                        </Typography>
                        <Typography variant='caption' color='text.secondary' className='truncate'>
                          {ev.participantCode || '-'}
                        </Typography>
                      </div>
                    </div>
                  </td>

                  <td className='py-4'>
                    <div className='flex items-center gap-2 whitespace-nowrap'>
                      <Rating value={ev.overallRating} precision={0.5} size='small' readOnly />
                      <Typography variant='body2' fontWeight={600}>
                        {ev.overallRating.toFixed(1)}
                      </Typography>
                    </div>
                  </td>

                  <td className='py-4'>
                    <div className='flex flex-wrap gap-1 min-is-[180px] max-is-[230px]'>
                      {ev.instructorRating !== null && (
                        <Chip
                          size='small'
                          variant='tonal'
                          color='primary'
                          label={`Pelatih: ${ev.instructorRating}`}
                        />
                      )}
                      {ev.materialRating !== null && (
                        <Chip
                          size='small'
                          variant='tonal'
                          color='info'
                          label={`Materi: ${ev.materialRating}`}
                        />
                      )}
                      {ev.facilityRating !== null && (
                        <Chip
                          size='small'
                          variant='tonal'
                          color='secondary'
                          label={`Fasilitas: ${ev.facilityRating}`}
                        />
                      )}
                    </div>
                  </td>

                  <td className='py-4'>
                    <div className='flex flex-col gap-1.5 min-is-[260px] max-is-[400px]'>
                      {ev.title && (
                        <Typography
                          variant='subtitle2'
                          color='text.primary'
                          className='font-semibold whitespace-normal'
                          sx={{ overflowWrap: 'anywhere' }}
                        >
                          {ev.title}
                        </Typography>
                      )}
                      <Typography
                        variant='body2'
                        color={ev.comment ? 'text.primary' : 'text.secondary'}
                        className='whitespace-normal leading-relaxed'
                        sx={{ overflowWrap: 'anywhere', whiteSpace: 'pre-line' }}
                      >
                        {ev.comment || '—'}
                      </Typography>
                      {ev.suggestion && (
                        <div className='rounded-md bg-actionHover px-2.5 py-1.5 border-is-2 border-primary'>
                          <Typography
                            variant='caption'
                            color='text.secondary'
                            className='block whitespace-normal leading-relaxed'
                            sx={{ overflowWrap: 'anywhere' }}
                          >
                            <span className='font-medium text-textPrimary'>Saran:</span>{' '}
                            {ev.suggestion}
                          </Typography>
                        </div>
                      )}
                    </div>
                  </td>

                  <td className='py-4 whitespace-nowrap'>
                    <Typography variant='body2' color='text.secondary' className='whitespace-nowrap'>
                      {formatDate(ev.submittedAt)}
                    </Typography>
                  </td>
                </tr>
              ))
            )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}

export default TrainingEvaluationsView
