'use client'

import { useMemo, useState } from 'react'

import Avatar from '@mui/material/Avatar'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import Divider from '@mui/material/Divider'
import Grid from '@mui/material/Grid2'
import Rating from '@mui/material/Rating'
import Typography from '@mui/material/Typography'

import CustomTextField from '@core/components/mui/TextField'
import type { VendorOverviewDTO } from '@/services/vendor/vendor-portal.service'
import VendorUnlinkedNotice from './VendorUnlinkedNotice'

type Props = {
  data: VendorOverviewDTO
}

export default function VendorInstructorsView({ data }: Props) {
  const [search, setSearch] = useState('')

  const filteredTrainers = useMemo(() => {
    const q = search.trim().toLowerCase()

    return data.trainers.filter(tr => {
      if (!q) return true

      return (
        tr.fullName.toLowerCase().includes(q) ||
        (tr.specialization ?? '').toLowerCase().includes(q) ||
        (tr.trainerCode ?? '').toLowerCase().includes(q) ||
        tr.expertises.some(e => e.toLowerCase().includes(q))
      )
    })
  }, [data.trainers, search])

  if (!data.linked || !data.company) {
    return <VendorUnlinkedNotice email={data.user.email} />
  }

  return (
    <div className='flex flex-col gap-6'>
      <div className='flex flex-wrap items-center justify-between gap-3'>
        <div>
          <Typography variant='h4' className='font-bold'>
            Monitoring Instruktur Mitra
          </Typography>
          <Typography variant='body2' color='text.secondary'>
            Pantau aktivitas mengajar, rating performa, dan ulasan untuk instruktur yang terikat dengan {data.company.companyName}
          </Typography>
        </div>

        <CustomTextField
          size='small'
          placeholder='Cari nama, kode, atau keahlian instruktur...'
          value={search}
          onChange={e => setSearch(e.target.value)}
          className='min-is-[260px]'
        />
      </div>

      {filteredTrainers.length === 0 ? (
        <Card>
          <CardContent className='py-12 text-center'>
            <i className='tabler-chalkboard-off text-4xl text-textDisabled' />
            <Typography variant='h6' className='mt-2 font-semibold'>
              Belum Ada Instruktur Mitra Terikat
            </Typography>
            <Typography variant='body2' color='text.secondary' className='mt-1'>
              Belum ada profil instruktur yang ditautkan ke perusahaan Anda.
            </Typography>
          </CardContent>
        </Card>
      ) : (
        <Grid container spacing={5}>
          {filteredTrainers.map(tr => (
            <Grid key={tr.id} size={{ xs: 12, lg: 6 }}>
              <Card className='h-full'>
                <CardContent className='flex flex-col gap-4 p-5'>
                  <div className='flex flex-wrap items-start justify-between gap-3'>
                    <div className='flex items-start gap-3'>
                      <Avatar src={tr.avatarUrl ?? undefined} sx={{ width: 52, height: 52 }}>
                        {tr.fullName.slice(0, 1).toUpperCase()}
                      </Avatar>
                      <div>
                        <div className='flex flex-wrap items-center gap-1.5'>
                          {tr.trainerCode ? (
                            <Chip size='small' variant='outlined' label={tr.trainerCode} />
                          ) : null}
                          <Chip
                            size='small'
                            color={tr.engagementStatus === 'ACTIVE' ? 'success' : 'warning'}
                            variant='tonal'
                            label={tr.engagementStatus}
                          />
                          {tr.isVerified ? (
                            <Chip size='small' color='info' variant='tonal' label='Terverifikasi' />
                          ) : null}
                        </div>
                        <Typography variant='h6' className='mt-1 font-bold'>
                          {tr.fullName}
                        </Typography>
                        <Typography variant='body2' color='text.secondary'>
                          {tr.specialization || tr.position || 'Instruktur Pelatihan'}
                        </Typography>
                      </div>
                    </div>

                    <div className='text-right'>
                      <div className='flex items-center justify-end gap-1'>
                        <Rating value={tr.rating} precision={0.1} readOnly size='small' />
                        <Typography variant='subtitle2' className='font-bold'>
                          {tr.rating.toFixed(1)}
                        </Typography>
                      </div>
                      <Typography variant='caption' color='text.secondary'>
                        {tr.totalReviews} ulasan · {tr.assignedTrainings.length} kelas
                      </Typography>
                    </div>
                  </div>

                  {tr.expertises.length > 0 ? (
                    <div className='flex flex-wrap gap-1.5'>
                      {tr.expertises.map(exp => (
                        <Chip key={exp} size='small' variant='outlined' label={exp} />
                      ))}
                    </div>
                  ) : null}

                  <Divider />

                  <div>
                    <Typography variant='subtitle2' className='mb-2 font-bold'>
                      Kelas yang Diampu ({tr.assignedTrainings.length})
                    </Typography>
                    {tr.assignedTrainings.length === 0 ? (
                      <Typography variant='caption' color='text.disabled'>
                        Belum ditugaskan ke kelas pelatihan.
                      </Typography>
                    ) : (
                      <div className='flex flex-col gap-2'>
                        {tr.assignedTrainings.slice(0, 4).map(cls => (
                          <div
                            key={cls.id}
                            className='flex items-center justify-between gap-2 rounded-lg border border-divider/80 px-3 py-2'
                          >
                            <div className='min-w-0'>
                              <Typography variant='body2' className='truncate font-medium'>
                                {cls.title}
                              </Typography>
                              <Typography variant='caption' color='text.secondary'>
                                {cls.code}
                                {cls.isLead ? ' · Instruktur Utama' : ' · Co-Instruktur'}
                              </Typography>
                            </div>
                            <Chip size='small' variant='tonal' color='primary' label={cls.status} />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {tr.recentReviews.length > 0 ? (
                    <>
                      <Divider />
                      <div>
                        <Typography variant='subtitle2' className='mb-2 font-bold'>
                          Ulasan & Evaluasi Terbaru
                        </Typography>
                        <div className='flex flex-col gap-2'>
                          {tr.recentReviews.slice(0, 2).map(rev => (
                            <div
                              key={rev.id}
                              className='rounded-lg bg-actionHover/40 p-3 text-sm'
                            >
                              <div className='mb-1 flex items-center justify-between'>
                                <span className='font-semibold'>
                                  {rev.reviewerName || rev.evaluatorSource}
                                </span>
                                <Chip size='small' color='warning' label={`★ ${rev.rating}`} />
                              </div>
                              <Typography variant='caption' color='text.secondary' className='block'>
                                {rev.comment || rev.title || '-'}
                              </Typography>
                            </div>
                          ))}
                        </div>
                      </div>
                    </>
                  ) : null}
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}
    </div>
  )
}
