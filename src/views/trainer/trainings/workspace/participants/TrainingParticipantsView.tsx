'use client'

// React Imports
import { useCallback, useEffect, useMemo, useState } from 'react'

// Next Imports
import Link from 'next/link'

// MUI Imports
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardHeader from '@mui/material/CardHeader'
import Checkbox from '@mui/material/Checkbox'
import Chip from '@mui/material/Chip'
import IconButton from '@mui/material/IconButton'
import MenuItem from '@mui/material/MenuItem'
import Skeleton from '@mui/material/Skeleton'
import TablePagination from '@mui/material/TablePagination'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'
import type { TextFieldProps } from '@mui/material/TextField'

// Third-party Imports
import classnames from 'classnames'
import Swal from 'sweetalert2'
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
  useReactTable,
  type ColumnDef,
  type FilterFn,
  type RankingInfo
} from '@tanstack/react-table'

// Core & Type Imports
import CustomAvatar from '@core/components/mui/Avatar'
import CustomTextField from '@core/components/mui/TextField'
import OptionMenu from '@core/components/option-menu'
import TablePaginationComponent from '@components/TablePaginationComponent'
import type { ThemeColor } from '@core/types'
import type { ParticipantAttendanceStatus } from '@/generated/prisma/client'
import type { TrainerTrainingParticipantItem } from '@/services/trainer/training-participants.service'
import { useTrainerTrainingParticipants } from '@/hooks/trainer/useTrainerTrainingParticipants'
import { getInitials } from '@/utils/getInitials'

// Sub-components
import ParticipantCards from './ParticipantCards'
import ParticipantFilters from './ParticipantFilters'
import GradeParticipantDialog from './GradeParticipantDialog'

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
  trainingId: string
}

const statusMap: Record<
  'REGISTERED' | 'ATTENDED' | 'COMPLETED' | 'ABSENT' | 'CANCELLED',
  { label: string; color: ThemeColor }
> = {
  REGISTERED: { label: 'Terdaftar', color: 'info' },
  ATTENDED: { label: 'Mengikuti', color: 'primary' },
  COMPLETED: { label: 'Tuntas', color: 'success' },
  ABSENT: { label: 'Tidak Hadir', color: 'error' },
  CANCELLED: { label: 'Batal', color: 'secondary' }
}

const fuzzyFilter: FilterFn<TrainerTrainingParticipantItem> = (
  row,
  _columnId,
  value,
  addMeta
) => {
  const q = String(value ?? '').trim().toLowerCase()
  if (!q) return true

  const p = row.original
  const text = [
    p.fullName,
    p.email ?? '',
    p.phone ?? '',
    p.participantCode ?? '',
    p.institution ?? '',
    p.businessName ?? '',
    p.businessField ?? ''
  ]
    .join(' ')
    .toLowerCase()

  const itemRank = rankItem(text, q)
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
    const t = setTimeout(() => onChange(value), debounce)
    return () => clearTimeout(t)
  }, [value, debounce, onChange])

  return <CustomTextField {...props} value={value} onChange={e => setValue(e.target.value)} />
}

const TrainingParticipantsView = ({ trainingId }: Props) => {
  const {
    training,
    summary,
    participants: allParticipants,
    loading,
    mutating,
    error,
    refetch,
    updateParticipant
  } = useTrainerTrainingParticipants(trainingId)

  const [statusFilter, setStatusFilter] = useState<string>('')
  const [evaluationFilter, setEvaluationFilter] = useState<string>('')
  const [globalFilter, setGlobalFilter] = useState<string>('')
  const [rowSelection, setRowSelection] = useState<Record<string, boolean>>({})
  const [bulkStatus, setBulkStatus] = useState<ParticipantAttendanceStatus>('COMPLETED')
  const [gradingParticipant, setGradingParticipant] =
    useState<TrainerTrainingParticipantItem | null>(null)

  // Dihitung langsung via useMemo tanpa useEffect sync state
  const filteredData = useMemo(() => {
    return allParticipants.filter(item => {
      if (statusFilter && item.attendanceStatus !== statusFilter) return false
      if (evaluationFilter === 'PASSED' && item.isPassed !== true) return false
      if (evaluationFilter === 'NOT_PASSED' && item.isPassed !== false) return false
      if (evaluationFilter === 'UNGRADED' && item.finalScore !== null) return false

      return true
    })
  }, [allParticipants, statusFilter, evaluationFilter])

  const selectedIds = useMemo(
    () => Object.keys(rowSelection).filter(id => rowSelection[id]),
    [rowSelection]
  )

  const handleChangeAttendanceStatus = useCallback(
    async (row: TrainerTrainingParticipantItem, nextStatus: ParticipantAttendanceStatus) => {
      const label = statusMap[nextStatus].label
      const confirm = await Swal.fire({
        title: 'Ubah status peserta?',
        html: `Status <strong>${row.fullName}</strong> akan diubah menjadi <strong>${label}</strong>.`,
        icon: 'question',
        showCancelButton: true,
        confirmButtonText: 'Ya, ubah',
        cancelButtonText: 'Batal',
        confirmButtonColor: '#16805A'
      })

      if (!confirm.isConfirmed) return

      const res = await updateParticipant(row.id, { attendanceStatus: nextStatus })
      if (!res.ok) {
        await Swal.fire('Gagal', res.message, 'error')
        return
      }
      await Swal.fire('Berhasil', `Status ${row.fullName} menjadi ${label}.`, 'success')
    },
    [updateParticipant]
  )

  const applyBulkStatus = useCallback(
    async (targetStatus: ParticipantAttendanceStatus) => {
      if (!selectedIds.length) return
      const label = statusMap[targetStatus].label

      const confirm = await Swal.fire({
        title: 'Terapkan aksi massal?',
        html: `Ubah status <strong>${selectedIds.length} peserta</strong> terpilih menjadi <strong>${label}</strong>?`,
        icon: 'question',
        showCancelButton: true,
        confirmButtonText: 'Ya, terapkan',
        cancelButtonText: 'Batal',
        confirmButtonColor: '#16805A'
      })

      if (!confirm.isConfirmed) return

      let failedCount = 0
      for (const id of selectedIds) {
        const res = await updateParticipant(id, { attendanceStatus: targetStatus })
        if (!res.ok) failedCount += 1
      }

      setRowSelection({})

      if (failedCount > 0) {
        await Swal.fire(
          'Sebagian gagal',
          `${selectedIds.length - failedCount} berhasil, ${failedCount} gagal diperbarui.`,
          'warning'
        )
        return
      }

      await Swal.fire(
        'Berhasil',
        `${selectedIds.length} peserta diperbarui menjadi ${label}.`,
        'success'
      )
    },
    [selectedIds, updateParticipant]
  )

  const handleSaveGrade = useCallback(
    async (
      participantId: string,
      payload: {
        taskScore: number
        examScore: number
        practiceScore: number
        feedback: string
      }
    ) => {
      const res = await updateParticipant(participantId, payload)
      if (!res.ok) {
        await Swal.fire('Gagal', res.message, 'error')
        return
      }
      setGradingParticipant(null)
      await Swal.fire('Tersimpan', 'Nilai evaluasi peserta telah diperbarui.', 'success')
    },
    [updateParticipant]
  )

  const columnHelper = createColumnHelper<TrainerTrainingParticipantItem>()

  const columns = useMemo<ColumnDef<TrainerTrainingParticipantItem, any>[]>(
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
      columnHelper.display({
        id: 'no',
        header: 'No',
        cell: ({ row }) => (
          <Typography variant='body2' fontWeight={600} color='text.secondary'>
            {row.index + 1}
          </Typography>
        )
      }),
      columnHelper.accessor('fullName', {
        header: 'Peserta',
        cell: ({ row }) => {
          const p = row.original
          return (
            <div className='flex items-center gap-3 min-is-[220px]'>
              <CustomAvatar src={p.avatarUrl ?? undefined} skin='light' color='primary' size={34}>
                {getInitials(p.fullName)}
              </CustomAvatar>
              <div className='flex flex-col'>
                <Typography color='text.primary' className='font-medium'>
                  {p.fullName}
                </Typography>
                <Typography variant='body2' color='text.secondary'>
                  {p.participantCode || p.email || '-'}
                </Typography>
              </div>
            </div>
          )
        }
      }),
      columnHelper.accessor('businessName', {
        header: 'Usaha / Instansi',
        cell: ({ row }) => {
          const p = row.original
          return (
            <div className='flex flex-col min-is-[200px]'>
              <Typography color='text.primary' className='font-medium'>
                {p.businessName || p.institution || '-'}
              </Typography>
              <Typography variant='body2' color='text.secondary'>
                {[p.businessField, p.businessName ? p.institution : null]
                  .filter(Boolean)
                  .join(' • ') || '-'}
              </Typography>
            </div>
          )
        }
      }),
      columnHelper.accessor('phone', {
        header: 'Kontak',
        cell: ({ row }) => (
          <div className='flex flex-col'>
            <Typography variant='body2' color='text.primary'>
              {row.original.phone || '—'}
            </Typography>
            <Typography variant='caption' color='text.secondary'>
              {row.original.email || '-'}
            </Typography>
          </div>
        )
      }),
      columnHelper.accessor('attendedSessionsCount', {
        header: 'Kehadiran Sesi',
        cell: ({ row }) => (
          <Typography variant='body2' fontWeight={600} className='whitespace-nowrap'>
            {row.original.attendedSessionsCount} / {row.original.totalSessionsCount} Sesi
          </Typography>
        )
      }),
      columnHelper.accessor('finalScore', {
        header: 'Nilai Akhir',
        cell: ({ row }) => {
          const { finalScore, gradeLabel, isPassed } = row.original
          if (finalScore === null) {
            return (
              <Typography variant='caption' color='text.secondary'>
                Belum dinilai
              </Typography>
            )
          }
          return (
            <div className='flex items-center gap-2 whitespace-nowrap'>
              <Typography variant='body2' fontWeight={700}>
                {finalScore}
                {gradeLabel ? ` (${gradeLabel})` : ''}
              </Typography>
              {isPassed !== null && (
                <Chip
                  size='small'
                  variant='tonal'
                  color={isPassed ? 'success' : 'error'}
                  label={isPassed ? 'Lulus' : 'Belum Lulus'}
                />
              )}
            </div>
          )
        }
      }),
      columnHelper.accessor('attendanceStatus', {
        header: 'Status',
        cell: ({ row }) => {
          const st = statusMap[row.original.attendanceStatus]
          return <Chip size='small' variant='tonal' color={st.color} label={st.label} />
        }
      }),
      columnHelper.display({
        id: 'action',
        header: 'Aksi',
        enableSorting: false,
        cell: ({ row }) => {
          const p = row.original
          return (
            <div className='flex items-center justify-end gap-1'>
              <Tooltip title='Lihat detail profil'>
                <IconButton
                  size='small'
                  component={Link}
                  href={`/trainer/participants/${p.userId}?trainingId=${trainingId}`}
                >
                  <i className='tabler-eye text-textSecondary' />
                </IconButton>
              </Tooltip>

              <OptionMenu
                iconButtonProps={{ size: 'small', disabled: mutating }}
                iconClassName='text-textSecondary'
                options={[
                  {
                    text: 'Input / Edit Nilai',
                    icon: 'tabler-pencil',
                    menuItemProps: { onClick: () => setGradingParticipant(p) }
                  },
                  {
                    text: 'Tandai Mengikuti',
                    icon: 'tabler-user-check',
                    menuItemProps: {
                      onClick: () => handleChangeAttendanceStatus(p, 'ATTENDED')
                    }
                  },
                  {
                    text: 'Tandai Tuntas',
                    icon: 'tabler-circle-check',
                    menuItemProps: {
                      className: 'flex items-center gap-2 text-success',
                      onClick: () => handleChangeAttendanceStatus(p, 'COMPLETED')
                    }
                  },
                  {
                    text: 'Tandai Tidak Hadir',
                    icon: 'tabler-user-x',
                    menuItemProps: {
                      className: 'flex items-center gap-2 text-error',
                      onClick: () => handleChangeAttendanceStatus(p, 'ABSENT')
                    }
                  }
                ]}
              />
            </div>
          )
        }
      })
    ],
    [mutating, handleChangeAttendanceStatus, trainingId]
  )

  const table = useReactTable({
    data: filteredData,
    columns,
    getRowId: r => r.id,
    filterFns: { fuzzy: fuzzyFilter },
    state: { globalFilter, rowSelection },
    initialState: { pagination: { pageSize: 10 } },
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

  const handleExportCsv = useCallback(() => {
    const rows = table.getFilteredRowModel().rows.map(r => r.original)
    if (!rows.length) return

    const headers = [
      'No',
      'Kode Peserta',
      'Nama Lengkap',
      'Email',
      'No HP',
      'Usaha',
      'Instansi',
      'Kehadiran Sesi',
      'Nilai Akhir',
      'Grade',
      'Status'
    ]
    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`

    const lines = [
      headers.map(esc).join(','),
      ...rows.map((r, i) =>
        [
          i + 1,
          r.participantCode ?? '-',
          r.fullName,
          r.email ?? '-',
          r.phone ?? '-',
          r.businessName ?? '-',
          r.institution ?? '-',
          `${r.attendedSessionsCount}/${r.totalSessionsCount}`,
          r.finalScore ?? '-',
          r.gradeLabel ?? '-',
          statusMap[r.attendanceStatus].label
        ]
          .map(esc)
          .join(',')
      )
    ]

    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `peserta-${training?.code ?? trainingId}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }, [table, training?.code, trainingId])

  if (loading) {
    return (
      <div className='flex flex-col gap-6'>
        <div className='grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6'>
          {[1, 2, 3, 4].map(i => (
            <Skeleton key={i} variant='rounded' height={104} />
          ))}
        </div>
        <Skeleton variant='rounded' height={420} />
      </div>
    )
  }

  if (error) {
    return (
      <Alert
        severity='error'
        action={
          <Button color='inherit' size='small' onClick={refetch}>
            Muat Ulang
          </Button>
        }
      >
        {error}
      </Alert>
    )
  }

  return (
    <div className='flex flex-col gap-6'>
      <ParticipantCards summary={summary} quota={training?.quota} />

      <Card>
        <CardHeader
          title='Daftar Peserta Pelatihan'
          subheader={
            training
              ? `${training.code} • ${training.title}${
                training.batchLabel ? ` (${training.batchLabel})` : ''
              }`
              : undefined
          }
          className='pbe-4'
        />

        <ParticipantFilters
          statusFilter={statusFilter}
          evaluationFilter={evaluationFilter}
          onStatusFilterChange={setStatusFilter}
          onEvaluationFilterChange={setEvaluationFilter}
        />

        <div className='flex justify-between flex-col items-start md:flex-row md:items-center p-6 border-bs gap-4'>
          <div className='flex flex-wrap items-center gap-3'>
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

            {selectedIds.length > 0 && (
              <div className='flex flex-wrap items-center gap-2'>
                <CustomTextField
                  select
                  size='small'
                  value={bulkStatus}
                  onChange={e => setBulkStatus(e.target.value as ParticipantAttendanceStatus)}
                  className='is-[160px]'
                >
                  <MenuItem value='REGISTERED'>Terdaftar</MenuItem>
                  <MenuItem value='ATTENDED'>Mengikuti</MenuItem>
                  <MenuItem value='COMPLETED'>Tuntas</MenuItem>
                  <MenuItem value='ABSENT'>Tidak Hadir</MenuItem>
                </CustomTextField>

                <Button
                  size='small'
                  variant='contained'
                  color='primary'
                  disabled={mutating}
                  onClick={() => applyBulkStatus(bulkStatus)}
                >
                  Terapkan ({selectedIds.length})
                </Button>

                <Button
                  size='small'
                  variant='tonal'
                  color='success'
                  disabled={mutating}
                  onClick={() => applyBulkStatus('COMPLETED')}
                >
                  Tandai Tuntas ({selectedIds.length})
                </Button>
              </div>
            )}
          </div>

          <div className='flex flex-col sm:flex-row max-sm:is-full items-start sm:items-center gap-4'>
            <DebouncedInput
              value={globalFilter ?? ''}
              onChange={v => setGlobalFilter(String(v))}
              placeholder='Cari nama, kode, usaha, instansi...'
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
            {table.getHeaderGroups().map(hg => (
              <tr key={hg.id}>
                {hg.headers.map(h => (
                  <th key={h.id}>
                    {h.isPlaceholder ? null : (
                      <div
                        className={classnames({
                          'flex items-center': h.column.getIsSorted(),
                          'cursor-pointer select-none': h.column.getCanSort()
                        })}
                        onClick={h.column.getToggleSortingHandler()}
                      >
                        {flexRender(h.column.columnDef.header, h.getContext())}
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
                <td colSpan={table.getVisibleFlatColumns().length} className='text-center'>
                  Belum ada data peserta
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

      <GradeParticipantDialog
        open={Boolean(gradingParticipant)}
        participant={gradingParticipant}
        passingScore={training?.passingScore ?? 75}
        submitting={mutating}
        onClose={() => setGradingParticipant(null)}
        onSave={handleSaveGrade}
      />
    </div>
  )
}

export default TrainingParticipantsView
