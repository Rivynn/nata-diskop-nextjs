'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'

import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'
import MenuItem from '@mui/material/MenuItem'
import Chip from '@mui/material/Chip'
import Skeleton from '@mui/material/Skeleton'
import Alert from '@mui/material/Alert'
import TableSortLabel from '@mui/material/TableSortLabel'
import Pagination from '@mui/material/Pagination'

import CustomTextField from '@core/components/mui/TextField'
import PrintableReportSheet, {
  type InstitutionHeaderDTO,
  type ReportColumn,
  type ReportFooterCell,
  type SignerDTO
} from '@/components/reports/PrintableReportSheet'
import tableStyles from '@core/styles/table.module.css'
import type {
  ParticipantReportResultDTO,
  ParticipantReportRowDTO
} from '@/services/participant-report.service'
import '@/styles/report-print.css'

type ParticipantReportResponse = {
  success: boolean
  message?: string
  docNumber: string
  generatedAt: string
  verificationUrl: string
  institution: InstitutionHeaderDTO
  signer: SignerDTO | null
  trainings: { id: string; code: string; title: string }[]
  report: ParticipantReportResultDTO
}

type SortKey =
  | 'participantCode'
  | 'fullName'
  | 'institution'
  | 'trainingTitle'
  | 'joinedAt'

const STATUS_COLOR: Record<
  string,
  'default' | 'primary' | 'success' | 'warning' | 'error' | 'info'
> = {
  REGISTERED: 'info',
  ATTENDED: 'warning',
  COMPLETED: 'success',
  ABSENT: 'error',
  CANCELLED: 'secondary' as 'default'
}

const PRINT_COLUMNS: ReportColumn<keyof ParticipantReportRowDTO>[] = [
  { key: 'no', label: 'No', align: 'center' },
  { key: 'participantCode', label: 'Kode' },
  { key: 'fullName', label: 'Nama Peserta', wrap: true },
  { key: 'identityNumber', label: 'NIK / NIP' },
  { key: 'phone', label: 'Telepon' },
  { key: 'institution', label: 'Instansi / Usaha', wrap: true },
  { key: 'trainingTitle', label: 'Program Pelatihan', wrap: true },
  { key: 'joinedAt', label: 'Bergabung', align: 'center' },
  { key: 'attendanceStatus', label: 'Status' }
]

const ParticipantReportPage = () => {
  const [search, setSearch] = useState('')
  const [trainingId, setTrainingId] = useState<string>('ALL')
  const [attendanceStatus, setAttendanceStatus] = useState<string>('ALL')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')

  const [sortKey, setSortKey] = useState<SortKey>('joinedAt')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')

  const [page, setPage] = useState(1)
  const [rowsPerPage, setRowsPerPage] = useState<number>(10)

  const [data, setData] = useState<ParticipantReportResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchReport = useCallback(async () => {
    setLoading(true)
    setError(null)

    try {
      const params = new URLSearchParams()

      if (search.trim()) params.set('search', search.trim())
      if (trainingId !== 'ALL') params.set('trainingId', trainingId)
      if (attendanceStatus !== 'ALL') params.set('attendanceStatus', attendanceStatus)
      if (dateFrom) params.set('dateFrom', dateFrom)
      if (dateTo) params.set('dateTo', dateTo)

      const queryString = params.toString()
      const url = queryString
        ? `/api/admin/reports/participants?${queryString}`
        : '/api/admin/reports/participants'

      const res = await fetch(url, { cache: 'no-store' })
      const json = (await res.json()) as ParticipantReportResponse

      if (!res.ok || !json.success) {
        throw new Error(json.message || `HTTP ${res.status}`)
      }

      setData(json)
      setPage(1)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat laporan peserta.')
      setData(null)
    } finally {
      setLoading(false)
    }
  }, [search, trainingId, attendanceStatus, dateFrom, dateTo])

  useEffect(() => {
    void fetchReport()
  }, [fetchReport])

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir(prev => (prev === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortKey(key)
      setSortDir('asc')
    }
    setPage(1)
  }

  const sortedRows = useMemo<ParticipantReportRowDTO[]>(() => {
    const rows = data?.report.rows ?? []

    return [...rows]
      .sort((a, b) => {
        const cmp = String(a[sortKey]).localeCompare(String(b[sortKey]), 'id')

        return sortDir === 'asc' ? cmp : -cmp
      })
      .map((row, idx) => ({
        ...row,
        no: idx + 1
      }))
  }, [data?.report.rows, sortKey, sortDir])

  const totalPages = Math.max(1, Math.ceil(sortedRows.length / rowsPerPage))
  const safePage = Math.min(page, totalPages)

  const paginatedRows = useMemo(() => {
    const start = (safePage - 1) * rowsPerPage

    return sortedRows.slice(start, start + rowsPerPage)
  }, [sortedRows, safePage, rowsPerPage])

  const printFooterCells = useMemo<ReportFooterCell[]>(() => {
    if (!data?.report.totals) return []

    return [
      { colSpan: 7, value: 'TOTAL PESERTA', align: 'right' },
      { value: data.report.totals.totalParticipants, align: 'center' },
      {
        value: `Selesai: ${data.report.totals.completedCount} | Hadir: ${data.report.totals.attendedCount}`,
        align: 'left'
      }
    ]
  }, [data?.report.totals])

  const handleReset = () => {
    setSearch('')
    setTrainingId('ALL')
    setAttendanceStatus('ALL')
    setDateFrom('')
    setDateTo('')
    setPage(1)
  }

  const totals = data?.report.totals ?? {
    totalParticipants: 0,
    registeredCount: 0,
    attendedCount: 0,
    completedCount: 0,
    absentOrCancelledCount: 0
  }

  const summaryCards = [
    {
      label: 'Total Peserta',
      value: totals.totalParticipants,
      color: 'text.primary'
    },
    {
      label: 'Terdaftar',
      value: totals.registeredCount,
      color: 'info.main'
    },
    {
      label: 'Hadir',
      value: totals.attendedCount,
      color: 'warning.main'
    },
    {
      label: 'Selesai',
      value: totals.completedCount,
      color: 'success.main'
    },
    {
      label: 'Absen / Batal',
      value: totals.absentOrCancelledCount,
      color: 'error.main'
    }
  ]

  return (
    <>
      <div className='screen-only flex flex-col gap-6'>
        {/* Header */}
        <div className='flex flex-wrap items-center justify-between gap-4'>
          <div>
            <Typography variant='h4' className='font-semibold'>
              Laporan Peserta
            </Typography>
            <Typography variant='body2' color='text.secondary'>
              Filter data peserta pelatihan dan cetak dokumen resmi ber-QR tanda tangan.
            </Typography>
          </div>

          <Button
            variant='contained'
            startIcon={<i className='tabler-printer' />}
            disabled={loading || !data}
            onClick={() => window.print()}
          >
            Cetak / Simpan PDF
          </Button>
        </div>

        {/* Ringkasan Jumlah Data */}
        <div className='grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5'>
          {summaryCards.map(item => (
            <Card key={item.label}>
              <CardContent className='py-4'>
                <Typography variant='body2' color='text.secondary'>
                  {item.label}
                </Typography>
                {loading ? (
                  <Skeleton width={56} height={36} />
                ) : (
                  <Typography variant='h5' className='mt-1 font-bold' color={item.color}>
                    {item.value}
                  </Typography>
                )}
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Filter Card */}
        <Card>
          <CardContent className='flex flex-col gap-4'>
            <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3'>
              <CustomTextField
                label='Cari Peserta'
                placeholder='Nama, NIK, NIP, kode, atau instansi...'
                value={search}
                onChange={e => setSearch(e.target.value)}
              />

              <CustomTextField
                select
                label='Program Pelatihan'
                value={trainingId}
                onChange={e => setTrainingId(e.target.value)}
              >
                <MenuItem value='ALL'>Semua Pelatihan</MenuItem>
                {(data?.trainings ?? []).map(item => (
                  <MenuItem key={item.id} value={item.id}>
                    {item.code} - {item.title}
                  </MenuItem>
                ))}
              </CustomTextField>

              <CustomTextField
                select
                label='Status Kepesertaan'
                value={attendanceStatus}
                onChange={e => setAttendanceStatus(e.target.value)}
              >
                <MenuItem value='ALL'>Semua Status</MenuItem>
                <MenuItem value='REGISTERED'>REGISTERED</MenuItem>
                <MenuItem value='ATTENDED'>ATTENDED</MenuItem>
                <MenuItem value='COMPLETED'>COMPLETED</MenuItem>
                <MenuItem value='ABSENT'>ABSENT</MenuItem>
                <MenuItem value='CANCELLED'>CANCELLED</MenuItem>
              </CustomTextField>
            </div>

            <div className='flex flex-wrap items-end justify-between gap-4'>
              <div className='flex flex-wrap items-center gap-4'>
                <CustomTextField
                  type='date'
                  label='Bergabung Dari'
                  value={dateFrom}
                  onChange={e => setDateFrom(e.target.value)}
                  slotProps={{ inputLabel: { shrink: true } }}
                />

                <CustomTextField
                  type='date'
                  label='Bergabung Sampai'
                  value={dateTo}
                  onChange={e => setDateTo(e.target.value)}
                  slotProps={{ inputLabel: { shrink: true } }}
                />
              </div>

              <Button
                variant='tonal'
                color='secondary'
                startIcon={<i className='tabler-refresh' />}
                onClick={handleReset}
              >
                Reset Filter
              </Button>
            </div>
          </CardContent>
        </Card>

        {error && <Alert severity='error'>{error}</Alert>}

        {/* Tabel Dinamis Vuexy dengan Pagination */}
        <Card>
          <CardContent className='flex flex-wrap items-center justify-between gap-4 border-b border-divider'>
            <div className='flex items-center gap-3'>
              <Typography variant='h6' className='font-medium'>
                Daftar Peserta
              </Typography>
              <Chip
                size='small'
                variant='tonal'
                color='primary'
                label={loading ? 'Memuat...' : `${sortedRows.length} Data`}
              />
            </div>

            <div className='flex items-center gap-2'>
              <Typography variant='body2' color='text.secondary'>
                Tampilkan:
              </Typography>
              <CustomTextField
                select
                size='small'
                value={String(rowsPerPage)}
                onChange={e => {
                  setRowsPerPage(Number(e.target.value))
                  setPage(1)
                }}
                sx={{ minWidth: 80 }}
              >
                <MenuItem value='10'>10</MenuItem>
                <MenuItem value='25'>25</MenuItem>
                <MenuItem value='50'>50</MenuItem>
                <MenuItem value='100'>100</MenuItem>
              </CustomTextField>
            </div>
          </CardContent>

          {loading ? (
            <CardContent className='flex flex-col gap-3'>
              {Array.from({ length: 5 }).map((_, idx) => (
                <Skeleton key={idx} variant='rectangular' height={44} />
              ))}
            </CardContent>
          ) : paginatedRows.length > 0 ? (
            <>
              <div className='overflow-x-auto'>
                <table className={tableStyles.table}>
                  <thead>
                  <tr>
                    <th>No</th>
                    <th>
                      <TableSortLabel
                        active={sortKey === 'participantCode'}
                        direction={sortKey === 'participantCode' ? sortDir : 'asc'}
                        onClick={() => handleSort('participantCode')}
                      >
                        Kode
                      </TableSortLabel>
                    </th>
                    <th>
                      <TableSortLabel
                        active={sortKey === 'fullName'}
                        direction={sortKey === 'fullName' ? sortDir : 'asc'}
                        onClick={() => handleSort('fullName')}
                      >
                        Nama Peserta
                      </TableSortLabel>
                    </th>
                    <th>NIK / NIP</th>
                    <th>Telepon</th>
                    <th>
                      <TableSortLabel
                        active={sortKey === 'institution'}
                        direction={sortKey === 'institution' ? sortDir : 'asc'}
                        onClick={() => handleSort('institution')}
                      >
                        Instansi / Usaha
                      </TableSortLabel>
                    </th>
                    <th>
                      <TableSortLabel
                        active={sortKey === 'trainingTitle'}
                        direction={sortKey === 'trainingTitle' ? sortDir : 'asc'}
                        onClick={() => handleSort('trainingTitle')}
                      >
                        Program Pelatihan
                      </TableSortLabel>
                    </th>
                    <th className='text-center'>
                      <TableSortLabel
                        active={sortKey === 'joinedAt'}
                        direction={sortKey === 'joinedAt' ? sortDir : 'asc'}
                        onClick={() => handleSort('joinedAt')}
                      >
                        Bergabung
                      </TableSortLabel>
                    </th>
                    <th>Status</th>
                  </tr>
                  </thead>

                  <tbody>
                  {paginatedRows.map(row => (
                    <tr key={`${row.participantCode}-${row.no}-${row.trainingCode}`}>
                      <td>{row.no}</td>
                      <td className='font-medium whitespace-nowrap'>
                        {row.participantCode}
                      </td>
                      <td className='font-medium'>{row.fullName}</td>
                      <td className='whitespace-nowrap'>{row.identityNumber}</td>
                      <td className='whitespace-nowrap'>{row.phone}</td>
                      <td>{row.institution}</td>
                      <td>
                        <div>{row.trainingTitle}</div>
                        <Typography variant='caption' color='text.secondary'>
                          {row.trainingCode}
                        </Typography>
                      </td>
                      <td className='text-center whitespace-nowrap'>{row.joinedAt}</td>
                      <td>
                        <Chip
                          size='small'
                          variant='tonal'
                          color={STATUS_COLOR[row.attendanceStatus] ?? 'default'}
                          label={row.attendanceStatus}
                        />
                      </td>
                    </tr>
                  ))}
                  </tbody>
                </table>
              </div>

              <CardContent className='flex flex-wrap items-center justify-between gap-4 border-t border-divider'>
                <Typography variant='body2' color='text.secondary'>
                  Menampilkan {(safePage - 1) * rowsPerPage + 1} -{' '}
                  {Math.min(safePage * rowsPerPage, sortedRows.length)} dari{' '}
                  {sortedRows.length} peserta
                </Typography>

                <Pagination
                  count={totalPages}
                  page={safePage}
                  onChange={(_, value) => setPage(value)}
                  color='primary'
                  shape='rounded'
                  size='small'
                />
              </CardContent>
            </>
          ) : (
            <CardContent className='py-12 text-center'>
              <Typography variant='h6' className='mbe-1'>
                Tidak ada data peserta
              </Typography>
              <Typography variant='body2' color='text.secondary'>
                Coba ubah atau reset filter yang sedang digunakan.
              </Typography>
            </CardContent>
          )}
        </Card>
      </div>

      {/* Lembar Cetak Resmi Instansi (Semua baris terfilter tetap ikut tercetak) */}
      {data && (
        <PrintableReportSheet
          docNumber={data.docNumber}
          generatedAt={data.generatedAt}
          verificationUrl={data.verificationUrl}
          institution={data.institution}
          signer={data.signer}
          report={{
            title: data.report.title,
            subtitle: data.report.subtitle,
            filterSummary: data.report.filterSummary,
            emptyMessage: 'Tidak ada data peserta sesuai filter yang dipilih.',
            columns: PRINT_COLUMNS,
            rows: sortedRows,
            footerCells: printFooterCells
          }}
        />
      )}
    </>
  )
}

export default ParticipantReportPage
