'use client'

import { useMemo, useState } from 'react'

import Link from 'next/link'

import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardHeader from '@mui/material/CardHeader'
import Chip from '@mui/material/Chip'
import CircularProgress from '@mui/material/CircularProgress'
import LinearProgress from '@mui/material/LinearProgress'
import Typography from '@mui/material/Typography'

import CustomTextField from '@core/components/mui/TextField'

import { useParticipantDashboard } from '@/hooks/participant/useParticipantDashboard'

import tableStyles from '@core/styles/table.module.css'

const ParticipantTrainingsTable = () => {
  const { data, loading } = useParticipantDashboard()
  const [search, setSearch] = useState('')

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return data.trainings
    return data.trainings.filter(
      item =>
        item.title.toLowerCase().includes(q) ||
        item.code.toLowerCase().includes(q) ||
        (item.batchLabel ?? '').toLowerCase().includes(q)
    )
  }, [data.trainings, search])

  return (
    <Card>
      <CardHeader
        title='Pelatihan & Sertifikat Saya'
        subheader='Progres sesi, nilai akhir, dan status sertifikat'
        action={
          <CustomTextField
            size='small'
            placeholder='Cari pelatihan...'
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        }
        className='flex-wrap gap-4'
      />
      <div className='overflow-x-auto'>
        <table className={tableStyles.table}>
          <thead>
          <tr>
            <th>Pelatihan</th>
            <th>Progres Sesi</th>
            <th>Nilai</th>
            <th>Sertifikat</th>
            <th align='right'>Aksi</th>
          </tr>
          </thead>
          <tbody>
          {loading ? (
            <tr>
              <td colSpan={5} className='text-center py-8'>
                <CircularProgress size={26} />
              </td>
            </tr>
          ) : rows.length === 0 ? (
            <tr>
              <td colSpan={5} className='text-center py-8'>
                <Typography variant='body2' color='text.secondary'>
                  Belum ada pelatihan yang diikuti.
                </Typography>
              </td>
            </tr>
          ) : (
            rows.map(row => {
              const progress =
                row.totalSessions > 0
                  ? Math.min(100, Math.round((row.completedSessions / row.totalSessions) * 100))
                  : 0

              return (
                <tr key={row.id}>
                  <td>
                    <div className='flex flex-col'>
                      <Typography className='font-medium' color='text.primary'>
                        {row.title}
                      </Typography>
                      <Typography variant='caption' color='text.secondary'>
                        {row.code}
                        {row.batchLabel ? ` • ${row.batchLabel}` : ''}
                      </Typography>
                    </div>
                  </td>
                  <td>
                    <div className='flex items-center gap-3 min-is-44'>
                      <Typography variant='body2' className='font-medium'>
                        {progress}%
                      </Typography>
                      <LinearProgress
                        variant='determinate'
                        value={progress}
                        className='is-full bs-2 rounded-full'
                      />
                      <Typography variant='caption' color='text.secondary'>
                        {row.completedSessions}/{row.totalSessions}
                      </Typography>
                    </div>
                  </td>
                  <td>
                    <Typography variant='body2' className='font-medium'>
                      {row.finalScore !== null ? row.finalScore : '-'}
                    </Typography>
                  </td>
                  <td>
                    <Chip
                      size='small'
                      variant='tonal'
                      color={row.hasCertificate ? 'success' : 'secondary'}
                      label={row.hasCertificate ? 'Tersedia' : 'Belum Terbit'}
                    />
                  </td>
                  <td align='right'>
                    <Button component={Link} href={row.href} size='small' variant='tonal'>
                      Masuk Kelas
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
  )
}

export default ParticipantTrainingsTable
