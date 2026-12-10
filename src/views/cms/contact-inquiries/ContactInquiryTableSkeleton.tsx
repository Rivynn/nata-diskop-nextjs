'use client'

// MUI Imports
import Card from '@mui/material/Card'
import CardHeader from '@mui/material/CardHeader'
import Divider from '@mui/material/Divider'
import Skeleton from '@mui/material/Skeleton'

// Style Imports
import tableStyles from '@core/styles/table.module.css'

type ContactInquiryTableSkeletonProps = {
  rows?: number
}

const ContactInquiryTableSkeleton = ({ rows = 5 }: ContactInquiryTableSkeletonProps) => {
  return (
    <Card>
      <CardHeader
        title={<Skeleton variant='text' width={180} height={28} />}
        subheader={<Skeleton variant='text' width={280} height={20} />}
        className='pbe-4'
      />

      <div className='px-6 pb-6'>
        <Skeleton variant='rounded' height={38} className='max-sm:is-full sm:is-[240px]' />
      </div>

      <Divider />

      <div className='flex justify-between flex-col items-start md:flex-row md:items-center p-6 border-bs gap-4'>
        <Skeleton variant='rounded' width={70} height={38} className='max-sm:is-full' />

        <div className='flex flex-col sm:flex-row max-sm:is-full items-start sm:items-center gap-4'>
          <Skeleton variant='rounded' width={240} height={38} className='max-sm:is-full' />
          <Skeleton variant='rounded' width={120} height={38} className='max-sm:is-full' />
        </div>
      </div>

      <div className='overflow-x-auto'>
        <table className={tableStyles.table}>
          <thead>
          <tr>
            <th>
              <Skeleton variant='rounded' width={18} height={18} />
            </th>
            <th>
              <Skeleton variant='text' width={70} height={20} />
            </th>
            <th>
              <Skeleton variant='text' width={140} height={20} />
            </th>
            <th>
              <Skeleton variant='text' width={180} height={20} />
            </th>
            <th>
              <Skeleton variant='text' width={80} height={20} />
            </th>
            <th>
              <Skeleton variant='text' width={100} height={20} />
            </th>
            <th className='text-right'>
              <Skeleton variant='text' width={50} height={20} className='ms-auto' />
            </th>
          </tr>
          </thead>

          <tbody>
          {Array.from({ length: rows }).map((_, index) => (
            <tr key={index}>
              <td>
                <Skeleton variant='rounded' width={18} height={18} />
              </td>
              <td>
                <Skeleton variant='text' width={80} height={20} />
              </td>
              <td>
                <div className='flex items-center gap-3 min-is-[220px]'>
                  <Skeleton variant='circular' width={34} height={34} />
                  <div className='flex flex-col gap-1 flex-1'>
                    <Skeleton variant='text' width='70%' height={20} />
                    <Skeleton variant='text' width='55%' height={16} />
                  </div>
                </div>
              </td>
              <td>
                <div className='flex flex-col gap-1 min-is-[240px]'>
                  <Skeleton variant='text' width='90%' height={18} />
                  <Skeleton variant='text' width='65%' height={18} />
                </div>
              </td>
              <td>
                <Skeleton variant='rounded' width={76} height={24} />
              </td>
              <td>
                <Skeleton variant='text' width={105} height={20} />
              </td>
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

export default ContactInquiryTableSkeleton
