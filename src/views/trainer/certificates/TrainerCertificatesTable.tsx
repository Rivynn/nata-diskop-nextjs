'use client'

// React & Next Imports
import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'

// MUI Imports
import Card from '@mui/material/Card'
import CardHeader from '@mui/material/CardHeader'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import Grid from '@mui/material/Grid2'
import IconButton from '@mui/material/IconButton'
import Tooltip from '@mui/material/Tooltip'
import MenuItem from '@mui/material/MenuItem'
import TablePagination from '@mui/material/TablePagination'
import Typography from '@mui/material/Typography'
import LinearProgress from '@mui/material/LinearProgress'
import CardContent from '@mui/material/CardContent'
import type { TextFieldProps } from '@mui/material/TextField'

// Third-party Imports
import classnames from 'classnames'
import { rankItem } from '@tanstack/match-sorter-utils'
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  useReactTable,
  getFilteredRowModel,
  getFacetedRowModel,
  getFacetedUniqueValues,
  getFacetedMinMaxValues,
  getPaginationRowModel,
  getSortedRowModel
} from '@tanstack/react-table'
import type { ColumnDef, FilterFn } from '@tanstack/react-table'
import type { RankingInfo } from '@tanstack/match-sorter-utils'

// Type Imports
import type { ThemeColor } from '@core/types'
import type {
  TrainerCertificateCourseOption,
  TrainerCertificateRow
} from '@/services/trainer/trainer-certificate.service'

// Component Imports
import CustomAvatar from '@core/components/mui/Avatar'
import CustomTextField from '@core/components/mui/TextField'
import TablePaginationComponent from '@components/TablePaginationComponent'
import CertificateDetailDrawer from './CertificateDetailDrawer'

// Util Imports
import { getInitials } from '@/utils/getInitials'

// Style Imports
import tableStyles from '@core/styles/table.module.css'

declare module '@tanstack/table-core' {
  interface FilterFns {
    fuzzy: FilterFn<unknown>
  }
  interface FilterMeta {
    itemRank: RankingInfo
  }
}

type Props = {
  tableData?: TrainerCertificateRow[]
  courses?: TrainerCertificateCourseOption[]
  loading?: boolean
}

const statusColorMap: Record<'DRAFT' | 'ISSUED' | 'REVOKED', ThemeColor> = {
  DRAFT: 'warning',
  ISSUED: 'success',
  REVOKED: 'error'
}

const fuzzyFilter: FilterFn<TrainerCertificateRow> = (row, _columnId, value, addMeta) => {
  const query = String(value ?? '')
    .trim()
    .toLowerCase()

  if (!query) return true

  const item = row.original
  const searchable = [
    item.certificateNumber,
    item.participantName,
    item.participantEmail ?? '',
    item.participantCode ?? '',
    item.trainingCode,
    item.trainingTitle,
    item.batchLabel ?? '',
    item.statusLabel
  ]
    .join(' ')
    .toLowerCase()

  const itemRank = rankItem(searchable, query)
  addMeta({ itemRank })

  return itemRank.passed
}

const DebouncedInput = ({
                          value: initialValue,
                          onChange,
                          debounce = 400,
                          ...props
                        }: {
  value: string | number
  onChange: (value: string | number) => void
  debounce?: number
} & Omit<TextFieldProps, 'onChange'>) => {
  const [value, setValue] = useState(initialValue)

  useEffect(() => {
    setValue(initialValue)
  }, [initialValue])

  useEffect(() => {
    const timeout = setTimeout(() => {
      onChange(value)
    }, debounce)

    return () => clearTimeout(timeout)
  }, [value, debounce, onChange])

  return <CustomTextField {...props} value={value} onChange={e => setValue(e.target.value)} />
}

const formatDate = (iso?: string | null) => {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'

  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  }).format(d)
}

const columnHelper = createColumnHelper<TrainerCertificateRow>()

const TrainerCertificatesTable = ({
                                    tableData = [],
                                    courses = [],
                                    loading = false
                                  }: Props) => {
  const [courseFilter, setCourseFilter] = useState<string>('')
  const [statusFilter, setStatusFilter] = useState<string>('')
  const [globalFilter, setGlobalFilter] = useState('')
  const [detailRow, setDetailRow] = useState<TrainerCertificateRow | null>(null)

  const filteredData = useMemo(() => {
    return tableData.filter(item => {
      if (courseFilter && item.trainingId !== courseFilter) return false
      if (statusFilter && item.status !== statusFilter) return false
      return true
    })
  }, [tableData, courseFilter, statusFilter])

  const handleResetFilters = useCallback(() => {
    setCourseFilter('')
    setStatusFilter('')
    setGlobalFilter('')
  }, [])

  const handleExportCsv = useCallback(() => {
    if (!filteredData.length) return

    const headers = [
      'Nomor Sertifikat',
      'Nama Peserta',
      'Email',
      'Kode Kelas',
      'Program Pelatihan',
      'Nilai Akhir',
      'Grade',
      'Tanggal Terbit',
      'Status'
    ]
    const escapeCsv = (val: unknown) => `"${String(val ?? '').replace(/"/g, '""')}"`

    const csv = [
      headers.map(escapeCsv).join(','),
      ...filteredData.map(item =>
        [
          item.certificateNumber,
          item.participantName,
          item.participantEmail ?? '-',
          item.trainingCode,
          item.trainingTitle,
          item.finalScore ?? '-',
          item.gradeLabel ?? '-',
          formatDate(item.issuedAt),
          item.statusLabel
        ]
          .map(escapeCsv)
          .join(',')
      )
    ].join('\n')

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.setAttribute('download', `sertifikat-pelatihan-${new Date().toISOString().slice(0, 10)}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }, [filteredData])

  const columns = useMemo<ColumnDef<TrainerCertificateRow, any>[]>(
    () => [
      columnHelper.accessor('certificateNumber', {
        header: 'Nomor Sertifikat',
        cell: ({ row }) => {
          const item = row.original
          return (
            <div className='flex items-center gap-3 min-is-[210px]'>
              <CustomAvatar
                skin='light'
                color={statusColorMap[item.status]}
                size={36}
                variant='rounded'
              >
                <i className='tabler-certificate text-[19px]' />
              </CustomAvatar>
              <div className='flex flex-col'>
                <Typography color='text.primary' className='font-medium'>
                  {item.certificateNumber}
                </Typography>
                <Typography variant='caption' color='text.secondary'>
                  Terbit: {formatDate(item.issuedAt)}
                </Typography>
              </div>
            </div>
          )
        }
      }),
      columnHelper.accessor('participantName', {
        header: 'Peserta',
        cell: ({ row }) => {
          const item = row.original
          return (
            <div className='flex items-center gap-3 min-is-[210px]'>
              <CustomAvatar
                src={item.participantAvatar ?? undefined}
                skin='light'
                color='primary'
                size={34}
              >
                {getInitials(item.participantName)}
              </CustomAvatar>
              <div className='flex flex-col min-w-0'>
                <Typography color='text.primary' className='font-medium truncate'>
                  {item.participantName}
                </Typography>
                <Typography variant='caption' color='text.secondary' className='truncate'>
                  {item.participantEmail || item.participantCode || '-'}
                </Typography>
              </div>
            </div>
          )
        }
      }),
      columnHelper.accessor('trainingTitle', {
        header: 'Kelas Pelatihan',
        cell: ({ row }) => {
          const item = row.original
          return (
            <div className='flex flex-col min-is-[210px] max-is-[290px]'>
              <Typography color='text.primary' className='font-medium truncate'>
                {item.trainingTitle}
              </Typography>
              <Typography variant='caption' color='text.secondary'>
                {item.trainingCode}
                {item.trainingBatch ? ` • ${item.trainingBatch}` : ''}
              </Typography>
            </div>
          )
        }
      }),
      columnHelper.accessor('finalScore', {
        header: 'Nilai & Grade',
        cell: ({ row }) => {
          const item = row.original
          if (item.finalScore === null) {
            return (
              <Typography variant='body2' color='text.secondary'>
                —
              </Typography>
            )
          }

          return (
            <div className='flex items-center gap-2 whitespace-nowrap'>
              <Typography variant='body2' fontWeight={600} color='text.primary'>
                {item.finalScore}
              </Typography>
              {item.gradeLabel && (
                <Chip
                  size='small'
                  variant='tonal'
                  color={item.isPassed ? 'success' : 'warning'}
                  label={`Grade ${item.gradeLabel}`}
                  sx={{ height: 22, fontSize: '0.75rem' }}
                />
              )}
            </div>
          )
        }
      }),
      columnHelper.accessor('status', {
        header: 'Status',
        cell: ({ row }) => (
          <Chip
            size='small'
            variant='tonal'
            color={statusColorMap[row.original.status]}
            label={row.original.statusLabel}
          />
        )
      }),
      columnHelper.display({
        id: 'actions',
        header: 'Aksi',
        cell: ({ row }) => {
          const item = row.original
          return (
            <div className='flex items-center justify-end gap-1.5 whitespace-nowrap'>
              <Tooltip title='Detail Sertifikat'>
                <IconButton
                  size='small'
                  color='secondary'
                  onClick={() => setDetailRow(item)}
                  sx={{
                    border: '1px solid',
                    borderColor: 'divider',
                    borderRadius: 1.5
                  }}
                >
                  <i className='tabler-eye text-[18px]' />
                </IconButton>
              </Tooltip>

              {item.fileUrl && (
                <Tooltip title='Unduh Sertifikat'>
                  <IconButton
                    size='small'
                    color='success'
                    component='a'
                    href={item.fileUrl}
                    target='_blank'
                    rel='noopener noreferrer'
                    sx={{
                      border: '1px solid',
                      borderColor: 'divider',
                      borderRadius: 1.5
                    }}
                  >
                    <i className='tabler-download text-[18px]' />
                  </IconButton>
                </Tooltip>
              )}

              <Tooltip title='Kelola Sertifikat Kelas'>
                <IconButton
                  size='small'
                  color='primary'
                  component={Link}
                  href={`/trainer/trainings/${item.trainingId}/certificates`}
                  sx={{
                    border: '1px solid',
                    borderColor: 'divider',
                    borderRadius: 1.5
                  }}
                >
                  <i className='tabler-external-link text-[18px]' />
                </IconButton>
              </Tooltip>
            </div>
          )
        },
        enableSorting: false
      })
    ],
    []
  )

  const table = useReactTable({
    data: filteredData,
    columns,
    getRowId: row => row.id,
    filterFns: {
      fuzzy: fuzzyFilter
    },
    state: {
      globalFilter
    },
    initialState: {
      pagination: {
        pageSize: 10
      }
    },
    globalFilterFn: fuzzyFilter,
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getFacetedRowModel: getFacetedRowModel(),
    getFacetedUniqueValues: getFacetedUniqueValues(),
    getFacetedMinMaxValues: getFacetedMinMaxValues()
  })

  return (
    <>
      {loading && <LinearProgress className='mb-3 rounded' />}

      <Card sx={{ borderRadius: 2.5 }}>
        <CardHeader
          title='Daftar Sertifikat Pelatihan'
          subheader='Pantau penerbitan dan status sertifikat peserta pada kelas yang Anda ampu.'
          className='pbe-4'
          action={
            <Button
              size='small'
              variant='text'
              color='secondary'
              startIcon={<i className='tabler-filter-off' />}
              onClick={handleResetFilters}
            >
              Reset Filter
            </Button>
          }
        />

        <CardContent>
          <Grid container spacing={6}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <CustomTextField
                select
                fullWidth
                id='select-certificate-course'
                value={courseFilter}
                onChange={e => setCourseFilter(e.target.value)}
                slotProps={{ select: { displayEmpty: true } }}
              >
                <MenuItem value=''>Semua Kelas Pelatihan</MenuItem>
                {courses.map(course => (
                  <MenuItem key={course.id} value={course.id}>
                    {course.code} — {course.title}
                  </MenuItem>
                ))}
              </CustomTextField>
            </Grid>

            <Grid size={{ xs: 12, sm: 6 }}>
              <CustomTextField
                select
                fullWidth
                id='select-certificate-status'
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value)}
                slotProps={{ select: { displayEmpty: true } }}
              >
                <MenuItem value=''>Semua Status Sertifikat</MenuItem>
                <MenuItem value='ISSUED'>Terbit</MenuItem>
                <MenuItem value='DRAFT'>Draft</MenuItem>
                <MenuItem value='REVOKED'>Dicabut</MenuItem>
              </CustomTextField>
            </Grid>
          </Grid>
        </CardContent>

        <div className='flex justify-between flex-col items-start md:flex-row md:items-center p-6 border-bs gap-4'>
          <CustomTextField
            select
            value={table.getState().pagination.pageSize}
            onChange={e => table.setPageSize(Number(e.target.value))}
            className='max-sm:is-full sm:is-[80px]'
          >
            <MenuItem value='10'>10</MenuItem>
            <MenuItem value='25'>25</MenuItem>
            <MenuItem value='50'>50</MenuItem>
          </CustomTextField>

          <div className='flex flex-col sm:flex-row max-sm:is-full items-start sm:items-center gap-4'>
            <DebouncedInput
              value={globalFilter ?? ''}
              onChange={value => setGlobalFilter(String(value))}
              placeholder='Cari nomor sertifikat, peserta, atau kelas...'
              className='max-sm:is-full'
            />

            <Button
              color='secondary'
              variant='tonal'
              startIcon={<i className='tabler-upload' />}
              onClick={handleExportCsv}
              className='max-sm:is-full'
            >
              Export
            </Button>
          </div>
        </div>

        <div className='overflow-x-auto'>
          <table className={tableStyles.table}>
            <thead>
            {table.getHeaderGroups().map(headerGroup => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map(header => (
                  <th key={header.id}>
                    {header.isPlaceholder ? null : (
                      <div
                        className={classnames({
                          'flex items-center gap-1': header.column.getIsSorted(),
                          'cursor-pointer select-none': header.column.getCanSort()
                        })}
                        onClick={header.column.getToggleSortingHandler()}
                      >
                        {flexRender(header.column.columnDef.header, header.getContext())}
                        {{
                          asc: <i className='tabler-chevron-up text-lg' />,
                          desc: <i className='tabler-chevron-down text-lg' />
                        }[header.column.getIsSorted() as 'asc' | 'desc'] ?? null}
                      </div>
                    )}
                  </th>
                ))}
              </tr>
            ))}
            </thead>

            {table.getFilteredRowModel().rows.length === 0 ? (
              <tbody>
              <tr>
                <td colSpan={table.getVisibleFlatColumns().length} className='text-center py-8'>
                  <Typography variant='body2' color='text.secondary'>
                    Belum ada data sertifikat yang sesuai dengan filter.
                  </Typography>
                </td>
              </tr>
              </tbody>
            ) : (
              <tbody>
              {table.getRowModel().rows.map(row => (
                <tr key={row.id}>
                  {row.getVisibleCells().map(cell => (
                    <td key={cell.id}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))}
              </tbody>
            )}
          </table>
        </div>

        <TablePagination
          component={() => <TablePaginationComponent table={table} />}
          count={table.getFilteredRowModel().rows.length}
          rowsPerPage={table.getState().pagination.pageSize}
          page={table.getState().pagination.pageIndex}
          onPageChange={(_, page) => {
            table.setPageIndex(page)
          }}
        />
      </Card>

      <CertificateDetailDrawer
        open={Boolean(detailRow)}
        onClose={() => setDetailRow(null)}
        record={detailRow}
      />
    </>
  )
}

export default TrainerCertificatesTable
