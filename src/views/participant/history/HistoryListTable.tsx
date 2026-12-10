'use client'

import { useCallback, useMemo, useState } from 'react'

import Link from 'next/link'

import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardHeader from '@mui/material/CardHeader'
import Chip from '@mui/material/Chip'
import CircularProgress from '@mui/material/CircularProgress'
import Divider from '@mui/material/Divider'
import Drawer from '@mui/material/Drawer'
import IconButton from '@mui/material/IconButton'
import InputAdornment from '@mui/material/InputAdornment'
import LinearProgress from '@mui/material/LinearProgress'
import MenuItem from '@mui/material/MenuItem'
import TablePagination from '@mui/material/TablePagination'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'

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
import classnames from 'classnames'

import CustomAvatar from '@core/components/mui/Avatar'
import CustomTextField from '@core/components/mui/TextField'
import TablePaginationComponent from '@components/TablePaginationComponent'
import tableStyles from '@core/styles/table.module.css'

import type { ParticipantHistoryItem } from '@/services/participant/participantHistory.service'
import HistoryTableFilters, { getHistoryResultMeta } from './HistoryTableFilters'

type Props = {
  items: ParticipantHistoryItem[]
  loading?: boolean
  onRefresh?: () => void
}

const formatDateShort = (value?: string | null) => {
  if (!value) return '-'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return '-'
  return d.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  })
}

const fuzzyFilter: FilterFn<ParticipantHistoryItem> = (row, _columnId, value, addMeta) => {
  const q = String(value ?? '').trim().toLowerCase()
  if (!q) return true

  const item = row.original
  const hay = [
    item.trainingCode,
    item.trainingTitle,
    item.batchLabel,
    item.categoryName,
    item.leadTrainerName,
    item.certificateNumber
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase()

  const rank = rankItem(hay, q)
  addMeta({ itemRank: rank })
  return rank.passed
}

const HistoryListTable = ({ items, loading = false, onRefresh }: Props) => {
  const [filteredItems, setFilteredItems] = useState<ParticipantHistoryItem[]>(items)
  const [globalFilter, setGlobalFilter] = useState('')
  const [selectedRow, setSelectedRow] = useState<ParticipantHistoryItem | null>(null)

  const handleFilterChange = useCallback((next: ParticipantHistoryItem[]) => {
    setFilteredItems(next)
  }, [])

  const columnHelper = createColumnHelper<ParticipantHistoryItem>()

  const columns = useMemo<ColumnDef<ParticipantHistoryItem, any>[]>(
    () => [
      columnHelper.accessor('trainingTitle', {
        header: 'Pelatihan',
        cell: ({ row }) => {
          const item = row.original
          return (
            <div className='flex items-center gap-3 min-is-[240px] py-1'>
              <span className='ph-cover-placeholder'>
                <i className='tabler-school text-[20px]' />
              </span>
              <div className='min-w-0'>
                <div className='flex items-center gap-1.5 flex-wrap'>
                  <Typography variant='caption' color='text.secondary' className='font-medium'>
                    {item.trainingCode}
                  </Typography>
                  {item.batchLabel && (
                    <Chip size='small' variant='outlined' label={item.batchLabel} />
                  )}
                </div>
                <Typography variant='body2' color='text.primary' className='font-semibold truncate'>
                  {item.trainingTitle}
                </Typography>
                <Typography variant='caption' color='text.secondary' className='block truncate'>
                  {item.leadTrainerName ? `Instruktur: ${item.leadTrainerName}` : item.categoryName || 'Umum'}
                </Typography>
              </div>
            </div>
          )
        }
      }),
      columnHelper.accessor('startDate', {
        header: 'Jadwal & Metode',
        cell: ({ row }) => {
          const item = row.original
          return (
            <div className='flex flex-col gap-0.5 whitespace-nowrap'>
              <Typography variant='body2' color='text.primary' sx={{ fontVariantNumeric: 'tabular-nums' }}>
                {formatDateShort(item.startDate)} – {formatDateShort(item.endDate)}
              </Typography>
              <Typography variant='caption' color='text.secondary'>
                {item.method} • {item.level}
              </Typography>
            </div>
          )
        }
      }),
      columnHelper.accessor('attendanceRate', {
        header: 'Kehadiran',
        cell: ({ row }) => {
          const item = row.original
          return (
            <div className='flex flex-col gap-1 min-is-[120px]'>
              <div className='flex items-center justify-between gap-2'>
                <Typography variant='caption' fontWeight={600}>
                  {item.attendedSessions}/{item.totalSessions || 1} sesi
                </Typography>
                <Typography variant='caption' color='text.secondary' sx={{ fontVariantNumeric: 'tabular-nums' }}>
                  {item.attendanceRate}%
                </Typography>
              </div>
              <LinearProgress
                variant='determinate'
                value={item.attendanceRate}
                color={item.attendanceRate >= 80 ? 'success' : 'primary'}
                className='bs-1.5 rounded'
              />
            </div>
          )
        }
      }),
      columnHelper.accessor('finalScore', {
        header: 'Nilai',
        cell: ({ row }) => {
          const item = row.original
          if (item.finalScore === null) {
            return (
              <Typography variant='caption' color='text.secondary'>
                -
              </Typography>
            )
          }
          return (
            <div className='ph-score-pill'>
              <Typography variant='body2' fontWeight={700} color='primary.main'>
                {item.finalScore}
              </Typography>
              {item.gradeLabel && (
                <Typography variant='caption' color='text.secondary' className='text-[10px] font-semibold'>
                  {item.gradeLabel}
                </Typography>
              )}
            </div>
          )
        }
      }),
      columnHelper.display({
        id: 'result',
        header: 'Hasil',
        cell: ({ row }) => {
          const badge = getHistoryResultMeta(row.original)
          return (
            <Chip
              size='small'
              variant='tonal'
              color={badge.color}
              icon={<i className={`${badge.icon} text-[14px]`} />}
              label={badge.label}
              sx={{ fontWeight: 600 }}
            />
          )
        }
      }),
      columnHelper.accessor('certificateStatus', {
        header: 'Sertifikat',
        cell: ({ row }) => {
          const item = row.original
          if (item.certificateStatus === 'ISSUED') {
            return (
              <div className='flex flex-col gap-0.5'>
                <Chip
                  size='small'
                  variant='tonal'
                  color='success'
                  icon={<i className='tabler-certificate text-[14px]' />}
                  label='Terbit'
                  className='self-start'
                />
                {item.certificateNumber && (
                  <Typography variant='caption' color='text.secondary' className='text-[11px]'>
                    {item.certificateNumber}
                  </Typography>
                )}
              </div>
            )
          }
          return (
            <Typography variant='caption' color='text.secondary'>
              Belum terbit
            </Typography>
          )
        }
      }),
      columnHelper.display({
        id: 'actions',
        header: 'Aksi',
        cell: ({ row }) => {
          const item = row.original
          return (
            <div className='flex items-center justify-end gap-1'>
              <Tooltip title='Rincian Evaluasi & Sertifikat'>
                <span>
                  <IconButton size='small' color='secondary' onClick={() => setSelectedRow(item)}>
                    <i className='tabler-eye text-[18px]' />
                  </IconButton>
                </span>
              </Tooltip>

              {item.certificateStatus === 'ISSUED' && item.certificateFileUrl && (
                <Tooltip title='Unduh Sertifikat'>
                  <span>
                    <IconButton
                      component='a'
                      href={item.certificateFileUrl}
                      target='_blank'
                      rel='noopener noreferrer'
                      size='small'
                      color='success'
                    >
                      <i className='tabler-download text-[18px]' />
                    </IconButton>
                  </span>
                </Tooltip>
              )}
            </div>
          )
        }
      })
    ],
    [columnHelper]
  )

  const table = useReactTable({
    data: filteredItems,
    columns,
    autoResetPageIndex: false,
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

  const visibleRows = table.getFilteredRowModel().rows

  return (
    <>
      <Card className='ph-table-shell'>
        <CardHeader
          title={
            <div className='flex items-center gap-2.5 flex-wrap'>
              <Typography variant='h5' className='font-semibold'>
                Riwayat Pelatihan & Sertifikat
              </Typography>
              <Chip
                size='small'
                variant='tonal'
                color='primary'
                label={`${visibleRows.length} Data`}
                sx={{ fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}
              />
            </div>
          }
          subheader='Rekap kehadiran sesi, hasil penilaian, dan penerbitan sertifikat peserta.'
          action={
            onRefresh && (
              <Tooltip title='Muat Ulang'>
                <span>
                  <IconButton size='small' color='primary' onClick={onRefresh} disabled={loading}>
                    <i className='tabler-refresh' />
                  </IconButton>
                </span>
              </Tooltip>
            )
          }
          className='pbe-2'
        />

        <HistoryTableFilters
          items={items}
          onFilterChange={handleFilterChange}
          onResetPage={() => table.setPageIndex(0)}
        />

        <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-6 py-4 border-bs'>
          <CustomTextField
            select
            size='small'
            value={table.getState().pagination.pageSize}
            onChange={e => table.setPageSize(Number(e.target.value))}
            className='is-[86px]'
          >
            <MenuItem value={5}>5</MenuItem>
            <MenuItem value={10}>10</MenuItem>
            <MenuItem value={25}>25</MenuItem>
          </CustomTextField>

          <CustomTextField
            size='small'
            value={globalFilter ?? ''}
            onChange={e => {
              setGlobalFilter(e.target.value)
              table.setPageIndex(0)
            }}
            placeholder='Cari judul, kode, instruktur, sertifikat...'
            className='sm:is-[300px]'
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position='start'>
                    <i className='tabler-search text-lg text-textSecondary' />
                  </InputAdornment>
                )
              }
            }}
          />
        </div>

        {loading ? (
          <Box className='flex justify-center py-12'>
            <CircularProgress size={28} />
          </Box>
        ) : visibleRows.length === 0 ? (
          <Box className='flex flex-col items-center text-center py-12 px-5 gap-2.5'>
            <CustomAvatar skin='light' variant='rounded' size={48} color='primary'>
              <i className='tabler-history-off text-[24px]' />
            </CustomAvatar>
            <Typography variant='subtitle1' className='font-semibold'>
              Belum Ada Riwayat Pelatihan
            </Typography>
            <Typography variant='body2' color='text.secondary' className='max-is-md'>
              Riwayat pelatihan yang sudah selesai, dinilai, atau memiliki sertifikat akan muncul di sini.
            </Typography>
            <Button
              component={Link}
              href='/participant/trainings'
              size='small'
              variant='contained'
              startIcon={<i className='tabler-school' />}
            >
              Lihat Pelatihan Saya
            </Button>
          </Box>
        ) : (
          <>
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
                              'flex items-center gap-1': header.column.getIsSorted(),
                              'cursor-pointer select-none': header.column.getCanSort()
                            })}
                            onClick={header.column.getToggleSortingHandler()}
                          >
                            {flexRender(header.column.columnDef.header, header.getContext())}
                            {{
                              asc: <i className='tabler-chevron-up text-base' />,
                              desc: <i className='tabler-chevron-down text-base' />
                            }[header.column.getIsSorted() as 'asc' | 'desc'] ?? null}
                          </div>
                        )}
                      </th>
                    ))}
                  </tr>
                ))}
                </thead>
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
              </table>
            </div>

            <TablePagination
              component={() => (
                <TablePaginationComponent table={table as unknown as Table<unknown>} />
              )}
              count={visibleRows.length}
              rowsPerPage={table.getState().pagination.pageSize}
              page={table.getState().pagination.pageIndex}
              onPageChange={(_, p) => table.setPageIndex(p)}
            />
          </>
        )}
      </Card>

      {/* Drawer Rincian Riwayat */}
      <Drawer
        anchor='right'
        open={Boolean(selectedRow)}
        onClose={() => setSelectedRow(null)}
        PaperProps={{ sx: { width: { xs: '100%', sm: 420 } } }}
      >
        {selectedRow && (
          <Box className='flex flex-col h-full p-5 gap-4 overflow-y-auto'>
            <div className='flex items-start justify-between gap-2'>
              <div>
                <Typography variant='caption' color='text.secondary'>
                  {selectedRow.trainingCode}
                  {selectedRow.batchLabel ? ` • ${selectedRow.batchLabel}` : ''}
                </Typography>
                <Typography variant='h6' className='font-semibold'>
                  {selectedRow.trainingTitle}
                </Typography>
              </div>
              <IconButton size='small' onClick={() => setSelectedRow(null)}>
                <i className='tabler-x' />
              </IconButton>
            </div>

            <div className='flex flex-wrap items-center gap-2'>
              <Chip
                size='small'
                variant='tonal'
                color={getHistoryResultMeta(selectedRow).color}
                label={getHistoryResultMeta(selectedRow).label}
              />
              <Chip size='small' variant='outlined' label={selectedRow.method} />
              <Chip size='small' variant='outlined' label={selectedRow.level} />
            </div>

            <div className='ph-detail-box flex flex-col gap-1.5'>
              <Typography variant='subtitle2' className='font-semibold'>
                Ringkasan Kehadiran
              </Typography>
              <Typography variant='body2' color='text.secondary'>
                Periode: {formatDateShort(selectedRow.startDate)} – {formatDateShort(selectedRow.endDate)}
              </Typography>
              <Typography variant='body2' color='text.secondary'>
                Instruktur Utama: {selectedRow.leadTrainerName || '-'}
              </Typography>
              <Typography variant='body2' color='text.secondary'>
                Kehadiran: {selectedRow.attendedSessions}/{selectedRow.totalSessions} sesi ({selectedRow.attendanceRate}%)
              </Typography>
            </div>

            <div className='ph-detail-box flex flex-col gap-1.5'>
              <Typography variant='subtitle2' className='font-semibold'>
                Hasil Evaluasi
              </Typography>
              {selectedRow.finalScore !== null ? (
                <>
                  <Typography variant='body2'>
                    Nilai Akhir: <strong>{selectedRow.finalScore}</strong>
                    {selectedRow.gradeLabel ? ` (${selectedRow.gradeLabel})` : ''}
                  </Typography>
                  {selectedRow.feedback && (
                    <Typography variant='caption' color='text.secondary'>
                      Catatan: {selectedRow.feedback}
                    </Typography>
                  )}
                </>
              ) : (
                <Typography variant='body2' color='text.secondary'>
                  Nilai akhir belum tercatat.
                </Typography>
              )}
            </div>

            <div className='ph-detail-box flex flex-col gap-2'>
              <Typography variant='subtitle2' className='font-semibold'>
                Sertifikat
              </Typography>
              {selectedRow.certificateStatus === 'ISSUED' ? (
                <>
                  <Typography variant='body2' className='font-medium'>
                    No. {selectedRow.certificateNumber}
                  </Typography>
                  <Typography variant='caption' color='text.secondary'>
                    Diterbitkan pada {formatDateShort(selectedRow.certificateIssuedAt)}
                  </Typography>
                  {selectedRow.certificateFileUrl && (
                    <Button
                      component='a'
                      href={selectedRow.certificateFileUrl}
                      target='_blank'
                      rel='noopener noreferrer'
                      size='small'
                      variant='contained'
                      color='success'
                      startIcon={<i className='tabler-download' />}
                      className='self-start mt-1'
                    >
                      Unduh Sertifikat
                    </Button>
                  )}
                </>
              ) : (
                <Typography variant='body2' color='text.secondary'>
                  Sertifikat belum terbit.
                </Typography>
              )}
            </div>

            <Divider />

            <Button
              component={Link}
              href={`/participant/trainings/${selectedRow.trainingId}/learning`}
              fullWidth
              variant='tonal'
              startIcon={<i className='tabler-door-enter' />}
              className='mt-auto'
            >
              Lihat Kelas Pelatihan
            </Button>
          </Box>
        )}
      </Drawer>
    </>
  )
}

export default HistoryListTable
