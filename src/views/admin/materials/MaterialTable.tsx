'use client'

// React Imports
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

// MUI Imports
import Card from '@mui/material/Card'
import CardHeader from '@mui/material/CardHeader'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import Chip from '@mui/material/Chip'
import IconButton from '@mui/material/IconButton'
import TablePagination from '@mui/material/TablePagination'
import MenuItem from '@mui/material/MenuItem'
import Box from '@mui/material/Box'
import Drawer from '@mui/material/Drawer'
import Divider from '@mui/material/Divider'
import TextField from '@mui/material/TextField'
import Accordion from '@mui/material/Accordion'
import AccordionSummary from '@mui/material/AccordionSummary'
import AccordionDetails from '@mui/material/AccordionDetails'
import Tooltip from '@mui/material/Tooltip'
import Checkbox from '@mui/material/Checkbox'
import InputAdornment from '@mui/material/InputAdornment'
import Skeleton from '@mui/material/Skeleton'
import type { TextFieldProps } from '@mui/material/TextField'

// Third-party Imports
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
import type { ColumnDef, FilterFn, Table } from '@tanstack/react-table'
import type { RankingInfo } from '@tanstack/match-sorter-utils'

// Type Imports
import type { ThemeColor } from '@core/types'
import type {
  TrainingProgram,
  MaterialTopic
} from '@/types/apps/materialTypes'

// Component Imports
import TablePaginationComponent from '@components/TablePaginationComponent'
import CustomTextField from '@core/components/mui/TextField'
import CustomAvatar from '@core/components/mui/Avatar'

// Util Imports
import tableStyles from '@core/styles/table.module.css'
import { getInitials } from '@/utils/getInitials'

declare module '@tanstack/table-core' {
  interface FilterFns {
    fuzzy: FilterFn<unknown>
  }
  interface FilterMeta {
    itemRank: RankingInfo
  }
}

type MaterialTableProps = {
  tableData?: TrainingProgram[] | null
  loading?: boolean
  onRefresh?: () => Promise<void> | void
  onSaveTopic?: (
    trainingId: string,
    sessionId: string,
    updatedTopic: MaterialTopic
  ) => Promise<void>
  onDeleteTopic?: (
    trainingId: string,
    sessionId: string,
    topicId: string
  ) => Promise<void>
}

const sessionStatusMeta: Record<
  string,
  { label: string; color: ThemeColor }
> = {
  completed: { label: 'Selesai', color: 'success' },
  ongoing: { label: 'Berlangsung', color: 'warning' },
  upcoming: { label: 'Terjadwal', color: 'info' }
}

const getSessionStatus = (status?: string | null) => {
  const key = String(status || 'upcoming')
    .trim()
    .toLowerCase()
  return (
    sessionStatusMeta[key] ?? {
      label: String(status || 'Terjadwal').toUpperCase(),
      color: 'info' as ThemeColor
    }
  )
}

const formatDate = (value?: string | null, withTime = false) => {
  if (!value) return '-'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return '-'
  return new Intl.DateTimeFormat('id-ID', {
    weekday: withTime ? undefined : 'long',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: withTime ? '2-digit' : undefined,
    minute: withTime ? '2-digit' : undefined
  }).format(d)
}

const fuzzyFilter: FilterFn<TrainingProgram> = (row, _id, value, addMeta) => {
  const search = String(value ?? '').trim().toLowerCase()
  if (!search) return true
  const a = row.original
  const text = [
    a.trainingCode,
    a.trainingName,
    a.trainingBatch,
    a.trainerName
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase()
  const itemRank = rankItem(text, search)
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
    const t = setTimeout(() => onChange(value), debounce)
    return () => clearTimeout(t)
  }, [value, debounce, onChange])

  return (
    <CustomTextField
      {...props}
      value={value}
      onChange={e => setValue(e.target.value)}
      slotProps={{
        input: {
          startAdornment: (
            <InputAdornment position='start'>
              <i className='tabler-search text-lg text-textSecondary' />
            </InputAdornment>
          ),
          ...(props.slotProps?.input ?? {})
        }
      }}
    />
  )
}

const MaterialTable = ({
                         tableData,
                         loading = false,
                         onRefresh,
                         onSaveTopic,
                         onDeleteTopic
                       }: MaterialTableProps) => {
  const isMountedRef = useRef(false)

  const [data, setData] = useState<TrainingProgram[]>(tableData ?? [])
  const [globalFilter, setGlobalFilter] = useState('')
  const [rowSelection, setRowSelection] = useState({})

  // Drawer State
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [selectedTrainingId, setSelectedTrainingId] = useState<string | null>(
    null
  )
  const [expandedSession, setExpandedSession] = useState<string | false>(false)

  // Edit Topic State
  const [editingTopic, setEditingTopic] = useState<{
    sessionId: string
    topic: MaterialTopic
  } | null>(null)
  const [savingTopic, setSavingTopic] = useState(false)
  const [deletingTopicId, setDeletingTopicId] = useState<string | null>(null)

  useEffect(() => {
    isMountedRef.current = true
    return () => {
      isMountedRef.current = false
    }
  }, [])

  useEffect(() => {
    setData(tableData ?? [])
  }, [tableData])

  const selectedTraining = useMemo(() => {
    if (!selectedTrainingId) return null
    return data.find(item => item.id === selectedTrainingId) ?? null
  }, [data, selectedTrainingId])

  const handleOpenDrawer = useCallback((record: TrainingProgram) => {
    setSelectedTrainingId(record.id)
    const sorted = [...(record.sessions ?? [])].sort(
      (a, b) => a.sessionNumber - b.sessionNumber
    )
    setExpandedSession(sorted[0]?.id ?? false)
    setEditingTopic(null)
    setDrawerOpen(true)
  }, [])

  const handleEditTopic = useCallback(
    (sessionId: string, topic: MaterialTopic) => {
      setEditingTopic({ sessionId, topic: { ...topic } })
    },
    []
  )

  const handleSaveTopic = useCallback(async () => {
    if (!selectedTraining || !editingTopic) return

    if (!editingTopic.topic.topic?.trim()) {
      await Swal.fire({
        title: 'Validasi Gagal',
        text: 'Nama topik wajib diisi.',
        icon: 'warning',
        confirmButtonColor: '#16805A'
      })
      return
    }

    const confirm = await Swal.fire({
      title: 'Simpan Perubahan?',
      text: 'Rundown topik akan diperbarui ke database.',
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Ya, Simpan',
      cancelButtonText: 'Batal',
      confirmButtonColor: '#16805A',
      cancelButtonColor: '#6c757d',
      reverseButtons: true
    })
    if (!confirm.isConfirmed) return

    setSavingTopic(true)
    try {
      if (onSaveTopic) {
        await onSaveTopic(
          selectedTraining.id,
          editingTopic.sessionId,
          editingTopic.topic
        )
      } else {
        const res = await fetch(
          `/api/admin/materials/topics/${encodeURIComponent(editingTopic.topic.id)}`,
          {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({
              topic: editingTopic.topic.topic,
              instructorName: editingTopic.topic.instructorName,
              startTime: editingTopic.topic.startTime,
              endTime: editingTopic.topic.endTime,
              description: editingTopic.topic.description ?? null
            })
          }
        )
        const json = await res.json().catch(() => null)
        if (!res.ok || json?.success === false) {
          throw new Error(json?.message || 'Gagal menyimpan rundown.')
        }
        await onRefresh?.()
      }

      if (!isMountedRef.current) return

      const now = new Date().toISOString()
      setData(prev =>
        prev.map(item => {
          if (item.id !== selectedTraining.id) return item
          const nextSessions = item.sessions.map(session => {
            if (session.id !== editingTopic.sessionId) return session
            return {
              ...session,
              topics: session.topics.map(t =>
                t.id === editingTopic.topic.id ? { ...editingTopic.topic } : t
              )
            }
          })
          return { ...item, sessions: nextSessions, updatedAt: now }
        })
      )

      setEditingTopic(null)
      await Swal.fire({
        title: 'Tersimpan!',
        text: 'Rundown berhasil diperbarui.',
        icon: 'success',
        confirmButtonColor: '#16805A'
      })
    } catch (err) {
      if (!isMountedRef.current) return
      await Swal.fire({
        title: 'Gagal Menyimpan',
        text:
          err instanceof Error
            ? err.message
            : 'Terjadi kesalahan saat menyimpan rundown.',
        icon: 'error'
      })
    } finally {
      if (isMountedRef.current) setSavingTopic(false)
    }
  }, [editingTopic, onRefresh, onSaveTopic, selectedTraining])

  const handleDeleteTopic = useCallback(
    async (sessionId: string, topic: MaterialTopic) => {
      if (!selectedTraining) return

      const confirm = await Swal.fire({
        title: 'Hapus Topik Rundown?',
        html: `<div style="font-size:13px;color:#6b7280">Topik <strong>${topic.topic}</strong> akan dihapus permanen.</div>`,
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Ya, Hapus',
        cancelButtonText: 'Batal',
        confirmButtonColor: '#d32f2f',
        cancelButtonColor: '#6c757d',
        reverseButtons: true
      })
      if (!confirm.isConfirmed) return

      setDeletingTopicId(topic.id)
      try {
        if (onDeleteTopic) {
          await onDeleteTopic(selectedTraining.id, sessionId, topic.id)
        } else {
          const res = await fetch(
            `/api/admin/materials/topics/${encodeURIComponent(topic.id)}`,
            {
              method: 'DELETE',
              credentials: 'include'
            }
          )
          const json = await res.json().catch(() => null)
          if (!res.ok || json?.success === false) {
            throw new Error(json?.message || 'Gagal menghapus topik.')
          }
          await onRefresh?.()
        }

        if (!isMountedRef.current) return

        const now = new Date().toISOString()
        setData(prev =>
          prev.map(item => {
            if (item.id !== selectedTraining.id) return item
            const nextSessions = item.sessions.map(s => {
              if (s.id !== sessionId) return s
              return {
                ...s,
                topics: s.topics.filter(t => t.id !== topic.id)
              }
            })
            const nextTotalTopics = nextSessions.reduce(
              (acc, s) => acc + (s.topics?.length ?? 0),
              0
            )
            return {
              ...item,
              sessions: nextSessions,
              totalTopics: nextTotalTopics,
              updatedAt: now
            }
          })
        )

        if (editingTopic?.topic.id === topic.id) {
          setEditingTopic(null)
        }

        await Swal.fire({
          title: 'Terhapus',
          text: 'Topik rundown berhasil dihapus.',
          icon: 'success',
          confirmButtonColor: '#16805A'
        })
      } catch (err) {
        if (!isMountedRef.current) return
        await Swal.fire({
          title: 'Gagal Menghapus',
          text:
            err instanceof Error
              ? err.message
              : 'Terjadi kesalahan saat menghapus topik.',
          icon: 'error'
        })
      } finally {
        if (isMountedRef.current) setDeletingTopicId(null)
      }
    },
    [editingTopic, onDeleteTopic, onRefresh, selectedTraining]
  )

  const columnHelper = createColumnHelper<TrainingProgram>()

  const columns = useMemo<ColumnDef<TrainingProgram, any>[]>(
    () => [
      {
        id: 'select',
        header: ({ table }) => (
          <Checkbox
            checked={table.getIsAllPageRowsSelected()}
            indeterminate={table.getIsSomePageRowsSelected()}
            onChange={table.getToggleAllPageRowsSelectedHandler()}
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
      columnHelper.accessor('trainingName', {
        header: 'Nama Pelatihan',
        cell: ({ row }) => (
          <div className='flex flex-col gap-0.5 min-is-[240px]'>
            <Typography
              variant='body1'
              color='text.primary'
              className='font-semibold'
            >
              {row.original.trainingName}
            </Typography>
            <div className='flex items-center gap-2 flex-wrap'>
              <Typography variant='caption' color='text.secondary'>
                {row.original.trainingBatch || row.original.trainingCode}
              </Typography>
              <Typography variant='caption' color='text.disabled'>
                • {row.original.totalTopics ?? 0} Topik
              </Typography>
            </div>
          </div>
        )
      }),
      columnHelper.accessor('trainerName', {
        header: 'Pelatih Utama',
        cell: ({ row }) => (
          <div className='flex items-center gap-2.5 min-is-[180px]'>
            <CustomAvatar skin='light' color='primary' size={32} className='font-semibold'>
              {getInitials(row.original.trainerName || 'Pelatih')}
            </CustomAvatar>
            <Typography variant='body2' color='text.primary'>
              {row.original.trainerName || '-'}
            </Typography>
          </div>
        )
      }),
      columnHelper.accessor('totalSessions', {
        header: 'Total Sesi',
        cell: ({ row }) => (
          <Chip
            size='small'
            variant='tonal'
            color='primary'
            icon={<i className='tabler-layers text-sm' />}
            label={`${row.original.totalSessions} Sesi`}
            sx={{ fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}
          />
        )
      }),
      columnHelper.accessor('updatedAt', {
        header: 'Terakhir Diperbarui',
        cell: ({ row }) => (
          <Typography
            variant='body2'
            color='text.secondary'
            className='whitespace-nowrap'
            sx={{ fontVariantNumeric: 'tabular-nums' }}
          >
            {formatDate(row.original.updatedAt, true)}
          </Typography>
        )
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
            className='whitespace-nowrap'
          >
            Kelola Jadwal
          </Button>
        ),
        enableSorting: false
      })
    ],
    [columnHelper, handleOpenDrawer]
  )

  const table = useReactTable({
    data,
    columns,
    autoResetPageIndex: false,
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

  const visibleCount = table.getFilteredRowModel().rows.length

  return (
    <>
      <Card
        sx={{
          borderRadius: 2.5,
          border: '1px solid',
          borderColor: 'divider',
          boxShadow: '0 4px 20px rgba(38, 56, 50, 0.04)'
        }}
      >
        <CardHeader
          title={
            <div className='flex items-center gap-2.5 flex-wrap'>
              <Typography variant='h5' className='font-semibold'>
                Jadwal & Silabus Pelatihan
              </Typography>
              <Chip
                size='small'
                variant='tonal'
                color='primary'
                label={`${visibleCount} Program`}
                sx={{ fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}
              />
            </div>
          }
          subheader='Kelola sesi pelatihan dan atur rundown topik per sesi.'
          className='pbe-4'
        />

        <div className='flex justify-between flex-col items-start md:flex-row md:items-center p-6 border-bs gap-4'>
          <div className='flex gap-3 items-center flex-wrap'>
            <CustomTextField
              select
              size='small'
              value={table.getState().pagination.pageSize}
              onChange={e => table.setPageSize(Number(e.target.value))}
              className='max-sm:is-full sm:is-[82px]'
            >
              <MenuItem value={10}>10</MenuItem>
              <MenuItem value={25}>25</MenuItem>
              <MenuItem value={50}>50</MenuItem>
            </CustomTextField>

            {onRefresh && (
              <Button
                size='small'
                variant='outlined'
                color='secondary'
                startIcon={<i className='tabler-refresh' />}
                onClick={() => void onRefresh()}
                disabled={loading}
              >
                Muat Ulang
              </Button>
            )}
          </div>

          <DebouncedInput
            size='small'
            value={globalFilter ?? ''}
            onChange={(v: string | number) => {
              setGlobalFilter(String(v))
              table.setPageIndex(0)
            }}
            placeholder='Cari pelatihan, batch, atau pelatih...'
            className='max-sm:is-full sm:is-[280px]'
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
                          'flex items-center gap-1': h.column.getIsSorted(),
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
                          asc: <i className='tabler-chevron-up text-base' />,
                          desc: <i className='tabler-chevron-down text-base' />
                        }[h.column.getIsSorted() as 'asc' | 'desc'] ?? null}
                      </div>
                    )}
                  </th>
                ))}
              </tr>
            ))}
            </thead>

            {loading && data.length === 0 ? (
              <tbody>
              {[0, 1, 2, 3].map(rowIdx => (
                <tr key={rowIdx}>
                  <td colSpan={table.getVisibleFlatColumns().length}>
                    <Skeleton variant='text' height={34} />
                  </td>
                </tr>
              ))}
              </tbody>
            ) : visibleCount === 0 ? (
              <tbody>
              <tr>
                <td
                  colSpan={table.getVisibleFlatColumns().length}
                  className='text-center'
                >
                  <Box
                    py={7}
                    display='flex'
                    flexDirection='column'
                    alignItems='center'
                    gap={1}
                  >
                    <Typography variant='body1' fontWeight={600}>
                      Belum ada data jadwal & silabus pelatihan
                    </Typography>
                    <Typography variant='caption' color='text.secondary'>
                      Pastikan program pelatihan dan jadwal sesi sudah tersedia di database.
                    </Typography>
                  </Box>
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
          component={() => (
            <TablePaginationComponent
              table={table as unknown as Table<unknown>}
            />
          )}
          count={visibleCount}
          rowsPerPage={table.getState().pagination.pageSize}
          page={table.getState().pagination.pageIndex}
          onPageChange={(_, p) => table.setPageIndex(p)}
        />
      </Card>

      {/* ===================== DRAWER: KELOLA JADWAL PELATIHAN ===================== */}
      <Drawer
        anchor='right'
        open={drawerOpen}
        onClose={() => {
          setDrawerOpen(false)
          setEditingTopic(null)
        }}
        PaperProps={{ sx: { width: { xs: '100%', md: 820 } } }}
      >
        <Box
          sx={{
            p: 5,
            borderBottom: 1,
            borderColor: 'divider',
            position: 'sticky',
            top: 0,
            bgcolor: 'background.paper',
            zIndex: 9
          }}
        >
          <div className='flex items-start justify-between gap-3'>
            <div>
              <Typography variant='h5' className='font-semibold'>
                {selectedTraining?.trainingName || 'Detail Jadwal'}
              </Typography>
              <Typography variant='body2' color='text.secondary' className='mt-0.5'>
                {selectedTraining?.trainingBatch || '-'} • Pelatih:{' '}
                <strong>{selectedTraining?.trainerName || '-'}</strong>
              </Typography>
            </div>
            <IconButton
              onClick={() => {
                setDrawerOpen(false)
                setEditingTopic(null)
              }}
            >
              <i className='tabler-x' />
            </IconButton>
          </div>
        </Box>

        <Box sx={{ p: 5 }}>
          {selectedTraining && (
            <>
              <div className='flex items-center justify-between gap-2 mbe-4 flex-wrap'>
                <Typography variant='h6' className='font-semibold'>
                  Daftar Sesi & Rundown ({selectedTraining.sessions.length} Sesi)
                </Typography>
                <Button
                  size='small'
                  variant='outlined'
                  color='secondary'
                  startIcon={<i className='tabler-printer' />}
                  onClick={() => window.print()}
                >
                  Cetak Jadwal
                </Button>
              </div>

              {selectedTraining.sessions.length === 0 ? (
                <Box
                  p={6}
                  textAlign='center'
                  border='1px dashed'
                  borderColor='divider'
                  borderRadius={2}
                >
                  <Typography variant='body2' color='text.secondary'>
                    Belum ada sesi jadwal untuk pelatihan ini.
                  </Typography>
                </Box>
              ) : (
                [...selectedTraining.sessions]
                  .sort((a, b) => a.sessionNumber - b.sessionNumber)
                  .map(session => {
                    const statusMeta = getSessionStatus(session.status)
                    const sortedTopics = [...(session.topics ?? [])].sort(
                      (a, b) =>
                        (a.startTime || '').localeCompare(b.startTime || '')
                    )

                    return (
                      <Accordion
                        key={session.id}
                        expanded={expandedSession === session.id}
                        onChange={() =>
                          setExpandedSession(
                            expandedSession === session.id ? false : session.id
                          )
                        }
                        className='mbe-3 rounded-lg shadow-none before:content-none'
                        sx={{
                          '&:before': { display: 'none' },
                          border: '1px solid',
                          borderColor: 'divider',
                          borderRadius: 2
                        }}
                      >
                        <AccordionSummary
                          expandIcon={<i className='tabler-chevron-down' />}
                        >
                          <div className='flex items-center gap-4 w-full pe-4'>
                            <Box
                              sx={{
                                width: 42,
                                height: 42,
                                borderRadius: '50%',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                bgcolor: 'primary.lightOpacity',
                                color: 'primary.main',
                                flexShrink: 0,
                                fontVariantNumeric: 'tabular-nums'
                              }}
                            >
                              <Typography
                                variant='body2'
                                fontWeight={700}
                                color='inherit'
                              >
                                S{session.sessionNumber}
                              </Typography>
                            </Box>

                            <div className='flex-1 min-w-0'>
                              <Typography
                                variant='body1'
                                fontWeight={600}
                                className='truncate'
                              >
                                {session.sessionTitle}
                              </Typography>
                              <Typography
                                variant='caption'
                                color='text.secondary'
                              >
                                {formatDate(session.sessionDate)}
                                {session.location ? ` • ${session.location}` : ''}
                              </Typography>
                            </div>

                            <Chip
                              size='small'
                              variant='tonal'
                              color={statusMeta.color}
                              label={statusMeta.label}
                              sx={{ fontWeight: 600 }}
                            />
                          </div>
                        </AccordionSummary>

                        <AccordionDetails
                          sx={{ p: 0, bgcolor: 'action.hover' }}
                        >
                          <Box className='p-4 flex flex-col gap-2.5'>
                            {sortedTopics.length === 0 ? (
                              <Typography
                                variant='body2'
                                color='text.secondary'
                                className='text-center italic py-2'
                              >
                                Belum ada rundown topik untuk sesi ini.
                              </Typography>
                            ) : (
                              sortedTopics.map(topic => {
                                const isEditing =
                                  editingTopic?.topic.id === topic.id
                                const isBreak = topic.status === 'break'
                                const isDeleting = deletingTopicId === topic.id

                                return (
                                  <Box
                                    key={topic.id}
                                    sx={{
                                      bgcolor: 'background.paper',
                                      p: 3,
                                      borderRadius: 2,
                                      border: '1px solid',
                                      borderColor: 'divider',
                                      display: 'flex',
                                      gap: 3
                                    }}
                                  >
                                    <Box
                                      className='flex flex-col items-center shrink-0 mt-0.5'
                                      sx={{
                                        width: 62,
                                        fontVariantNumeric: 'tabular-nums'
                                      }}
                                    >
                                      <Typography
                                        variant='body2'
                                        fontWeight={700}
                                        color={
                                          isBreak ? 'error.main' : 'primary.main'
                                        }
                                      >
                                        {topic.startTime || '--:--'}
                                      </Typography>
                                      <Box
                                        sx={{
                                          width: 2,
                                          height: 14,
                                          bgcolor: 'divider',
                                          my: 0.5
                                        }}
                                      />
                                      <Typography
                                        variant='caption'
                                        color='text.secondary'
                                      >
                                        {topic.endTime || '--:--'}
                                      </Typography>
                                    </Box>

                                    <Box className='flex-1 min-w-0'>
                                      {isEditing ? (
                                        <div className='flex flex-col gap-2.5'>
                                          <div className='flex gap-2'>
                                            <TextField
                                              size='small'
                                              type='time'
                                              label='Mulai'
                                              value={
                                                editingTopic.topic.startTime
                                              }
                                              onChange={e =>
                                                setEditingTopic({
                                                  ...editingTopic,
                                                  topic: {
                                                    ...editingTopic.topic,
                                                    startTime: e.target.value
                                                  }
                                                })
                                              }
                                              className='w-1/2'
                                              slotProps={{
                                                inputLabel: { shrink: true }
                                              }}
                                            />
                                            <TextField
                                              size='small'
                                              type='time'
                                              label='Selesai'
                                              value={editingTopic.topic.endTime}
                                              onChange={e =>
                                                setEditingTopic({
                                                  ...editingTopic,
                                                  topic: {
                                                    ...editingTopic.topic,
                                                    endTime: e.target.value
                                                  }
                                                })
                                              }
                                              className='w-1/2'
                                              slotProps={{
                                                inputLabel: { shrink: true }
                                              }}
                                            />
                                          </div>
                                          <TextField
                                            size='small'
                                            fullWidth
                                            label='Topik / Materi'
                                            value={editingTopic.topic.topic}
                                            onChange={e =>
                                              setEditingTopic({
                                                ...editingTopic,
                                                topic: {
                                                  ...editingTopic.topic,
                                                  topic: e.target.value
                                                }
                                              })
                                            }
                                          />
                                          <TextField
                                            size='small'
                                            fullWidth
                                            label='Pelatih / Pemateri'
                                            value={
                                              editingTopic.topic.instructorName
                                            }
                                            onChange={e =>
                                              setEditingTopic({
                                                ...editingTopic,
                                                topic: {
                                                  ...editingTopic.topic,
                                                  instructorName: e.target.value
                                                }
                                              })
                                            }
                                          />
                                          <TextField
                                            size='small'
                                            fullWidth
                                            multiline
                                            minRows={2}
                                            label='Catatan / Deskripsi'
                                            value={
                                              editingTopic.topic.description ??
                                              ''
                                            }
                                            onChange={e =>
                                              setEditingTopic({
                                                ...editingTopic,
                                                topic: {
                                                  ...editingTopic.topic,
                                                  description: e.target.value
                                                }
                                              })
                                            }
                                          />
                                          <div className='flex justify-end gap-2 mt-1'>
                                            <Button
                                              size='small'
                                              variant='outlined'
                                              color='secondary'
                                              disabled={savingTopic}
                                              onClick={() => setEditingTopic(null)}
                                            >
                                              Batal
                                            </Button>
                                            <Button
                                              size='small'
                                              variant='contained'
                                              disabled={savingTopic}
                                              onClick={() =>
                                                void handleSaveTopic()
                                              }
                                            >
                                              {savingTopic
                                                ? 'Menyimpan...'
                                                : 'Simpan'}
                                            </Button>
                                          </div>
                                        </div>
                                      ) : (
                                        <div className='flex justify-between items-start gap-2'>
                                          <div className='min-w-0'>
                                            <Typography
                                              variant='body2'
                                              fontWeight={600}
                                              color={
                                                isBreak
                                                  ? 'error.main'
                                                  : 'text.primary'
                                              }
                                            >
                                              {topic.topic}{' '}
                                              {isBreak && '(Istirahat)'}
                                            </Typography>
                                            <div className='flex items-center gap-1.5 mt-1'>
                                              <i className='tabler-user text-xs text-textSecondary' />
                                              <Typography
                                                variant='caption'
                                                color='text.secondary'
                                              >
                                                {topic.instructorName || '-'}
                                              </Typography>
                                            </div>
                                            {topic.description && (
                                              <Typography
                                                variant='caption'
                                                color='text.secondary'
                                                className='block mt-1 italic'
                                              >
                                                {topic.description}
                                              </Typography>
                                            )}
                                          </div>

                                          <div className='flex gap-1 shrink-0'>
                                            <Tooltip title='Edit Topik'>
                                              <IconButton
                                                size='small'
                                                disabled={isDeleting}
                                                onClick={() =>
                                                  handleEditTopic(
                                                    session.id,
                                                    topic
                                                  )
                                                }
                                              >
                                                <i className='tabler-edit text-sm' />
                                              </IconButton>
                                            </Tooltip>
                                            <Tooltip title='Hapus Topik'>
                                              <IconButton
                                                size='small'
                                                color='error'
                                                disabled={isDeleting}
                                                onClick={() =>
                                                  void handleDeleteTopic(
                                                    session.id,
                                                    topic
                                                  )
                                                }
                                              >
                                                <i className='tabler-trash text-sm' />
                                              </IconButton>
                                            </Tooltip>
                                          </div>
                                        </div>
                                      )}
                                    </Box>
                                  </Box>
                                )
                              })
                            )}
                          </Box>
                        </AccordionDetails>
                      </Accordion>
                    )
                  })
              )}

              <Divider className='my-5' />

              <div className='flex justify-end'>
                <Button
                  variant='outlined'
                  color='secondary'
                  onClick={() => {
                    setDrawerOpen(false)
                    setEditingTopic(null)
                  }}
                >
                  Tutup Drawer
                </Button>
              </div>
            </>
          )}
        </Box>
      </Drawer>
    </>
  )
}

export default MaterialTable
