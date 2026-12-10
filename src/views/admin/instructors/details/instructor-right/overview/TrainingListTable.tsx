'use client'

import { useState, useEffect, useMemo } from 'react'
import Link from 'next/link'

import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Typography from '@mui/material/Typography'
import Chip from '@mui/material/Chip'
import TablePagination from '@mui/material/TablePagination'
import type { TextFieldProps } from '@mui/material/TextField'

import classnames from 'classnames'
import { rankItem } from '@tanstack/match-sorter-utils'
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  useReactTable,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel
} from '@tanstack/react-table'
import type { ColumnDef, FilterFn } from '@tanstack/react-table'
import type { RankingInfo } from '@tanstack/match-sorter-utils'

import type { ThemeColor } from '@core/types'
import OptionMenu from '@core/components/option-menu'
import TablePaginationComponent from '@components/TablePaginationComponent'
import CustomTextField from '@core/components/mui/TextField'
import type { UseInstructorDetailsReturn } from '@/hooks/instructor/useInstructorDetails'

import tableStyles from '@core/styles/table.module.css'

declare module '@tanstack/table-core' {
  interface FilterFns {
    fuzzy: FilterFn<unknown>
  }

  interface FilterMeta {
    itemRank: RankingInfo
  }
}

type TrainingStatusConfig = {
  text: string
  color: ThemeColor
}

type InstructorTrainingRow = {
  id: string
  trainingId: string
  title: string
  code: string
  role: string
  status: string
  participants: number
  startDate: string | null
  endDate: string | null
}

type InstructorTrainingRowWithAction = InstructorTrainingRow & {
  action?: string
}

const DEFAULT_TRAINING_STATUS: TrainingStatusConfig = {
  text: 'Terjadwal',
  color: 'info'
}

const TRAINING_STATUS_MAP: Record<string, TrainingStatusConfig> = {
  ACTIVE: { text: 'Berlangsung', color: 'primary' },
  ONGOING: { text: 'Berlangsung', color: 'primary' },
  IN_PROGRESS: { text: 'Berlangsung', color: 'primary' },
  COMPLETED: { text: 'Selesai', color: 'success' },
  DONE: { text: 'Selesai', color: 'success' },
  CANCELLED: { text: 'Dibatalkan', color: 'error' },
  CANCELED: { text: 'Dibatalkan', color: 'error' },
  DRAFT: { text: 'Draft', color: 'secondary' }
}

const resolveTrainingStatus = (rawStatus?: string): TrainingStatusConfig => {
  const key = (rawStatus || '').trim().toUpperCase()
  return TRAINING_STATUS_MAP[key] || DEFAULT_TRAINING_STATUS
}

const formatShortDate = (iso?: string | null) => {
  if (!iso) return '-'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '-'

  return date.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  })
}

const fuzzyFilter: FilterFn<any> = (row, columnId, value, addMeta) => {
  const itemRank = rankItem(row.getValue(columnId), value)
  addMeta({ itemRank })
  return itemRank.passed
}

const DebouncedInput = ({
                          value: initialValue,
                          onChange,
                          debounce = 500,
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value])

  return (
    <CustomTextField
      {...props}
      value={value}
      onChange={e => setValue(e.target.value)}
    />
  )
}

const columnHelper = createColumnHelper<InstructorTrainingRowWithAction>()

type TrainingListTableProps = {
  instructorId: string
  detailsState?: UseInstructorDetailsReturn
}

const TrainingListTable = ({ detailsState }: TrainingListTableProps) => {
  const rows = useMemo<InstructorTrainingRow[]>(() => {
    const assignments = detailsState?.detail?.trainings ?? []
    return assignments.map(item => ({
      id: item.id,
      trainingId: item.trainingId,
      title: item.title,
      code: item.code,
      role: item.role || (item.isLead ? 'Instruktur Utama' : 'Instruktur'),
      status: item.status,
      participants: item.quota ?? 0,
      startDate: item.startDate,
      endDate: item.endDate
    }))
  }, [detailsState?.detail?.trainings])

  const [globalFilter, setGlobalFilter] = useState('')

  const columns = useMemo<ColumnDef<InstructorTrainingRowWithAction, any>[]>(
    () => [
      columnHelper.accessor('title', {
        header: 'Pelatihan',
        cell: ({ row }) => (
          <div className='flex flex-col'>
            <Typography
              component={Link}
              href={`/admin/trainings/${encodeURIComponent(row.original.trainingId)}`}
              color='primary.main'
              className='font-medium'
            >
              {row.original.title}
            </Typography>

            <Typography variant='caption' color='text.secondary'>
              {[row.original.code, row.original.role].filter(Boolean).join(' · ') || '-'}
            </Typography>
          </div>
        )
      }),

      columnHelper.accessor('startDate', {
        header: 'Periode',
        cell: ({ row }) => (
          <div className='flex flex-col'>
            <Typography variant='body2'>{formatShortDate(row.original.startDate)}</Typography>
            <Typography variant='caption' color='text.secondary'>
              s/d {formatShortDate(row.original.endDate)}
            </Typography>
          </div>
        )
      }),

      columnHelper.accessor('participants', {
        header: 'Kuota Peserta',
        cell: ({ row }) => (
          <div className='flex items-center gap-2'>
            <i className='tabler-users text-textSecondary' />
            <Typography>{row.original.participants}</Typography>
          </div>
        )
      }),

      columnHelper.accessor('status', {
        header: 'Status',
        cell: ({ row }) => {
          const statusCfg = resolveTrainingStatus(row.original.status)
          return (
            <Chip
              label={statusCfg.text}
              color={statusCfg.color}
              variant='tonal'
              size='small'
            />
          )
        }
      }),

      columnHelper.display({
        id: 'action',
        header: 'Aksi',
        cell: ({ row }) => (
          <div className='flex items-center'>
            <OptionMenu
              iconButtonProps={{ size: 'medium' }}
              iconClassName='text-textSecondary text-[22px]'
              options={[
                {
                  text: 'Lihat Pelatihan',
                  icon: 'tabler-eye',
                  href: `/admin/trainings/${encodeURIComponent(row.original.trainingId)}`,
                  linkProps: {
                    className: 'flex items-center is-full plb-1.5 pli-4'
                  }
                }
              ]}
            />
          </div>
        ),
        enableSorting: false
      })
    ],
    []
  )

  const table = useReactTable({
    data: rows,
    columns,
    filterFns: {
      fuzzy: fuzzyFilter
    },
    state: {
      globalFilter
    },
    initialState: {
      pagination: {
        pageSize: 6
      }
    },
    globalFilterFn: fuzzyFilter,
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel()
  })

  return (
    <Card>
      {/* Header */}
      <CardContent className='flex justify-between flex-col items-start sm:flex-row sm:items-center gap-y-4'>
        <div className='flex flex-col gap-1'>
          <Typography variant='h5'>Pelatihan yang Ditangani</Typography>
          <Typography variant='body2' color='text.secondary'>
            Daftar pelatihan yang pernah dan sedang ditangani pelatih.
          </Typography>
        </div>

        <DebouncedInput
          value={globalFilter ?? ''}
          onChange={value => setGlobalFilter(String(value))}
          placeholder='Cari Pelatihan'
          className='max-sm:is-full'
        />
      </CardContent>

      {/* Table */}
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
                        'flex items-center': header.column.getIsSorted(),
                        'cursor-pointer select-none': header.column.getCanSort()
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

          {table.getFilteredRowModel().rows.length === 0 ? (
            <tbody>
            <tr>
              <td colSpan={table.getVisibleFlatColumns().length} className='text-center'>
                Tidak ada data pelatihan
              </td>
            </tr>
            </tbody>
          ) : (
            <tbody>
            {table.getRowModel().rows.map(row => (
              <tr
                key={row.id}
                className={classnames({
                  selected: row.getIsSelected()
                })}
              >
                {row.getVisibleCells().map(cell => (
                  <td key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</td>
                ))}
              </tr>
            ))}
            </tbody>
          )}
        </table>
      </div>

      {/* Pagination */}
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
  )
}

export default TrainingListTable
