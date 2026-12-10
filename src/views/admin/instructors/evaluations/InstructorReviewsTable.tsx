'use client'

import { useEffect, useMemo, useState } from 'react'

// MUI Imports
import Card from '@mui/material/Card'
import Button from '@mui/material/Button'
import Checkbox from '@mui/material/Checkbox'
import Chip from '@mui/material/Chip'
import MenuItem from '@mui/material/MenuItem'
import Rating from '@mui/material/Rating'
import Skeleton from '@mui/material/Skeleton'
import TablePagination from '@mui/material/TablePagination'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'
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
  getPaginationRowModel,
  getSortedRowModel
} from '@tanstack/react-table'
import type { ColumnDef, FilterFn } from '@tanstack/react-table'
import type { RankingInfo } from '@tanstack/match-sorter-utils'

// Hook & Component Imports
import {
  useInstructorEvaluations,
  type EvaluationItemDTO,
  type EvaluationSource,
  type EvaluationVisibility
} from '@/hooks/useInstructorEvaluations'
import CustomAvatar from '@core/components/mui/Avatar'
import OptionMenu from '@core/components/option-menu'
import CustomTextField from '@core/components/mui/TextField'
import TablePaginationComponent from '@components/TablePaginationComponent'

// Style Imports
import tableStyles from '@core/styles/table.module.css'

export type { EvaluationSource }

type EvaluationType = EvaluationItemDTO
type EvaluationWithActionsType = EvaluationType & { actions?: string }

type Props = {
  instructorId: string
  source: EvaluationSource
  reviews?: EvaluationItemDTO[]
  loading?: boolean
  onToggleVisibility?: (evaluationId: number | string) => void | Promise<void>
}

const fuzzyFilter: FilterFn<any> = (row, columnId, value, addMeta) => {
  const itemRank = rankItem(row.getValue(columnId), value)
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

const columnHelper = createColumnHelper<EvaluationWithActionsType>()

const InstructorReviewsTable = ({
                                  instructorId,
                                  source,
                                  reviews: reviewsProp,
                                  loading: loadingProp,
                                  onToggleVisibility
                                }: Props) => {
  const hookState = useInstructorEvaluations(instructorId, source)

  const allData = reviewsProp ?? hookState.reviews
  const loading = loadingProp ?? (!reviewsProp && hookState.loading)
  const handleToggle = onToggleVisibility ?? hookState.toggleVisibility

  const [visibility, setVisibility] = useState<'all' | EvaluationVisibility>('all')
  const [ratingFilter, setRatingFilter] = useState<number | 'all'>('all')
  const [trainingFilter, setTrainingFilter] = useState('all')
  const [rowSelection, setRowSelection] = useState({})
  const [globalFilter, setGlobalFilter] = useState('')
  const [trainingSearch, setTrainingSearch] = useState('')

  useEffect(() => {
    setVisibility('all')
    setRatingFilter('all')
    setTrainingFilter('all')
    setTrainingSearch('')
    setGlobalFilter('')
    setRowSelection({})
  }, [source, instructorId])

  const trainingOptions = useMemo(() => {
    return Array.from(new Set(allData.map(item => item.training)))
  }, [allData])

  const filteredTrainingOptions = useMemo(() => {
    const keyword = trainingSearch.trim().toLowerCase()
    if (!keyword) return trainingOptions
    return trainingOptions.filter(training => training.toLowerCase().includes(keyword))
  }, [trainingOptions, trainingSearch])

  const data = useMemo(() => {
    return allData.filter(item => {
      if (visibility !== 'all' && item.visibility !== visibility) return false
      if (ratingFilter !== 'all' && item.rating !== ratingFilter) return false
      if (trainingFilter !== 'all' && item.training !== trainingFilter) return false
      return true
    })
  }, [allData, visibility, ratingFilter, trainingFilter])

  const columns = useMemo<ColumnDef<EvaluationWithActionsType, any>[]>(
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
      columnHelper.accessor(row => row.evaluator.name, {
        id: 'evaluator',
        header: 'Evaluator',
        cell: ({ row }) => (
          <div className='flex items-center gap-3 min-w-0'>
            <CustomAvatar src={row.original.evaluator.avatar} size={36} className='shrink-0' />
            <div className='flex flex-col min-w-0 flex-1'>
              <Typography
                className='font-medium line-clamp-2 leading-snug'
                sx={{ overflowWrap: 'anywhere' }}
                color='text.primary'
              >
                {row.original.evaluator.name}
              </Typography>
              {row.original.evaluator.username && (
                <Typography
                  variant='body2'
                  color='text.secondary'
                  className='truncate'
                >
                  {row.original.evaluator.username}
                </Typography>
              )}
            </div>
          </div>
        )
      }),
      columnHelper.accessor('training', {
        header: 'Pelatihan',
        cell: ({ row }) => (
          <div className='min-w-0 pr-2'>
            <Tooltip title={row.original.training} arrow placement='top-start'>
              <Typography
                className='font-medium line-clamp-2 leading-snug cursor-help'
                sx={{ overflowWrap: 'anywhere' }}
                color='text.primary'
              >
                {row.original.training}
              </Typography>
            </Tooltip>
          </div>
        )
      }),
      columnHelper.accessor('rating', {
        header: 'Evaluasi',
        sortingFn: (rowA, rowB) => rowA.original.rating - rowB.original.rating,
        cell: ({ row }) => (
          <div className='flex flex-col gap-1 min-w-0'>
            <Rating
              name={`evaluation-${row.original.id}`}
              readOnly
              value={row.original.rating}
              size='small'
              emptyIcon={<i className='tabler-star-filled text-[18px]' />}
            />

            <Tooltip title={row.original.title} arrow placement='top-start'>
              <Typography
                className='font-medium line-clamp-1 leading-snug cursor-help'
                sx={{ overflowWrap: 'anywhere' }}
                color='text.primary'
              >
                {row.original.title}
              </Typography>
            </Tooltip>

            {row.original.comment && (
              <Tooltip title={row.original.comment} arrow placement='top-start'>
                <Typography
                  variant='body2'
                  color='text.secondary'
                  className='line-clamp-2 leading-relaxed cursor-help'
                  sx={{ overflowWrap: 'anywhere' }}
                >
                  {row.original.comment}
                </Typography>
              </Tooltip>
            )}
          </div>
        )
      }),
      columnHelper.accessor('date', {
        header: 'Tanggal',
        sortingFn: (rowA, rowB) =>
          new Date(rowA.original.date).getTime() - new Date(rowB.original.date).getTime(),
        cell: ({ row }) => (
          <Typography className='whitespace-nowrap text-sm'>
            {new Date(row.original.date).toLocaleDateString('id-ID', {
              day: '2-digit',
              month: 'short',
              year: 'numeric'
            })}
          </Typography>
        )
      }),
      columnHelper.accessor('visibility', {
        header: 'Tampilan',
        cell: ({ row }) => {
          const visible = row.original.visibility === 'visible'
          return (
            <Chip
              icon={<i className={visible ? 'tabler-eye' : 'tabler-eye-off'} />}
              label={visible ? 'Ditampilkan' : 'Disembunyikan'}
              variant='tonal'
              color={visible ? 'success' : 'secondary'}
              size='small'
              className='whitespace-nowrap'
            />
          )
        }
      }),
      columnHelper.display({
        id: 'actions',
        header: 'Aksi',
        cell: ({ row }) => {
          const visible = row.original.visibility === 'visible'
          return (
            <div className='flex justify-end'>
              <OptionMenu
                iconButtonProps={{ size: 'medium' }}
                iconClassName='text-textSecondary'
                options={[
                  {
                    text: visible ? 'Sembunyikan Review' : 'Tampilkan Review',
                    icon: visible ? 'tabler-eye-off' : 'tabler-eye-check',
                    menuItemProps: {
                      onClick: () => void handleToggle(row.original.id)
                    }
                  }
                ]}
              />
            </div>
          )
        },
        enableSorting: false
      })
    ],
    [handleToggle]
  )

  const table = useReactTable({
    data: data as EvaluationWithActionsType[],
    columns,
    filterFns: { fuzzy: fuzzyFilter },
    state: { rowSelection, globalFilter },
    initialState: { pagination: { pageSize: 10 } },
    enableRowSelection: true,
    globalFilterFn: fuzzyFilter,
    onRowSelectionChange: setRowSelection,
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel()
  })

  return (
    <Card
      className='overflow-hidden'
      sx={{
        '& table': {
          tableLayout: 'fixed',
          width: '100%',
          minWidth: 960
        },
        '& td, & th': {
          whiteSpace: 'normal !important',
          wordBreak: 'break-word',
          overflowWrap: 'anywhere'
        },
        '& td.nowrap-cell, & th.nowrap-cell': {
          whiteSpace: 'nowrap !important',
          overflowWrap: 'normal'
        }
      }}
    >
      {/* Toolbar */}
      <div className='p-5 border-b border-divider'>
        <div className='flex flex-col gap-4'>
          <div className='flex items-center gap-3'>
            <div className='flex items-center justify-center bs-9 is-9 rounded-lg bg-primary/10 shrink-0'>
              <i className='tabler-message-star text-primary text-lg' />
            </div>
            <div>
              <Typography variant='h6' className='font-semibold'>
                Ulasan & Evaluasi
              </Typography>
              <Typography variant='body2' color='text.secondary'>
                Pilih evaluasi yang layak ditampilkan untuk publik dan materi promosi.
              </Typography>
            </div>
          </div>

          <div className='flex flex-wrap items-center gap-3'>
            <DebouncedInput
              value={globalFilter ?? ''}
              onChange={value => setGlobalFilter(String(value))}
              placeholder='Cari evaluator atau ulasan...'
              className='max-sm:is-full sm:is-[260px]'
              slotProps={{
                input: { startAdornment: <i className='tabler-search mr-2' /> }
              }}
            />

            <CustomTextField
              select
              value={trainingFilter}
              onChange={e => setTrainingFilter(e.target.value)}
              className='max-sm:is-full sm:is-[230px]'
              SelectProps={{
                displayEmpty: true,
                renderValue: selected =>
                  selected === 'all' ? 'Semua Pelatihan' : (selected as string)
              }}
            >
              <MenuItem value='all'>Semua Pelatihan</MenuItem>
              <div
                className='px-3 py-2 sticky top-0 bg-background z-10'
                onClick={e => e.stopPropagation()}
              >
                <CustomTextField
                  fullWidth
                  size='small'
                  placeholder='Cari pelatihan...'
                  value={trainingSearch}
                  onChange={e => setTrainingSearch(e.target.value)}
                  slotProps={{
                    input: { startAdornment: <i className='tabler-search mr-2' /> }
                  }}
                />
              </div>
              {filteredTrainingOptions.map(training => (
                <MenuItem key={training} value={training}>
                  {training}
                </MenuItem>
              ))}
            </CustomTextField>

            <CustomTextField
              select
              value={ratingFilter}
              onChange={e =>
                setRatingFilter(
                  e.target.value === 'all' ? 'all' : Number(e.target.value)
                )
              }
              className='max-sm:is-full sm:is-[155px]'
              SelectProps={{ displayEmpty: true }}
            >
              <MenuItem value='all'>Semua Bintang</MenuItem>
              {[5, 4, 3, 2, 1].map(rating => (
                <MenuItem key={rating} value={rating}>
                  <span className='flex items-center gap-2'>
                    <i className='tabler-star-filled text-warning' />
                    {rating} Bintang
                  </span>
                </MenuItem>
              ))}
            </CustomTextField>

            <CustomTextField
              select
              value={visibility}
              onChange={e =>
                setVisibility(e.target.value as 'all' | EvaluationVisibility)
              }
              className='max-sm:is-full sm:is-[175px]'
            >
              <MenuItem value='all'>Semua Tampilan</MenuItem>
              <MenuItem value='visible'>Ditampilkan</MenuItem>
              <MenuItem value='hidden'>Disembunyikan</MenuItem>
            </CustomTextField>

            <CustomTextField
              select
              value={table.getState().pagination.pageSize}
              onChange={e => table.setPageSize(Number(e.target.value))}
              className='max-sm:is-full sm:is-[96px]'
            >
              <MenuItem value={10}>10</MenuItem>
              <MenuItem value={25}>25</MenuItem>
              <MenuItem value={50}>50</MenuItem>
            </CustomTextField>

            <Button
              variant='tonal'
              color='secondary'
              startIcon={<i className='tabler-upload' />}
              className='max-sm:is-full'
            >
              Export
            </Button>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className='overflow-x-auto w-full'>
        <table className={classnames(tableStyles.table, 'w-full')}>
          <colgroup>
            <col style={{ width: '48px' }} />
            <col style={{ width: '21%' }} />
            <col style={{ width: '24%' }} />
            <col style={{ width: '28%' }} />
            <col style={{ width: '110px' }} />
            <col style={{ width: '130px' }} />
            <col style={{ width: '64px' }} />
          </colgroup>

          <thead>
          {table.getHeaderGroups().map(headerGroup => (
            <tr key={headerGroup.id}>
              {headerGroup.headers.map(header => {
                const isFixedMetaCol = ['select', 'date', 'visibility', 'actions'].includes(
                  header.column.id
                )
                return (
                  <th
                    key={header.id}
                    className={classnames({ 'nowrap-cell': isFixedMetaCol })}
                  >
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
                          asc: <i className='tabler-chevron-up text-xl shrink-0' />,
                          desc: <i className='tabler-chevron-down text-xl shrink-0' />
                        }[header.column.getIsSorted() as 'asc' | 'desc'] ?? null}
                      </div>
                    )}
                  </th>
                )
              })}
            </tr>
          ))}
          </thead>

          {loading ? (
            <tbody>
            {Array.from({ length: 4 }).map((_, i) => (
              <tr key={`eval-skel-${i}`}>
                <td colSpan={table.getVisibleFlatColumns().length}>
                  <Skeleton variant='rounded' height={48} />
                </td>
              </tr>
            ))}
            </tbody>
          ) : table.getFilteredRowModel().rows.length === 0 ? (
            <tbody>
            <tr>
              <td colSpan={table.getVisibleFlatColumns().length} className='text-center'>
                <div className='flex flex-col items-center justify-center py-12 gap-2'>
                  <div className='flex items-center justify-center bs-12 is-12 rounded-full bg-actionHover'>
                    <i className='tabler-message-off text-2xl text-textSecondary' />
                  </div>
                  <Typography className='font-medium'>Tidak ada evaluasi</Typography>
                  <Typography variant='body2' color='text.secondary'>
                    Coba ubah filter yang digunakan.
                  </Typography>
                </div>
              </td>
            </tr>
            </tbody>
          ) : (
            <tbody>
            {table.getRowModel().rows.map(row => (
              <tr key={row.id} className={classnames({ selected: row.getIsSelected() })}>
                {row.getVisibleCells().map(cell => {
                  const isFixedMetaCol = ['select', 'date', 'visibility', 'actions'].includes(
                    cell.column.id
                  )
                  return (
                    <td
                      key={cell.id}
                      className={classnames('align-top py-4', {
                        'nowrap-cell': isFixedMetaCol
                      })}
                    >
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  )
                })}
              </tr>
            ))}
            </tbody>
          )}
        </table>
      </div>

      {/* Pagination */}
      <div className='overflow-x-auto'>
        <TablePagination
          component={() => <TablePaginationComponent table={table} />}
          count={table.getFilteredRowModel().rows.length}
          rowsPerPage={table.getState().pagination.pageSize}
          page={table.getState().pagination.pageIndex}
          onPageChange={(_, page) => table.setPageIndex(page)}
        />
      </div>
    </Card>
  )
}

export default InstructorReviewsTable
