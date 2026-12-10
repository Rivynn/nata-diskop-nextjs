'use client'

import Alert from '@mui/material/Alert'
import Card from '@mui/material/Card'
import CardHeader from '@mui/material/CardHeader'
import Chip from '@mui/material/Chip'
import Skeleton from '@mui/material/Skeleton'
import Typography from '@mui/material/Typography'

import tableStyles from '@core/styles/table.module.css'
import type { PasswordHistoryItem } from '@/hooks/account/usePasswordHistory'

type Props = {
  items: PasswordHistoryItem[]
  loading: boolean
  error: string | null
}

function formatSourceLabel(source: string): {
  label: string
  color: 'primary' | 'info' | 'warning' | 'secondary'
} {
  switch (source) {
    case 'INITIAL_SET':
      return { label: 'Kata Sandi Awal', color: 'info' }
    case 'FORGOT_PASSWORD':
      return { label: 'Reset Lupa Sandi', color: 'warning' }
    case 'ADMIN_RESET':
      return { label: 'Reset Admin', color: 'warning' }
    case 'SELF_UPDATE':
    default:
      return { label: 'Diubah Mandiri', color: 'primary' }
  }
}

function getBrowserIconClass(browser: string | null): string {
  const lower = (browser || '').toLowerCase()

  if (lower.includes('edge')) return 'tabler-brand-edge'
  if (lower.includes('firefox')) return 'tabler-brand-firefox'
  if (lower.includes('chrome')) return 'tabler-brand-chrome'
  if (lower.includes('safari')) return 'tabler-brand-safari'
  if (lower.includes('opera')) return 'tabler-brand-opera'

  return 'tabler-world'
}

function formatChangedDate(isoString: string): string {
  const date = new Date(isoString)

  if (Number.isNaN(date.getTime())) return '-'

  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(date)
}

const PasswordHistoryCard = ({ items, loading, error }: Props) => {
  return (
    <Card>
      <CardHeader
        title='Riwayat Perubahan Kata Sandi'
        subheader='Catatan perubahan kata sandi akun Anda tanpa menampilkan isi kata sandi.'
      />

      {error && (
        <div className='px-6 pb-4'>
          <Alert severity='error' variant='outlined'>
            {error}
          </Alert>
        </div>
      )}

      <div className='overflow-x-auto'>
        <table className={tableStyles.table}>
          <thead>
          <tr>
            <th>Aktivitas</th>
            <th>Browser &amp; Perangkat</th>
            <th>Lokasi</th>
            <th>Waktu Perubahan</th>
          </tr>
          </thead>

          <tbody>
          {loading ? (
            Array.from({ length: 3 }).map((_, index) => (
              <tr key={index}>
                <td>
                  <Skeleton variant='text' width={180} />
                </td>
                <td>
                  <Skeleton variant='text' width={150} />
                </td>
                <td>
                  <Skeleton variant='text' width={130} />
                </td>
                <td>
                  <Skeleton variant='text' width={120} />
                </td>
              </tr>
            ))
          ) : items.length === 0 ? (
            <tr>
              <td colSpan={4}>
                <Typography variant='body2' color='text.secondary' className='py-4 text-center'>
                  Belum ada riwayat perubahan kata sandi tercatat.
                </Typography>
              </td>
            </tr>
          ) : (
            items.map(item => {
              const badge = formatSourceLabel(item.source)
              const deviceSummary = [item.device, item.ipAddress].filter(Boolean).join(' • ')

              return (
                <tr key={item.id}>
                  <td>
                    <div className='flex flex-col gap-1'>
                      <div className='flex items-center gap-2'>
                        <Typography className='font-medium' color='text.primary'>
                          {item.note || 'Kata sandi akun diperbarui'}
                        </Typography>
                        <Chip size='small' variant='tonal' color={badge.color} label={badge.label} />
                      </div>
                    </div>
                  </td>

                  <td>
                    <div className='flex items-center gap-2.5'>
                      <i className={`${getBrowserIconClass(item.browser)} text-[22px] text-textSecondary`} />
                      <div className='flex flex-col'>
                        <Typography color='text.primary'>{item.browser || 'Browser Web'}</Typography>
                        {deviceSummary && (
                          <Typography variant='caption' color='text.secondary'>
                            {deviceSummary}
                          </Typography>
                        )}
                      </div>
                    </div>
                  </td>

                  <td>
                    <Typography>{item.location || '-'}</Typography>
                  </td>

                  <td>
                    <Typography>{formatChangedDate(item.changedAt)}</Typography>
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

export default PasswordHistoryCard
