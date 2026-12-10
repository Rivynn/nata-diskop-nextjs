'use client'

import Card from '@mui/material/Card'
import CardHeader from '@mui/material/CardHeader'
import Typography from '@mui/material/Typography'
import Alert from '@mui/material/Alert'
import Skeleton from '@mui/material/Skeleton'
import Chip from '@mui/material/Chip'

import { useRecentDevices } from '@/hooks/profile/useRecentDevices'
import { getDeviceIconClass } from '@/utils/devices'
import tableStyles from '@core/styles/table.module.css'

const RecentDevicesTable = () => {
  const { devices, isLoading, error } = useRecentDevices()

  return (
    <Card>
      <CardHeader
        title='Perangkat Terbaru'
        subheader='Perangkat yang baru-baru ini digunakan untuk mengakses akun Anda.'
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
            <th>Browser</th>
            <th>Perangkat</th>
            <th>Lokasi</th>
            <th>Aktivitas Terakhir</th>
          </tr>
          </thead>

          <tbody>
          {isLoading ? (
            Array.from({ length: 3 }).map((_, index) => (
              <tr key={index}>
                <td>
                  <Skeleton variant='text' width={150} />
                </td>
                <td>
                  <Skeleton variant='text' width={130} />
                </td>
                <td>
                  <Skeleton variant='text' width={110} />
                </td>
                <td>
                  <Skeleton variant='text' width={120} />
                </td>
              </tr>
            ))
          ) : devices.length === 0 ? (
            <tr>
              <td colSpan={4}>
                <Typography variant='body2' color='text.secondary' className='py-4 text-center'>
                  Belum ada riwayat perangkat tercatat.
                </Typography>
              </td>
            </tr>
          ) : (
            devices.map(item => (
              <tr key={item.id}>
                <td>
                  <div className='flex items-center gap-2.5'>
                    <i className={`${getDeviceIconClass(item.deviceType, item.osName)} text-[22px]`} />
                    <Typography className='font-medium' color='text.primary'>
                      {item.browserName}
                    </Typography>
                    {item.isCurrent && <Chip size='small' variant='tonal' color='primary' label='Sesi Ini' />}
                  </div>
                </td>

                <td>
                  <Typography>{item.deviceName}</Typography>
                </td>

                <td>
                  <Typography>{item.location}</Typography>
                </td>

                <td>
                  <Typography>{item.activity}</Typography>
                </td>
              </tr>
            ))
          )}
          </tbody>
        </table>
      </div>
    </Card>
  )
}

export default RecentDevicesTable
