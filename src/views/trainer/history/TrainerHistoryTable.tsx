'use client'

// React & Next Imports
import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'

// MUI Imports
import Card from '@mui/material/Card'
import CardHeader from '@mui/material/CardHeader'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import Chip from '@mui/material/Chip'
import IconButton from '@mui/material/IconButton'
import Tooltip from '@mui/material/Tooltip'
import MenuItem from '@mui/material/MenuItem'
import TablePagination from '@mui/material/TablePagination'
import LinearProgress from '@mui/material/LinearProgress'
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
import type { TrainerTeachingHistoryRow } from '@/services/trainer-history.service'
import type { TrainerHistoryCourseOption } from '@/hooks/trainer/useTrainerHistory'
import type { TeachingRecordTypeFilter, TeachingStatusFilter } from './HistoryTableFilters'

// Component Imports
import HistoryTableFilters from './HistoryTableFilters'
import HistoryDetailDrawer from './HistoryDetailDrawer'
import TablePaginationComponent from '@components/TablePaginationComponent'
import CustomTextField from '@core/components/mui/TextField'
import CustomAvatar from '@core/components/mui/Avatar'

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
  tableData?: TrainerTeachingHistoryRow[]
  courses?: TrainerHistoryCourseOption[]
  loading?: boolean
}

const statusMap: Record<string, { label: string; color: ThemeColor }> = {
  DRAFT: { label: 'Draft', color: 'secondary' },
  OPEN: { label: 'Dibuka', color: 'success' },
  SCHEDULED: { label: 'Terjadwal', color: 'primary' },
  ONGOING: { label: 'Berlangsung', color: 'info' },
  COMPLETED: { label: 'Selesai', color: 'success' },
  CANCELLED: { label: 'Dibatalkan', color: 'error' }
}

const fuzzyFilter: FilterFn<TrainerTeachingHistoryRow> = (row, _columnId, value, addMeta) => {
  const searchValue = String(value ?? '')
    .trim()
    .toLowerCase()

  if (!searchValue) return true

  const item = row.original
  const searchable = [
    item.recordTypeLabel,
    item.trainingCode,
    item.trainingTitle,
    item.batchLabel ?? '',
    item.categoryName ?? '',
    item.sessionTitle ?? '',
    item.location ?? '',
    item.summaryNote
  ]
    .join(' ')
    .toLowerCase()

  const itemRank = rankItem(searchable, searchValue)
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

const formatDate = (value?: string | null) => {
  if (!value) return '—'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return '—'

  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  }).format(d)
}

const TrainerHistoryTable = ({
                               tableData = [],
                               courses = [],
                               loading = false
                             }: Props) => {
  const [courseFilter, setCourseFilter] = useState<string>('')
  const [recordType, setRecordType] = useState<TeachingRecordTypeFilter>('')
  const [statusFilter, setStatusFilter] = useState<TeachingStatusFilter>('')
  const [roleFilter, setRoleFilter] = useState<'' | 'HEAD' | 'INSTRUCTOR'>('')
  const [globalFilter, setGlobalFilter] = useState('')
  const [detailRow, setDetailRow] = useState<TrainerTeachingHistoryRow | null>(null)

  const filteredData = useMemo(() => {
    return tableData.filter(row => {
      const isHead = row.instructorRole === 'HEAD' || row.isLead
      const effectiveStatus = row.recordType === 'SESSION' ? row.sessionStatus : row.trainingStatus

      if (recordType && row.recordType !== recordType) return false
      if (courseFilter && row.trainingId !== courseFilter) return false
      if (statusFilter && effectiveStatus !== statusFilter) return false
      if (roleFilter === 'HEAD' && !isHead) return false
      if (roleFilter === 'INSTRUCTOR' && isHead) return false

      return true
    })
  }, [tableData, recordType, courseFilter, statusFilter, roleFilter])

  const handleResetFilters = useCallback(() => {
    setCourseFilter('')
    setRecordType('')
    setStatusFilter('')
    setRoleFilter('')
    setGlobalFilter('')
  }, [])

  const handleExportCsv = useCallback(() => {
    if (!filteredData.length) return

    const headers = [
      'Jenis',
      'Kode Kelas',
      'Kelas',
      'Sesi',
      'Tanggal',
      'Peran',
      'Status',
      'Peserta'
    ]
    const escapeCsv = (val: unknown) => `"${String(val ?? '').replace(/"/g, '""')}"`

    const csvContent = [
      headers.map(escapeCsv).join(','),
      ...filteredData.map(item => {
        const effStatus = item.recordType === 'SESSION' ? item.sessionStatus : item.trainingStatus
        return [
          item.recordTypeLabel,
          item.trainingCode,
          item.trainingTitle,
          item.recordType === 'SESSION'
            ? `Sesi ${item.sessionNumber ?? ''}: ${item.sessionTitle ?? ''}`
            : 'Seluruh Kelas',
          formatDate(item.sessionDate || item.periodStart || item.assignedAt),
          item.instructorRole === 'HEAD' || item.isLead ? 'Pelatih Utama' : 'Pelatih Pembantu',
          effStatus ?? '-',
          item.participantCount
        ]
          .map(escapeCsv)
          .join(',')
      })
    ].join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.setAttribute('download', `riwayat-mengajar-${new Date().toISOString().slice(0, 10)}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }, [filteredData])

  const columnHelper = createColumnHelper<TrainerTeachingHistoryRow>()

  const columns = useMemo<ColumnDef<TrainerTeachingHistoryRow, any>[]>(
    () => [
      columnHelper.accessor('trainingTitle', {
        header: 'Kelas & Sesi Mengajar',
        cell: ({ row }) => {
          const item = row.original
          const isSession = item.recordType === 'SESSION'
          const isHead = item.instructorRole === 'HEAD' || item.isLead

          return (
            <div className='flex items-center gap-3 min-is-[250px] max-is-[340px]'>
              <CustomAvatar
                skin='light'
                color={isSession ? 'info' : 'primary'}
                size={36}
                variant='rounded'
              >
                <i className={`${isSession ? 'tabler-presentation' : 'tabler-school'} text-[19px]`} />
              </CustomAvatar>

              <div className='flex flex-col min-w-0'>
                <Typography color='text.primary' className='font-medium truncate' title={item.trainingTitle}>
                  {item.trainingTitle}
                </Typography>

                <Typography variant='body2' color='text.secondary' className='truncate'>
                  {isSession
                    ? `Sesi ${item.sessionNumber ?? ''}: ${item.sessionTitle ?? ''}`
                    : `${item.trainingCode}${item.batchLabel ? ` • ${item.batchLabel}` : ''}`}
                </Typography>

                <div className='flex items-center gap-1.5 mt-1'>
                  <Chip
                    variant='tonal'
                    size='small'
                    color={isSession ? 'info' : 'primary'}
                    label={item.recordTypeLabel}
                    sx={{ height: 20, fontSize: '0.6875rem' }}
                  />
                  <Chip
                    variant='outlined'
                    size='small'
                    color={isHead ? 'primary' : 'secondary'}
                    label={isHead ? 'Pelatih Utama' : 'Pembantu'}
                    sx={{ height: 20, fontSize: '0.6875rem' }}
                  />
                </div>
              </div>
            </div>
          )
        }
      }),
      columnHelper.accessor('sessionDate', {
        header: 'Tanggal & Lokasi',
        cell: ({ row }) => {
          const item = row.original
          const isSession = item.recordType === 'SESSION'
          const dateLabel = formatDate(
            isSession ? item.sessionDate : item.periodStart || item.assignedAt
          )

          return (
            <div className='flex flex-col min-is-[165px]'>
              <Typography variant='body2' fontWeight={500} color='text.primary'>
                {dateLabel}
              </Typography>
              <Typography variant='caption' color='text.secondary' className='truncate max-is-[180px]'>
                {isSession
                  ? item.location || 'Lokasi belum diatur'
                  : item.categoryName || 'Program Pelatihan'}
              </Typography>
            </div>
          )
        }
      }),
      columnHelper.accessor('participantCount', {
        header: 'Peserta & Capaian',
        cell: ({ row }) => {
          const item = row.original
          return (
            <div className='flex flex-col min-is-[160px]'>
              <Typography variant='body2' fontWeight={500} color='text.primary'>
                {item.participantCount} Peserta
              </Typography>
              <Typography variant='caption' color='text.secondary'>
                {item.recordType === 'SESSION'
                  ? `${item.attendanceCount} hadir • ${item.totalDurationMinutes} mnt`
                  : `${item.certificateCount} sertifikat terbit`}
              </Typography>
            </div>
          )
        }
      }),
      columnHelper.accessor('trainingStatus', {
        header: 'Status',
        cell: ({ row }) => {
          const item = row.original
          const rawStatus = item.recordType === 'SESSION' ? item.sessionStatus : item.trainingStatus
          const info = rawStatus
            ? statusMap[rawStatus] ?? { label: rawStatus, color: 'secondary' as ThemeColor }
            : { label: '-', color: 'secondary' as ThemeColor }

          return <Chip variant='tonal' size='small' color={info.color} label={info.label} />
        }
      }),
      columnHelper.display({
        id: 'action',
        header: 'Aksi',
        cell: ({ row }) => {
          const item = row.original

          return (
            <div className='flex items-center justify-end gap-1.5 whitespace-nowrap'>
              <Tooltip title='Detail Mengajar'>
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

              {item.recordType === 'SESSION' && (
                <Tooltip title='Sesi & Kehadiran'>
                  <IconButton
                    size='small'
                    color='info'
                    component={Link}
                    href={`/trainer/trainings/${item.trainingId}/sessions`}
                    sx={{
                      border: '1px solid',
                      borderColor: 'divider',
                      borderRadius: 1.5
                    }}
                  >
                    <i className='tabler-calendar-check text-[18px]' />
                  </IconButton>
                </Tooltip>
              )}

              <Tooltip title='Buka Workspace Kelas'>
                <IconButton
                  size='small'
                  color='primary'
                  component={Link}
                  href={`/trainer/trainings/${item.trainingId}`}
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
    getRowId: row => String(row.id),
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
          title='Riwayat Mengajar Pelatih'
          subheader='Daftar kelas dan sesi pelatihan yang telah/sedang Anda ampu.'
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

        <HistoryTableFilters
          courseId={courseFilter}
          recordType={recordType}
          statusFilter={statusFilter}
          roleFilter={roleFilter}
          courses={courses}
          onCourseChange={setCourseFilter}
          onRecordTypeChange={setRecordType}
          onStatusChange={setStatusFilter}
          onRoleChange={setRoleFilter}
        />

        <div className='flex justify-between flex-col items-start md:flex-row md:items-center p-6 border-bs gap-4'>
          <CustomTextField
            select
            value={table.getState().pagination.pageSize}
            onChange={e => {
              table.setPageSize(Number(e.target.value))
            }}
            className='max-sm:is-full sm:is-[75px]'
          >
            <MenuItem value='10'>10</MenuItem>
            <MenuItem value='25'>25</MenuItem>
            <MenuItem value='50'>50</MenuItem>
          </CustomTextField>

          <div className='flex flex-col sm:flex-row max-sm:is-full items-start sm:items-center gap-4'>
            <DebouncedInput
              value={globalFilter ?? ''}
              onChange={value => {
                setGlobalFilter(String(value))
              }}
              placeholder='Cari kelas, sesi, kode, atau lokasi...'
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
                    Belum ada riwayat mengajar yang sesuai dengan filter.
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

      <HistoryDetailDrawer
        open={Boolean(detailRow)}
        onClose={() => setDetailRow(null)}
        record={detailRow}
      />
    </>
  )
}

export default TrainerHistoryTable
