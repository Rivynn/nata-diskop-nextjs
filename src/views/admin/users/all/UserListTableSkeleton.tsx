'use client'

// MUI Imports
import Card from '@mui/material/Card'
import CardHeader from '@mui/material/CardHeader'
import Divider from '@mui/material/Divider'
import Skeleton from '@mui/material/Skeleton'

// Style Imports
import tableStyles from '@core/styles/table.module.css'

type Props = {
  rows?: number
}

const UserListTableSkeleton = ({ rows = 5 }: Props) => {
  return (
    <Card>
      {/* Header Filter */}
      <CardHeader
        title={<Skeleton variant='text' width={160} height={28} />}
        className='pbe-4'
      />

      {/* Filter Dropdowns Placeholder */}
      <div className='grid grid-cols-1 sm:grid-cols-3 gap-4 px-6 pb-6'>
        <Skeleton variant='rounded' height={38} />
        <Skeleton variant='rounded' height={38} />
        <Skeleton variant='rounded' height={38} />
      </div>

      <Divider />

      {/* Toolbar: Page Size + Search + Buttons */}
      <div className='flex justify-between flex-col items-start md:flex-row md:items-center p-6 border-bs gap-4'>
        <Skeleton variant='rounded' width={70} height={38} className='max-sm:is-full' />

        <div className='flex flex-col sm:flex-row max-sm:is-full items-start sm:items-center gap-4'>
          <Skeleton variant='rounded' width={240} height={38} className='max-sm:is-full' />
          <Skeleton variant='rounded' width={100} height={38} className='max-sm:is-full' />
          <Skeleton variant='rounded' width={155} height={38} className='max-sm:is-full' />
        </div>
      </div>

      {/* Table Skeleton */}
      <div className='overflow-x-auto'>
        <table className={tableStyles.table}>
          <thead>
          <tr>
            <th>
              <Skeleton variant='rounded' width={18} height={18} />
            </th>
            <th>
              <Skeleton variant='text' width={75} height={20} />
            </th>
            <th>
              <Skeleton variant='text' width={110} height={20} />
            </th>
            <th>
              <Skeleton variant='text' width={120} height={20} />
            </th>
            <th>
              <Skeleton variant='text' width={80} height={20} />
            </th>
            <th>
              <Skeleton variant='text' width={70} height={20} />
            </th>
            <th>
              <Skeleton variant='text' width={85} height={20} />
            </th>
            <th>
              <Skeleton variant='text' width={85} height={20} />
            </th>
            <th className='text-right'>
              <Skeleton variant='text' width={50} height={20} className='ms-auto' />
            </th>
          </tr>
          </thead>

          <tbody>
          {Array.from({ length: rows }).map((_, idx) => (
            <tr key={idx}>
              {/* Checkbox */}
              <td>
                <Skeleton variant='rounded' width={18} height={18} />
              </td>

              {/* ID */}
              <td>
                <Skeleton variant='text' width={85} height={20} />
              </td>

              {/* Pengguna (Avatar + Nama + Username) */}
              <td>
                <div className='flex items-center gap-4 min-is-[220px]'>
                  <Skeleton variant='circular' width={34} height={34} />
                  <div className='flex flex-col gap-1 flex-1'>
                    <Skeleton variant='text' width='75%' height={20} />
                    <Skeleton variant='text' width='45%' height={16} />
                  </div>
                </div>
              </td>

              {/* Kontak (Email + No. HP) */}
              <td>
                <div className='flex flex-col gap-1 min-is-[220px]'>
                  <Skeleton variant='text' width='80%' height={20} />
                  <Skeleton variant='text' width='55%' height={16} />
                </div>
              </td>

              {/* Role */}
              <td>
                <div className='flex items-center gap-2'>
                  <Skeleton variant='circular' width={20} height={20} />
                  <Skeleton variant='text' width={85} height={20} />
                </div>
              </td>

              {/* Status Chip */}
              <td>
                <Skeleton variant='rounded' width={64} height={24} />
              </td>

              {/* Verifikasi Chip */}
              <td>
                <Skeleton variant='rounded' width={96} height={24} />
              </td>

              {/* Terdaftar */}
              <td>
                <Skeleton variant='text' width={80} height={20} />
              </td>

              {/* Aksi */}
              <td>
                <div className='flex items-center justify-end gap-1'>
                  <Skeleton variant='circular' width={28} height={28} />
                  <Skeleton variant='circular' width={28} height={28} />
                </div>
              </td>
            </tr>
          ))}
          </tbody>
        </table>
      </div>

      {/* Pagination Skeleton */}
      <div className='flex items-center justify-between flex-wrap gap-4 p-4 border-bs'>
        <Skeleton variant='text' width={170} height={22} />
        <div className='flex items-center gap-2'>
          <Skeleton variant='rounded' width={32} height={32} />
          <Skeleton variant='rounded' width={32} height={32} />
          <Skeleton variant='rounded' width={32} height={32} />
          <Skeleton variant='rounded' width={32} height={32} />
        </div>
      </div>
    </Card>
  )
}

export default UserListTableSkeleton
