'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'

import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardHeader from '@mui/material/CardHeader'
import Checkbox from '@mui/material/Checkbox'
import Chip from '@mui/material/Chip'
import TablePagination from '@mui/material/TablePagination'
import Typography from '@mui/material/Typography'
import type { TextFieldProps } from '@mui/material/TextField'

import classnames from 'classnames'
import { rankItem } from '@tanstack/match-sorter-utils'
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  getFacetedMinMaxValues,
  getFacetedRowModel,
  getFacetedUniqueValues,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable
} from '@tanstack/react-table'
import type { ColumnDef, FilterFn } from '@tanstack/react-table'
import type { RankingInfo } from '@tanstack/match-sorter-utils'

import CustomAvatar from '@core/components/mui/Avatar'
import CustomTextField from '@core/components/mui/TextField'
import TablePaginationComponent from '@components/TablePaginationComponent'
import tableStyles from '@core/styles/table.module.css'
import type { StaffRecentRegistrationItem } from '@/services/staff/staff-dashboard.service'

declare module '@tanstack/table-core' {
  interface FilterFns {
    fuzzy: FilterFn<unknown>
    fuzzyColumn: FilterFn<unknown>
  }

  interface FilterMeta {
    itemRank: RankingInfo
  }
}

const fuzzyFilter: FilterFn<StaffRecentRegistrationItem> = (row, _columnId, value, addMeta) => {
  const query = String(value ?? '')
    .trim()
    .toLowerCase()
  if (!query) return true

  const item = row.original
  const searchable = [item.name, item.email, item.training, item.status].join(' ').toLowerCase()
  const itemRank = rankItem(searchable, query)
  addMeta({ itemRank })
  return itemRank.passed
}

const fuzzyColumnFilter: FilterFn<StaffRecentRegistrationItem> = (
  row,
  columnId,
  value,
  addMeta
) => {
  const itemRank = rankItem(String(row.getValue(columnId) ?? ''), String(value ?? ''))
  addMeta({ itemRank })
  return itemRank.passed
}

const DebouncedInput = ({
  value: initialValue,
  onChange,
  debounce = 350,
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

  return (
    <CustomTextField
      {...props}
      value={value}
      onChange={e => setValue(e.target.value)}
    />
  )
}

const columnHelper = createColumnHelper<StaffRecentRegistrationItem>()

type Props = {
  registrations: StaffRecentRegistrationItem[]
  loading?: boolean
}

const StaffRecentRegistrations = ({ registrations, loading = false }: Props) => {
  const [rowSelection, setRowSelection] = useState({})
  const [globalFilter, setGlobalFilter] = useState('')

  const columns = useMemo<ColumnDef<StaffRecentRegistrationItem, any>[]>(
    () => [
      {
        id: 'select',
        header: ({ table }) => (
          <Checkbox
            checked={table.getIsAllRowsSelected()}
            indeterminate={table.getIsSomeRowsSelected()}
            onChange={table.getToggleAllRowsSelectedHandler()}
          />
        ),
        cell: ({ row }) => (
          <Checkbox
            checked={row.getIsSelected()}
            disabled={!row.getCanSelect()}
            indeterminate={row.getIsSomeSelected()}
            onChange={row.getToggleSelectedHandler()}
          />
        )
      },
      columnHelper.accessor('name', {
        header: 'Peserta',
        cell: ({ row }) => (
          <div className='flex items-center gap-3 min-is-[190px]'>
            <CustomAvatar src={row.original.avatar} size={36} className='shrink-0' />
            <div className='flex flex-col min-w-0'>
              <Typography className='font-medium truncate' color='text.primary'>
                {row.original.name}
              </Typography>
              <Typography variant='body2' className='truncate'>
                {row.original.email}
              </Typography>
            </div>
          </div>
        )
      }),
      columnHelper.accessor('training', {
        header: 'Pelatihan',
        cell: ({ row }) => (
          <Typography
            className='font-medium max-is-[220px] truncate'
            color='text.primary'
            title={row.original.training}
          >
            {row.original.training}
          </Typography>
        )
      }),
      columnHelper.accessor('date', {
        header: 'Tanggal Daftar',
        cell: ({ row }) => (
          <Typography variant='body2' className='whitespace-nowrap' color='text.primary'>
            {row.original.date}
          </Typography>
        )
      }),
      columnHelper.accessor('status', {
        header: 'Status',
        cell: ({ row }) => (
          <Chip
            label={row.original.status}
            color={row.original.statusColor}
            variant='tonal'
            size='small'
            className='whitespace-nowrap'
          />
        ),
        enableSorting: false
      })
    ],
    []
  )

  const table = useReactTable({
    data: registrations,
    columns,
    filterFns: {
      fuzzy: fuzzyFilter,
      fuzzyColumn: fuzzyColumnFilter
    },
    state: { rowSelection, globalFilter },
    initialState: { pagination: { pageSize: 5 } },
    enableRowSelection: true,
    globalFilterFn: fuzzyFilter,
    onRowSelectionChange: setRowSelection,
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
    <Card className='h-full flex flex-col'>
      <CardHeader
        title='Pendaftaran Terbaru'
        subheader='Pantau pengajuan peserta yang masuk'
        action={
          <div className='flex flex-wrap items-center gap-3'>
            <DebouncedInput
              value={globalFilter ?? ''}
              onChange={value => setGlobalFilter(String(value))}
              placeholder='Cari peserta...'
            />
            <Button
              component={Link}
              href='/staff/registrations'
              variant='tonal'
              size='small'
            >
              Kelola Semua
            </Button>
          </div>
        }
        className='flex-wrap gap-4'
      />

      <div className='overflow-x-auto flex-1'>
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
                      {flexRender(
                        header.column.columnDef.header,
                        header.getContext()
                      )}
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
              <td
                colSpan={table.getVisibleFlatColumns().length}
                className='text-center py-8'
              >
                {loading ? 'Memuat data pendaftaran...' : 'Tidak ada data pendaftaran'}
              </td>
            </tr>
            </tbody>
          ) : (
            <tbody>
            {table
              .getRowModel()
              .rows.map(row => (
                <tr
                  key={row.id}
                  className={classnames({ selected: row.getIsSelected() })}
                >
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
        component={() => <TablePaginationComponent table={table as any} />}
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

export default StaffRecentRegistrations
