'use client'

// React Imports
import { useCallback, useEffect, useMemo, useState } from 'react'

// MUI Imports
import Card from '@mui/material/Card'
import CardHeader from '@mui/material/CardHeader'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import Chip from '@mui/material/Chip'
import Checkbox from '@mui/material/Checkbox'
import IconButton from '@mui/material/IconButton'
import Tooltip from '@mui/material/Tooltip'
import TablePagination from '@mui/material/TablePagination'
import MenuItem from '@mui/material/MenuItem'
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

// Type Imports
import type { ThemeColor } from '@core/types'
import type { VendorStatus, VendorType } from '@/types/apps/vendorTypes'
import type { VendorActionResult, VendorPayload } from '@/hooks/useVendors'

// Component Imports
import VendorTableFilters from './VendorTableFilters'
import VendorFormDrawer from './VendorFormDrawer'
import VendorDetailDrawer from './VendorDetailDrawer'
import OptionMenu from '@core/components/option-menu'
import TablePaginationComponent from '@components/TablePaginationComponent'
import CustomTextField from '@core/components/mui/TextField'
import CustomAvatar from '@core/components/mui/Avatar'

// Util Imports
import { getCompanyInitials } from '@/utils/companyInitials'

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

type VendorTypeWithAction = VendorType & {
  action?: string
}

type VendorAction = {
  text: string
  icon: string
  menuItemProps?: {
    className?: string
    onClick?: () => void
  }
}

type TableProps = {
  data?: VendorType[]
  loading?: boolean
  submitting?: boolean
  onDataChange?: (data: VendorType[]) => void
  onCreateVendor?: (payload: VendorPayload) => Promise<VendorActionResult>
  onUpdateVendor?: (id: number, payload: Partial<VendorPayload>) => Promise<VendorActionResult>
  onDeleteVendor?: (id: number) => Promise<VendorActionResult>
}

const statusConfig: Record<VendorStatus, { color: ThemeColor; label: string; icon: string }> = {
  ACTIVE: { color: 'success', label: 'Aktif', icon: 'tabler-circle-check' },
  PENDING: { color: 'warning', label: 'Dalam Proses', icon: 'tabler-clock' },
  INACTIVE: { color: 'error', label: 'Tidak Aktif', icon: 'tabler-ban' },
  REJECTED: { color: 'error', label: 'Ditolak', icon: 'tabler-circle-x' }
}

const getStatusConfig = (status?: string | null) => {
  const upper = String(status ?? 'PENDING').trim().toUpperCase() as VendorStatus

  return statusConfig[upper] ?? statusConfig.PENDING
}

const formatPhone62 = (rawPhone?: string | null) => {
  const digits = String(rawPhone ?? '').replace(/\D/g, '')
  if (!digits) return '—'
  if (digits.startsWith('62')) return digits
  if (digits.startsWith('0')) return `62${digits.slice(1)}`
  if (digits.startsWith('8')) return `62${digits}`

  return `62${digits}`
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

const formatVendorCode = (vendor: VendorType) => {
  if (vendor.vendorCode) return vendor.vendorCode
  const clean = String(vendor.id ?? '').trim()

  return `VND-${clean.padStart(4, '0')}`
}

const fuzzyFilter: FilterFn<VendorTypeWithAction> = (row, _columnId, value, addMeta) => {
  const searchValue = String(value ?? '')
    .trim()
    .toLowerCase()

  if (!searchValue) {
    return true
  }

  const a = row.original
  const formattedPhone = formatPhone62(a.contactPhone)

  const searchableText = [
    a.id,
    a.vendorCode,
    a.companyName,
    a.industrySector,
    a.city,
    a.contactPerson,
    a.contactEmail,
    a.contactPhone,
    formattedPhone,
    a.mouNumber,
    a.mouFileName
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase()

  const itemRank = rankItem(searchableText, searchValue)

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
  }, [value, debounce, onChange])

  return (
    <CustomTextField
      {...props}
      value={value}
      onChange={e => setValue(e.target.value)}
    />
  )
}

const getAvatar = ({
                     logoUrl,
                     companyName
                   }: Pick<VendorType, 'logoUrl' | 'companyName'>) => {
  if (logoUrl) {
    return <CustomAvatar src={logoUrl} size={34} alt={companyName} />
  }

  return (
    <CustomAvatar size={34} skin='light' color='primary'>
      {getCompanyInitials(companyName)}
    </CustomAvatar>
  )
}

const VendorTable = ({
                       data: tableData,
                       loading = false,
                       submitting = false,
                       onDataChange,
                       onCreateVendor,
                       onUpdateVendor,
                       onDeleteVendor
                     }: TableProps) => {
  const [formDrawerOpen, setFormDrawerOpen] = useState(false)
  const [editingRecord, setEditingRecord] = useState<VendorType | null>(null)

  const [detailDrawerOpen, setDetailDrawerOpen] = useState(false)
  const [selectedRecord, setSelectedRecord] = useState<VendorType | null>(null)

  const [rowSelection, setRowSelection] = useState({})
  const [data, setData] = useState<VendorType[]>(tableData ?? [])
  const [filteredData, setFilteredData] = useState<VendorType[]>(tableData ?? [])
  const [globalFilter, setGlobalFilter] = useState('')

  useEffect(() => {
    const nextData = tableData ?? []
    setData(nextData)
    setFilteredData(nextData)
  }, [tableData])

  const syncData = useCallback(
    (nextData: VendorType[]) => {
      setData(nextData)
      onDataChange?.(nextData)
    },
    [onDataChange]
  )

  const handleOpenCreate = useCallback(() => {
    setEditingRecord(null)
    setFormDrawerOpen(true)
  }, [])

  const handleOpenEdit = useCallback((record: VendorType) => {
    setEditingRecord(record)
    setFormDrawerOpen(true)
  }, [])

  const handleCloseFormDrawer = useCallback(() => {
    setFormDrawerOpen(false)
    setEditingRecord(null)
  }, [])

  const handleOpenDetail = useCallback((record: VendorType) => {
    setSelectedRecord(record)
    setDetailDrawerOpen(true)
  }, [])

  const handleCloseDetailDrawer = useCallback(() => {
    setDetailDrawerOpen(false)
  }, [])

  const showSuccessAlert = useCallback(async (title: string, text: string) => {
    await Swal.fire({
      title,
      text,
      icon: 'success',
      confirmButtonText: 'OK',
      confirmButtonColor: '#16805A'
    })
  }, [])

  const showErrorAlert = useCallback(async (title: string, text: string) => {
    await Swal.fire({
      title,
      text,
      icon: 'error',
      confirmButtonText: 'OK',
      confirmButtonColor: '#d32f2f'
    })
  }, [])

  const confirmAction = useCallback(
    async ({
             title,
             html,
             confirmButtonText,
             confirmButtonColor = '#16805A'
           }: {
      title: string
      html: string
      confirmButtonText: string
      confirmButtonColor?: string
    }) => {
      const result = await Swal.fire({
        title,
        html,
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText,
        cancelButtonText: 'Batal',
        reverseButtons: true,
        focusCancel: true,
        confirmButtonColor,
        cancelButtonColor: '#6c757d'
      })

      return result.isConfirmed
    },
    []
  )

  const handleUpdateStatus = useCallback(
    async (record: VendorType, nextStatus: VendorStatus) => {
      const needsReason = nextStatus === 'INACTIVE' || nextStatus === 'REJECTED'
      const nextCfg = getStatusConfig(nextStatus)

      if (needsReason) {
        const isReject = nextStatus === 'REJECTED'
        const result = await Swal.fire({
          title: isReject ? 'Tolak pengajuan perusahaan?' : 'Nonaktifkan perusahaan?',
          html: isReject
            ? `Pengajuan <strong>${record.companyName}</strong> akan ditandai sebagai <strong>Ditolak</strong>.`
            : `Status kerja sama <strong>${record.companyName}</strong> akan diubah menjadi <strong>Tidak Aktif</strong>.`,
          input: 'textarea',
          inputPlaceholder: isReject
            ? 'Catatan alasan penolakan...'
            : 'Catatan alasan penonaktifan...',
          inputValidator: v => (!v ? 'Alasan wajib diisi!' : null),
          icon: 'warning',
          showCancelButton: true,
          confirmButtonText: isReject ? 'Ya, tolak' : 'Ya, nonaktifkan',
          cancelButtonText: 'Batal',
          reverseButtons: true,
          focusCancel: true,
          confirmButtonColor: '#d32f2f',
          cancelButtonColor: '#6c757d'
        })

        if (!result.isConfirmed || !result.value) {
          return
        }

        if (onUpdateVendor) {
          const res = await onUpdateVendor(record.id, {
            status: nextStatus,
            adminNotes: result.value,
            statusReason: result.value
          })

          if (!res.ok) {
            await showErrorAlert('Gagal memperbarui status', res.message)

            return
          }
        } else {
          syncData(
            data.map(item =>
              item.id === record.id
                ? {
                  ...item,
                  status: nextStatus,
                  adminNotes: result.value,
                  updatedAt: new Date().toISOString()
                }
                : item
            )
          )
        }

        setSelectedRecord(prev =>
          prev && prev.id === record.id
            ? {
              ...prev,
              status: nextStatus,
              adminNotes: result.value,
              updatedAt: new Date().toISOString()
            }
            : prev
        )

        await showSuccessAlert(
          'Status diperbarui',
          `Status ${record.companyName} telah diubah menjadi ${nextCfg.label}.`
        )

        return
      }

      const confirmed = await confirmAction({
        title: nextStatus === 'ACTIVE' ? 'Aktifkan kerja sama?' : 'Setel ke dalam proses?',
        html: `
          Status <strong>${record.companyName}</strong> akan diubah menjadi
          <strong>${nextCfg.label}</strong>.
        `,
        confirmButtonText: 'Ya, simpan',
        confirmButtonColor: '#16805A'
      })

      if (!confirmed) {
        return
      }

      if (onUpdateVendor) {
        const res = await onUpdateVendor(record.id, { status: nextStatus })

        if (!res.ok) {
          await showErrorAlert('Gagal memperbarui status', res.message)

          return
        }
      } else {
        syncData(
          data.map(item =>
            item.id === record.id
              ? { ...item, status: nextStatus, updatedAt: new Date().toISOString() }
              : item
          )
        )
      }

      setSelectedRecord(prev =>
        prev && prev.id === record.id
          ? { ...prev, status: nextStatus, updatedAt: new Date().toISOString() }
          : prev
      )

      await showSuccessAlert(
        'Status diperbarui',
        `Status ${record.companyName} sekarang ${nextCfg.label}.`
      )
    },
    [data, syncData, onUpdateVendor, confirmAction, showErrorAlert, showSuccessAlert]
  )

  const handleSaveNote = useCallback(
    async (record: VendorType, note: string) => {
      const confirmed = await confirmAction({
        title: 'Simpan catatan?',
        html: `Catatan untuk <strong>${record.companyName}</strong> akan diperbarui.`,
        confirmButtonText: 'Ya, simpan',
        confirmButtonColor: '#16805A'
      })

      if (!confirmed) {
        return
      }

      if (onUpdateVendor) {
        const res = await onUpdateVendor(record.id, { adminNotes: note })

        if (!res.ok) {
          await showErrorAlert('Gagal menyimpan catatan', res.message)

          return
        }
      } else {
        syncData(
          data.map(item =>
            item.id === record.id
              ? { ...item, adminNotes: note, updatedAt: new Date().toISOString() }
              : item
          )
        )
      }

      setSelectedRecord(prev =>
        prev && prev.id === record.id
          ? { ...prev, adminNotes: note, updatedAt: new Date().toISOString() }
          : prev
      )

      await showSuccessAlert('Catatan tersimpan', 'Catatan administrator berhasil diperbarui.')
    },
    [data, syncData, onUpdateVendor, confirmAction, showErrorAlert, showSuccessAlert]
  )

  const handleSoftDelete = useCallback(
    async (record: VendorType) => {
      const confirmed = await confirmAction({
        title: 'Hapus data perusahaan?',
        html: `
          Data <strong>${record.companyName}</strong> akan dihapus (soft delete) dari daftar aktif.
          <br /><br />
          <strong>
            Riwayat audit tetap tersimpan di sistem.
          </strong>
        `,
        confirmButtonText: 'Ya, hapus',
        confirmButtonColor: '#d32f2f'
      })

      if (!confirmed) {
        return
      }

      if (onDeleteVendor) {
        const res = await onDeleteVendor(record.id)

        if (!res.ok) {
          await showErrorAlert('Gagal menghapus perusahaan', res.message)

          return
        }
      } else {
        syncData(data.filter(item => item.id !== record.id))
      }

      setSelectedRecord(prev => {
        if (prev && prev.id === record.id) {
          setDetailDrawerOpen(false)

          return null
        }

        return prev
      })

      await showSuccessAlert('Perusahaan dihapus', `Data ${record.companyName} berhasil dihapus.`)
    },
    [data, syncData, onDeleteVendor, confirmAction, showErrorAlert, showSuccessAlert]
  )

  const getVendorActions = useCallback(
    (record: VendorType): VendorAction[] => {
      const currentStatus = String(record.status ?? 'PENDING').toUpperCase()
      const actions: VendorAction[] = [
        {
          text: 'Edit Perusahaan',
          icon: 'tabler-edit',
          menuItemProps: {
            onClick: () => handleOpenEdit(record)
          }
        }
      ]

      if (currentStatus !== 'ACTIVE') {
        actions.push({
          text: 'Aktifkan Kerja Sama',
          icon: 'tabler-circle-check',
          menuItemProps: {
            className: 'flex items-center gap-2 text-success',
            onClick: () => handleUpdateStatus(record, 'ACTIVE')
          }
        })
      }

      if (currentStatus !== 'PENDING') {
        actions.push({
          text: 'Setel ke Dalam Proses',
          icon: 'tabler-clock',
          menuItemProps: {
            className: 'flex items-center gap-2 text-warning',
            onClick: () => handleUpdateStatus(record, 'PENDING')
          }
        })
      }

      if (currentStatus === 'ACTIVE') {
        actions.push({
          text: 'Nonaktifkan Kerja Sama',
          icon: 'tabler-ban',
          menuItemProps: {
            className: 'flex items-center gap-2 text-warning',
            onClick: () => handleUpdateStatus(record, 'INACTIVE')
          }
        })
      }

      if (currentStatus !== 'REJECTED') {
        actions.push({
          text: 'Tolak Pengajuan',
          icon: 'tabler-circle-x',
          menuItemProps: {
            className: 'flex items-center gap-2 text-error',
            onClick: () => handleUpdateStatus(record, 'REJECTED')
          }
        })
      }

      actions.push({
        text: 'Hapus (Soft Delete)',
        icon: 'tabler-trash',
        menuItemProps: {
          className: 'flex items-center gap-2 text-error',
          onClick: () => handleSoftDelete(record)
        }
      })

      return actions
    },
    [handleOpenEdit, handleUpdateStatus, handleSoftDelete]
  )

  const columnHelper = createColumnHelper<VendorTypeWithAction>()

  const columns = useMemo<ColumnDef<VendorTypeWithAction, any>[]>(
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
        ),
        enableSorting: false
      },
      columnHelper.accessor('vendorCode', {
        header: 'Kode',
        cell: ({ row }) => (
          <Typography
            variant='body2'
            color='text.secondary'
            className='font-medium whitespace-nowrap'
          >
            {formatVendorCode(row.original)}
          </Typography>
        )
      }),
      columnHelper.accessor('companyName', {
        header: 'Perusahaan',
        cell: ({ row }) => (
          <div className='flex items-center gap-4 min-is-[220px]'>
            {getAvatar({
              logoUrl: row.original.logoUrl,
              companyName: row.original.companyName
            })}

            <div className='flex flex-col'>
              <Typography color='text.primary' className='font-medium'>
                {row.original.companyName}
              </Typography>

              <Typography variant='body2'>
                {row.original.industrySector} • {row.original.city}
              </Typography>
            </div>
          </div>
        )
      }),
      columnHelper.accessor('contactPerson', {
        header: 'Penanggung Jawab',
        cell: ({ row }) => (
          <div className='flex flex-col min-is-[190px]'>
            <Typography color='text.primary' className='font-medium'>
              {row.original.contactPerson}
            </Typography>

            <Typography variant='body2'>
              {row.original.contactRole || 'Kontak Utama'}
            </Typography>
          </div>
        )
      }),
      columnHelper.accessor('contactEmail', {
        header: 'Kontak',
        cell: ({ row }) => (
          <div className='flex flex-col min-is-[220px]'>
            <Typography
              color='text.primary'
              className='font-medium truncate max-is-[260px]'
              title={row.original.contactEmail}
            >
              {row.original.contactEmail}
            </Typography>

            <Typography variant='body2'>{formatPhone62(row.original.contactPhone)}</Typography>
          </div>
        )
      }),
      columnHelper.accessor('mouNumber', {
        header: 'No. MoU',
        cell: ({ row }) => (
          <div className='flex flex-col'>
            <Typography variant='body2' className='font-mono'>
              {row.original.mouNumber || '—'}
            </Typography>

            <Typography variant='caption' color='text.secondary'>
              {row.original.mouFileName
                ? row.original.mouFileName
                : row.original.mouEndDate
                  ? `s.d. ${formatDate(row.original.mouEndDate)}`
                  : '-'}
            </Typography>
          </div>
        )
      }),
      columnHelper.accessor('status', {
        header: 'Status',
        cell: ({ row }) => {
          const cfg = getStatusConfig(row.original.status)

          return (
            <Chip
              variant='tonal'
              size='small'
              color={cfg.color}
              icon={<i className={cfg.icon} />}
              label={cfg.label}
            />
          )
        }
      }),
      columnHelper.display({
        id: 'action',
        header: 'Aksi',
        cell: ({ row }) => {
          const record = row.original

          return (
            <div className='flex items-center justify-end gap-1'>
              <Tooltip title='Lihat detail'>
                <IconButton size='small' onClick={() => handleOpenDetail(record)}>
                  <i className='tabler-eye text-textSecondary' />
                </IconButton>
              </Tooltip>

              <OptionMenu
                iconButtonProps={{ size: 'small' }}
                iconClassName='text-textSecondary'
                options={getVendorActions(record)}
              />
            </div>
          )
        },
        enableSorting: false
      })
    ],
    [columnHelper, getVendorActions, handleOpenDetail]
  )

  const table = useReactTable({
    data: filteredData,
    columns,
    getRowId: row => String(row.id),
    filterFns: {
      fuzzy: fuzzyFilter
    },
    state: {
      rowSelection,
      globalFilter
    },
    initialState: {
      pagination: {
        pageSize: 10
      }
    },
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
    <>
      <Card>
        <CardHeader title='Filter Perusahaan Mitra' className='pbe-4' />

        <VendorTableFilters setData={setFilteredData} tableData={data} />

        <div className='flex justify-between flex-col items-start md:flex-row md:items-center p-6 border-bs gap-4'>
          <CustomTextField
            select
            value={table.getState().pagination.pageSize}
            onChange={e => {
              table.setPageSize(Number(e.target.value))
            }}
            className='max-sm:is-full sm:is-[70px]'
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
              placeholder='Cari perusahaan, PIC, kontak, kota...'
              className='max-sm:is-full'
            />

            <Button
              variant='contained'
              startIcon={<i className='tabler-plus' />}
              onClick={handleOpenCreate}
              className='max-sm:is-full'
            >
              Daftarkan Perusahaan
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
              <tbody>
              <tr>
                <td colSpan={table.getVisibleFlatColumns().length} className='text-center'>
                  Memuat data perusahaan...
                </td>
              </tr>
              </tbody>
            ) : table.getFilteredRowModel().rows.length === 0 ? (
              <tbody>
              <tr>
                <td colSpan={table.getVisibleFlatColumns().length} className='text-center'>
                  Belum ada data perusahaan terdaftar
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

      <VendorFormDrawer
        open={formDrawerOpen}
        editingRecord={editingRecord}
        submitting={submitting}
        onClose={handleCloseFormDrawer}
        onCreateVendor={onCreateVendor}
        onUpdateVendor={onUpdateVendor}
        onSuccessSaved={saved => {
          syncData(
            data.some(item => item.id === saved.id)
              ? data.map(item => (item.id === saved.id ? saved : item))
              : [saved, ...data]
          )
          setSelectedRecord(prev => (prev && prev.id === saved.id ? saved : prev))
        }}
      />

      <VendorDetailDrawer
        open={detailDrawerOpen}
        record={selectedRecord}
        submitting={submitting}
        onClose={handleCloseDetailDrawer}
        onEdit={handleOpenEdit}
        onUpdateStatus={handleUpdateStatus}
        onSaveNote={handleSaveNote}
        onSoftDelete={handleSoftDelete}
      />
    </>
  )
}

export default VendorTable
