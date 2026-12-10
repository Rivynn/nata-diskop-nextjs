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

import CustomTextField from '@core/components/mui/TextField'
import PrintableReportSheet, {
  type InstitutionHeaderDTO,
  type ReportColumn,
  type ReportFooterCell,
  type SignerDTO
} from '@/components/reports/PrintableReportSheet'
import tableStyles from '@core/styles/table.module.css'
import type {
  TrainingReportResultDTO,
  TrainingReportRowDTO
} from '@/services/report.service'
import '@/styles/report-print.css'

type TrainingReportResponse = {
  success: boolean
  message?: string
  docNumber: string
  generatedAt: string
  verificationUrl: string
  institution: InstitutionHeaderDTO
  signer: SignerDTO | null
  categories: { id: number; name: string }[]
  report: TrainingReportResultDTO
}

type SortKey = 'code' | 'title' | 'startDate' | 'quota' | 'registrations' | 'participants'

const STATUS_COLOR: Record<
  string,
  'default' | 'primary' | 'success' | 'warning' | 'error' | 'info'
> = {
  DRAFT: 'secondary' as 'default',
  OPEN: 'info',
  ONGOING: 'warning',
  COMPLETED: 'success',
  CANCELLED: 'error'
}

const PRINT_COLUMNS: ReportColumn<keyof TrainingReportRowDTO>[] = [
  { key: 'no', label: 'No', align: 'center' },
  { key: 'code', label: 'Kode' },
  { key: 'title', label: 'Nama Pelatihan', wrap: true },
  { key: 'category', label: 'Kategori', wrap: true },
  { key: 'method', label: 'Metode' },
  { key: 'status', label: 'Status' },
  { key: 'startDate', label: 'Mulai', align: 'center' },
  { key: 'endDate', label: 'Selesai', align: 'center' },
  { key: 'quota', label: 'Kuota', align: 'right' },
  { key: 'registrations', label: 'Pendaftar', align: 'right' },
  { key: 'participants', label: 'Peserta', align: 'right' },
  { key: 'instructors', label: 'Pelatih', wrap: true }
]

const TrainingReportPage = () => {
  const [search, setSearch] = useState('')
  const [categoryId, setCategoryId] = useState<string>('ALL')
  const [status, setStatus] = useState<string>('ALL')
  const [method, setMethod] = useState<string>('ALL')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')

  const [sortKey, setSortKey] = useState<SortKey>('startDate')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')

  const [data, setData] = useState<TrainingReportResponse | null>(null)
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
        ? `/api/admin/reports/trainings?${queryString}`
        : '/api/admin/reports/trainings'

      const res = await fetch(url, { cache: 'no-store' })
      const json = (await res.json()) as TrainingReportResponse

      if (!res.ok || !json.success) {
        throw new Error(json.message || `HTTP ${res.status}`)
      }

      setData(json)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat laporan pelatihan.')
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
      setSortDir('asc')
    }
  }

  const sortedRows = useMemo<TrainingReportRowDTO[]>(() => {
    const rows = data?.report.rows ?? []

    return [...rows].sort((a, b) => {
      const valA = a[sortKey]
      const valB = b[sortKey]

      if (typeof valA === 'number' && typeof valB === 'number') {
        return sortDir === 'asc' ? valA - valB : valB - valA
      }

      const cmp = String(valA).localeCompare(String(valB), 'id')

      return sortDir === 'asc' ? cmp : -cmp
    })
  }, [data?.report.rows, sortKey, sortDir])

  const handleReset = () => {
    setSearch('')
    setCategoryId('ALL')
    setStatus('ALL')
    setMethod('ALL')
    setDateFrom('')
    setDateTo('')
  }

  const printFooterCells = useMemo<ReportFooterCell[]>(() => {
    if (!data?.report.totals) return []

    return [
      { colSpan: 8, value: 'TOTAL', align: 'right' },
      { value: data.report.totals.totalQuota, align: 'right' },
      { value: data.report.totals.totalRegistrations, align: 'right' },
      { value: data.report.totals.totalParticipants, align: 'right' },
      { value: `${data.report.totals.totalTrainings} Program`, align: 'left' }
    ]
  }, [data?.report.totals])

  return (
    <>
      {/* Tampilan Web Dinamis Vuexy */}
      <div className='screen-only flex flex-col gap-6'>
        <div className='flex flex-wrap items-center justify-between gap-4'>
          <div>
            <Typography variant='h4' className='font-semibold'>
              Laporan Pelatihan
            </Typography>
            <Typography variant='body2' color='text.secondary'>
              Kelola filter data pelatihan dan cetak dokumen resmi ber-QR tanda tangan.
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

        {/* Filter Card */}
        <Card>
          <CardContent className='flex flex-col gap-4'>
            <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4'>
              <CustomTextField
                label='Cari Pelatihan'
                placeholder='Kode, judul, atau batch...'
                value={search}
                onChange={e => setSearch(e.target.value)}
              />

              <CustomTextField
                select
                label='Kategori'
                value={categoryId}
                onChange={e => setCategoryId(e.target.value)}
              >
                <MenuItem value='ALL'>Semua Kategori</MenuItem>
                {(data?.categories ?? []).map(cat => (
                  <MenuItem key={cat.id} value={String(cat.id)}>
                    {cat.name}
                  </MenuItem>
                ))}
              </CustomTextField>

              <CustomTextField
                select
                label='Status'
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
                label='Metode'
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

        {/* Tabel Dinamis Vuexy */}
        <Card>
          <CardContent className='flex items-center justify-between gap-4 border-b border-divider'>
            <Typography variant='h6' className='font-medium'>
              Daftar Pelatihan
            </Typography>
            <Typography variant='body2' color='text.secondary'>
              {loading ? 'Memuat data...' : `${sortedRows.length} data`}
            </Typography>
          </CardContent>

          {loading ? (
            <CardContent className='flex flex-col gap-3'>
              {Array.from({ length: 5 }).map((_, idx) => (
                <Skeleton key={idx} variant='rectangular' height={44} />
              ))}
            </CardContent>
          ) : sortedRows.length > 0 ? (
            <div className='overflow-x-auto'>
              <table className={tableStyles.table}>
                <thead>
                <tr>
                  <th>No</th>
                  <th>
                    <TableSortLabel
                      active={sortKey === 'code'}
                      direction={sortKey === 'code' ? sortDir : 'asc'}
                      onClick={() => handleSort('code')}
                    >
                      Kode
                    </TableSortLabel>
                  </th>
                  <th>
                    <TableSortLabel
                      active={sortKey === 'title'}
                      direction={sortKey === 'title' ? sortDir : 'asc'}
                      onClick={() => handleSort('title')}
                    >
                      Nama Pelatihan
                    </TableSortLabel>
                  </th>
                  <th>Kategori</th>
                  <th>Metode</th>
                  <th>Status</th>
                  <th>
                    <TableSortLabel
                      active={sortKey === 'startDate'}
                      direction={sortKey === 'startDate' ? sortDir : 'asc'}
                      onClick={() => handleSort('startDate')}
                    >
                      Jadwal
                    </TableSortLabel>
                  </th>
                  <th className='text-right'>
                    <TableSortLabel
                      active={sortKey === 'quota'}
                      direction={sortKey === 'quota' ? sortDir : 'asc'}
                      onClick={() => handleSort('quota')}
                    >
                      Kuota
                    </TableSortLabel>
                  </th>
                  <th className='text-right'>
                    <TableSortLabel
                      active={sortKey === 'registrations'}
                      direction={sortKey === 'registrations' ? sortDir : 'asc'}
                      onClick={() => handleSort('registrations')}
                    >
                      Pendaftar
                    </TableSortLabel>
                  </th>
                  <th className='text-right'>
                    <TableSortLabel
                      active={sortKey === 'participants'}
                      direction={sortKey === 'participants' ? sortDir : 'asc'}
                      onClick={() => handleSort('participants')}
                    >
                      Peserta
                    </TableSortLabel>
                  </th>
                  <th>Pelatih</th>
                </tr>
                </thead>

                <tbody>
                {sortedRows.map((row, index) => (
                  <tr key={`${row.code}-${row.no}`}>
                    <td>{index + 1}</td>
                    <td className='font-medium'>{row.code}</td>
                    <td>
                      <div className='font-medium'>{row.title}</div>
                      {row.batchLabel !== '-' && (
                        <Typography variant='caption' color='text.secondary'>
                          {row.batchLabel}
                        </Typography>
                      )}
                    </td>
                    <td>{row.category}</td>
                    <td>
                      <Chip size='small' variant='tonal' color='primary' label={row.method} />
                    </td>
                    <td>
                      <Chip
                        size='small'
                        variant='tonal'
                        color={STATUS_COLOR[row.status] ?? 'default'}
                        label={row.status}
                      />
                    </td>
                    <td className='whitespace-nowrap'>
                      {row.startDate} - {row.endDate}
                    </td>
                    <td className='text-right'>{row.quota}</td>
                    <td className='text-right'>{row.registrations}</td>
                    <td className='text-right font-medium'>{row.participants}</td>
                    <td>{row.instructors}</td>
                  </tr>
                ))}
                </tbody>
              </table>
            </div>
          ) : (
            <CardContent className='py-12 text-center'>
              <Typography variant='h6' className='mbe-1'>
                Tidak ada data pelatihan
              </Typography>
              <Typography variant='body2' color='text.secondary'>
                Coba ubah atau reset filter yang sedang digunakan.
              </Typography>
            </CardContent>
          )}
        </Card>
      </div>

      {/* Lembar Cetak Resmi Instansi (Hanya muncul saat Print / PDF) */}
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
            emptyMessage: 'Tidak ada data pelatihan sesuai filter yang dipilih.',
            columns: PRINT_COLUMNS,
            rows: sortedRows,
            footerCells: printFooterCells
          }}
        />
      )}
    </>
  )
}

export default TrainingReportPage
