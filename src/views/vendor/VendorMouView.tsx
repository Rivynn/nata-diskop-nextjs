'use client'

import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import Divider from '@mui/material/Divider'
import Grid from '@mui/material/Grid2'
import Typography from '@mui/material/Typography'

import type { VendorCompanySummaryDTO } from '@/services/vendor/vendor-portal.service'
import VendorUnlinkedNotice from './VendorUnlinkedNotice'

import tableStyles from '@core/styles/table.module.css'

type MouDocumentItem = {
  id: number
  mouNumber: string | null
  status: string
  mouStartDate: string | null
  mouEndDate: string | null
  daysRemaining: number | null
  fileName: string | null
  fileUrl: string | null
  isCurrent: boolean
  notes: string | null
  createdAt: string
}

type StatusHistoryItem = {
  id: string
  fromStatus: string | null
  toStatus: string
  reason: string | null
  changedByName: string
  changedAt: string
}

type Props = {
  linked: boolean
  userEmail?: string | null
  company: VendorCompanySummaryDTO | null
  documents: MouDocumentItem[]
  statusHistory: StatusHistoryItem[]
}

function formatDateId(iso: string | null): string {
  if (!iso) return '-'

  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  }).format(new Date(iso))
}

export default function VendorMouView({
  linked,
  userEmail,
  company,
  documents,
  statusHistory
}: Props) {
  if (!linked || !company) {
    return <VendorUnlinkedNotice email={userEmail} />
  }

  return (
    <div className='flex flex-col gap-6'>
      <div>
        <Typography variant='h4' className='font-bold'>
          Profil Perusahaan & Dokumen MoU
        </Typography>
        <Typography variant='body2' color='text.secondary'>
          Detail informasi kemitraan dan arsip perjanjian kerja sama dengan DISKOP Banjarbaru
        </Typography>
      </div>

      <Grid container spacing={6}>
        <Grid size={{ xs: 12, lg: 5 }}>
          <Card className='h-full'>
            <CardContent className='flex flex-col gap-4 p-5'>
              <div className='flex items-center justify-between'>
                <Typography variant='h6' className='font-bold'>
                  Identitas Mitra
                </Typography>
                <Chip
                  size='small'
                  color={company.status === 'ACTIVE' ? 'success' : 'warning'}
                  label={company.status}
                />
              </div>
              <Divider />

              <div className='flex flex-col gap-3 text-sm'>
                <div>
                  <Typography variant='caption' color='text.secondary'>
                    Nama Perusahaan
                  </Typography>
                  <Typography variant='body1' className='font-bold'>
                    {company.companyName}
                  </Typography>
                </div>
                <div>
                  <Typography variant='caption' color='text.secondary'>
                    Kode Mitra & Bidang Industri
                  </Typography>
                  <Typography variant='body2'>
                    {company.vendorCode} · {company.industrySector}
                  </Typography>
                </div>
                <div>
                  <Typography variant='caption' color='text.secondary'>
                    Alamat / Kota
                  </Typography>
                  <Typography variant='body2'>
                    {company.address ? `${company.address}, ${company.city}` : company.city}
                  </Typography>
                </div>
                <Divider />
                <div>
                  <Typography variant='caption' color='text.secondary'>
                    Penanggung Jawab (PIC)
                  </Typography>
                  <Typography variant='body2' className='font-semibold'>
                    {company.contactPerson}
                    {company.contactRole ? ` (${company.contactRole})` : ''}
                  </Typography>
                  <Typography variant='caption' color='text.secondary'>
                    {company.contactEmail} · {company.contactPhone}
                  </Typography>
                </div>
              </div>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, lg: 7 }}>
          <Card className='h-full'>
            <CardContent className='flex flex-col gap-3 border-b border-divider'>
              <Typography variant='h6' className='font-bold'>
                Dokumen Perjanjian Kerja Sama (MoU)
              </Typography>
            </CardContent>

            <div className='overflow-x-auto'>
              <table className={tableStyles.table}>
                <thead>
                  <tr>
                    <th>Nomor MoU</th>
                    <th>Masa Berlaku</th>
                    <th>Status</th>
                    <th className='text-right'>Berkas</th>
                  </tr>
                </thead>
                <tbody>
                  {documents.length === 0 ? (
                    <tr>
                      <td colSpan={4} className='py-8 text-center text-textSecondary'>
                        Belum ada dokumen MoU tercatat.
                      </td>
                    </tr>
                  ) : (
                    documents.map(doc => (
                      <tr key={doc.id}>
                        <td>
                          <Typography variant='body2' className='font-semibold'>
                            {doc.mouNumber || `MoU #${doc.id}`}
                          </Typography>
                          {doc.notes ? (
                            <Typography variant='caption' color='text.secondary'>
                              {doc.notes}
                            </Typography>
                          ) : null}
                        </td>
                        <td>
                          <Typography variant='body2'>
                            {formatDateId(doc.mouStartDate)} – {formatDateId(doc.mouEndDate)}
                          </Typography>
                          {doc.daysRemaining !== null ? (
                            <Typography
                              variant='caption'
                              color={doc.daysRemaining <= 30 ? 'warning.main' : 'text.secondary'}
                            >
                              {doc.daysRemaining > 0
                                ? `Sisa ${doc.daysRemaining} hari`
                                : 'Masa berlaku habis'}
                            </Typography>
                          ) : null}
                        </td>
                        <td>
                          <div className='flex flex-wrap gap-1'>
                            <Chip
                              size='small'
                              color={doc.status === 'ACTIVE' ? 'success' : 'default'}
                              variant='tonal'
                              label={doc.status}
                            />
                            {doc.isCurrent ? (
                              <Chip size='small' variant='outlined' color='primary' label='Aktif' />
                            ) : null}
                          </div>
                        </td>
                        <td className='text-right'>
                          {doc.fileUrl ? (
                            <Button
                              size='small'
                              variant='outlined'
                              href={doc.fileUrl}
                              target='_blank'
                              rel='noreferrer'
                              startIcon={<i className='tabler-download' />}
                            >
                              Unduh
                            </Button>
                          ) : (
                            <Typography variant='caption' color='text.disabled'>
                              Tidak ada file
                            </Typography>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </Grid>
      </Grid>

      {statusHistory.length > 0 ? (
        <Card>
          <CardContent className='flex flex-col gap-3 p-5'>
            <Typography variant='h6' className='font-bold'>
              Riwayat Status Kemitraan
            </Typography>
            <Divider />
            <div className='flex flex-col gap-2.5'>
              {statusHistory.map(item => (
                <div
                  key={item.id}
                  className='flex flex-wrap items-center justify-between gap-2 rounded-xl border border-divider/80 px-4 py-3 text-sm'
                >
                  <div>
                    <Typography variant='body2' className='font-semibold'>
                      {item.fromStatus ? `${item.fromStatus} → ${item.toStatus}` : item.toStatus}
                    </Typography>
                    <Typography variant='caption' color='text.secondary'>
                      {item.reason || '-'} · oleh {item.changedByName}
                    </Typography>
                  </div>
                  <Typography variant='caption' color='text.secondary'>
                    {formatDateId(item.changedAt)}
                  </Typography>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      ) : null}
    </div>
  )
}
