'use client'

import Link from 'next/link'

import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardHeader from '@mui/material/CardHeader'
import Chip from '@mui/material/Chip'
import Typography from '@mui/material/Typography'

import CustomAvatar from '@core/components/mui/Avatar'
import tableStyles from '@core/styles/table.module.css'
import type { StaffCertificateQueueItem } from '@/services/staff/staff-dashboard.service'

type Props = {
  certificates: StaffCertificateQueueItem[]
  loading?: boolean
}

const StaffRecentCertificates = ({ certificates, loading = false }: Props) => {
  return (
    <Card>
      <CardHeader
        title='Monitoring Penerbitan Sertifikat'
        subheader='Daftar sertifikat terbaru yang diterbitkan atau masih berstatus draft'
        action={
          <Button
            component={Link}
            href='/staff/certificates'
            variant='tonal'
            size='small'
            startIcon={<i className='tabler-certificate' />}
          >
            Kelola Sertifikat
          </Button>
        }
      />

      <div className='overflow-x-auto'>
        <table className={tableStyles.table}>
          <thead>
          <tr>
            <th>Nomor Sertifikat</th>
            <th>Peserta</th>
            <th>Pelatihan</th>
            <th>Tanggal</th>
            <th>Status</th>
          </tr>
          </thead>
          <tbody>
          {certificates.length === 0 ? (
            <tr>
              <td colSpan={5} className='text-center py-8'>
                <Typography variant='body2' color='text.secondary'>
                  {loading
                    ? 'Memuat daftar sertifikat...'
                    : 'Belum ada data sertifikat terbaru.'}
                </Typography>
              </td>
            </tr>
          ) : (
            certificates.map(cert => (
              <tr key={cert.id}>
                <td>
                  <Typography className='font-medium whitespace-nowrap' color='text.primary'>
                    {cert.certificateNumber}
                  </Typography>
                </td>
                <td>
                  <div className='flex items-center gap-3 min-is-[200px]'>
                    <CustomAvatar src={cert.participantAvatar} size={32} className='shrink-0' />
                    <div className='flex flex-col min-w-0'>
                      <Typography className='font-medium truncate' color='text.primary'>
                        {cert.participantName}
                      </Typography>
                      <Typography variant='caption' color='text.secondary' className='truncate'>
                        {cert.participantEmail}
                      </Typography>
                    </div>
                  </div>
                </td>
                <td>
                  <div className='flex flex-col min-is-[200px] max-is-[300px]'>
                    <Typography className='font-medium truncate' color='text.primary'>
                      {cert.trainingTitle}
                    </Typography>
                    <Typography variant='caption' color='text.secondary'>
                      {cert.trainingCode}
                    </Typography>
                  </div>
                </td>
                <td>
                  <Typography variant='body2' className='whitespace-nowrap'>
                    {cert.issuedAt}
                  </Typography>
                </td>
                <td>
                  <Chip
                    size='small'
                    variant='tonal'
                    color={cert.statusColor}
                    label={cert.statusLabel}
                    className='whitespace-nowrap'
                  />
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

export default StaffRecentCertificates
