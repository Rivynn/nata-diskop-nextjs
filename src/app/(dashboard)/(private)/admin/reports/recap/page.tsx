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
  RecapReportResultDTO,
  RecapReportRowDTO
} from '@/services/recap-report.service'
import '@/styles/report-print.css'

type RecapReportResponse = {
  success: boolean
  message?: string
  docNumber: string
  generatedAt: string
  verificationUrl: string
  institution: InstitutionHeaderDTO
  signer: SignerDTO | null
  categories: { id: number; name: string }[]
  report: RecapReportResultDTO
}

type SortKey =
  | 'trainingCode'
  | 'trainingTitle'
  | 'categoryName'
  | 'status'
  | 'registrationsCount'
  | 'participantsCount'
  | 'passedCount'
  | 'averageScoreNumeric'
  | 'certificatesIssuedCount'
  | 'employedAlumniCount'

type PrintableRecapKey = Exclude<
  keyof RecapReportRowDTO,
  'averageScoreNumeric' | 'method'
>

const STATUS_COLOR: Record<
  string,
  'default' | 'primary' | 'success' | 'warning' | 'error' | 'info'
> = {
  DRAFT: 'default',
  OPEN: 'info',
  ONGOING: 'warning',
  COMPLETED: 'success',
  CANCELLED: 'error'
}

const PRINT_COLUMNS: ReportColumn<PrintableRecapKey>[] = [
  { key: 'no', label: 'No', align: 'center' },
  { key: 'trainingCode', label: 'Kode' },
  { key: 'trainingTitle', label: 'Program Pelatihan', wrap: true },
  { key: 'categoryName', label: 'Kategori', wrap: true },
  { key: 'scheduleRange', label: 'Jadwal', wrap: true },
  { key: 'status', label: 'Status', align: 'center' },
  { key: 'quota', label: 'Kuota', align: 'right' },
  { key: 'registrationsCount', label: 'Pendaftar', align: 'right' },
  { key: 'participantsCount', label: 'Peserta', align: 'right' },
  { key: 'sessionsCount', label: 'Sesi', align: 'right' },
  { key: 'passedCount', label: 'Lulus', align: 'right' },
  { key: 'averageScore', label: 'Rata Nilai', align: 'right' },
  { key: 'certificatesIssuedCount', label: 'Sertifikat', align: 'right' },
  { key: 'employedAlumniCount', label: 'Bekerja/Usaha', align: 'right' }
]

const RecapReportPage = () => {
  const [search, setSearch] = useState('')
  const [categoryId, setCategoryId] = useState<string>('ALL')
  const [status, setStatus] = useState<string>('ALL')
  const [method, setMethod] = useState<string>('ALL')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')

  const [sortKey, setSortKey] = useState<SortKey>('trainingCode')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')

  const [page, setPage] = useState(1)
  const [rowsPerPage, setRowsPerPage] = useState<number>(10)

  const [data, setData] = useState<RecapReportResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchReport = useCallback(async () => {
    setLoading(true)
    setError(null)

    try {
      const params = new URLSearchParams()

      if (search.trim()) params.set('search', search.trim())
      if (categoryId !== 'ALL') params.set('categoryId', categoryId)
      if (status !== 'ALL') params.set('status', status)
      if (method !== 'ALL') params.set('method', method)
      if (dateFrom) params.set('dateFrom', dateFrom)
      if (dateTo) params.set('dateTo', dateTo)

      const queryString = params.toString()
      const url = queryString
        ? `/api/admin/reports/recap?${queryString}`
        : '/api/admin/reports/recap'

      const res = await fetch(url, { cache: 'no-store' })
      const json = (await res.json()) as RecapReportResponse

      if (!res.ok || !json.success) {
        throw new Error(json.message || `HTTP ${res.status}`)
      }

      setData(json)
      setPage(1)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Gagal memuat laporan rekapitulasi.'
      )
      setData(null)
    } finally {
      setLoading(false)
    }
  }, [search, categoryId, status, method, dateFrom, dateTo])

  useEffect(() => {
    void fetchReport()
  }, [fetchReport])

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir(prev => (prev === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortKey(key)
      setSortDir(
        typeof (data?.report.rows?.[0]?.[key] ?? '') === 'number' ? 'desc' : 'asc'
      )
    }
    setPage(1)
  }

  const sortedRows = useMemo<RecapReportRowDTO[]>(() => {
    const rows = data?.report.rows ?? []

    return [...rows]
      .sort((a, b) => {
        const valA = a[sortKey]
        const valB = b[sortKey]

        if (typeof valA === 'number' && typeof valB === 'number') {
          return sortDir === 'asc' ? valA - valB : valB - valA
        }

        const cmp = String(valA).localeCompare(String(valB), 'id')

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

  const printableRows = useMemo<Record<PrintableRecapKey, string | number>[]>(
    () =>
      sortedRows.map(row => ({
        no: row.no,
        trainingCode: row.trainingCode,
        trainingTitle: row.trainingTitle,
        categoryName: row.categoryName,
        scheduleRange: row.scheduleRange,
        status: row.status,
        quota: row.quota,
        registrationsCount: row.registrationsCount,
        participantsCount: row.participantsCount,
        sessionsCount: row.sessionsCount,
        passedCount: row.passedCount,
        averageScore: row.averageScore,
        certificatesIssuedCount: row.certificatesIssuedCount,
        employedAlumniCount: row.employedAlumniCount
      })),
    [sortedRows]
  )

  const printFooterCells = useMemo<ReportFooterCell[]>(() => {
    if (!data?.report.totals) return []

    const t = data.report.totals

    return [
      { colSpan: 7, value: 'TOTAL REKAPITULASI KESELURUHAN', align: 'right' },
      { value: t.totalRegistrations, align: 'right' },
      { value: t.totalParticipants, align: 'right' },
      { value: '-', align: 'center' },
      { value: t.totalPassed, align: 'right' },
      { value: t.overallAverageScore, align: 'right' },
      { value: t.totalCertificates, align: 'right' },
      { value: t.totalEmployedAlumni, align: 'right' }
    ]
  }, [data?.report.totals])

  const handleReset = () => {
    setSearch('')
    setCategoryId('ALL')
    setStatus('ALL')
    setMethod('ALL')
    setDateFrom('')
    setDateTo('')
    setPage(1)
  }

  const totals = data?.report.totals ?? {
    totalTrainings: 0,
    totalRegistrations: 0,
    totalParticipants: 0,
    totalPassed: 0,
    totalCertificates: 0,
    totalEmployedAlumni: 0,
    overallAverageScore: '0.0'
  }

  const summaryCards = [
    {
      label: 'Total Pelatihan',
      value: totals.totalTrainings,
      color: 'text.primary'
    },
    {
      label: 'Total Pendaftar',
      value: totals.totalRegistrations,
      color: 'info.main'
    },
    {
      label: 'Peserta Aktif',
      value: totals.totalParticipants,
      color: 'primary.main'
    },
    {
      label: 'Total Lulus',
      value: totals.totalPassed,
      color: 'success.main'
    },
    {
      label: 'Sertifikat Terbit',
      value: totals.totalCertificates,
      color: 'warning.main'
    },
    {
      label: 'Alumni Bekerja/Usaha',
      value: totals.totalEmployedAlumni,
      color: 'secondary.main'
    }
  ]

  return (
    <>
      <div className='screen-only flex flex-col gap-6'>
        {/* Header */}
        <div className='flex flex-wrap items-center justify-between gap-4'>
          <div>
            <Typography variant='h4' className='font-semibold'>
              Laporan Rekapitulasi Pelatihan
            </Typography>
            <Typography variant='body2' color='text.secondary'>
              Ringkasan menyeluruh penyelenggaraan pelatihan, kelulusan, sertifikasi, dan serapan alumni.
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

        {/* Ringkasan Eksekutif */}
        <div className='grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6'>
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
                label='Cari Pelatihan / Kode'
                placeholder='Kode, nama pelatihan, batch, atau mitra...'
                value={search}
                onChange={e => setSearch(e.target.value)}
              />

              <CustomTextField
                select
                label='Kategori Pelatihan'
                value={categoryId}
                onChange={e => setCategoryId(e.target.value)}
              >
                <MenuItem value='ALL'>Semua Kategori</MenuItem>
                {(data?.categories ?? []).map(item => (
                  <MenuItem key={item.id} value={String(item.id)}>
                    {item.name}
                  </MenuItem>
                ))}
              </CustomTextField>

              <CustomTextField
                select
                label='Status Pelatihan'
                value={status}
                onChange={e => setStatus(e.target.value)}
              >
                <MenuItem value='ALL'>Semua Status</MenuItem>
                <MenuItem value='DRAFT'>DRAFT</MenuItem>
                <MenuItem value='OPEN'>OPEN</MenuItem>
                <MenuItem value='ONGOING'>ONGOING</MenuItem>
                <MenuItem value='COMPLETED'>COMPLETED</MenuItem>
                <MenuItem value='CANCELLED'>CANCELLED</MenuItem>
              </CustomTextField>

              <CustomTextField
                select
                label='Metode Pelaksanaan'
                value={method}
                onChange={e => setMethod(e.target.value)}
              >
                <MenuItem value='ALL'>Semua Metode</MenuItem>
                <MenuItem value='OFFLINE'>OFFLINE</MenuItem>
                <MenuItem value='ONLINE'>ONLINE</MenuItem>
                <MenuItem value='HYBRID'>HYBRID</MenuItem>
              </CustomTextField>
            </div>

            <div className='flex flex-wrap items-end justify-between gap-4'>
              <div className='flex flex-wrap items-center gap-4'>
                <CustomTextField
                  type='date'
                  label='Tanggal Mulai Dari'
                  value={dateFrom}
                  onChange={e => setDateFrom(e.target.value)}
                  slotProps={{ inputLabel: { shrink: true } }}
                />

                <CustomTextField
                  type='date'
                  label='Tanggal Mulai Sampai'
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
                Rekapitulasi Per Program Pelatihan
              </Typography>
              <Chip
                size='small'
                variant='tonal'
                color='primary'
                label={loading ? 'Memuat...' : `${sortedRows.length} Program`}
              />
              {!loading && (
                <Chip
                  size='small'
                  variant='tonal'
                  color='success'
                  label={`Rata-rata Nilai: ${totals.overallAverageScore}`}
                />
              )}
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
                        active={sortKey === 'trainingCode'}
                        direction={sortKey === 'trainingCode' ? sortDir : 'asc'}
                        onClick={() => handleSort('trainingCode')}
                      >
                        Kode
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
                        active={sortKey === 'categoryName'}
                        direction={sortKey === 'categoryName' ? sortDir : 'asc'}
                        onClick={() => handleSort('categoryName')}
                      >
                        Kategori
                      </TableSortLabel>
                    </th>
                    <th className='text-center'>
                      <TableSortLabel
                        active={sortKey === 'status'}
                        direction={sortKey === 'status' ? sortDir : 'asc'}
                        onClick={() => handleSort('status')}
                      >
                        Status
                      </TableSortLabel>
                    </th>
                    <th className='text-right'>
                      <TableSortLabel
                        active={sortKey === 'registrationsCount'}
                        direction={
                          sortKey === 'registrationsCount' ? sortDir : 'asc'
                        }
                        onClick={() => handleSort('registrationsCount')}
                      >
                        Pendaftar
                      </TableSortLabel>
                    </th>
                    <th className='text-right'>
                      <TableSortLabel
                        active={sortKey === 'participantsCount'}
                        direction={
                          sortKey === 'participantsCount' ? sortDir : 'asc'
                        }
                        onClick={() => handleSort('participantsCount')}
                      >
                        Peserta
                      </TableSortLabel>
                    </th>
                    <th className='text-right'>Sesi</th>
                    <th className='text-right'>
                      <TableSortLabel
                        active={sortKey === 'passedCount'}
                        direction={sortKey === 'passedCount' ? sortDir : 'asc'}
                        onClick={() => handleSort('passedCount')}
                      >
                        Lulus
                      </TableSortLabel>
                    </th>
                    <th className='text-right'>
                      <TableSortLabel
                        active={sortKey === 'averageScoreNumeric'}
                        direction={
                          sortKey === 'averageScoreNumeric' ? sortDir : 'asc'
                        }
                        onClick={() => handleSort('averageScoreNumeric')}
                      >
                        Rata Nilai
                      </TableSortLabel>
                    </th>
                    <th className='text-right'>
                      <TableSortLabel
                        active={sortKey === 'certificatesIssuedCount'}
                        direction={
                          sortKey === 'certificatesIssuedCount' ? sortDir : 'asc'
                        }
                        onClick={() => handleSort('certificatesIssuedCount')}
                      >
                        Sertifikat
                      </TableSortLabel>
                    </th>
                    <th className='text-right'>
                      <TableSortLabel
                        active={sortKey === 'employedAlumniCount'}
                        direction={
                          sortKey === 'employedAlumniCount' ? sortDir : 'asc'
                        }
                        onClick={() => handleSort('employedAlumniCount')}
                      >
                        Bekerja/Usaha
                      </TableSortLabel>
                    </th>
                  </tr>
                  </thead>

                  <tbody>
                  {paginatedRows.map(row => (
                    <tr key={row.trainingCode}>
                      <td>{row.no}</td>
                      <td className='font-medium whitespace-nowrap'>
                        {row.trainingCode}
                      </td>
                      <td>
                        <div className='font-medium'>{row.trainingTitle}</div>
                        <Typography variant='caption' color='text.secondary'>
                          {row.scheduleRange} • {row.method}
                        </Typography>
                      </td>
                      <td>{row.categoryName}</td>
                      <td className='text-center whitespace-nowrap'>
                        <Chip
                          size='small'
                          variant='tonal'
                          color={STATUS_COLOR[row.status] ?? 'default'}
                          label={row.status}
                        />
                      </td>
                      <td className='text-right whitespace-nowrap'>
                        {row.registrationsCount} / {row.quota}
                      </td>
                      <td className='text-right font-medium whitespace-nowrap'>
                        {row.participantsCount}
                      </td>
                      <td className='text-right whitespace-nowrap'>
                        {row.sessionsCount}
                      </td>
                      <td className='text-right font-medium text-success whitespace-nowrap'>
                        {row.passedCount}
                      </td>
                      <td className='text-right font-bold whitespace-nowrap'>
                        {row.averageScore}
                      </td>
                      <td className='text-right whitespace-nowrap'>
                        {row.certificatesIssuedCount}
                      </td>
                      <td className='text-right whitespace-nowrap'>
                        {row.employedAlumniCount}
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
                  {sortedRows.length} program pelatihan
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
                Tidak ada data rekapitulasi pelatihan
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
            emptyMessage: 'Tidak ada data rekapitulasi pelatihan sesuai filter yang dipilih.',
            columns: PRINT_COLUMNS,
            rows: printableRows,
            footerCells: printFooterCells
          }}
        />
      )}
    </>
  )
}

export default RecapReportPage
