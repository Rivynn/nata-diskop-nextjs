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
  AttendanceReportResultDTO,
  AttendanceReportRowDTO
} from '@/services/attendance-report.service'
import '@/styles/report-print.css'

type AttendanceReportResponse = {
  success: boolean
  message?: string
  docNumber: string
  generatedAt: string
  verificationUrl: string
  institution: InstitutionHeaderDTO
  signer: SignerDTO | null
  trainings: { id: string; code: string; title: string }[]
  sessions: { id: string; trainingId: string; label: string }[]
  report: AttendanceReportResultDTO
}

type SortKey =
  | 'sessionDate'
  | 'trainingTitle'
  | 'sessionLabel'
  | 'fullName'
  | 'checkInTime'
  | 'attendanceStatus'

const STATUS_COLOR: Record<
  string,
  'default' | 'primary' | 'success' | 'warning' | 'error' | 'info'
> = {
  PRESENT: 'success',
  LATE: 'warning',
  EXCUSED: 'info',
  ABSENT: 'error'
}

const PRINT_COLUMNS: ReportColumn<keyof AttendanceReportRowDTO>[] = [
  { key: 'no', label: 'No', align: 'center' },
  { key: 'sessionDate', label: 'Tanggal', align: 'center' },
  { key: 'trainingTitle', label: 'Program Pelatihan', wrap: true },
  { key: 'sessionLabel', label: 'Sesi', wrap: true },
  { key: 'participantCode', label: 'Kode' },
  { key: 'fullName', label: 'Nama Peserta', wrap: true },
  { key: 'checkInTime', label: 'Check-In', align: 'center' },
  { key: 'attendanceStatus', label: 'Status' },
  { key: 'notes', label: 'Catatan', wrap: true }
]

const AttendanceReportPage = () => {
  const [search, setSearch] = useState('')
  const [trainingId, setTrainingId] = useState<string>('ALL')
  const [sessionId, setSessionId] = useState<string>('ALL')
  const [attendanceStatus, setAttendanceStatus] = useState<string>('ALL')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')

  const [sortKey, setSortKey] = useState<SortKey>('sessionDate')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')

  const [page, setPage] = useState(1)
  const [rowsPerPage, setRowsPerPage] = useState<number>(10)

  const [data, setData] = useState<AttendanceReportResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const availableSessions = useMemo(() => {
    const allSessions = data?.sessions ?? []

    if (trainingId === 'ALL') return allSessions

    return allSessions.filter(s => s.trainingId === trainingId)
  }, [data?.sessions, trainingId])

  const fetchReport = useCallback(async () => {
    setLoading(true)
    setError(null)

    try {
      const params = new URLSearchParams()

      if (search.trim()) params.set('search', search.trim())
      if (trainingId !== 'ALL') params.set('trainingId', trainingId)
      if (sessionId !== 'ALL') params.set('sessionId', sessionId)
      if (attendanceStatus !== 'ALL') params.set('attendanceStatus', attendanceStatus)
      if (dateFrom) params.set('dateFrom', dateFrom)
      if (dateTo) params.set('dateTo', dateTo)

      const queryString = params.toString()
      const url = queryString
        ? `/api/admin/reports/attendances?${queryString}`
        : '/api/admin/reports/attendances'

      const res = await fetch(url, { cache: 'no-store' })
      const json = (await res.json()) as AttendanceReportResponse

      if (!res.ok || !json.success) {
        throw new Error(json.message || `HTTP ${res.status}`)
      }

      setData(json)
      setPage(1)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal memuat laporan kehadiran.'
      )
      setData(null)
    } finally {
      setLoading(false)
    }
  }, [search, trainingId, sessionId, attendanceStatus, dateFrom, dateTo])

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

  const sortedRows = useMemo<AttendanceReportRowDTO[]>(() => {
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
      { colSpan: 7, value: 'TOTAL KEHADIRAN', align: 'right' },
      { value: data.report.totals.totalRecords, align: 'center' },
      {
        value: `Hadir: ${data.report.totals.presentCount} | Terlambat: ${data.report.totals.lateCount} | Izin: ${data.report.totals.excusedCount} | Absen: ${data.report.totals.absentCount}`,
        align: 'left'
      }
    ]
  }, [data?.report.totals])

  const handleReset = () => {
    setSearch('')
    setTrainingId('ALL')
    setSessionId('ALL')
    setAttendanceStatus('ALL')
    setDateFrom('')
    setDateTo('')
    setPage(1)
  }

  const totals = data?.report.totals ?? {
    totalRecords: 0,
    presentCount: 0,
    lateCount: 0,
    excusedCount: 0,
    absentCount: 0
  }

  const summaryCards = [
    {
      label: 'Total Catatan',
      value: totals.totalRecords,
      color: 'text.primary'
    },
    {
      label: 'Hadir (PRESENT)',
      value: totals.presentCount,
      color: 'success.main'
    },
    {
      label: 'Terlambat (LATE)',
      value: totals.lateCount,
      color: 'warning.main'
    },
    {
      label: 'Izin (EXCUSED)',
      value: totals.excusedCount,
      color: 'info.main'
    },
    {
      label: 'Absen (ABSENT)',
      value: totals.absentCount,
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
              Laporan Kehadiran
            </Typography>
            <Typography variant='body2' color='text.secondary'>
              Kelola filter presensi sesi pelatihan dan cetak dokumen resmi ber-QR tanda tangan.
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
                  <Typography
                    variant='h5'
                    className='mt-1 font-bold'
                    color={item.color}
                  >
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
            <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4'>
              <CustomTextField
                label='Cari Peserta / Sesi'
                placeholder='Nama, kode, sesi, atau catatan...'
                value={search}
                onChange={e => setSearch(e.target.value)}
              />

              <CustomTextField
                select
                label='Program Pelatihan'
                value={trainingId}
                onChange={e => {
                  setTrainingId(e.target.value)
                  setSessionId('ALL')
                }}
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
                label='Sesi Pelatihan'
                value={sessionId}
                onChange={e => setSessionId(e.target.value)}
              >
                <MenuItem value='ALL'>Semua Sesi</MenuItem>
                {availableSessions.map(item => (
                  <MenuItem key={item.id} value={item.id}>
                    {item.label}
                  </MenuItem>
                ))}
              </CustomTextField>

              <CustomTextField
                select
                label='Status Kehadiran'
                value={attendanceStatus}
                onChange={e => setAttendanceStatus(e.target.value)}
              >
                <MenuItem value='ALL'>Semua Status</MenuItem>
                <MenuItem value='PRESENT'>PRESENT</MenuItem>
                <MenuItem value='LATE'>LATE</MenuItem>
                <MenuItem value='EXCUSED'>EXCUSED</MenuItem>
                <MenuItem value='ABSENT'>ABSENT</MenuItem>
              </CustomTextField>
            </div>

            <div className='flex flex-wrap items-end justify-between gap-4'>
              <div className='flex flex-wrap items-center gap-4'>
                <CustomTextField
                  type='date'
                  label='Tanggal Sesi Dari'
                  value={dateFrom}
                  onChange={e => setDateFrom(e.target.value)}
                  slotProps={{ inputLabel: { shrink: true } }}
                />

                <CustomTextField
                  type='date'
                  label='Tanggal Sesi Sampai'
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
                Daftar Kehadiran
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
                    <th className='text-center'>
                      <TableSortLabel
                        active={sortKey === 'sessionDate'}
                        direction={sortKey === 'sessionDate' ? sortDir : 'asc'}
                        onClick={() => handleSort('sessionDate')}
                      >
                        Tanggal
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
                    <th>
                      <TableSortLabel
                        active={sortKey === 'sessionLabel'}
                        direction={sortKey === 'sessionLabel' ? sortDir : 'asc'}
                        onClick={() => handleSort('sessionLabel')}
                      >
                        Sesi
                      </TableSortLabel>
                    </th>
                    <th>Kode</th>
                    <th>
                      <TableSortLabel
                        active={sortKey === 'fullName'}
                        direction={sortKey === 'fullName' ? sortDir : 'asc'}
                        onClick={() => handleSort('fullName')}
                      >
                        Nama Peserta
                      </TableSortLabel>
                    </th>
                    <th className='text-center'>
                      <TableSortLabel
                        active={sortKey === 'checkInTime'}
                        direction={sortKey === 'checkInTime' ? sortDir : 'asc'}
                        onClick={() => handleSort('checkInTime')}
                      >
                        Check-In
                      </TableSortLabel>
                    </th>
                    <th>
                      <TableSortLabel
                        active={sortKey === 'attendanceStatus'}
                        direction={sortKey === 'attendanceStatus' ? sortDir : 'asc'}
                        onClick={() => handleSort('attendanceStatus')}
                      >
                        Status
                      </TableSortLabel>
                    </th>
                    <th>Catatan</th>
                  </tr>
                  </thead>

                  <tbody>
                  {paginatedRows.map(row => (
                    <tr key={`${row.participantCode}-${row.no}-${row.sessionLabel}`}>
                      <td>{row.no}</td>
                      <td className='text-center whitespace-nowrap'>{row.sessionDate}</td>
                      <td>
                        <div>{row.trainingTitle}</div>
                        <Typography variant='caption' color='text.secondary'>
                          {row.trainingCode}
                        </Typography>
                      </td>
                      <td>{row.sessionLabel}</td>
                      <td className='font-medium whitespace-nowrap'>
                        {row.participantCode}
                      </td>
                      <td className='font-medium'>{row.fullName}</td>
                      <td className='text-center whitespace-nowrap'>{row.checkInTime}</td>
                      <td>
                        <Chip
                          size='small'
                          variant='tonal'
                          color={STATUS_COLOR[row.attendanceStatus] ?? 'default'}
                          label={row.attendanceStatus}
                        />
                      </td>
                      <td>{row.notes}</td>
                    </tr>
                  ))}
                  </tbody>
                </table>
              </div>

              <CardContent className='flex flex-wrap items-center justify-between gap-4 border-t border-divider'>
                <Typography variant='body2' color='text.secondary'>
                  Menampilkan {(safePage - 1) * rowsPerPage + 1} -{' '}
                  {Math.min(safePage * rowsPerPage, sortedRows.length)} dari{' '}
                  {sortedRows.length} catatan kehadiran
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
                Tidak ada data kehadiran
              </Typography>
              <Typography variant='body2' color='text.secondary'>
                Coba ubah atau reset filter yang sedang digunakan.
              </Typography>
            </CardContent>
          )}
        </Card>
      </div>

      {/* Lembar Cetak Resmi Instansi */}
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
            emptyMessage: 'Tidak ada data kehadiran sesuai filter yang dipilih.',
            columns: PRINT_COLUMNS,
            rows: sortedRows,
            footerCells: printFooterCells
          }}
        />
      )}
    </>
  )
}

export default AttendanceReportPage
