'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'

// MUI Imports
import Alert from '@mui/material/Alert'
import Card from '@mui/material/Card'
import Button from '@mui/material/Button'
import Checkbox from '@mui/material/Checkbox'
import IconButton from '@mui/material/IconButton'
import Skeleton from '@mui/material/Skeleton'
import TablePagination from '@mui/material/TablePagination'
import MenuItem from '@mui/material/MenuItem'
import Typography from '@mui/material/Typography'
import Chip from '@mui/material/Chip'
import Tooltip from '@mui/material/Tooltip'
import type { TextFieldProps } from '@mui/material/TextField'

// Third-party Imports
import classnames from 'classnames'
import Swal from 'sweetalert2'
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

// Hook & Component Imports
import {
  useTrainingCategories,
  type TrainingCategoryType
} from '@/hooks/useTrainingCategories'
import AddCategoryDrawer from './AddCategoryDrawer'
import OptionMenu from '@core/components/option-menu'
import CustomTextField from '@core/components/mui/TextField'
import TablePaginationComponent from '@components/TablePaginationComponent'

// Style Imports
import tableStyles from '@core/styles/table.module.css'

export type { TrainingCategoryType }

declare module '@tanstack/table-core' {
  interface FilterFns {
    fuzzy: FilterFn<unknown>
  }

  interface FilterMeta {
    itemRank: RankingInfo
  }
}

type CategoryWithActionsType = TrainingCategoryType & {
  actions?: string
}

type CategoryFormMode = 'create' | 'edit'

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

  return <CustomTextField {...props} value={value} onChange={e => setValue(e.target.value)} />
}

const CategorySkeletonRows = ({ rows = 6 }: { rows?: number }) => (
  <tbody>
  {Array.from({ length: rows }).map((_, idx) => (
    <tr key={`cat-skel-${idx}`}>
      <td>
        <Skeleton variant='rounded' width={20} height={20} />
      </td>
      <td>
        <div className='flex items-center gap-3'>
          <Skeleton variant='rounded' width={44} height={44} />
          <div className='flex flex-col gap-1'>
            <Skeleton variant='text' width={160} height={20} />
            <Skeleton variant='text' width={240} height={16} />
          </div>
        </div>
      </td>
      <td>
        <Skeleton variant='text' width={64} height={24} />
      </td>
      <td>
        <Skeleton variant='text' width={64} height={24} />
      </td>
      <td>
        <Skeleton variant='rounded' width={74} height={24} />
      </td>
      <td>
        <Skeleton variant='rounded' width={64} height={28} />
      </td>
    </tr>
  ))}
  </tbody>
)

const columnHelper = createColumnHelper<CategoryWithActionsType>()

const CategoryTable = () => {
  const router = useRouter()

  const {
    categories,
    loading,
    submitting,
    error,
    createCategory,
    updateCategory,
    deleteCategory
  } = useTrainingCategories()

  const [addCategoryOpen, setAddCategoryOpen] = useState(false)
  const [selectedCategory, setSelectedCategory] = useState<TrainingCategoryType | null>(null)
  const [categoryFormMode, setCategoryFormMode] = useState<CategoryFormMode>('create')
  const [rowSelection, setRowSelection] = useState({})
  const [globalFilter, setGlobalFilter] = useState('')
  const [actionError, setActionError] = useState<string | null>(null)

  const openCreateDrawer = () => {
    setActionError(null)
    setSelectedCategory(null)
    setCategoryFormMode('create')
    setAddCategoryOpen(true)
  }

  const openEditDrawer = (category: TrainingCategoryType) => {
    setActionError(null)
    setSelectedCategory(category)
    setCategoryFormMode('edit')
    setAddCategoryOpen(true)
  }

  const handleCloseDrawer = () => {
    setAddCategoryOpen(false)
    setSelectedCategory(null)
    setCategoryFormMode('create')
  }

  const handleToggleStatus = async (category: TrainingCategoryType) => {
    setActionError(null)
    const isActive = category.status === 'active'

    const result = await Swal.fire({
      title: isActive ? 'Nonaktifkan kategori?' : 'Aktifkan kategori?',
      html: isActive
        ? `
          <div style="line-height:1.7">
            Kategori <strong>${category.name}</strong> akan dinonaktifkan.
            <br />
            Kategori ini tidak akan tersedia untuk pelatihan baru.
          </div>
        `
        : `
          <div style="line-height:1.7">
            Kategori <strong>${category.name}</strong> akan diaktifkan kembali dan dapat
            digunakan pada pelatihan baru.
          </div>
        `,
      icon: isActive ? 'warning' : 'question',
      showCancelButton: true,
      confirmButtonText: isActive ? 'Ya, Nonaktifkan' : 'Ya, Aktifkan',
      cancelButtonText: 'Batal',
      reverseButtons: true,
      focusCancel: true
    })

    if (!result.isConfirmed) return

    const nextStatus = isActive ? 'inactive' : 'active'
    const res = await updateCategory(category.id, { status: nextStatus })

    if (!res.ok) {
      setActionError(res.message)
      return
    }

    await Swal.fire({
      title: isActive ? 'Kategori dinonaktifkan' : 'Kategori diaktifkan',
      text: `"${category.name}" berhasil diperbarui.`,
      icon: 'success',
      confirmButtonText: 'Selesai'
    })
  }

  const handleDelete = async (category: TrainingCategoryType) => {
    setActionError(null)

    if (category.totalTrainings > 0) {
      await Swal.fire({
        title: 'Kategori masih digunakan',
        html: `
          <div style="line-height:1.7">
            Kategori <strong>${category.name}</strong> masih digunakan oleh
            <strong>${category.totalTrainings}</strong> pelatihan.
            <br /><br />
            Untuk menjaga histori data, kategori ini tidak dapat dihapus.
            Gunakan <strong>Nonaktifkan</strong> jika sudah tidak ingin digunakan.
          </div>
        `,
        icon: 'warning',
        confirmButtonText: 'Mengerti'
      })
      return
    }

    const result = await Swal.fire({
      title: 'Hapus kategori?',
      html: `
        <div style="line-height:1.7">
          Kategori <strong>${category.name}</strong> akan dihapus.
          <br />
          Tindakan ini tidak dapat dibatalkan.
        </div>
      `,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Ya, Hapus',
      cancelButtonText: 'Batal',
      reverseButtons: true,
      focusCancel: true
    })

    if (!result.isConfirmed) return

    const res = await deleteCategory(category.id)

    if (!res.ok) {
      setActionError(res.message)
      return
    }

    await Swal.fire({
      title: 'Kategori dihapus',
      text: res.message,
      icon: 'success',
      confirmButtonText: 'Selesai'
    })
  }

  const popularCategoryIds = useMemo(() => {
    return new Set(
      [...categories]
        .filter(category => category.status === 'active' && category.totalParticipants > 0)
        .sort((a, b) => b.totalParticipants - a.totalParticipants)
        .slice(0, 3)
        .map(category => category.id)
    )
  }, [categories])

  const columns = useMemo<ColumnDef<CategoryWithActionsType, any>[]>(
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
        header: 'Kategori',
        cell: ({ row }) => {
          const category = row.original
          const isPopular = popularCategoryIds.has(category.id)

          return (
            <div className='flex items-center gap-3 min-w-0'>
              <div className='flex items-center justify-center bs-11 is-11 rounded-lg bg-primaryLight shrink-0'>
                <i className='tabler-category-2 text-xl text-primary' />
              </div>

              <div className='flex flex-col min-is-0'>
                <div className='flex items-center gap-2'>
                  <Typography color='text.primary' className='font-medium truncate'>
                    {category.name}
                  </Typography>

                  {isPopular && (
                    <Chip
                      size='small'
                      variant='tonal'
                      color='warning'
                      icon={<i className='tabler-flame' />}
                      label='Populer'
                      className='max-sm:hidden shrink-0'
                    />
                  )}
                </div>

                <Tooltip
                  title={
                    <div style={{ maxWidth: 360, whiteSpace: 'normal', lineHeight: 1.6 }}>
                      {category.description || 'Tidak ada deskripsi kategori.'}
                    </div>
                  }
                  arrow
                  placement='top-start'
                  enterDelay={250}
                >
                  <Typography
                    variant='body2'
                    color='text.secondary'
                    className='max-is-[420px] truncate cursor-help'
                  >
                    {category.description || 'Tidak ada deskripsi kategori.'}
                  </Typography>
                </Tooltip>
              </div>
            </div>
          )
        }
      }),
      columnHelper.accessor('totalTrainings', {
        header: 'Pelatihan',
        cell: ({ row }) => (
          <div className='flex items-center gap-2'>
            <div className='flex items-center justify-center bs-8 is-8 rounded bg-actionHover'>
              <i className='tabler-school text-lg text-textSecondary' />
            </div>
            <div className='flex flex-col'>
              <Typography color='text.primary' className='font-medium'>
                {row.original.totalTrainings.toLocaleString('id-ID')}
              </Typography>
              <Typography variant='caption' color='text.secondary'>
                Program
              </Typography>
            </div>
          </div>
        )
      }),
      columnHelper.accessor('totalParticipants', {
        header: 'Peserta',
        cell: ({ row }) => (
          <div className='flex items-center gap-2'>
            <div className='flex items-center justify-center bs-8 is-8 rounded bg-actionHover'>
              <i className='tabler-users text-lg text-textSecondary' />
            </div>
            <div className='flex flex-col'>
              <Typography color='text.primary' className='font-medium'>
                {row.original.totalParticipants.toLocaleString('id-ID')}
              </Typography>
              <Typography variant='caption' color='text.secondary'>
                Terdaftar
              </Typography>
            </div>
          </div>
        )
      }),
      columnHelper.accessor('status', {
        header: 'Status',
        cell: ({ row }) => {
          const isActive = row.original.status === 'active'
          return (
            <Chip
              size='small'
              variant='tonal'
              color={isActive ? 'success' : 'secondary'}
              icon={<i className={isActive ? 'tabler-circle-check' : 'tabler-circle-off'} />}
              label={isActive ? 'Aktif' : 'Nonaktif'}
            />
          )
        }
      }),
      columnHelper.display({
        id: 'actions',
        header: 'Aksi',
        cell: ({ row }) => {
          const category = row.original
          const isActive = category.status === 'active'

          return (
            <div className='flex items-center'>
              <Tooltip title='Edit kategori'>
                <span>
                  <IconButton
                    size='small'
                    disabled={submitting}
                    aria-label={`Edit ${category.name}`}
                    onClick={() => openEditDrawer(category)}
                  >
                    <i className='tabler-edit text-textSecondary' />
                  </IconButton>
                </span>
              </Tooltip>

              <OptionMenu
                iconButtonProps={{ size: 'medium', disabled: submitting }}
                iconClassName='text-textSecondary'
                options={[
                  {
                    text: 'Lihat Pelatihan',
                    icon: 'tabler-school',
                    menuItemProps: {
                      onClick: () => router.push(`/admin/trainings?category=${category.slug}`)
                    }
                  },
                  {
                    text: isActive ? 'Nonaktifkan' : 'Aktifkan',
                    icon: isActive ? 'tabler-eye-off' : 'tabler-eye-check',
                    menuItemProps: {
                      onClick: () => void handleToggleStatus(category)
                    }
                  },
                  {
                    text: 'Hapus',
                    icon: 'tabler-trash',
                    menuItemProps: {
                      className: 'text-error',
                      onClick: () => void handleDelete(category)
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [popularCategoryIds, router, submitting]
  )

  const table = useReactTable({
    data: categories,
    columns,
    filterFns: { fuzzy: fuzzyFilter },
    state: { rowSelection, globalFilter },
    initialState: { pagination: { pageSize: 10 } },
    enableRowSelection: true,
    globalFilterFn: fuzzyFilter,
    onRowSelectionChange: setRowSelection,
    getCoreRowModel: getCoreRowModel(),
    onGlobalFilterChange: setGlobalFilter,
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getFacetedRowModel: getFacetedRowModel(),
    getFacetedUniqueValues: getFacetedUniqueValues(),
    getFacetedMinMaxValues: getFacetedMinMaxValues()
  })

  return (
    <>
      <Card className='overflow-hidden'>
        <div className='flex flex-wrap items-center justify-between gap-4 p-6'>
          <div className='flex items-center gap-3'>
            <div className='flex items-center justify-center bs-11 is-11 rounded-lg bg-primaryLight'>
              <i className='tabler-category-2 text-xl text-primary' />
            </div>

            <div>
              <Typography variant='h5' color='text.primary' className='font-semibold'>
                Kategori Pelatihan
              </Typography>
              <Typography variant='body2' color='text.secondary'>
                Kelompok bidang yang digunakan dalam program pelatihan DISKOP.
              </Typography>
            </div>
          </div>

          <Button
            variant='contained'
            disabled={loading || submitting}
            startIcon={<i className='tabler-plus' />}
            onClick={openCreateDrawer}
          >
            Tambah Kategori
          </Button>
        </div>

        {(error || actionError) && !loading && (
          <div className='px-6 pb-4'>
            <Alert severity='error' onClose={actionError ? () => setActionError(null) : undefined}>
              {actionError || error}
            </Alert>
          </div>
        )}

        <div className='flex flex-wrap justify-between gap-4 border-bs p-6'>
          <DebouncedInput
            disabled={loading}
            value={globalFilter ?? ''}
            onChange={value => setGlobalFilter(String(value))}
            placeholder='Cari kategori...'
            className='max-sm:is-full'
          />

          <div className='flex max-sm:flex-col items-start sm:items-center gap-4 max-sm:is-full'>
            <CustomTextField
              select
              disabled={loading}
              value={table.getState().pagination.pageSize}
              onChange={e => table.setPageSize(Number(e.target.value))}
              className='flex-auto max-sm:is-full sm:is-[80px]'
            >
              <MenuItem value='10'>10</MenuItem>
              <MenuItem value='15'>15</MenuItem>
              <MenuItem value='25'>25</MenuItem>
            </CustomTextField>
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

            {loading ? (
              <CategorySkeletonRows rows={6} />
            ) : table.getFilteredRowModel().rows.length === 0 ? (
              <tbody>
              <tr>
                <td colSpan={table.getVisibleFlatColumns().length} className='text-center'>
                  <div className='flex flex-col items-center justify-center py-10'>
                    <div className='flex items-center justify-center bs-12 is-12 rounded-full bg-actionHover mbe-3'>
                      <i className='tabler-category-off text-2xl text-textSecondary' />
                    </div>
                    <Typography color='text.primary' className='font-medium'>
                      Kategori tidak ditemukan
                    </Typography>
                    <Typography variant='body2' color='text.secondary'>
                      Coba gunakan kata kunci pencarian lain atau tambahkan kategori baru.
                    </Typography>
                  </div>
                </td>
              </tr>
              </tbody>
            ) : (
              <tbody>
              {table.getRowModel().rows.map(row => (
                <tr key={row.id} className={classnames({ selected: row.getIsSelected() })}>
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
          onPageChange={(_, page) => table.setPageIndex(page)}
        />
      </Card>

      <AddCategoryDrawer
        open={addCategoryOpen}
        categoryData={categories}
        selectedCategory={selectedCategory}
        mode={categoryFormMode}
        submitting={submitting}
        onCreate={createCategory}
        onUpdate={updateCategory}
        handleClose={handleCloseDrawer}
      />
    </>
  )
}

export default CategoryTable
