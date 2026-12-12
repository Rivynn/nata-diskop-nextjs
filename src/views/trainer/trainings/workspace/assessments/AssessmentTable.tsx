'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Box from '@mui/material/Box'
import Card from '@mui/material/Card'
import CardHeader from '@mui/material/CardHeader'
import Chip from '@mui/material/Chip'
import IconButton from '@mui/material/IconButton'
import LinearProgress from '@mui/material/LinearProgress'
import MenuItem from '@mui/material/MenuItem'
import TablePagination from '@mui/material/TablePagination'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'
import type { TextFieldProps } from '@mui/material/TextField'

import classnames from 'classnames'
import { rankItem } from '@tanstack/match-sorter-utils'
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type FilterFn,
  type RankingInfo
} from '@tanstack/react-table'

import { notify } from '@/libs/toast'

import CustomAvatar from '@core/components/mui/Avatar'
import CustomTextField from '@core/components/mui/TextField'
import TablePaginationComponent from '@components/TablePaginationComponent'
import type { ThemeColor } from '@core/types'
import type { TrainerAssessmentItem } from '@/services/trainer/training-assessments.service'
import { getInitials } from '@/utils/getInitials'
import tableStyles from '@core/styles/table.module.css'

import AssessmentTableFilters from './AssessmentTableFilters'
import GradeScoreDialog from './GradeScoreDialog'

declare module '@tanstack/table-core' {
  interface FilterFns {
    fuzzy: FilterFn<unknown>
  }
  interface FilterMeta {
    itemRank: RankingInfo
  }
}

type StatusFilter = 'all' | 'passed' | 'failed' | 'pending'

type Props = {
  assessments: TrainerAssessmentItem[]
  trainingTitle?: string
  passingScore: number
  loading: boolean
  submitting: boolean
  onSaveScore: (
    participantId: string,
    payload: {
      taskScore: number
      examScore: number
      practiceScore: number
      feedback?: string | null
      useAutoTaskScore?: boolean
      finalScoreSource?: 'AUTO' | 'MANUAL'
      manualFinalScore?: number | null
      manualOverrideReason?: string | null
    }
  ) => Promise<{ ok: boolean; message: string }>
}

const statusConfig: Record<
  'passed' | 'failed' | 'pending',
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

const fuzzyFilter: FilterFn<TrainerAssessmentItem> = (row, _id, value, addMeta) => {
  const q = String(value ?? '').trim().toLowerCase()
  if (!q) return true

  const a = row.original
  const text = [
    a.fullName,
    a.participantCode ?? '',
    a.institution ?? '',
    a.businessName ?? ''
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

const AssessmentTable = ({
                           assessments,
                           trainingTitle,
                           passingScore,
                           loading,
                           submitting,
                           onSaveScore
                         }: Props) => {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [globalFilter, setGlobalFilter] = useState('')
  const [selectedItem, setSelectedItem] = useState<TrainerAssessmentItem | null>(null)

  const filteredData = useMemo(() => {
    if (statusFilter === 'all') return assessments
    return assessments.filter(item => item.evaluationStatus === statusFilter)
  }, [assessments, statusFilter])

  const handleGlobalSearch = useCallback((v: string | number) => {
    setGlobalFilter(String(v))
  }, [])

  const handleReset = useCallback(() => {
    setStatusFilter('all')
    setGlobalFilter('')
  }, [])

  const handleSubmitGrade = useCallback(
    async (
      participantId: string,
      payload: {
        taskScore: number
        examScore: number
        practiceScore: number
        feedback: string
        useAutoTaskScore: boolean
        finalScoreSource: 'AUTO' | 'MANUAL'
        manualFinalScore: number | null
        manualOverrideReason: string | null
      }
    ) => {
      const res = await onSaveScore(participantId, payload)
      if (!res.ok) {
        notify.error(res.message)
        return
      }
      setSelectedItem(null)
      notify.success(res.message)
    },
    [onSaveScore]
  )

  const columnHelper = createColumnHelper<TrainerAssessmentItem>()

  const columns = useMemo<ColumnDef<TrainerAssessmentItem, any>[]>(
    () => [
      columnHelper.accessor('fullName', {
        header: 'Peserta',
        cell: ({ row }) => {
          const a = row.original
          return (
            <div className='flex items-center gap-3 min-is-[210px]'>
              <CustomAvatar src={a.avatarUrl ?? undefined} size={34}>
                {getInitials(a.fullName)}
              </CustomAvatar>
              <div className='flex flex-col'>
                <Typography color='text.primary' className='font-medium'>
                  {a.fullName}
                </Typography>
                <Typography variant='caption' color='text.secondary'>
                  {[a.participantCode, a.businessName || a.institution]
                    .filter(Boolean)
                    .join(' • ') || '-'}
                </Typography>
              </div>
            </div>
          )
        }
      }),
      columnHelper.accessor('attendancePercentage', {
        header: 'Kehadiran',
        cell: ({ row }) => {
          const pct = row.original.attendancePercentage
          return (
            <div className='flex flex-col gap-1 min-is-[100px]'>
              <Typography variant='body2' fontWeight={600}>
                {pct}% ({row.original.attendedSessions}/{row.original.totalSessions})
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
                    width: `${pct}%`,
                    bgcolor: pct >= 75 ? 'success.main' : 'warning.main',
                    height: '100%'
                  }}
                />
              </Box>
            </div>
          )
        }
      }),
      columnHelper.accessor('taskScore', {
        header: 'Tugas',
        cell: ({ row }) => {
          const { taskScore, autoTaskScore, manualTaskScore } = row.original
          return (
            <div className='flex flex-col gap-0.5'>
              <div className='flex items-center gap-1'>
                <Typography variant='body2' fontWeight={600}>
                  {taskScore ?? '-'}
                </Typography>
                {taskScore !== null && (
                  <Chip
                    size='small'
                    variant='tonal'
                    color={manualTaskScore !== null ? 'warning' : 'primary'}
                    label={manualTaskScore !== null ? 'Manual' : 'Tugas'}
                    sx={{ height: 18, fontSize: '0.62rem' }}
                  />
                )}
              </div>
              {manualTaskScore !== null && autoTaskScore !== null && (
                <Typography variant='caption' color='text.secondary'>
                  Dari Tugas: {autoTaskScore}
                </Typography>
              )}
            </div>
          )
        }
      }),
      columnHelper.accessor('examScore', {
        header: 'Ujian',
        cell: ({ row }) => (
          <Typography variant='body2'>{row.original.examScore ?? '-'}</Typography>
        )
      }),
      columnHelper.accessor('practiceScore', {
        header: 'Praktik',
        cell: ({ row }) => (
          <Typography variant='body2'>{row.original.practiceScore ?? '-'}</Typography>
        )
      }),
      columnHelper.accessor('finalScore', {
        header: 'Nilai Akhir',
        cell: ({ row }) => {
          const {
            finalScore,
            gradeLabel,
            isPassed,
            finalScoreSource,
            computedFinalScore,
            manualOverrideReason
          } = row.original
          return (
            <div className='flex flex-col gap-0.5 whitespace-nowrap'>
              <div className='flex items-center gap-2'>
                <Typography
                  variant='h6'
                  color={
                    finalScore === null
                      ? 'text.secondary'
                      : isPassed
                        ? 'success.main'
                        : 'error.main'
                  }
                >
                  {finalScore ?? '-'}
                </Typography>
                <Chip
                  size='small'
                  variant='tonal'
                  color={gradeColor(gradeLabel)}
                  label={gradeLabel ?? '-'}
                />
                {finalScore !== null && (
                  <Tooltip title={manualOverrideReason || (finalScoreSource === 'MANUAL' ? 'Diubah manual oleh pelatih' : 'Kalkulasi otomatis sistem')}>
                    <Chip
                      size='small'
                      variant='tonal'
                      color={finalScoreSource === 'MANUAL' ? 'warning' : 'success'}
                      label={finalScoreSource === 'MANUAL' ? 'Manual Pelatih' : 'Auto'}
                      sx={{ height: 18, fontSize: '0.62rem' }}
                    />
                  </Tooltip>
                )}
              </div>
              {finalScoreSource === 'MANUAL' && computedFinalScore !== null && (
                <Typography variant='caption' color='text.secondary'>
                  Auto Sistem: {computedFinalScore}
                </Typography>
              )}
            </div>
          )
        }
      }),
      columnHelper.accessor('evaluationStatus', {
        header: 'Status',
        cell: ({ row }) => {
          const st = statusConfig[row.original.evaluationStatus]
          return <Chip size='small' variant='tonal' color={st.color} label={st.label} />
        }
      }),
      columnHelper.display({
        id: 'action',
        header: 'Aksi',
        enableSorting: false,
        cell: ({ row }) => (
          <Tooltip title='Beri / Edit Nilai'>
            <span>
              <IconButton
                size='small'
                color='primary'
                disabled={submitting}
                onClick={() => setSelectedItem(row.original)}
              >
                <i className='tabler-edit' />
              </IconButton>
            </span>
          </Tooltip>
        )
      })
    ],
    [submitting]
  )

  const table = useReactTable({
    data: filteredData,
    columns,
    getRowId: r => r.participantId,
    filterFns: { fuzzy: fuzzyFilter },
    state: { globalFilter },
    initialState: { pagination: { pageSize: 10 } },
    globalFilterFn: fuzzyFilter,
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel()
  })

  return (
    <>
      <Card>
        {(loading || submitting) && <LinearProgress />}
        <CardHeader
          title='Penilaian Peserta Pelatihan'
          subheader={
            trainingTitle
              ? `${trainingTitle} • Batas lulus (KKM): ${passingScore}`
              : `Batas lulus (KKM): ${passingScore}`
          }
          className='pbe-4'
        />

        <AssessmentTableFilters
          statusFilter={statusFilter}
          onStatusChange={setStatusFilter}
          onReset={handleReset}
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
            onChange={handleGlobalSearch}
            placeholder='Cari nama atau kode peserta...'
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
                  {loading ? 'Memuat data penilaian...' : 'Belum ada data peserta'}
                </td>
              </tr>
              </tbody>
            ) : (
              <tbody>
              {table.getRowModel().rows.map(row => (
                <tr key={row.id}>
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
          onPageChange={(_, p) => table.setPageIndex(p)}
        />
      </Card>

      <GradeScoreDialog
        open={Boolean(selectedItem)}
        item={selectedItem}
        passingScore={passingScore}
        submitting={submitting}
        onClose={() => setSelectedItem(null)}
        onSubmit={handleSubmitGrade}
      />
    </>
  )
}

export default AssessmentTable
