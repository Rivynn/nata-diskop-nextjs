'use client'

import { useEffect, useMemo, useState } from 'react'

import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardHeader from '@mui/material/CardHeader'
import Checkbox from '@mui/material/Checkbox'
import Chip from '@mui/material/Chip'
import LinearProgress from '@mui/material/LinearProgress'
import MenuItem from '@mui/material/MenuItem'
import TablePagination from '@mui/material/TablePagination'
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

import TablePaginationComponent from '@components/TablePaginationComponent'
import CustomAvatar from '@core/components/mui/Avatar'
import CustomTextField from '@core/components/mui/TextField'
import type { ThemeColor } from '@core/types'
import type {
  AttendanceMethod,
  AttendanceStatus,
  ParticipantTrainingSummary,
  TrainingStatus
} from '@/types/apps/attendanceTypes'
import { useAttendance } from '@/hooks/attendance/useAttendance'
import { getInitials } from '@/utils/getInitials'
import tableStyles from '@core/styles/table.module.css'

import AttendanceDetailDrawer from './AttendanceDetailDrawer'
import AttendanceTableFilters from './AttendanceTableFilters'

declare module '@tanstack/table-core' {
  interface FilterFns {
    fuzzy: FilterFn<unknown>
    fuzzyColumn: FilterFn<unknown>
  }
  interface FilterMeta {
    itemRank: RankingInfo
  }
}

const attendanceStatusConfig: Record<
  AttendanceStatus,
  { color: ThemeColor; label: string }
> = {
  present: { color: 'success', label: 'Hadir' },
  permission: { color: 'info', label: 'Izin' },
  sick: { color: 'warning', label: 'Sakit' },
  absent: { color: 'error', label: 'Alpa' }
}

const trainingStatusConfig: Record<
  TrainingStatus,
  { color: ThemeColor; label: string }
> = {
  upcoming: { color: 'info', label: 'Akan Datang' },
  ongoing: { color: 'primary', label: 'Berlangsung' },
  completed: { color: 'secondary', label: 'Selesai' }
}

const methodConfig: Record<
  AttendanceMethod,
  { icon: string; label: string }
> = {
  qrcode: { icon: 'tabler-qrcode', label: 'Scan QR' },
  face_recognition: { icon: 'tabler-scan-face', label: 'Face Recognition' },
  manual_trainer: { icon: 'tabler-user-check', label: 'Oleh Pelatih' },
  manual_admin: { icon: 'tabler-user-cog', label: 'Oleh Admin' }
}

const fuzzyFilter: FilterFn<ParticipantTrainingSummary> = (
  row,
  _columnId,
  value,
  addMeta
) => {
  const searchValue = String(value ?? '')
    .trim()
    .toLowerCase()
  if (!searchValue) return true

  const a = row.original
  const searchableText = [
    a.participant.fullName,
    a.participant.email,
    a.participant.participantCode,
    a.training.trainingName,
    a.training.trainingBatch,
    a.trainerName
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase()

  const itemRank = rankItem(searchableText, searchValue)
  addMeta({ itemRank })
  return itemRank.passed
}

const fuzzyColumnFilter: FilterFn<ParticipantTrainingSummary> = (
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
    const timeout = setTimeout(() => onChange(value), debounce)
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

type AttendanceTableProps = {
  attendanceState?: ReturnType<typeof useAttendance>
}

const AttendanceTable = ({ attendanceState }: AttendanceTableProps) => {
  const internalState = useAttendance()
  const {
    summaries,
    loading,
    submitting,
    error,
    refresh,
    trainingFilter,
    setTrainingFilter,
    trainingStatusFilter,
    setTrainingStatusFilter,
    trainingOptions,
    resetFilters,
    updateSessionAttendance
  } = attendanceState ?? internalState

  const [globalFilter, setGlobalFilter] = useState('')
  const [rowSelection, setRowSelection] = useState({})

  const [drawerOpen, setDrawerOpen] = useState(false)
  const [selectedSummary, setSelectedSummary] =
    useState<ParticipantTrainingSummary | null>(null)

  const handleOpenDrawer = (record: ParticipantTrainingSummary) => {
    setSelectedSummary(record)
    setDrawerOpen(true)
  }

  const handleSaveSession = async (
    summaryRecord: ParticipantTrainingSummary,
    sessionId: number,
    newStatus: AttendanceStatus,
    notes: string
  ) => {
    const session = summaryRecord.sessions.find(s => s.sessionId === sessionId)
    if (!session) return

    const confirm = await Swal.fire({
      title: 'Simpan Perubahan?',
      html: `Ubah kehadiran <b>${summaryRecord.participant.fullName}</b><br/>Sesi ${session.sessionNumber}: <b>${attendanceStatusConfig[newStatus].label}</b>`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Ya, Simpan',
      confirmButtonColor: '#16805A',
      cancelButtonColor: '#6c757d',
      reverseButtons: true
    })
    if (!confirm.isConfirmed) return

    try {
      const updated = await updateSessionAttendance(
        summaryRecord,
        sessionId,
        newStatus,
        notes
      )
      setSelectedSummary(prev => (prev?.id === summaryRecord.id ? updated : prev))
      Swal.fire({
        title: 'Tersimpan!',
        text: 'Data kehadiran berhasil diperbarui.',
        icon: 'success',
        confirmButtonColor: '#16805A'
      })
    } catch (err) {
      Swal.fire({
        title: 'Gagal',
        text:
          err instanceof Error
            ? err.message
            : 'Gagal memperbarui kehadiran.',
        icon: 'error'
      })
    }
  }

  const columnHelper = createColumnHelper<ParticipantTrainingSummary>()

  const columns = useMemo<ColumnDef<ParticipantTrainingSummary, any>[]>(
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
      columnHelper.accessor(row => row.training.trainingStatus, {
        id: 'trainingStatus',
        header: 'Status Pelatihan Filter',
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
                {row.original.participant.email}
              </Typography>
            </div>
          </div>
        )
      }),
      columnHelper.accessor(row => row.training.trainingName, {
        id: 'training',
        header: 'Pelatihan',
        cell: ({ row }) => (
          <div className='flex flex-col gap-1 min-is-[240px]'>
            <Typography color='text.primary' className='font-medium'>
              {row.original.training.trainingName}
            </Typography>
            <div className='flex items-center gap-2 flex-wrap'>
              <Chip
                size='small'
                variant='tonal'
                color={
                  trainingStatusConfig[row.original.training.trainingStatus]
                    .color
                }
                label={
                  trainingStatusConfig[row.original.training.trainingStatus]
                    .label
                }
              />
              <Typography variant='caption' color='text.secondary'>
                {row.original.training.trainingBatch}
              </Typography>
            </div>
          </div>
        )
      }),
      columnHelper.accessor('attendanceStats', {
        header: 'Progress Kehadiran',
        cell: ({ row }) => {
          const { present, permission, sick, absent } =
            row.original.attendanceStats
          const total = row.original.training.totalSessions || 1
          const percent = Math.round(
            ((present + permission + sick) / total) * 100
          )
          return (
            <div className='flex flex-col gap-2 min-is-[200px]'>
              <div className='flex items-center gap-1 flex-wrap'>
                <Chip
                  size='small'
                  variant='tonal'
                  color='success'
                  label={`${present} H`}
                />
                <Chip
                  size='small'
                  variant='tonal'
                  color='info'
                  label={`${permission} I`}
                />
                <Chip
                  size='small'
                  variant='tonal'
                  color='warning'
                  label={`${sick} S`}
                />
                <Chip
                  size='small'
                  variant='tonal'
                  color='error'
                  label={`${absent} A`}
                />
              </div>
              <div className='flex items-center gap-2'>
                <Box
                  sx={{
                    width: '100%',
                    bgcolor: 'action.hover',
                    height: 6,
                    borderRadius: 3,
                    overflow: 'hidden'
                  }}
                >
                  <Box
                    sx={{
                      width: `${Math.min(100, percent)}%`,
                      bgcolor:
                        percent >= 80
                          ? 'success.main'
                          : percent >= 50
                            ? 'warning.main'
                            : 'error.main',
                      height: '100%'
                    }}
                  />
                </Box>
                <Typography
                  variant='caption'
                  color='text.secondary'
                  className='whitespace-nowrap'
                >
                  {percent}%
                </Typography>
              </div>
              <Typography variant='caption' color='text.secondary'>
                Total {row.original.training.totalSessions} sesi
              </Typography>
            </div>
          )
        }
      }),
      columnHelper.display({
        id: 'action',
        header: 'Aksi',
        cell: ({ row }) => (
          <Button
            size='small'
            variant='tonal'
            startIcon={<i className='tabler-list-details' />}
            onClick={() => handleOpenDrawer(row.original)}
          >
            Kelola
          </Button>
        ),
        enableSorting: false
      })
    ],
    [columnHelper]
  )

  const columnFilters = useMemo(
    () => [
      ...(trainingFilter && trainingFilter !== 'all'
        ? [{ id: 'trainingId', value: trainingFilter }]
        : []),
      ...(trainingStatusFilter && trainingStatusFilter !== 'all'
        ? [{ id: 'trainingStatus', value: trainingStatusFilter }]
        : [])
    ],
    [trainingFilter, trainingStatusFilter]
  )

  const table = useReactTable({
    data: summaries,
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
        trainingStatus: false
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
          title='Manajemen Kehadiran'
          subheader='Kelola kehadiran peserta dan audit trail perubahan'
          className='pbe-4'
        />

        {error && (
          <Box sx={{ px: 6, pb: 4 }}>
            <Alert
              severity='error'
              action={
                <Button
                  color='inherit'
                  size='small'
                  onClick={() => void refresh()}
                >
                  Muat Ulang
                </Button>
              }
            >
              {error}
            </Alert>
          </Box>
        )}

        <AttendanceTableFilters
          trainingFilter={trainingFilter}
          onTrainingChange={val => setTrainingFilter(val)}
          trainingStatusFilter={trainingStatusFilter}
          onTrainingStatusChange={val => setTrainingStatusFilter(val)}
          trainingOptions={trainingOptions}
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
            placeholder='Cari peserta, pelatihan, pelatih...'
            className='max-sm:is-full'
          />
        </div>

        <div className='overflow-x-auto'>
          <table className={tableStyles.table}>
            <thead>
            {table.getHeaderGroups().map(hg => (
              <tr key={hg.id}>
                {hg.headers.map(header => (
                  <th key={header.id}>
                    {header.isPlaceholder ? null : (
                      <div
                        className={classnames({
                          'flex items-center': header.column.getIsSorted(),
                          'cursor-pointer select-none':
                            header.column.getCanSort()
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
                  className='text-center'
                >
                  {loading
                    ? 'Memuat data kehadiran...'
                    : 'Belum ada data kehadiran'}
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
          onPageChange={(_, page) => table.setPageIndex(page)}
        />
      </Card>

      <AttendanceDetailDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        summary={selectedSummary}
        submitting={submitting}
        attendanceStatusConfig={attendanceStatusConfig}
        trainingStatusConfig={trainingStatusConfig}
        methodConfig={methodConfig}
        onSaveSession={handleSaveSession}
      />
    </>
  )
}

export default AttendanceTable
