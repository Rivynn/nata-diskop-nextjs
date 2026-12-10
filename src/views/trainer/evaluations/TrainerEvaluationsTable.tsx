'use client'

// React & Next Imports
import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'

// MUI Imports
import Card from '@mui/material/Card'
import CardHeader from '@mui/material/CardHeader'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import IconButton from '@mui/material/IconButton'
import Tooltip from '@mui/material/Tooltip'
import MenuItem from '@mui/material/MenuItem'
import Rating from '@mui/material/Rating'
import Skeleton from '@mui/material/Skeleton'
import TablePagination from '@mui/material/TablePagination'
import Typography from '@mui/material/Typography'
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
import type {
  TrainerEvaluationRow,
  TrainerEvaluationSource
} from '@/services/trainer/trainer-evaluation.service'

// Component Imports
import CustomAvatar from '@core/components/mui/Avatar'
import CustomTextField from '@core/components/mui/TextField'
import TablePaginationComponent from '@components/TablePaginationComponent'
import EvaluationDetailDrawer from './EvaluationDetailDrawer'

// Util Imports
import { getInitials } from '@/utils/getInitials'

// Style Imports
import tableStyles from '@core/styles/table.module.css'

declare module '@tanstack/table-core' {
  interface FilterFns {
    fuzzy: FilterFn<unknown>
    fuzzyColumn: FilterFn<unknown>
  }
  interface FilterMeta {
    itemRank: RankingInfo
  }
}

type Props = {
  evaluationsData?: TrainerEvaluationRow[]
  loading?: boolean
}

const sourceColorMap: Record<TrainerEvaluationSource, ThemeColor> = {
  PARTICIPANT: 'primary',
  STAFF: 'info',
  VENDOR: 'secondary'
}

const formatDate = (value?: string | null) => {
  if (!value) return '-'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return '-'

  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  }).format(d)
}

const fuzzyFilter: FilterFn<TrainerEvaluationRow> = (row, _columnId, value, addMeta) => {
  const query = String(value ?? '')
    .trim()
    .toLowerCase()

  if (!query) return true

  const item = row.original
  const searchable = [
    item.reviewerName,
    item.reviewerEmail ?? '',
    item.evaluatorSourceLabel,
    item.title ?? '',
    item.comment ?? '',
    item.trainingCode ?? '',
    item.trainingTitle ?? '',
    item.trainingBatch ?? ''
  ]
    .join(' ')
    .toLowerCase()

  const itemRank = rankItem(searchable, query)
  addMeta({ itemRank })

  return itemRank.passed
}

const fuzzyColumnFilter: FilterFn<TrainerEvaluationRow> = (row, columnId, value, addMeta) => {
  const search = String(value ?? '').trim()
  if (!search || search === 'ALL') return true

  const cellValue = String(row.getValue(columnId) ?? '')
  const itemRank = rankItem(cellValue, search)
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
      if (value !== initialValue) {
        onChange(value)
      }
    }, debounce)

    return () => clearTimeout(timeout)
  }, [value, initialValue, debounce, onChange])

  return <CustomTextField {...props} value={value} onChange={e => setValue(e.target.value)} />
}

const columnHelper = createColumnHelper<TrainerEvaluationRow>()

const TrainerEvaluationsTable = ({ evaluationsData = [], loading = false }: Props) => {
  const [sourceFilter, setSourceFilter] = useState<string>('ALL')
  const [ratingFilter, setRatingFilter] = useState<string>('ALL')
  const [visibilityFilter, setVisibilityFilter] = useState<string>('ALL')
  const [globalFilter, setGlobalFilter] = useState('')
  const [selectedRow, setSelectedRow] = useState<TrainerEvaluationRow | null>(null)

  const hasActiveFilters = Boolean(
    globalFilter.trim() ||
      sourceFilter !== 'ALL' ||
      ratingFilter !== 'ALL' ||
      visibilityFilter !== 'ALL'
  )

  const filteredData = useMemo(() => {
    return evaluationsData.filter(item => {
      if (sourceFilter !== 'ALL' && item.evaluatorSource !== sourceFilter) return false
      if (ratingFilter !== 'ALL' && Math.round(item.rating) !== Number(ratingFilter)) return false
      if (visibilityFilter === 'VISIBLE' && !item.isVisible) return false
      if (visibilityFilter === 'HIDDEN' && item.isVisible) return false
      return true
    })
  }, [evaluationsData, sourceFilter, ratingFilter, visibilityFilter])

  const handleResetFilters = useCallback(() => {
    setSourceFilter('ALL')
    setRatingFilter('ALL')
    setVisibilityFilter('ALL')
    setGlobalFilter('')
  }, [])

  const handleExportCsv = useCallback(() => {
    if (!filteredData.length) return

    const headers = [
      'Tanggal',
      'Penilai',
      'Email',
      'Sumber',
      'Kode Kelas',
      'Kelas',
      'Rating',
      'Judul',
      'Komentar',
      'Status'
    ]
    const escapeCsv = (val: unknown) => `"${String(val ?? '').replace(/"/g, '""')}"`

    const csv = [
      headers.map(escapeCsv).join(','),
      ...filteredData.map(item =>
        [
          formatDate(item.createdAt),
          item.reviewerName,
          item.reviewerEmail ?? '-',
          item.evaluatorSourceLabel,
          item.trainingCode ?? '-',
          item.trainingTitle ?? 'Evaluasi Umum',
          item.rating,
          item.title ?? '-',
          item.comment ?? '-',
          item.statusLabel
        ]
          .map(escapeCsv)
          .join(',')
      )
    ].join('\n')

    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.setAttribute('download', `evaluasi-instruktur-${new Date().toISOString().slice(0, 10)}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }, [filteredData])

  const columns = useMemo<ColumnDef<TrainerEvaluationRow, any>[]>(
    () => [
      columnHelper.accessor('trainingTitle', {
        header: 'Kelas Pelatihan',
        cell: ({ row }) => {
          const item = row.original
          const titleText = item.trainingTitle || 'Evaluasi Umum'

          return (
            <div className='flex flex-col min-is-[200px] max-is-[280px]'>
              <Tooltip title={titleText} arrow placement='top-start'>
                <Typography className='font-medium truncate' color='text.primary'>
                  {titleText}
                </Typography>
              </Tooltip>
              <Typography variant='body2' color='text.secondary' className='truncate'>
                {item.trainingCode
                  ? `${item.trainingCode}${item.trainingBatch ? ` • ${item.trainingBatch}` : ''}`
                  : 'Tanpa kode kelas'}
              </Typography>
            </div>
          )
        }
      }),
      columnHelper.accessor('reviewerName', {
        header: 'Penilai',
        cell: ({ row }) => {
          const item = row.original
          return (
            <div className='flex items-center gap-3 min-is-[200px] max-is-[260px] overflow-hidden'>
              <CustomAvatar
                src={item.reviewerAvatar ?? undefined}
                skin='light'
                color={sourceColorMap[item.evaluatorSource] ?? 'primary'}
                size={34}
                className='shrink-0'
              >
                {getInitials(item.reviewerName)}
              </CustomAvatar>
              <div className='flex flex-col items-start min-w-0 flex-1'>
                <Typography color='text.primary' className='font-medium truncate is-full'>
                  {item.reviewerName}
                </Typography>
                <Typography variant='caption' color='text.secondary' className='truncate is-full'>
                  {item.evaluatorSourceLabel}
                </Typography>
              </div>
            </div>
          )
        }
      }),
      columnHelper.accessor('rating', {
        header: 'Evaluasi',
        sortingFn: (rowA, rowB) => rowA.original.rating - rowB.original.rating,
        cell: ({ row }) => {
          const item = row.original
          return (
            <div className='flex flex-col gap-1.5 min-is-[240px] max-is-[360px] whitespace-normal'>
              <div className='flex items-center gap-2'>
                <Rating
                  name={`rating-${item.id}`}
                  readOnly
                  precision={0.5}
                  value={item.rating}
                  size='small'
                  emptyIcon={<i className='tabler-star-filled text-[18px]' />}
                />
                <Typography variant='body2' fontWeight={600} color='text.primary'>
                  {item.rating.toFixed(1)}
                </Typography>
              </div>
              {item.title && (
                <Typography
                  className='font-medium whitespace-normal line-clamp-1'
                  color='text.primary'
                  sx={{ overflowWrap: 'anywhere' }}
                >
                  {item.title}
                </Typography>
              )}
              <Typography
                variant='body2'
                color='text.secondary'
                className='whitespace-normal line-clamp-2 leading-relaxed'
                sx={{ overflowWrap: 'anywhere' }}
              >
                {item.comment || 'Tidak ada catatan tambahan.'}
              </Typography>
            </div>
          )
        }
      }),
      columnHelper.accessor('createdAt', {
        header: 'Tanggal',
        sortingFn: (rowA, rowB) =>
          new Date(rowA.original.createdAt).getTime() - new Date(rowB.original.createdAt).getTime(),
        cell: ({ row }) => (
          <Typography variant='body2' className='whitespace-nowrap'>
            {formatDate(row.original.createdAt)}
          </Typography>
        )
      }),
      columnHelper.accessor('isVisible', {
        header: 'Status',
        cell: ({ row }) => (
          <Chip
            label={row.original.statusLabel}
            variant='tonal'
            color={row.original.isVisible ? 'success' : 'warning'}
            size='small'
            className='whitespace-nowrap'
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
              <Tooltip title='Lihat Detail Evaluasi'>
                <IconButton
                  size='small'
                  color='secondary'
                  aria-label='Lihat Detail Evaluasi'
                  onClick={() => setSelectedRow(item)}
                  sx={{
                    border: '1px solid',
                    borderColor: 'divider',
                    borderRadius: 1.5
                  }}
                >
                  <i className='tabler-eye text-[18px]' />
                </IconButton>
              </Tooltip>

              {item.trainingId && (
                <Tooltip title='Buka Workspace Kelas'>
                  <IconButton
                    size='small'
                    color='primary'
                    aria-label='Buka Workspace Kelas'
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
              )}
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
      fuzzy: fuzzyFilter,
      fuzzyColumn: fuzzyColumnFilter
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
      {loading && evaluationsData.length > 0 && <LinearProgress className='mb-3 rounded' />}

      <Card
        sx={{
          borderRadius: 2.5,
          '& tbody td': {
            whiteSpace: 'normal',
            verticalAlign: 'top'
          }
        }}
      >
        <CardHeader
          title='Daftar Evaluasi Instruktur'
          subheader='Pantau ulasan, rating, dan masukan dari peserta, staf, maupun mitra pelatihan.'
          className='pbe-4'
          action={
            hasActiveFilters ? (
              <Button
                size='small'
                variant='text'
                color='secondary'
                startIcon={<i className='tabler-filter-off' />}
                onClick={handleResetFilters}
              >
                Reset Filter
              </Button>
            ) : undefined
          }
        />

        <div className='flex flex-wrap items-center justify-between gap-4 p-6 border-bs'>
          <DebouncedInput
            value={globalFilter ?? ''}
            onChange={value => setGlobalFilter(String(value))}
            placeholder='Cari penilai, kelas, atau ulasan...'
            className='max-sm:is-full sm:is-[260px]'
            slotProps={{
              input: {
                startAdornment: <i className='tabler-search text-textSecondary mr-2' />
              }
            }}
          />

          <div className='flex flex-wrap max-sm:flex-col sm:items-center gap-3 max-sm:is-full'>
            <CustomTextField
              select
              value={table.getState().pagination.pageSize}
              onChange={e => table.setPageSize(Number(e.target.value))}
              className='sm:is-[96px] is-full'
            >
              <MenuItem value={10}>10</MenuItem>
              <MenuItem value={25}>25</MenuItem>
              <MenuItem value={50}>50</MenuItem>
            </CustomTextField>

            <CustomTextField
              select
              value={sourceFilter}
              onChange={e => setSourceFilter(e.target.value)}
              className='is-full sm:is-[165px]'
            >
              <MenuItem value='ALL'>Semua Sumber</MenuItem>
              <MenuItem value='PARTICIPANT'>Peserta Pelatihan</MenuItem>
              <MenuItem value='STAFF'>Staf / Admin</MenuItem>
              <MenuItem value='VENDOR'>Mitra / Vendor</MenuItem>
            </CustomTextField>

            <CustomTextField
              select
              value={ratingFilter}
              onChange={e => setRatingFilter(e.target.value)}
              className='is-full sm:is-[145px]'
            >
              <MenuItem value='ALL'>Semua Rating</MenuItem>
              {[5, 4, 3, 2, 1].map(star => (
                <MenuItem key={star} value={String(star)}>
                  <span className='flex items-center gap-1.5'>
                    <i className='tabler-star-filled text-warning text-[16px]' />
                    {star} Bintang
                  </span>
                </MenuItem>
              ))}
            </CustomTextField>

            <CustomTextField
              select
              value={visibilityFilter}
              onChange={e => setVisibilityFilter(e.target.value)}
              className='is-full sm:is-[165px]'
            >
              <MenuItem value='ALL'>Semua Status</MenuItem>
              <MenuItem value='VISIBLE'>Dipublikasikan</MenuItem>
              <MenuItem value='HIDDEN'>Disembunyikan</MenuItem>
            </CustomTextField>

            <Button
              variant='tonal'
              className='max-sm:is-full'
              startIcon={<i className='tabler-upload' />}
              color='secondary'
              disabled={filteredData.length === 0}
              onClick={handleExportCsv}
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
                        className={classnames('flex items-center gap-1', {
                          'cursor-pointer select-none': header.column.getCanSort(),
                          'justify-end': header.column.id === 'actions'
                        })}
                        onClick={header.column.getToggleSortingHandler()}
                      >
                        {flexRender(header.column.columnDef.header, header.getContext())}
                        {{
                          asc: <i className='tabler-chevron-up text-xl' />,
                          desc: <i className='tabler-chevron-down text-xl' />
                        }[header.column.getIsSorted() as 'asc' | 'desc'] ?? null}
                      </div>
                    )}
                  </th>
                ))}
              </tr>
            ))}
            </thead>

            {loading && evaluationsData.length === 0 ? (
              <tbody>
              {Array.from({ length: 5 }).map((_, index) => (
                <tr key={`eval-skeleton-${index}`}>
                  <td colSpan={table.getVisibleFlatColumns().length}>
                    <Skeleton variant='rounded' height={48} />
                  </td>
                </tr>
              ))}
              </tbody>
            ) : table.getFilteredRowModel().rows.length === 0 ? (
              <tbody>
              <tr>
                <td colSpan={table.getVisibleFlatColumns().length} className='text-center py-10'>
                  <div className='flex flex-col items-center justify-center gap-2'>
                    <Typography variant='body2' color='text.secondary'>
                      {evaluationsData.length === 0
                        ? 'Belum ada data evaluasi instruktur.'
                        : 'Tidak ada evaluasi yang sesuai dengan filter.'}
                    </Typography>
                    {hasActiveFilters && evaluationsData.length > 0 && (
                      <Button size='small' variant='text' onClick={handleResetFilters}>
                        Reset Filter
                      </Button>
                    )}
                  </div>
                </td>
              </tr>
              </tbody>
            ) : (
              <tbody>
              {table.getRowModel().rows.map(row => (
                <tr key={row.id}>
                  {row.getVisibleCells().map(cell => (
                    <td key={cell.id} className='py-4 align-top'>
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
          component={() => <TablePaginationComponent table={table as any} />}
          count={table.getFilteredRowModel().rows.length}
          rowsPerPage={table.getState().pagination.pageSize}
          page={table.getState().pagination.pageIndex}
          onPageChange={(_, page) => {
            table.setPageIndex(page)
          }}
        />
      </Card>

      <EvaluationDetailDrawer
        open={Boolean(selectedRow)}
        onClose={() => setSelectedRow(null)}
        record={selectedRow}
      />
    </>
  )
}

export default TrainerEvaluationsTable
