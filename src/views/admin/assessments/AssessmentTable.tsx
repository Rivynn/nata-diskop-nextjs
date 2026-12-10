'use client'

import { useEffect, useMemo, useState } from 'react'

import Box from '@mui/material/Box'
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

import OptionMenu from '@core/components/option-menu'
import TablePaginationComponent from '@components/TablePaginationComponent'
import CustomTextField from '@core/components/mui/TextField'
import CustomAvatar from '@core/components/mui/Avatar'
import type { ThemeColor } from '@core/types'
import type {
  AssessmentStatus,
  ParticipantAssessment
} from '@/types/apps/assessmentTypes'
import { useAssessment } from '@/hooks/assessment/useAssessment'
import AssessmentTableFilters from './AssessmentTableFilters'
import AssessmentDetailDrawer from './AssessmentDetailDrawer'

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
  AssessmentStatus,
  { color: ThemeColor; label: string }
> = {
  passed: { color: 'success', label: 'Lulus' },
  failed: { color: 'error', label: 'Belum Lulus' },
  pending: { color: 'warning', label: 'Belum Dinilai' }
}

const gradeColor = (grade: string | null): ThemeColor => {
  if (!grade) return 'secondary'
  if (grade === 'A') return 'success'
  if (grade === 'B') return 'info'
  if (grade === 'C') return 'warning'
  return 'error'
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

const fuzzyFilter: FilterFn<ParticipantAssessment> = (
  row,
  _id,
  value,
  addMeta
) => {
  const search = String(value ?? '')
    .trim()
    .toLowerCase()
  if (!search) return true
  const a = row.original
  const text = [
    a.participant.fullName,
    a.participant.email,
    a.participant.institution,
    a.participant.participantCode,
    a.training.trainingName,
    a.trainerName
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase()
  const itemRank = rankItem(text, search)
  addMeta({ itemRank })
  return itemRank.passed
}

const fuzzyColumnFilter: FilterFn<ParticipantAssessment> = (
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

type AssessmentTableProps = {
  assessmentState?: ReturnType<typeof useAssessment>
}

const AssessmentTable = ({ assessmentState }: AssessmentTableProps) => {
  const internalState = useAssessment()
  const {
    assessments,
    loading,
    submitting,
    trainingFilter,
    setTrainingFilter,
    statusFilter,
    setStatusFilter,
    trainingOptions,
    resetFilters,
    updateComponentScore,
    updateAdminNote
  } = assessmentState ?? internalState

  const [globalFilter, setGlobalFilter] = useState('')
  const [rowSelection, setRowSelection] = useState({})
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [selectedRecord, setSelectedRecord] =
    useState<ParticipantAssessment | null>(null)

  const handleOpenDrawer = (record: ParticipantAssessment) => {
    setSelectedRecord(record)
    setDrawerOpen(true)
  }

  const handleSaveScore = async (
    record: ParticipantAssessment,
    componentId: number | string,
    componentName: string,
    score: number
  ) => {
    const passingScore = record.training.passingScore ?? 75
    const confirm = await Swal.fire({
      title: 'Simpan Perubahan?',
      html: `Ubah nilai <b>${componentName}</b> untuk <b>${record.participant.fullName}</b><br/>menjadi <b>${score}</b>?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Ya, Simpan',
      confirmButtonColor: '#16805A',
      cancelButtonColor: '#6c757d',
      reverseButtons: true
    })
    if (!confirm.isConfirmed) return

    try {
      const updated = await updateComponentScore(record, componentId, score)
      setSelectedRecord(prev => (prev?.id === record.id ? updated : prev))
      Swal.fire({
        title: 'Tersimpan!',
        text: `Nilai berhasil diperbarui (KKM: ${passingScore}).`,
        icon: 'success',
        confirmButtonColor: '#16805A'
      })
    } catch (err) {
      Swal.fire({
        title: 'Gagal',
        text: err instanceof Error ? err.message : 'Gagal memperbarui nilai.',
        icon: 'error'
      })
    }
  }

  const handleSaveNote = async (
    record: ParticipantAssessment,
    note: string
  ) => {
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
        text: 'Catatan admin berhasil disimpan.',
        icon: 'success',
        confirmButtonColor: '#16805A'
      })
    } catch (err) {
      Swal.fire({
        title: 'Gagal',
        text: err instanceof Error ? err.message : 'Gagal menyimpan catatan.',
        icon: 'error'
      })
    }
  }

  const columnHelper = createColumnHelper<ParticipantAssessment>()

  const columns = useMemo<ColumnDef<ParticipantAssessment, any>[]>(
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
                {row.original.participant.institution || '-'}
              </Typography>
            </div>
          </div>
        )
      }),
      columnHelper.accessor(row => row.training.trainingName, {
        id: 'training',
        header: 'Pelatihan & Pelatih',
        cell: ({ row }) => (
          <div className='flex flex-col gap-1 min-is-[200px]'>
            <Typography color='text.primary' className='font-medium'>
              {row.original.training.trainingName}
            </Typography>
            <Typography variant='caption' color='text.secondary'>
              {row.original.training.trainingBatch} • {row.original.trainerName}
            </Typography>
          </div>
        )
      }),
      columnHelper.display({
        id: 'attendance',
        header: 'Kehadiran',
        cell: ({ row }) => {
          const att = row.original.components.find(
            c => c.type === 'attendance'
          )
          const hasScore = att?.score !== null && att?.score !== undefined
          const score = hasScore ? att.score! : 0
          return (
            <div className='flex flex-col gap-1 min-is-[100px]'>
              <Typography variant='body2' fontWeight='medium'>
                {hasScore ? `${att.score}%` : '-'}
              </Typography>
              <Box
                sx={{
                  width: '100%',
                  bgcolor: 'action.hover',
                  height: 4,
                  borderRadius: 2,
                  overflow: 'hidden'
                }}
              >
                <Box
                  sx={{
                    width: `${score}%`,
                    bgcolor: score >= 80 ? 'success.main' : 'warning.main',
                    height: '100%'
                  }}
                />
              </Box>
            </div>
          )
        }
      }),
      columnHelper.display({
        id: 'theory',
        header: 'Teori',
        cell: ({ row }) => {
          const theory = row.original.components.find(c => c.type === 'theory')
          return (
            <Typography variant='body2'>
              {theory?.score !== null && theory?.score !== undefined
                ? theory.score
                : '-'}
            </Typography>
          )
        }
      }),
      columnHelper.display({
        id: 'practical',
        header: 'Praktik',
        cell: ({ row }) => {
          const practical = row.original.components.find(
            c => c.type === 'practical'
          )
          return (
            <Typography variant='body2'>
              {practical?.score !== null && practical?.score !== undefined
                ? practical.score
                : '-'}
            </Typography>
          )
        }
      }),
      columnHelper.accessor('finalScore', {
        header: 'Nilai Akhir',
        cell: ({ row }) => {
          const passingScore = row.original.training.passingScore ?? 75
          const finalScore = row.original.finalScore
          return (
            <div className='flex items-center gap-2'>
              <Typography
                variant='h6'
                color={
                  finalScore !== null && finalScore >= passingScore
                    ? 'success.main'
                    : finalScore !== null
                      ? 'error.main'
                      : 'text.secondary'
                }
              >
                {finalScore ?? '-'}
              </Typography>
              <Chip
                size='small'
                variant='tonal'
                color={gradeColor(row.original.letterGrade)}
                label={row.original.letterGrade ?? '-'}
              />
            </div>
          )
        }
      }),
      columnHelper.accessor('status', {
        id: 'status',
        header: 'Status',
        filterFn: fuzzyColumnFilter,
        cell: ({ row }) => (
          <Chip
            size='small'
            variant='tonal'
            color={statusConfig[row.original.status].color}
            label={statusConfig[row.original.status].label}
          />
        )
      }),
      columnHelper.accessor('updatedAt', {
        header: 'Tgl Penilaian',
        cell: ({ row }) => (
          <div className='flex flex-col min-is-[120px]'>
            <Typography variant='body2'>
              {formatDate(row.original.updatedAt)}
            </Typography>
            <Typography variant='caption' color='text.secondary'>
              Oleh: {row.original.lastUpdatedBy || '-'}
            </Typography>
          </div>
        )
      }),
      columnHelper.display({
        id: 'action',
        header: 'Aksi',
        cell: ({ row }) => {
          const record = row.original
          return (
            <div className='flex items-center gap-1'>
              <Tooltip title='Lihat Detail & Riwayat'>
                <IconButton size='small' onClick={() => handleOpenDrawer(record)}>
                  <i className='tabler-eye text-textSecondary' />
                </IconButton>
              </Tooltip>
              <OptionMenu
                iconButtonProps={{ size: 'small' }}
                iconClassName='text-textSecondary'
                options={[
                  {
                    text: 'Ubah Nilai',
                    icon: 'tabler-edit',
                    menuItemProps: { onClick: () => handleOpenDrawer(record) }
                  },
                  {
                    text: 'Beri Catatan Admin',
                    icon: 'tabler-note',
                    menuItemProps: { onClick: () => handleOpenDrawer(record) }
                  }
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
      ...(trainingFilter && trainingFilter !== 'all'
        ? [{ id: 'trainingId', value: trainingFilter }]
        : []),
      ...(statusFilter && statusFilter !== 'all'
        ? [{ id: 'status', value: statusFilter }]
        : [])
    ],
    [trainingFilter, statusFilter]
  )

  const table = useReactTable({
    data: assessments,
    columns,
    filterFns: {
      fuzzy: fuzzyFilter,
      fuzzyColumn: fuzzyColumnFilter
    },
    state: {
      rowSelection,
      globalFilter,
      columnFilters,
      columnVisibility: { trainingId: false }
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
          title='Rekap Nilai Peserta'
          subheader='Kelola nilai peserta, catatan, dan audit trail penilaian.'
          className='pbe-4'
        />

        <AssessmentTableFilters
          trainingFilter={trainingFilter}
          onTrainingChange={val => setTrainingFilter(val)}
          statusFilter={statusFilter}
          onStatusChange={val => setStatusFilter(val)}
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
            placeholder='Cari nama, pelatihan, pelatih...'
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
                    ? 'Memuat data penilaian...'
                    : 'Belum ada data penilaian'}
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

      <AssessmentDetailDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        record={selectedRecord}
        submitting={submitting}
        onSaveScore={handleSaveScore}
        onSaveNote={handleSaveNote}
      />
    </>
  )
}

export default AssessmentTable
