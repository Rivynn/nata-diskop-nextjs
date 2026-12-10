'use client'

import { useEffect, useMemo, useState } from 'react'

import Card from '@mui/material/Card'
import CardHeader from '@mui/material/CardHeader'
import Checkbox from '@mui/material/Checkbox'
import Chip from '@mui/material/Chip'
import IconButton from '@mui/material/IconButton'
import LinearProgress from '@mui/material/LinearProgress'
import MenuItem from '@mui/material/MenuItem'
import TablePagination from '@mui/material/TablePagination'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'
import type { TextFieldProps } from '@mui/material/TextField'

import classnames from 'classnames'
import Swal from 'sweetalert2'
import { rankItem } from '@tanstack/match-sorter-utils'
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable
} from '@tanstack/react-table'
import type { ColumnDef, FilterFn } from '@tanstack/react-table'
import type { RankingInfo } from '@tanstack/match-sorter-utils'

import type { ThemeColor } from '@core/types'
import type {
  CertificateStatus,
  CertificateType
} from '@/types/apps/certificateTypes'
import { useCertificate } from '@/hooks/certificate/useCertificate'

import OptionMenu from '@core/components/option-menu'
import TablePaginationComponent from '@components/TablePaginationComponent'
import CustomTextField from '@core/components/mui/TextField'
import CustomAvatar from '@core/components/mui/Avatar'
import CertificateTableFilters from './CertificateTableFilters'
import CertificateDetailDrawer from './CertificateDetailDrawer'

import { getInitials } from '@/utils/getInitials'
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

const statusConfig: Record<
  CertificateStatus,
  { color: ThemeColor; label: string; icon: string }
> = {
  issued: { color: 'success', label: 'Terbit', icon: 'tabler-certificate' },
  pending: { color: 'warning', label: 'Menunggu', icon: 'tabler-clock' },
  revoked: { color: 'error', label: 'Dibatalkan', icon: 'tabler-ban' }
}

const formatDate = (value?: string) => {
  if (!value) return '-'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return '-'
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  }).format(d)
}

const fuzzyFilter: FilterFn<CertificateType> = (row, _id, value, addMeta) => {
  const search = String(value ?? '')
    .trim()
    .toLowerCase()
  if (!search) return true
  const a = row.original
  const text = [
    a.participant.fullName,
    a.participant.email,
    a.participant.institution,
    a.certificateNumber,
    a.training.trainingName,
    a.issuedBy
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase()
  const itemRank = rankItem(text, search)
  addMeta({ itemRank })
  return itemRank.passed
}

const fuzzyColumnFilter: FilterFn<CertificateType> = (
  row,
  columnId,
  value,
  addMeta
) => {
  const search = String(value ?? '').trim()
  if (!search || search === 'all') return true

  const cellValue = String(row.getValue(columnId) ?? '')
  const itemRank = rankItem(cellValue, search)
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
    const t = setTimeout(() => onChange(value), debounce)
    return () => clearTimeout(t)
  }, [value, debounce, onChange])
  return (
    <CustomTextField
      {...props}
      value={value}
      onChange={e => setValue(e.target.value)}
    />
  )
}

type CertificateTableProps = {
  certificateState?: ReturnType<typeof useCertificate>
}

const CertificateTable = ({ certificateState }: CertificateTableProps) => {
  const internalState = useCertificate()
  const {
    certificates,
    loading,
    submitting,
    statusFilter,
    setStatusFilter,
    trainingFilter,
    setTrainingFilter,
    issuerFilter,
    setIssuerFilter,
    trainingOptions,
    issuerOptions,
    resetFilters,
    issueCertificate,
    revokeCertificate,
    updateAdminNote
  } = certificateState ?? internalState

  const [globalFilter, setGlobalFilter] = useState('')
  const [rowSelection, setRowSelection] = useState({})
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [selectedRecord, setSelectedRecord] = useState<CertificateType | null>(
    null
  )

  const handleOpenDrawer = (record: CertificateType) => {
    setSelectedRecord(record)
    setDrawerOpen(true)
  }

  const handleIssueCertificate = async (record: CertificateType) => {
    const confirm = await Swal.fire({
      title: 'Terbitkan Sertifikat?',
      text: `Sertifikat untuk ${record.participant.fullName} akan dibuat dan diterbitkan.`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Ya, Terbitkan',
      confirmButtonColor: '#16805A',
      cancelButtonColor: '#6c757d',
      reverseButtons: true
    })
    if (!confirm.isConfirmed) return

    try {
      const updated = await issueCertificate(record)
      setSelectedRecord(prev => (prev?.id === record.id ? updated : prev))
      Swal.fire({
        title: 'Berhasil!',
        text: `Sertifikat ${updated.certificateNumber ?? ''} telah diterbitkan.`,
        icon: 'success',
        confirmButtonColor: '#16805A'
      })
    } catch (err) {
      Swal.fire({
        title: 'Gagal',
        text:
          err instanceof Error
            ? err.message
            : 'Gagal menerbitkan sertifikat.',
        icon: 'error'
      })
    }
  }

  const handlePrintCertificate = (record: CertificateType) => {
    if (record.status !== 'issued') {
      Swal.fire(
        'Tidak Dapat Dicetak',
        'Sertifikat harus berstatus "Terbit" untuk dicetak.',
        'warning'
      )
      return
    }
    const targetUrl =
      record.fileUrl && !record.fileUrl.startsWith('/uploads/')
        ? record.fileUrl
        : `/api/certificates/${encodeURIComponent(String(record.id))}/print`
    window.open(targetUrl, '_blank', 'noopener,noreferrer')
  }

  const handleRevokeCertificate = async (record: CertificateType) => {
    const result = await Swal.fire({
      title: 'Batalkan Sertifikat?',
      text: 'Sertifikat ini akan ditarik. Tindakan ini tidak dapat dibatalkan.',
      input: 'textarea',
      inputPlaceholder: 'Alasan pembatalan...',
      inputValidator: v => (!v ? 'Alasan wajib diisi!' : null),
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Ya, Batalkan',
      confirmButtonColor: '#d32f2f',
      cancelButtonColor: '#6c757d',
      reverseButtons: true
    })
    if (!result.isConfirmed || !result.value) return

    try {
      const updated = await revokeCertificate(record, result.value)
      setSelectedRecord(prev => (prev?.id === record.id ? updated : prev))
      Swal.fire({
        title: 'Dibatalkan!',
        text: 'Sertifikat telah dibatalkan.',
        icon: 'success',
        confirmButtonColor: '#16805A'
      })
    } catch (err) {
      Swal.fire({
        title: 'Gagal',
        text:
          err instanceof Error
            ? err.message
            : 'Gagal membatalkan sertifikat.',
        icon: 'error'
      })
    }
  }

  const handleSaveNote = async (record: CertificateType, note: string) => {
    const confirm = await Swal.fire({
      title: 'Simpan Catatan?',
      text: 'Catatan admin akan diperbarui.',
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Ya, Simpan',
      confirmButtonColor: '#16805A',
      cancelButtonColor: '#6c757d',
      reverseButtons: true
    })
    if (!confirm.isConfirmed) return

    try {
      const updated = await updateAdminNote(record, note)
      setSelectedRecord(prev => (prev?.id === record.id ? updated : prev))
      Swal.fire({
        title: 'Tersimpan!',
        text: 'Catatan berhasil disimpan.',
        icon: 'success',
        confirmButtonColor: '#16805A'
      })
    } catch (err) {
      Swal.fire({
        title: 'Gagal',
        text:
          err instanceof Error ? err.message : 'Gagal menyimpan catatan.',
        icon: 'error'
      })
    }
  }

  const columnHelper = createColumnHelper<CertificateType>()

  const columns = useMemo<ColumnDef<CertificateType, any>[]>(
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
            onChange={row.getToggleSelectedHandler()}
          />
        ),
        enableSorting: false
      },
      columnHelper.accessor(row => row.training.trainingId, {
        id: 'trainingId',
        header: 'ID Pelatihan',
        filterFn: fuzzyColumnFilter,
        cell: () => null
      }),
      columnHelper.accessor(row => row.issuedBy ?? '', {
        id: 'issuedByFilter',
        header: 'Penerbit Filter',
        filterFn: fuzzyColumnFilter,
        cell: () => null
      }),
      columnHelper.accessor(row => row.participant.fullName, {
        id: 'participant',
        header: 'Peserta',
        cell: ({ row }) => (
          <div className='flex items-center gap-3 min-is-[220px]'>
            <CustomAvatar size={34}>
              {getInitials(row.original.participant.fullName)}
            </CustomAvatar>
            <div className='flex flex-col'>
              <Typography color='text.primary' className='font-medium'>
                {row.original.participant.fullName}
              </Typography>
              <Typography variant='caption' color='text.secondary'>
                {row.original.participant.participantCode} •{' '}
                {row.original.participant.institution}
              </Typography>
            </div>
          </div>
        )
      }),
      columnHelper.accessor(row => row.training.trainingName, {
        id: 'training',
        header: 'Pelatihan',
        cell: ({ row }) => (
          <div className='flex flex-col min-is-[200px]'>
            <Typography color='text.primary' className='font-medium'>
              {row.original.training.trainingName}
            </Typography>
            <Typography variant='caption' color='text.secondary'>
              {row.original.training.trainingBatch}
            </Typography>
          </div>
        )
      }),
      columnHelper.accessor('certificateNumber', {
        header: 'No. Sertifikat',
        cell: ({ row }) => (
          <Typography variant='body2' className='whitespace-nowrap font-mono'>
            {row.original.certificateNumber || (
              <span className='text-textDisabled italic'>Belum terbit</span>
            )}
          </Typography>
        )
      }),
      columnHelper.accessor('issuedAt', {
        header: 'Tgl Terbit',
        cell: ({ row }) => (
          <Typography variant='body2'>
            {formatDate(row.original.issuedAt ?? undefined)}
          </Typography>
        )
      }),
      columnHelper.accessor('issuedBy', {
        id: 'issuedBy',
        header: 'Diterbitkan Oleh',
        cell: ({ row }) => (
          <Typography variant='body2'>
            {row.original.issuedBy || '-'}
          </Typography>
        )
      }),
      columnHelper.accessor('status', {
        id: 'status',
        header: 'Status',
        filterFn: fuzzyColumnFilter,
        cell: ({ row }) => {
          const cfg = statusConfig[row.original.status]
          return (
            <Chip
              size='small'
              variant='tonal'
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
            <div className='flex items-center gap-1'>
              <Tooltip title='Lihat Detail'>
                <IconButton size='small' onClick={() => handleOpenDrawer(record)}>
                  <i className='tabler-eye text-textSecondary' />
                </IconButton>
              </Tooltip>
              <OptionMenu
                iconButtonProps={{ size: 'small' }}
                iconClassName='text-textSecondary'
                options={[
                  {
                    text: 'Lihat Detail',
                    icon: 'tabler-eye',
                    menuItemProps: { onClick: () => handleOpenDrawer(record) }
                  },
                  {
                    text: 'Cetak Sertifikat',
                    icon: 'tabler-printer',
                    menuItemProps: {
                      onClick: () => handlePrintCertificate(record)
                    },
                    disabled: record.status !== 'issued'
                  },
                  ...(record.status === 'pending'
                    ? [
                      {
                        text: 'Terbitkan Sertifikat',
                        icon: 'tabler-certificate',
                        menuItemProps: {
                          className: 'text-success',
                          onClick: () => handleIssueCertificate(record)
                        }
                      }
                    ]
                    : []),
                  ...(record.status === 'issued'
                    ? [
                      {
                        text: 'Batalkan Sertifikat',
                        icon: 'tabler-ban',
                        menuItemProps: {
                          className: 'text-error',
                          onClick: () => handleRevokeCertificate(record)
                        }
                      }
                    ]
                    : [])
                ]}
              />
            </div>
          )
        },
        enableSorting: false
      })
    ],
    [columnHelper]
  )

  const columnFilters = useMemo(
    () => [
      ...(statusFilter && statusFilter !== 'all'
        ? [{ id: 'status', value: statusFilter }]
        : []),
      ...(trainingFilter && trainingFilter !== 'all'
        ? [{ id: 'trainingId', value: trainingFilter }]
        : []),
      ...(issuerFilter && issuerFilter !== 'all'
        ? [{ id: 'issuedByFilter', value: issuerFilter }]
        : [])
    ],
    [statusFilter, trainingFilter, issuerFilter]
  )

  const table = useReactTable({
    data: certificates,
    columns,
    filterFns: {
      fuzzy: fuzzyFilter,
      fuzzyColumn: fuzzyColumnFilter
    },
    state: {
      rowSelection,
      globalFilter,
      columnFilters,
      columnVisibility: {
        trainingId: false,
        issuedByFilter: false
      }
    },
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

  const handleResetAll = () => {
    resetFilters()
    setGlobalFilter('')
  }

  return (
    <>
      <Card>
        {(loading || submitting) && <LinearProgress />}
        <CardHeader
          title='Manajemen Sertifikat'
          subheader='Kelola penerbitan, cetak, pembatalan, dan verifikasi sertifikat.'
          className='pbe-4'
        />

        <CertificateTableFilters
          statusFilter={statusFilter}
          onStatusChange={val => setStatusFilter(val)}
          trainingFilter={trainingFilter}
          onTrainingChange={val => setTrainingFilter(val)}
          issuerFilter={issuerFilter}
          onIssuerChange={val => setIssuerFilter(val)}
          trainingOptions={trainingOptions}
          issuerOptions={issuerOptions}
          onReset={handleResetAll}
        />

        <div className='flex justify-between flex-col items-start md:flex-row md:items-center p-6 border-bs gap-4'>
          <CustomTextField
            select
            value={table.getState().pagination.pageSize}
            onChange={e => table.setPageSize(Number(e.target.value))}
            className='max-sm:is-full sm:is-[70px]'
          >
            <MenuItem value='10'>10</MenuItem>
            <MenuItem value='25'>25</MenuItem>
            <MenuItem value='50'>50</MenuItem>
          </CustomTextField>
          <DebouncedInput
            value={globalFilter ?? ''}
            onChange={v => setGlobalFilter(String(v))}
            placeholder='Cari nama, no sertifikat, pelatihan, penerbit...'
            className='max-sm:is-full'
          />
        </div>

        <div className='overflow-x-auto'>
          <table className={tableStyles.table}>
            <thead>
            {table.getHeaderGroups().map(hg => (
              <tr key={hg.id}>
                {hg.headers.map(h => (
                  <th key={h.id}>
                    {h.isPlaceholder ? null : (
                      <div
                        className={classnames({
                          'flex items-center': h.column.getIsSorted(),
                          'cursor-pointer select-none':
                            h.column.getCanSort()
                        })}
                        onClick={h.column.getToggleSortingHandler()}
                      >
                        {flexRender(
                          h.column.columnDef.header,
                          h.getContext()
                        )}
                        {{
                          asc: <i className='tabler-chevron-up text-xl' />,
                          desc: <i className='tabler-chevron-down text-xl' />
                        }[h.column.getIsSorted() as 'asc' | 'desc'] ?? null}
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
                  className='text-center'
                >
                  {loading
                    ? 'Memuat data sertifikat...'
                    : 'Belum ada data sertifikat'}
                </td>
              </tr>
              </tbody>
            ) : (
              <tbody>
              {table.getRowModel().rows.map(row => (
                <tr
                  key={row.id}
                  className={classnames({ selected: row.getIsSelected() })}
                >
                  {row.getVisibleCells().map(cell => (
                    <td key={cell.id}>
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext()
                      )}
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
          onPageChange={(_, p) => table.setPageIndex(p)}
        />
      </Card>

      <CertificateDetailDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        record={selectedRecord}
        submitting={submitting}
        statusConfig={statusConfig}
        onIssue={handleIssueCertificate}
        onRevoke={handleRevokeCertificate}
        onPrint={handlePrintCertificate}
        onSaveNote={handleSaveNote}
      />
    </>
  )
}

export default CertificateTable
