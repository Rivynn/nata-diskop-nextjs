'use client'

import { useMemo, useState } from 'react'

import Link from 'next/link'

import Avatar from '@mui/material/Avatar'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import LinearProgress from '@mui/material/LinearProgress'
import MenuItem from '@mui/material/MenuItem'
import Typography from '@mui/material/Typography'

import CustomTextField from '@core/components/mui/TextField'
import type { VendorOverviewDTO } from '@/services/vendor/vendor-portal.service'
import VendorUnlinkedNotice from './VendorUnlinkedNotice'

import tableStyles from '@core/styles/table.module.css'

type Props = {
  data: VendorOverviewDTO
}

function formatDateId(iso: string | null): string {
  if (!iso) return 'Belum dijadwalkan'

  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  }).format(new Date(iso))
}

export default function VendorTrainingsView({ data }: Props) {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')

  const filteredTrainings = useMemo(() => {
    const q = search.trim().toLowerCase()

    return data.trainings.filter(t => {
      if (statusFilter !== 'all' && t.status !== statusFilter) return false
      if (!q) return true

      return (
        t.title.toLowerCase().includes(q) ||
        t.code.toLowerCase().includes(q) ||
        (t.categoryName ?? '').toLowerCase().includes(q) ||
        t.instructors.some(i => i.fullName.toLowerCase().includes(q))
      )
    })
  }, [data.trainings, search, statusFilter])

  if (!data.linked || !data.company) {
    return <VendorUnlinkedNotice email={data.user.email} />
  }

  return (
    <div className='flex flex-col gap-6'>
      <div className='flex flex-wrap items-center justify-between gap-3'>
        <div>
          <Typography variant='h4' className='font-bold'>
            Monitoring Pelatihan Kolaborasi
          </Typography>
          <Typography variant='body2' color='text.secondary'>
            Program pelatihan kerja sama dan kelas yang diampu oleh instruktur terikat {data.company.companyName}
          </Typography>
        </div>
        <Button
          component={Link}
          href='/vendor/graduates'
          variant='contained'
          startIcon={<i className='tabler-trophy' />}
        >
          Rekap Lulusan Terbaik
        </Button>
      </div>

      <Card>
        <CardContent className='flex flex-wrap items-center justify-between gap-3 border-b border-divider'>
          <div className='flex flex-wrap items-center gap-3'>
            <CustomTextField
              size='small'
              placeholder='Cari judul, kode pelatihan, atau instruktur...'
              value={search}
              onChange={e => setSearch(e.target.value)}
              className='min-is-[260px]'
            />
            <CustomTextField
              select
              size='small'
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              className='min-is-[160px]'
            >
              <MenuItem value='all'>Semua Status</MenuItem>
              <MenuItem value='OPEN'>Pendaftaran Dibuka</MenuItem>
              <MenuItem value='ONGOING'>Sedang Berjalan</MenuItem>
              <MenuItem value='COMPLETED'>Selesai</MenuItem>
              <MenuItem value='CANCELLED'>Dibatalkan</MenuItem>
            </CustomTextField>
          </div>

          <Typography variant='body2' color='text.secondary'>
            Menampilkan <strong>{filteredTrainings.length}</strong> pelatihan
          </Typography>
        </CardContent>

        <div className='overflow-x-auto'>
          <table className={tableStyles.table}>
            <thead>
              <tr>
                <th>Pelatihan</th>
                <th>Instruktur Terkait</th>
                <th>Progres Sesi</th>
                <th>Peserta & Kelulusan</th>
                <th>Rata-rata Skor</th>
                <th className='text-right'>Rekap</th>
              </tr>
            </thead>
            <tbody>
              {filteredTrainings.length === 0 ? (
                <tr>
                  <td colSpan={6} className='py-10 text-center text-textSecondary'>
                    Tidak ada pelatihan yang sesuai filter.
                  </td>
                </tr>
              ) : (
                filteredTrainings.map(t => {
                  const pct =
                    t.totalSessions > 0
                      ? Math.round((t.completedSessions / t.totalSessions) * 100)
                      : 0

                  return (
                    <tr key={t.id}>
                      <td>
                        <div className='flex flex-col gap-1'>
                          <div className='flex flex-wrap items-center gap-1.5'>
                            <Chip size='small' variant='outlined' label={t.code} />
                            <Chip
                              size='small'
                              color={
                                t.status === 'COMPLETED'
                                  ? 'success'
                                  : t.status === 'ONGOING'
                                    ? 'info'
                                    : 'primary'
                              }
                              variant='tonal'
                              label={t.status}
                            />
                            {t.isDirectVendor ? (
                              <Chip size='small' color='warning' variant='tonal' label='Mitra Langsung' />
                            ) : null}
                          </div>
                          <Typography variant='subtitle2' className='font-bold'>
                            {t.title}
                          </Typography>
                          <Typography variant='caption' color='text.secondary'>
                            {formatDateId(t.startDate)} – {formatDateId(t.endDate)} · {t.method}
                          </Typography>
                        </div>
                      </td>
                      <td>
                        <div className='flex flex-col gap-1.5'>
                          {t.instructors.length === 0 ? (
                            <Typography variant='caption' color='text.disabled'>
                              Belum ada instruktur
                            </Typography>
                          ) : (
                            t.instructors.map(inst => (
                              <div key={inst.id} className='flex items-center gap-2'>
                                <Avatar
                                  src={inst.avatarUrl ?? undefined}
                                  sx={{ width: 26, height: 26 }}
                                >
                                  {inst.fullName.slice(0, 1).toUpperCase()}
                                </Avatar>
                                <span className='text-sm'>{inst.fullName}</span>
                                {inst.isVendorTrainer ? (
                                  <Chip size='small' color='info' variant='tonal' label='Mitra' />
                                ) : null}
                              </div>
                            ))
                          )}
                        </div>
                      </td>
                      <td className='min-is-[150px]'>
                        <div className='flex justify-between text-xs text-textSecondary mb-1'>
                          <span>
                            {t.completedSessions}/{t.totalSessions} sesi
                          </span>
                          <span>{pct}%</span>
                        </div>
                        <LinearProgress
                          variant='determinate'
                          value={pct}
                          className='h-1.5 rounded-full'
                        />
                      </td>
                      <td>
                        <Typography variant='body2' className='font-medium'>
                          {t.passedCount} lulus / {t.totalParticipants} peserta
                        </Typography>
                        <Typography variant='caption' color='text.secondary'>
                          {t.certificatesCount} sertifikat terbit
                        </Typography>
                      </td>
                      <td>
                        {t.averageScore !== null ? (
                          <Chip
                            size='small'
                            color='primary'
                            variant='tonal'
                            label={t.averageScore.toFixed(1)}
                            className='font-semibold'
                          />
                        ) : (
                          <Typography variant='caption' color='text.disabled'>
                            Belum dinilai
                          </Typography>
                        )}
                      </td>
                      <td className='text-right'>
                        <Button
                          component={Link}
                          href={`/vendor/graduates?trainingId=${encodeURIComponent(t.id)}`}
                          size='small'
                          variant='outlined'
                          endIcon={<i className='tabler-arrow-up-right' />}
                        >
                          Lulusan
                        </Button>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
