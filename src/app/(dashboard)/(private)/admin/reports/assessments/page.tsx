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
  AssessmentReportResultDTO,
  AssessmentReportRowDTO
} from '@/services/assessment-report.service'
import '@/styles/report-print.css'

type AssessmentReportResponse = {
  success: boolean
  message?: string
  docNumber: string
  generatedAt: string
  verificationUrl: string
  institution: InstitutionHeaderDTO
  signer: SignerDTO | null
  trainings: { id: string; code: string; title: string }[]
  report: AssessmentReportResultDTO
}

type SortKey =
  | 'participantCode'
  | 'fullName'
  | 'trainingTitle'
  | 'finalScoreNumeric'
  | 'gradeLabel'
  | 'passStatus'
  | 'gradedAt'

type PrintableAssessmentKey = Exclude<
  keyof AssessmentReportRowDTO,
  'finalScoreNumeric' | 'institution' | 'trainingCode' | 'feedback'
>

const PRINT_COLUMNS: ReportColumn<PrintableAssessmentKey>[] = [
  { key: 'no', label: 'No', align: 'center' },
  { key: 'participantCode', label: 'Kode' },
  { key: 'fullName', label: 'Nama Peserta', wrap: true },
  { key: 'trainingTitle', label: 'Program Pelatihan', wrap: true },
  { key: 'attendanceScore', label: 'Kehadiran', align: 'right' },
  { key: 'taskScore', label: 'Tugas', align: 'right' },
  { key: 'examScore', label: 'Ujian', align: 'right' },
  { key: 'practiceScore', label: 'Praktik', align: 'right' },
  { key: 'finalScore', label: 'Nilai Akhir', align: 'right' },
  { key: 'gradeLabel', label: 'Predikat', align: 'center' },
  { key: 'passStatus', label: 'Hasil', align: 'center' },
  { key: 'gradedAt', label: 'Tgl Nilai', align: 'center' }
]

const AssessmentReportPage = () => {
  const [search, setSearch] = useState('')
  const [trainingId, setTrainingId] = useState<string>('ALL')
  const [passStatus, setPassStatus] = useState<string>('ALL')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')

  const [sortKey, setSortKey] = useState<SortKey>('finalScoreNumeric')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')

  const [page, setPage] = useState(1)
  const [rowsPerPage, setRowsPerPage] = useState<number>(10)

  const [data, setData] = useState<AssessmentReportResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchReport = useCallback(async () => {
    setLoading(true)
    setError(null)

    try {
      const params = new URLSearchParams()

      if (search.trim()) params.set('search', search.trim())
      if (trainingId !== 'ALL') params.set('trainingId', trainingId)
      if (passStatus !== 'ALL') params.set('passStatus', passStatus)
      if (dateFrom) params.set('dateFrom', dateFrom)
      if (dateTo) params.set('dateTo', dateTo)

      const queryString = params.toString()
      const url = queryString
        ? `/api/admin/reports/assessments?${queryString}`
        : '/api/admin/reports/assessments'

      const res = await fetch(url, { cache: 'no-store' })
      const json = (await res.json()) as AssessmentReportResponse

      if (!res.ok || !json.success) {
        throw new Error(json.message || `HTTP ${res.status}`)
      }

      setData(json)
      setPage(1)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal memuat laporan penilaian.'
      )
      setData(null)
    } finally {
      setLoading(false)
    }
  }, [search, trainingId, passStatus, dateFrom, dateTo])

  useEffect(() => {
    void fetchReport()
  }, [fetchReport])

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir(prev => (prev === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortKey(key)
      setSortDir(key === 'finalScoreNumeric' ? 'desc' : 'asc')
    }
    setPage(1)
  }

  const sortedRows = useMemo<AssessmentReportRowDTO[]>(() => {
    const rows = data?.report.rows ?? []

    return [...rows]
      .sort((a, b) => {
        if (sortKey === 'finalScoreNumeric') {
          return sortDir === 'asc'
            ? a.finalScoreNumeric - b.finalScoreNumeric
            : b.finalScoreNumeric - a.finalScoreNumeric
        }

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

  const printableRows = useMemo<Record<PrintableAssessmentKey, string | number>[]>(
    () =>
      sortedRows.map(row => ({
        no: row.no,
        participantCode: row.participantCode,
        fullName: row.fullName,
        trainingTitle: row.trainingTitle,
        attendanceScore: row.attendanceScore,
        taskScore: row.taskScore,
        examScore: row.examScore,
        practiceScore: row.practiceScore,
        finalScore: row.finalScore,
        gradeLabel: row.gradeLabel,
        passStatus: row.passStatus,
        gradedAt: row.gradedAt
      })),
    [sortedRows]
  )

  const printFooterCells = useMemo<ReportFooterCell[]>(() => {
    if (!data?.report.totals) return []

    return [
      { colSpan: 8, value: 'RATA-RATA NILAI AKHIR', align: 'right' },
      { value: data.report.totals.averageFinalScore, align: 'right' },
      {
        colSpan: 3,
        value: `${data.report.totals.totalAssessed} Peserta Dinilai`,
        align: 'left'
      }
    ]
  }, [data?.report.totals])

  const handleReset = () => {
    setSearch('')
    setTrainingId('ALL')
    setPassStatus('ALL')
    setDateFrom('')
    setDateTo('')
    setPage(1)
  }

  const totals = data?.report.totals ?? {
    totalAssessed: 0,
    passedCount: 0,
    failedCount: 0,
    averageFinalScore: '0.0'
  }

  const summaryCards = [
    {
      label: 'Total Dinilai',
      value: totals.totalAssessed,
      color: 'text.primary'
    },
    {
      label: 'Lulus',
      value: totals.passedCount,
      color: 'success.main'
    },
    {
      label: 'Tidak Lulus',
      value: totals.failedCount,
      color: 'error.main'
    },
    {
      label: 'Rata-rata Nilai Akhir',
      value: totals.averageFinalScore,
      color: 'primary.main'
    }
  ]

  return (
    <>
      <div className='screen-only flex flex-col gap-6'>
        {/* Header */}
        <div className='flex flex-wrap items-center justify-between gap-4'>
          <div>
            <Typography variant='h4' className='font-semibold'>
              Laporan Penilaian
            </Typography>
            <Typography variant='body2' color='text.secondary'>
              Kelola filter hasil penilaian peserta dan cetak dokumen resmi ber-QR tanda tangan.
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

        {/* Ringkasan Jumlah & Rata-rata */}
        <div className='grid grid-cols-2 gap-4 lg:grid-cols-4'>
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
            <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3'>
              <CustomTextField
                label='Cari Peserta / Predikat'
                placeholder='Nama, kode, pelatihan, atau predikat...'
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
                label='Status Kelulusan'
                value={passStatus}
                onChange={e => setPassStatus(e.target.value)}
              >
                <MenuItem value='ALL'>Semua Hasil</MenuItem>
                <MenuItem value='PASSED'>LULUS</MenuItem>
                <MenuItem value='FAILED'>TIDAK LULUS</MenuItem>
              </CustomTextField>
            </div>

            <div className='flex flex-wrap items-end justify-between gap-4'>
              <div className='flex flex-wrap items-center gap-4'>
                <CustomTextField
                  type='date'
                  label='Tanggal Penilaian Dari'
                  value={dateFrom}
                  onChange={e => setDateFrom(e.target.value)}
                  slotProps={{ inputLabel: { shrink: true } }}
                />

                <CustomTextField
                  type='date'
                  label='Tanggal Penilaian Sampai'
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
                Daftar Penilaian Peserta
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
                    <th>
                      <TableSortLabel
                        active={sortKey === 'trainingTitle'}
                        direction={sortKey === 'trainingTitle' ? sortDir : 'asc'}
                        onClick={() => handleSort('trainingTitle')}
                      >
                        Program Pelatihan
                      </TableSortLabel>
                    </th>
                    <th className='text-right'>Kehadiran</th>
                    <th className='text-right'>Tugas</th>
                    <th className='text-right'>Ujian</th>
                    <th className='text-right'>Praktik</th>
                    <th className='text-right'>
                      <TableSortLabel
                        active={sortKey === 'finalScoreNumeric'}
                        direction={sortKey === 'finalScoreNumeric' ? sortDir : 'asc'}
                        onClick={() => handleSort('finalScoreNumeric')}
                      >
                        Nilai Akhir
                      </TableSortLabel>
                    </th>
                    <th className='text-center'>
                      <TableSortLabel
                        active={sortKey === 'gradeLabel'}
                        direction={sortKey === 'gradeLabel' ? sortDir : 'asc'}
                        onClick={() => handleSort('gradeLabel')}
                      >
                        Predikat
                      </TableSortLabel>
                    </th>
                    <th className='text-center'>
                      <TableSortLabel
                        active={sortKey === 'passStatus'}
                        direction={sortKey === 'passStatus' ? sortDir : 'asc'}
                        onClick={() => handleSort('passStatus')}
                      >
                        Hasil
                      </TableSortLabel>
                    </th>
                    <th className='text-center'>
                      <TableSortLabel
                        active={sortKey === 'gradedAt'}
                        direction={sortKey === 'gradedAt' ? sortDir : 'asc'}
                        onClick={() => handleSort('gradedAt')}
                      >
                        Tgl Nilai
                      </TableSortLabel>
                    </th>
                  </tr>
                  </thead>

                  <tbody>
                  {paginatedRows.map(row => (
                    <tr key={`${row.participantCode}-${row.no}-${row.trainingCode}`}>
                      <td>{row.no}</td>
                      <td className='font-medium whitespace-nowrap'>
                        {row.participantCode}
                      </td>
                      <td>
                        <div className='font-medium'>{row.fullName}</div>
                        <Typography variant='caption' color='text.secondary'>
                          {row.institution}
                        </Typography>
                      </td>
                      <td>
                        <div>{row.trainingTitle}</div>
                        <Typography variant='caption' color='text.secondary'>
                          {row.trainingCode}
                        </Typography>
                      </td>
                      <td className='text-right whitespace-nowrap'>
                        {row.attendanceScore}
                      </td>
                      <td className='text-right whitespace-nowrap'>{row.taskScore}</td>
                      <td className='text-right whitespace-nowrap'>{row.examScore}</td>
                      <td className='text-right whitespace-nowrap'>
                        {row.practiceScore}
                      </td>
                      <td className='text-right font-bold whitespace-nowrap'>
                        {row.finalScore}
                      </td>
                      <td className='text-center whitespace-nowrap'>
                        {row.gradeLabel}
                      </td>
                      <td className='text-center whitespace-nowrap'>
                        <Chip
                          size='small'
                          variant='tonal'
                          color={row.passStatus === 'LULUS' ? 'success' : 'error'}
                          label={row.passStatus}
                        />
                      </td>
                      <td className='text-center whitespace-nowrap'>{row.gradedAt}</td>
                    </tr>
                  ))}
                  </tbody>
                </table>
              </div>

              <CardContent className='flex flex-wrap items-center justify-between gap-4 border-t border-divider'>
                <Typography variant='body2' color='text.secondary'>
                  Menampilkan {(safePage - 1) * rowsPerPage + 1} -{' '}
                  {Math.min(safePage * rowsPerPage, sortedRows.length)} dari{' '}
                  {sortedRows.length} data penilaian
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
                Tidak ada data penilaian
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
            emptyMessage: 'Tidak ada data penilaian sesuai filter yang dipilih.',
            columns: PRINT_COLUMNS,
            rows: printableRows,
            footerCells: printFooterCells
          }}
        />
      )}
    </>
  )
}

export default AssessmentReportPage
