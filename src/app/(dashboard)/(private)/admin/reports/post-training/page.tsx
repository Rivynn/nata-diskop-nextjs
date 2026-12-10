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
  PostTrainingReportResultDTO,
  PostTrainingReportRowDTO
} from '@/services/post-training-report.service'
import '@/styles/report-print.css'

type PostTrainingReportResponse = {
  success: boolean
  message?: string
  docNumber: string
  generatedAt: string
  verificationUrl: string
  institution: InstitutionHeaderDTO
  signer: SignerDTO | null
  trainings: { id: string; code: string; title: string }[]
  sessions: { id: string; trainingId: string; label: string }[]
  report: PostTrainingReportResultDTO
}

type SortKey =
  | 'participantCode'
  | 'fullName'
  | 'trainingTitle'
  | 'employmentStatus'
  | 'companyName'
  | 'workLocation'
  | 'hasObstacleLabel'
  | 'submittedAt'

type PrintablePostTrainingKey = Exclude<
  keyof PostTrainingReportRowDTO,
  'trainingCode' | 'sessionTitle'
>

const EMPLOYMENT_COLOR: Record<
  string,
  'default' | 'primary' | 'success' | 'warning' | 'error' | 'info'
> = {
  EMPLOYED: 'success',
  SELF_EMPLOYED: 'primary',
  STUDYING: 'info',
  UNEMPLOYED: 'warning'
}

const PRINT_COLUMNS: ReportColumn<PrintablePostTrainingKey>[] = [
  { key: 'no', label: 'No', align: 'center' },
  { key: 'participantCode', label: 'Kode' },
  { key: 'fullName', label: 'Nama Alumni', wrap: true },
  { key: 'trainingTitle', label: 'Program Pelatihan', wrap: true },
  { key: 'employmentStatus', label: 'Status Kerja' },
  { key: 'companyName', label: 'Instansi / Usaha', wrap: true },
  { key: 'jobTitle', label: 'Posisi / Peran', wrap: true },
  { key: 'workLocation', label: 'Lokasi', wrap: true },
  { key: 'hasObstacleLabel', label: 'Kendala', align: 'center' },
  { key: 'submittedAt', label: 'Tgl Isi', align: 'center' }
]

const PostTrainingReportPage = () => {
  const [search, setSearch] = useState('')
  const [trainingId, setTrainingId] = useState<string>('ALL')
  const [sessionId, setSessionId] = useState<string>('ALL')
  const [employmentStatus, setEmploymentStatus] = useState<string>('ALL')
  const [hasObstacle, setHasObstacle] = useState<string>('ALL')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')

  const [sortKey, setSortKey] = useState<SortKey>('submittedAt')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')

  const [page, setPage] = useState(1)
  const [rowsPerPage, setRowsPerPage] = useState<number>(10)

  const [data, setData] = useState<PostTrainingReportResponse | null>(null)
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
      if (employmentStatus !== 'ALL') {
        params.set('employmentStatus', employmentStatus)
      }
      if (hasObstacle !== 'ALL') params.set('hasObstacle', hasObstacle)
      if (dateFrom) params.set('dateFrom', dateFrom)
      if (dateTo) params.set('dateTo', dateTo)

      const queryString = params.toString()
      const url = queryString
        ? `/api/admin/reports/post-training?${queryString}`
        : '/api/admin/reports/post-training'

      const res = await fetch(url, { cache: 'no-store' })
      const json = (await res.json()) as PostTrainingReportResponse

      if (!res.ok || !json.success) {
        throw new Error(json.message || `HTTP ${res.status}`)
      }

      setData(json)
      setPage(1)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Gagal memuat laporan pasca pelatihan.'
      )
      setData(null)
    } finally {
      setLoading(false)
    }
  }, [search, trainingId, sessionId, employmentStatus, hasObstacle, dateFrom, dateTo])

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

  const sortedRows = useMemo<PostTrainingReportRowDTO[]>(() => {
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

  const printableRows = useMemo<Record<PrintablePostTrainingKey, string | number>[]>(
    () =>
      sortedRows.map(row => ({
        no: row.no,
        participantCode: row.participantCode,
        fullName: row.fullName,
        trainingTitle: row.trainingTitle,
        employmentStatus: row.employmentStatus,
        companyName: row.companyName,
        jobTitle: row.jobTitle,
        workLocation: row.workLocation,
        hasObstacleLabel: row.hasObstacleLabel,
        obstacleCategory: row.obstacleCategory,
        submittedAt: row.submittedAt
      })),
    [sortedRows]
  )

  const printFooterCells = useMemo<ReportFooterCell[]>(() => {
    if (!data?.report.totals) return []

    return [
      { colSpan: 7, value: 'TOTAL RESPONS PASCA PELATIHAN', align: 'right' },
      { value: data.report.totals.totalResponses, align: 'right' },
      {
        colSpan: 2,
        value: `Bekerja/Usaha: ${data.report.totals.employedCount} (${data.report.totals.employmentRate}) | Kendala: ${data.report.totals.obstacleCount}`,
        align: 'left'
      }
    ]
  }, [data?.report.totals])

  const handleReset = () => {
    setSearch('')
    setTrainingId('ALL')
    setSessionId('ALL')
    setEmploymentStatus('ALL')
    setHasObstacle('ALL')
    setDateFrom('')
    setDateTo('')
    setPage(1)
  }

  const totals = data?.report.totals ?? {
    totalResponses: 0,
    employedCount: 0,
    selfEmployedCount: 0,
    obstacleCount: 0,
    employmentRate: '0.0%'
  }

  const summaryCards = [
    {
      label: 'Total Respons',
      value: totals.totalResponses,
      color: 'text.primary'
    },
    {
      label: 'Bekerja / Berusaha',
      value: totals.employedCount,
      color: 'success.main'
    },
    {
      label: 'Wirausaha',
      value: totals.selfEmployedCount,
      color: 'primary.main'
    },
    {
      label: 'Melapor Kendala',
      value: totals.obstacleCount,
      color: 'warning.main'
    },
    {
      label: 'Tingkat Serapan',
      value: totals.employmentRate,
      color: 'info.main'
    }
  ]

  return (
    <>
      <div className='screen-only flex flex-col gap-6'>
        {/* Header */}
        <div className='flex flex-wrap items-center justify-between gap-4'>
          <div>
            <Typography variant='h4' className='font-semibold'>
              Laporan Pasca Pelatihan
            </Typography>
            <Typography variant='body2' color='text.secondary'>
              Kelola filter data tracer study alumni dan cetak dokumen resmi ber-QR tanda tangan.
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

        {/* Ringkasan Pasca Pelatihan */}
        <div className='grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5'>
          {summaryCards.map(item => (
            <Card key={item.label}>
              <CardContent className='py-4'>
                <Typography variant='body2' color='text.secondary'>
                  {item.label}
                </Typography>
                {loading ? (
                  <Skeleton width={64} height={36} />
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
                label='Cari Alumni / Usaha / Lokasi'
                placeholder='Nama, instansi/usaha, posisi, atau lokasi...'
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
                label='Sesi Pasca Pelatihan'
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
                label='Status Kerja / Usaha'
                value={employmentStatus}
                onChange={e => setEmploymentStatus(e.target.value)}
              >
                <MenuItem value='ALL'>Semua Status</MenuItem>
                <MenuItem value='EMPLOYED'>EMPLOYED</MenuItem>
                <MenuItem value='SELF_EMPLOYED'>SELF_EMPLOYED</MenuItem>
                <MenuItem value='STUDYING'>STUDYING</MenuItem>
                <MenuItem value='UNEMPLOYED'>UNEMPLOYED</MenuItem>
              </CustomTextField>
            </div>

            <div className='flex flex-wrap items-end justify-between gap-4'>
              <div className='flex flex-wrap items-center gap-4'>
                <CustomTextField
                  select
                  label='Kondisi Kendala'
                  value={hasObstacle}
                  onChange={e => setHasObstacle(e.target.value)}
                  sx={{ minWidth: 180 }}
                >
                  <MenuItem value='ALL'>Semua Kondisi</MenuItem>
                  <MenuItem value='YES'>ADA KENDALA</MenuItem>
                  <MenuItem value='NO'>TIDAK ADA</MenuItem>
                </CustomTextField>

                <CustomTextField
                  type='date'
                  label='Tanggal Isi Dari'
                  value={dateFrom}
                  onChange={e => setDateFrom(e.target.value)}
                  slotProps={{ inputLabel: { shrink: true } }}
                />

                <CustomTextField
                  type='date'
                  label='Tanggal Isi Sampai'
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
                Daftar Respons Pasca Pelatihan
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
                        Nama Alumni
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
                        active={sortKey === 'employmentStatus'}
                        direction={sortKey === 'employmentStatus' ? sortDir : 'asc'}
                        onClick={() => handleSort('employmentStatus')}
                      >
                        Status Kerja
                      </TableSortLabel>
                    </th>
                    <th>
                      <TableSortLabel
                        active={sortKey === 'companyName'}
                        direction={sortKey === 'companyName' ? sortDir : 'asc'}
                        onClick={() => handleSort('companyName')}
                      >
                        Instansi / Usaha & Posisi
                      </TableSortLabel>
                    </th>
                    <th>
                      <TableSortLabel
                        active={sortKey === 'workLocation'}
                        direction={sortKey === 'workLocation' ? sortDir : 'asc'}
                        onClick={() => handleSort('workLocation')}
                      >
                        Lokasi
                      </TableSortLabel>
                    </th>
                    <th className='text-center'>
                      <TableSortLabel
                        active={sortKey === 'hasObstacleLabel'}
                        direction={sortKey === 'hasObstacleLabel' ? sortDir : 'asc'}
                        onClick={() => handleSort('hasObstacleLabel')}
                      >
                        Kendala
                      </TableSortLabel>
                    </th>
                    <th className='text-center'>
                      <TableSortLabel
                        active={sortKey === 'submittedAt'}
                        direction={sortKey === 'submittedAt' ? sortDir : 'asc'}
                        onClick={() => handleSort('submittedAt')}
                      >
                        Tgl Isi
                      </TableSortLabel>
                    </th>
                  </tr>
                  </thead>

                  <tbody>
                  {paginatedRows.map(row => (
                    <tr key={`${row.participantCode}-${row.no}-${row.submittedAt}`}>
                      <td>{row.no}</td>
                      <td className='font-medium whitespace-nowrap'>
                        {row.participantCode}
                      </td>
                      <td className='font-medium'>{row.fullName}</td>
                      <td>
                        <div>{row.trainingTitle}</div>
                        <Typography variant='caption' color='text.secondary'>
                          {row.sessionTitle}
                        </Typography>
                      </td>
                      <td className='whitespace-nowrap'>
                        <Chip
                          size='small'
                          variant='tonal'
                          color={EMPLOYMENT_COLOR[row.employmentStatus] ?? 'default'}
                          label={row.employmentStatus}
                        />
                      </td>
                      <td>
                        <div>{row.companyName}</div>
                        <Typography variant='caption' color='text.secondary'>
                          {row.jobTitle}
                        </Typography>
                      </td>
                      <td>{row.workLocation}</td>
                      <td className='text-center whitespace-nowrap'>
                        <Chip
                          size='small'
                          variant='tonal'
                          color={
                            row.hasObstacleLabel === 'ADA KENDALA'
                              ? 'warning'
                              : 'success'
                          }
                          label={row.hasObstacleLabel}
                        />
                        {row.obstacleCategory !== '-' && (
                          <div>
                            <Typography variant='caption' color='text.secondary'>
                              {row.obstacleCategory}
                            </Typography>
                          </div>
                        )}
                      </td>
                      <td className='text-center whitespace-nowrap'>
                        {row.submittedAt}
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
                  {sortedRows.length} respons pasca pelatihan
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
                Tidak ada data pasca pelatihan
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
            emptyMessage: 'Tidak ada data pasca pelatihan sesuai filter yang dipilih.',
            columns: PRINT_COLUMNS,
            rows: printableRows,
            footerCells: printFooterCells
          }}
        />
      )}
    </>
  )
}

export default PostTrainingReportPage
