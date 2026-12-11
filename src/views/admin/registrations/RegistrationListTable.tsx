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
import Tooltip from '@mui/material/Tooltip'
import TablePagination from '@mui/material/TablePagination'
import MenuItem from '@mui/material/MenuItem'
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import Divider from '@mui/material/Divider'
import Checkbox from '@mui/material/Checkbox'
import Box from '@mui/material/Box'
import InputAdornment from '@mui/material/InputAdornment'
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
  TrainingRegistrationTableType,
  RegistrationHistoryType,
  RegistrationStatus,
  RegistrationDocumentType
} from '@/types/apps/registrationTypes'

// Component Imports
import { notify } from '@/libs/toast'
import TableFilters from './TableFilters'
import OptionMenu from '@core/components/option-menu'
import TablePaginationComponent from '@components/TablePaginationComponent'
import CustomTextField from '@core/components/mui/TextField'
import CustomAvatar from '@core/components/mui/Avatar'

// Util Imports
import { getInitials } from '@/utils/getInitials'

// Style Imports
import tableStyles from '@core/styles/table.module.css'

// ---------------------------------------------------------
// TanStack Types
// ---------------------------------------------------------

declare module '@tanstack/table-core' {
  interface FilterFns {
    fuzzy: FilterFn<unknown>
  }

  interface FilterMeta {
    itemRank: RankingInfo
  }
}

// ---------------------------------------------------------
// Types
// ---------------------------------------------------------

type RegistrationAction = {
  text: string
  icon: string
  menuItemProps?: {
    className?: string
    onClick?: () => void
  }
}

type RegistrationStatusConfig = {
  color: ThemeColor
  label: string
  icon: string
}

export type RegistrationDecisionPayload = {
  action: RegistrationHistoryType['action']
  description: string
  newStatus?: RegistrationStatus
  notes?: string
  rejectionReason?: string
}

type RegistrationListTableProps = {
  tableData?: TrainingRegistrationTableType[] | null
  onApplyDecision?: (
    registrationId: string,
    decision: RegistrationDecisionPayload
  ) => Promise<void>
  onRefresh?: () => Promise<void> | void
}

type DetailRowProps = {
  label: string
  value: React.ReactNode
}

// ---------------------------------------------------------
// Constants
// ---------------------------------------------------------

const registrationStatusConfig: Record<
  RegistrationStatus,
  RegistrationStatusConfig
> = {
  pending: {
    color: 'warning',
    label: 'Menunggu',
    icon: 'tabler-clock-hour-4'
  },
  approved: {
    color: 'success',
    label: 'Disetujui',
    icon: 'tabler-circle-check'
  },
  rejected: {
    color: 'error',
    label: 'Ditolak',
    icon: 'tabler-circle-x'
  },
  waitlisted: {
    color: 'info',
    label: 'Daftar Tunggu',
    icon: 'tabler-hourglass'
  },
  cancelled: {
    color: 'secondary',
    label: 'Dibatalkan',
    icon: 'tabler-ban'
  }
}

const getRegistrationStatusMeta = (
  status?: string | null
): RegistrationStatusConfig => {
  const key = String(status || 'pending')
    .trim()
    .toLowerCase() as RegistrationStatus
  return registrationStatusConfig[key] ?? registrationStatusConfig.pending
}

const documentStatusConfig: Record<
  RegistrationDocumentType['verificationStatus'],
  { color: ThemeColor; label: string }
> = {
  pending: {
    color: 'warning',
    label: 'Belum Ditinjau'
  },
  approved: {
    color: 'success',
    label: 'Disetujui'
  },
  rejected: {
    color: 'error',
    label: 'Ditolak'
  }
}

const historyActionLabels: Record<RegistrationHistoryType['action'], string> = {
  submitted: 'Pendaftaran Dikirim',
  approved: 'Pendaftaran Disetujui',
  rejected: 'Pendaftaran Ditolak',
  cancelled: 'Pendaftaran Dibatalkan',
  waitlisted: 'Masuk Daftar Tunggu',
  document_approved: 'Dokumen Disetujui',
  document_rejected: 'Dokumen Ditolak',
  note_added: 'Catatan Ditambahkan',
  status_changed: 'Status Diubah'
}

const historyActionIcons: Record<RegistrationHistoryType['action'], string> = {
  submitted: 'tabler-send',
  approved: 'tabler-circle-check',
  rejected: 'tabler-circle-x',
  cancelled: 'tabler-ban',
  waitlisted: 'tabler-clock',
  document_approved: 'tabler-file-check',
  document_rejected: 'tabler-file-x',
  note_added: 'tabler-note',
  status_changed: 'tabler-refresh'
}

// ---------------------------------------------------------
// Helpers
// ---------------------------------------------------------

const formatDate = (value?: string | null) => {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '-'
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(date)
}

const formatShortDate = (value?: string | null) => {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '-'
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  }).format(date)
}

const escapeHtml = (value: string) =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')

const fuzzyFilter: FilterFn<TrainingRegistrationTableType> = (
  row,
  _columnId,
  value,
  addMeta
) => {
  const searchValue = String(value ?? '').trim().toLowerCase()
  if (!searchValue) return true

  const registration = row.original

  const searchableText = [
    registration.id,
    registration.registrationCode,
    registration.participant?.participantCode,
    registration.participant?.fullName,
    registration.participant?.nik,
    registration.participant?.email,
    registration.participant?.phone,
    registration.trainingId,
    registration.trainingCode,
    registration.trainingName,
    registration.trainingBatch,
    registration.registrationStatus,
    registration.reviewedByName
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
    const timeout = setTimeout(() => {
      onChange(value)
    }, debounce)

    return () => clearTimeout(timeout)
  }, [value, debounce, onChange])

  return (
    <CustomTextField
      {...props}
      value={value}
      onChange={event => setValue(event.target.value)}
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

const RegistrationStatusChip = ({
                                  status
                                }: {
  status?: string | null
}) => {
  const config = getRegistrationStatusMeta(status)

  return (
    <Chip
      variant='tonal'
      size='small'
      color={config.color}
      icon={<i className={`${config.icon} text-sm`} />}
      label={config.label}
      sx={{ fontWeight: 600 }}
    />
  )
}

const ParticipantAvatar = ({
                             registration
                           }: {
  registration: TrainingRegistrationTableType
}) => {
  const participant = registration.participant
  const name = participant?.fullName || 'Peserta'

  if (participant?.avatar) {
    return <CustomAvatar src={participant.avatar} size={36} />
  }

  return (
    <CustomAvatar skin='light' color='primary' size={36} className='font-semibold'>
      {getInitials(name)}
    </CustomAvatar>
  )
}

const DetailRow = ({ label, value }: DetailRowProps) => (
  <div className='flex flex-col sm:flex-row gap-1 sm:gap-4'>
    <Typography
      variant='body2'
      color='text.secondary'
      className='sm:is-[170px] shrink-0'
    >
      {label}
    </Typography>

    <div className='flex-1 min-is-0'>
      {typeof value === 'string' || typeof value === 'number' ? (
        <Typography variant='body2' color='text.primary'>
          {value}
        </Typography>
      ) : (
        value
      )}
    </div>
  </div>
)

// ---------------------------------------------------------
// Component
// ---------------------------------------------------------

const RegistrationListTable = ({
                                 tableData,
                                 onApplyDecision,
                                 onRefresh
                               }: RegistrationListTableProps) => {
  const isMountedRef = useRef(false)

  const [data, setData] = useState<TrainingRegistrationTableType[]>(
    tableData ?? []
  )
  const [filteredData, setFilteredData] = useState<
    TrainingRegistrationTableType[]
  >(tableData ?? [])
  const [globalFilter, setGlobalFilter] = useState('')
  const [rowSelection, setRowSelection] = useState({})
  const [selectedRegistrationId, setSelectedRegistrationId] = useState<
    string | null
  >(null)
  const [detailOpen, setDetailOpen] = useState(false)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [promptDialog, setPromptDialog] = useState<{
    mode: 'note' | 'reject' | 'cancel'
    registration: TrainingRegistrationTableType
    value: string
    error: string
  } | null>(null)
  const [submittingPrompt, setSubmittingPrompt] = useState(false)

  useEffect(() => {
    isMountedRef.current = true
    return () => {
      isMountedRef.current = false
    }
  }, [])

  useEffect(() => {
    const nextData = tableData ?? []
    setData(nextData)
    setFilteredData(nextData)
  }, [tableData])

  const selectedRegistration = useMemo(() => {
    if (!selectedRegistrationId) return null
    return data.find(item => item.id === selectedRegistrationId) ?? null
  }, [data, selectedRegistrationId])

  const showSuccessAlert = useCallback(async (title: string, message: string) => {
    notify.success(message ? `${title}: ${message}` : title)
  }, [])

  const showErrorAlert = useCallback(async (message: string) => {
    notify.error(message || 'Terjadi kesalahan.')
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

  const commitDecision = useCallback(
    async (
      registration: TrainingRegistrationTableType,
      decision: RegistrationDecisionPayload
    ) => {
      if (isMountedRef.current) setBusyId(registration.id)
      try {
        if (onApplyDecision) {
          await onApplyDecision(registration.id, decision)
        } else {
          const res = await fetch(
            `/api/admin/registrations/${encodeURIComponent(registration.id)}/decision`,
            {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              credentials: 'include',
              body: JSON.stringify(decision)
            }
          )
          const json = await res.json().catch(() => null)
          if (!res.ok || json?.success === false) {
            throw new Error(
              json?.message || 'Gagal memperbarui keputusan pendaftaran.'
            )
          }
          await onRefresh?.()
        }
      } finally {
        if (isMountedRef.current) setBusyId(null)
      }
    },
    [onApplyDecision, onRefresh]
  )

  const handleApproveRegistration = useCallback(
    async (registration: TrainingRegistrationTableType) => {
      if (
        registration.registrationStatus !== 'pending' &&
        registration.registrationStatus !== 'waitlisted'
      ) {
        return
      }

      const name = registration.participant?.fullName || 'Peserta'

      const confirmed = await confirmAction({
        title: 'Setujui pendaftaran?',
        html: `Pendaftaran <strong>${escapeHtml(name)}</strong> untuk pelatihan <strong>${escapeHtml(registration.trainingName || '-')}</strong> akan disetujui.`,
        confirmButtonText: 'Ya, setujui'
      })

      if (!confirmed) return

      try {
        await commitDecision(registration, {
          action: 'approved',
          description: 'Pendaftaran disetujui oleh administrator',
          newStatus: 'approved'
        })
        await showSuccessAlert(
          'Pendaftaran disetujui',
          `Pendaftaran ${name} berhasil disetujui.`
        )
      } catch (err) {
        await showErrorAlert(
          err instanceof Error ? err.message : 'Gagal menyetujui pendaftaran.'
        )
      }
    },
    [confirmAction, commitDecision, showSuccessAlert, showErrorAlert]
  )

  const handleRejectRegistration = useCallback(
    async (registration: TrainingRegistrationTableType) => {
      if (
        registration.registrationStatus !== 'pending' &&
        registration.registrationStatus !== 'waitlisted'
      ) {
        return
      }

      setPromptDialog({
        mode: 'reject',
        registration,
        value: registration.rejectionReason || '',
        error: ''
      })
    },
    []
  )

  const handleWaitlistRegistration = useCallback(
    async (registration: TrainingRegistrationTableType) => {
      if (registration.registrationStatus !== 'pending') return

      const confirmed = await confirmAction({
        title: 'Masukkan ke daftar tunggu?',
        html: `Pendaftaran <strong>${escapeHtml(registration.participant?.fullName || 'Peserta')}</strong> akan dipindahkan ke daftar tunggu.`,
        confirmButtonText: 'Ya, pindahkan'
      })

      if (!confirmed) return

      try {
        await commitDecision(registration, {
          action: 'waitlisted',
          description: 'Pendaftaran dipindahkan ke daftar tunggu',
          newStatus: 'waitlisted'
        })
        await showSuccessAlert(
          'Berhasil dipindahkan',
          'Pendaftaran sekarang berstatus daftar tunggu.'
        )
      } catch (err) {
        await showErrorAlert(
          err instanceof Error
            ? err.message
            : 'Gagal memindahkan ke daftar tunggu.'
        )
      }
    },
    [confirmAction, commitDecision, showSuccessAlert, showErrorAlert]
  )

  const handleCancelRegistration = useCallback(
    async (registration: TrainingRegistrationTableType) => {
      if (
        registration.registrationStatus === 'cancelled' ||
        registration.registrationStatus === 'rejected'
      ) {
        return
      }

      setPromptDialog({
        mode: 'cancel',
        registration,
        value: '',
        error: ''
      })
    },
    []
  )

  const handleAddNote = useCallback(
    async (registration: TrainingRegistrationTableType) => {
      setPromptDialog({
        mode: 'note',
        registration,
        value: registration.adminNotes || '',
        error: ''
      })
    },
    []
  )

  const handleSubmitPromptDialog = useCallback(async () => {
    if (!promptDialog) return

    const trimmed = promptDialog.value.trim()
    if (!trimmed) {
      setPromptDialog(prev =>
        prev
          ? {
              ...prev,
              error:
                prev.mode === 'reject'
                  ? 'Alasan penolakan wajib diisi.'
                  : prev.mode === 'cancel'
                    ? 'Alasan pembatalan wajib diisi.'
                    : 'Catatan tidak boleh kosong.'
            }
          : null
      )
      return
    }

    const { mode, registration } = promptDialog
    setSubmittingPrompt(true)

    try {
      if (mode === 'reject') {
        await commitDecision(registration, {
          action: 'rejected',
          description: 'Pendaftaran ditolak oleh administrator',
          newStatus: 'rejected',
          rejectionReason: trimmed,
          notes: trimmed
        })
        setPromptDialog(null)
        await showSuccessAlert(
          'Pendaftaran ditolak',
          'Pendaftaran berhasil ditolak dan alasan telah dicatat.'
        )
      } else if (mode === 'cancel') {
        await commitDecision(registration, {
          action: 'cancelled',
          description: 'Pendaftaran dibatalkan oleh administrator',
          newStatus: 'cancelled',
          notes: trimmed
        })
        setPromptDialog(null)
        await showSuccessAlert(
          'Pendaftaran dibatalkan',
          'Pembatalan berhasil dicatat dalam riwayat.'
        )
      } else {
        await commitDecision(registration, {
          action: 'note_added',
          description: 'Administrator menambahkan atau memperbarui catatan',
          notes: trimmed
        })
        setPromptDialog(null)
        await showSuccessAlert(
          'Catatan disimpan',
          'Catatan administrator berhasil disimpan.'
        )
      }
    } catch (err) {
      await showErrorAlert(
        err instanceof Error
          ? err.message
          : mode === 'reject'
            ? 'Gagal menolak pendaftaran.'
            : mode === 'cancel'
              ? 'Gagal membatalkan pendaftaran.'
              : 'Gagal menyimpan catatan.'
      )
    } finally {
      setSubmittingPrompt(false)
    }
  }, [promptDialog, commitDecision, showSuccessAlert, showErrorAlert])

  const handleOpenDetail = useCallback(
    (registration: TrainingRegistrationTableType) => {
      setSelectedRegistrationId(registration.id)
      setDetailOpen(true)
    },
    []
  )

  const handleOpenHistory = useCallback(
    (registration: TrainingRegistrationTableType) => {
      setSelectedRegistrationId(registration.id)
      setHistoryOpen(true)
    },
    []
  )

  const getRegistrationActions = useCallback(
    (registration: TrainingRegistrationTableType): RegistrationAction[] => {
      const actions: RegistrationAction[] = [
        {
          text: 'Lihat Detail',
          icon: 'tabler-eye',
          menuItemProps: {
            onClick: () => handleOpenDetail(registration)
          }
        },
        {
          text: 'Riwayat Pendaftaran',
          icon: 'tabler-history',
          menuItemProps: {
            onClick: () => handleOpenHistory(registration)
          }
        }
      ]

      if (
        registration.registrationStatus === 'pending' ||
        registration.registrationStatus === 'waitlisted'
      ) {
        actions.push(
          {
            text: 'Setujui Pendaftaran',
            icon: 'tabler-circle-check',
            menuItemProps: {
              className: 'flex items-center gap-2 text-success',
              onClick: () => void handleApproveRegistration(registration)
            }
          },
          {
            text: 'Tolak Pendaftaran',
            icon: 'tabler-circle-x',
            menuItemProps: {
              className: 'flex items-center gap-2 text-error',
              onClick: () => void handleRejectRegistration(registration)
            }
          }
        )
      }

      if (registration.registrationStatus === 'pending') {
        actions.push({
          text: 'Masukkan Daftar Tunggu',
          icon: 'tabler-clock',
          menuItemProps: {
            onClick: () => void handleWaitlistRegistration(registration)
          }
        })
      }

      if (
        registration.registrationStatus !== 'cancelled' &&
        registration.registrationStatus !== 'rejected'
      ) {
        actions.push({
          text: 'Batalkan Pendaftaran',
          icon: 'tabler-ban',
          menuItemProps: {
            className: 'flex items-center gap-2 text-error',
            onClick: () => void handleCancelRegistration(registration)
          }
        })
      }

      actions.push({
        text: 'Catatan Administrator',
        icon: 'tabler-note',
        menuItemProps: {
          onClick: () => void handleAddNote(registration)
        }
      })

      return actions
    },
    [
      handleOpenDetail,
      handleOpenHistory,
      handleApproveRegistration,
      handleRejectRegistration,
      handleWaitlistRegistration,
      handleCancelRegistration,
      handleAddNote
    ]
  )

  const columnHelper = createColumnHelper<TrainingRegistrationTableType>()

  const columns = useMemo<ColumnDef<TrainingRegistrationTableType, any>[]>(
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
            disabled={!row.getCanSelect()}
            indeterminate={row.getIsSomeSelected()}
            onChange={row.getToggleSelectedHandler()}
          />
        ),
        enableSorting: false
      },
      columnHelper.accessor('registrationCode', {
        header: 'Kode Registrasi',
        cell: ({ row }) => (
          <Typography
            variant='body2'
            color='text.primary'
            className='font-semibold whitespace-nowrap'
            sx={{ fontVariantNumeric: 'tabular-nums' }}
          >
            {row.original.registrationCode}
          </Typography>
        )
      }),
      columnHelper.accessor(row => row.participant?.fullName ?? '', {
        id: 'participant',
        header: 'Peserta',
        cell: ({ row }) => (
          <div className='flex items-center gap-3 min-is-[220px]'>
            <ParticipantAvatar registration={row.original} />
            <div className='flex flex-col min-w-0'>
              <Typography color='text.primary' className='font-medium truncate'>
                {row.original.participant?.fullName || '-'}
              </Typography>
              <Typography variant='caption' color='text.secondary' className='truncate'>
                {row.original.participant?.email || '-'}
              </Typography>
            </div>
          </div>
        )
      }),
      columnHelper.accessor(row => row.trainingName ?? '', {
        id: 'training',
        header: 'Program Pelatihan',
        cell: ({ row }) => (
          <div className='flex flex-col min-is-[220px]'>
            <Typography color='text.primary' className='font-medium'>
              {row.original.trainingName || '-'}
            </Typography>
            <Typography variant='caption' color='text.secondary'>
              {row.original.trainingBatch ||
                row.original.trainingCode ||
                row.original.trainingId}
            </Typography>
          </div>
        )
      }),
      columnHelper.accessor('registeredAt', {
        header: 'Tanggal Daftar',
        cell: ({ row }) => (
          <Typography
            variant='body2'
            color='text.secondary'
            className='whitespace-nowrap'
            sx={{ fontVariantNumeric: 'tabular-nums' }}
          >
            {formatShortDate(row.original.registeredAt)}
          </Typography>
        )
      }),
      columnHelper.accessor('registrationStatus', {
        header: 'Status',
        cell: ({ row }) => (
          <RegistrationStatusChip status={row.original.registrationStatus} />
        )
      }),
      columnHelper.accessor(row => row.reviewedByName ?? '', {
        id: 'reviewer',
        header: 'Ditinjau Oleh',
        cell: ({ row }) => (
          <div className='flex flex-col min-is-[140px]'>
            <Typography variant='body2' color='text.primary'>
              {row.original.reviewedByName || '-'}
            </Typography>
            <Typography
              variant='caption'
              color='text.secondary'
              sx={{ fontVariantNumeric: 'tabular-nums' }}
            >
              {formatShortDate(row.original.reviewedAt)}
            </Typography>
          </div>
        )
      }),
      columnHelper.display({
        id: 'action',
        header: 'Aksi',
        cell: ({ row }) => {
          const registration = row.original
          const isBusy = busyId === registration.id

          return (
            <div className='flex items-center justify-end gap-1'>
              <Tooltip title='Lihat detail'>
                <IconButton
                  size='small'
                  disabled={isBusy}
                  onClick={() => handleOpenDetail(registration)}
                >
                  <i className='tabler-eye text-textSecondary' />
                </IconButton>
              </Tooltip>

              <Tooltip title='Riwayat pendaftaran'>
                <IconButton
                  size='small'
                  disabled={isBusy}
                  onClick={() => handleOpenHistory(registration)}
                >
                  <i className='tabler-history text-textSecondary' />
                </IconButton>
              </Tooltip>

              <OptionMenu
                iconButtonProps={{ size: 'small', disabled: isBusy }}
                iconClassName='text-textSecondary'
                options={getRegistrationActions(registration)}
              />
            </div>
          )
        },
        enableSorting: false
      })
    ],
    [
      busyId,
      getRegistrationActions,
      handleOpenDetail,
      handleOpenHistory
    ]
  )

  const table = useReactTable({
    data: filteredData,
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

  const handleResetPage = useCallback(() => {
    table.setPageIndex(0)
  }, [table])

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
                Daftar Pendaftaran Pelatihan
              </Typography>
              <Chip
                size='small'
                variant='tonal'
                color='primary'
                label={`${visibleCount} Pendaftaran`}
                sx={{ fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}
              />
            </div>
          }
          subheader='Peserta yang sama dapat terdaftar pada beberapa program pelatihan berbeda.'
          className='pbe-2'
        />

        <TableFilters
          tableData={data}
          setData={setFilteredData}
          onResetPage={handleResetPage}
        />

        <div className='flex justify-between flex-col items-start md:flex-row md:items-center p-6 border-bs gap-4'>
          <CustomTextField
            select
            size='small'
            value={table.getState().pagination.pageSize}
            onChange={event => table.setPageSize(Number(event.target.value))}
            className='max-sm:is-full sm:is-[82px]'
          >
            <MenuItem value={10}>10</MenuItem>
            <MenuItem value={25}>25</MenuItem>
            <MenuItem value={50}>50</MenuItem>
          </CustomTextField>

          <DebouncedInput
            size='small'
            value={globalFilter ?? ''}
            onChange={value => {
              setGlobalFilter(String(value))
              table.setPageIndex(0)
            }}
            placeholder='Cari peserta, kode, atau pelatihan...'
            className='max-sm:is-full sm:is-[280px]'
          />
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
                          'flex items-center gap-1': header.column.getIsSorted(),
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

            {visibleCount === 0 ? (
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
                      Belum ada data pendaftaran
                    </Typography>
                    <Typography variant='caption' color='text.secondary'>
                      Coba ubah filter status, pelatihan, batch, atau kata kunci.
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
            <TablePaginationComponent table={table as unknown as Table<unknown>} />
          )}
          count={visibleCount}
          rowsPerPage={table.getState().pagination.pageSize}
          page={table.getState().pagination.pageIndex}
          onPageChange={(_, page) => table.setPageIndex(page)}
        />
      </Card>

      {/* Detail Dialog */}
      <Dialog
        open={detailOpen}
        onClose={() => setDetailOpen(false)}
        fullWidth
        maxWidth='md'
        scroll='paper'
      >
        <DialogTitle className='flex items-center justify-between'>
          <div>
            <Typography variant='h5'>Detail Pendaftaran</Typography>
            <Typography variant='body2' color='text.secondary'>
              {selectedRegistration?.registrationCode || '-'}
            </Typography>
          </div>
          <IconButton onClick={() => setDetailOpen(false)}>
            <i className='tabler-x' />
          </IconButton>
        </DialogTitle>

        <Divider />

        <DialogContent className='flex flex-col gap-6'>
          {selectedRegistration && (
            <>
              <div>
                <Typography variant='h6' className='mbe-4'>
                  Informasi Peserta
                </Typography>

                <div className='flex items-center gap-4'>
                  <ParticipantAvatar registration={selectedRegistration} />
                  <div className='flex flex-col'>
                    <Typography color='text.primary' className='font-medium'>
                      {selectedRegistration.participant?.fullName || '-'}
                    </Typography>
                    <Typography variant='body2'>
                      {selectedRegistration.participant?.email || '-'}
                    </Typography>
                    <Typography variant='body2'>
                      {selectedRegistration.participant?.phone || '-'}
                    </Typography>
                  </div>
                </div>

                <div className='flex flex-col gap-3 mbs-4'>
                  <DetailRow
                    label='Kode Peserta'
                    value={
                      selectedRegistration.participant?.participantCode || '-'
                    }
                  />
                  <DetailRow
                    label='NIK'
                    value={selectedRegistration.participant?.nik || '-'}
                  />
                </div>
              </div>

              <Divider />

              <div>
                <Typography variant='h6' className='mbe-4'>
                  Informasi Pelatihan
                </Typography>

                <div className='flex flex-col gap-3'>
                  <DetailRow
                    label='Nama Pelatihan'
                    value={selectedRegistration.trainingName || '-'}
                  />
                  <DetailRow
                    label='Kode Pelatihan'
                    value={
                      selectedRegistration.trainingCode ||
                      selectedRegistration.trainingId
                    }
                  />
                  <DetailRow
                    label='Batch'
                    value={selectedRegistration.trainingBatch || '-'}
                  />
                </div>
              </div>

              <Divider />

              <div>
                <Typography variant='h6' className='mbe-4'>
                  Status & Peninjauan
                </Typography>

                <div className='flex flex-col gap-3'>
                  <DetailRow
                    label='Status'
                    value={
                      <RegistrationStatusChip
                        status={selectedRegistration.registrationStatus}
                      />
                    }
                  />
                  <DetailRow
                    label='Tanggal Pendaftaran'
                    value={formatDate(selectedRegistration.registeredAt)}
                  />
                  <DetailRow
                    label='Ditinjau Oleh'
                    value={selectedRegistration.reviewedByName || '-'}
                  />
                  <DetailRow
                    label='Tanggal Peninjauan'
                    value={formatDate(selectedRegistration.reviewedAt)}
                  />
                </div>
              </div>

              {selectedRegistration.rejectionReason && (
                <>
                  <Divider />
                  <div>
                    <Typography variant='h6' color='error.main' className='mbe-2'>
                      Alasan Penolakan
                    </Typography>
                    <Typography variant='body2'>
                      {selectedRegistration.rejectionReason}
                    </Typography>
                  </div>
                </>
              )}

              <Divider />

              <div>
                <Typography variant='h6' className='mbe-4'>
                  Dokumen Pendaftaran
                </Typography>

                {selectedRegistration.documents?.length ? (
                  <div className='flex flex-col gap-3'>
                    {selectedRegistration.documents.map(doc => {
                      const cfg = documentStatusConfig[doc.verificationStatus]
                      return (
                        <div
                          key={doc.id}
                          className='flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded border p-4'
                        >
                          <div className='flex items-center gap-3'>
                            <CustomAvatar skin='light' color='primary' size={40}>
                              <i className='tabler-file-text text-xl' />
                            </CustomAvatar>
                            <div className='flex flex-col'>
                              <Typography color='text.primary' className='font-medium'>
                                {doc.documentName}
                              </Typography>
                              <Typography variant='body2'>{doc.fileName}</Typography>
                              <Typography variant='caption' color='text.secondary'>
                                Diunggah: {formatDate(doc.uploadedAt)}
                              </Typography>
                            </div>
                          </div>
                          <Chip
                            variant='tonal'
                            size='small'
                            color={cfg?.color ?? 'secondary'}
                            label={cfg?.label ?? '-'}
                          />
                        </div>
                      )
                    })}
                  </div>
                ) : (
                  <Typography variant='body2' color='text.secondary'>
                    Belum ada dokumen pendaftaran.
                  </Typography>
                )}
              </div>

              <Divider />

              <div>
                <div className='flex items-center justify-between gap-3 mbe-3'>
                  <Typography variant='h6'>Catatan Administrator</Typography>
                  <Button
                    size='small'
                    variant='tonal'
                    startIcon={<i className='tabler-edit' />}
                    onClick={() => void handleAddNote(selectedRegistration)}
                  >
                    Edit Catatan
                  </Button>
                </div>
                <div className='rounded border p-4'>
                  <Typography variant='body2'>
                    {selectedRegistration.adminNotes ||
                      'Belum ada catatan administrator.'}
                  </Typography>
                </div>
              </div>
            </>
          )}
        </DialogContent>

        <Divider />

        <DialogActions className='p-4'>
          <Button
            variant='outlined'
            color='secondary'
            onClick={() => setDetailOpen(false)}
          >
            Tutup
          </Button>
          {selectedRegistration && (
            <Button
              variant='contained'
              startIcon={<i className='tabler-history' />}
              onClick={() => {
                setDetailOpen(false)
                handleOpenHistory(selectedRegistration)
              }}
            >
              Lihat Riwayat
            </Button>
          )}
        </DialogActions>
      </Dialog>

      {/* History Dialog */}
      <Dialog
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        fullWidth
        maxWidth='sm'
        scroll='paper'
      >
        <DialogTitle className='flex items-center justify-between'>
          <div>
            <Typography variant='h5'>Riwayat Pendaftaran</Typography>
            <Typography variant='body2' color='text.secondary'>
              {selectedRegistration?.registrationCode || '-'}
            </Typography>
          </div>
          <IconButton onClick={() => setHistoryOpen(false)}>
            <i className='tabler-x' />
          </IconButton>
        </DialogTitle>

        <Divider />

        <DialogContent>
          {selectedRegistration && (
            <>
              <div className='flex items-center gap-3 mbe-6'>
                <ParticipantAvatar registration={selectedRegistration} />
                <div className='flex flex-col'>
                  <Typography color='text.primary' className='font-medium'>
                    {selectedRegistration.participant?.fullName || '-'}
                  </Typography>
                  <Typography variant='body2'>
                    {selectedRegistration.trainingName || '-'}
                  </Typography>
                </div>
              </div>

              <Divider className='mbe-6' />

              {selectedRegistration.history?.length ? (
                <div className='flex flex-col gap-6'>
                  {[...selectedRegistration.history]
                    .sort(
                      (a, b) =>
                        new Date(b.changedAt).getTime() -
                        new Date(a.changedAt).getTime()
                    )
                    .map(h => (
                      <div key={h.id} className='flex gap-4'>
                        <CustomAvatar
                          skin='light'
                          color={
                            h.action === 'approved'
                              ? 'success'
                              : h.action === 'rejected' ||
                              h.action === 'cancelled'
                                ? 'error'
                                : 'primary'
                          }
                          size={40}
                        >
                          <i
                            className={classnames(
                              historyActionIcons[h.action],
                              'text-xl'
                            )}
                          />
                        </CustomAvatar>

                        <div className='flex-1 min-is-0'>
                          <Typography color='text.primary' className='font-medium'>
                            {historyActionLabels[h.action]}
                          </Typography>
                          <Typography variant='body2' className='mbs-1'>
                            {h.description}
                          </Typography>

                          {h.previousStatus && h.newStatus && (
                            <div className='flex items-center flex-wrap gap-2 mbs-3'>
                              <RegistrationStatusChip status={h.previousStatus} />
                              <i className='tabler-arrow-right text-textSecondary' />
                              <RegistrationStatusChip status={h.newStatus} />
                            </div>
                          )}

                          {h.notes && (
                            <div className='rounded border p-3 mbs-3'>
                              <Typography variant='caption' color='text.secondary'>
                                Catatan
                              </Typography>
                              <Typography variant='body2'>{h.notes}</Typography>
                            </div>
                          )}

                          <div className='flex items-center flex-wrap gap-2 mbs-2'>
                            <i className='tabler-user text-textSecondary' />
                            <Typography variant='caption' color='text.secondary'>
                              {h.changedByName}
                            </Typography>
                            <span className='text-textDisabled'>•</span>
                            <Typography variant='caption' color='text.secondary'>
                              {formatDate(h.changedAt)}
                            </Typography>
                          </div>
                        </div>
                      </div>
                    ))}
                </div>
              ) : (
                <div className='flex flex-col items-center justify-center gap-3 p-6'>
                  <i className='tabler-history text-4xl text-textDisabled' />
                  <Typography variant='body2' color='text.secondary'>
                    Belum ada riwayat pendaftaran.
                  </Typography>
                </div>
              )}
            </>
          )}
        </DialogContent>

        <Divider />

        <DialogActions className='p-4'>
          <Button
            variant='outlined'
            color='secondary'
            onClick={() => setHistoryOpen(false)}
          >
            Tutup
          </Button>
        </DialogActions>
      </Dialog>

      {/* Dialog Input Catatan / Penolakan / Pembatalan (Bebas Bentrok Focus Trap MUI) */}
      <Dialog
        open={Boolean(promptDialog)}
        onClose={() => {
          if (!submittingPrompt) setPromptDialog(null)
        }}
        fullWidth
        maxWidth='sm'
      >
        <DialogTitle className='flex items-center justify-between'>
          <div>
            <Typography variant='h5'>
              {promptDialog?.mode === 'reject'
                ? 'Tolak Pendaftaran'
                : promptDialog?.mode === 'cancel'
                  ? 'Batalkan Pendaftaran'
                  : 'Catatan Administrator'}
            </Typography>
            <Typography variant='body2' color='text.secondary'>
              {promptDialog?.registration.participant?.fullName || '-'} ·{' '}
              {promptDialog?.registration.registrationCode || '-'}
            </Typography>
          </div>
          <IconButton
            disabled={submittingPrompt}
            onClick={() => setPromptDialog(null)}
          >
            <i className='tabler-x' />
          </IconButton>
        </DialogTitle>

        <Divider />

        <DialogContent className='pt-5'>
          <CustomTextField
            autoFocus
            fullWidth
            multiline
            minRows={4}
            disabled={submittingPrompt}
            label={
              promptDialog?.mode === 'reject'
                ? 'Alasan Penolakan'
                : promptDialog?.mode === 'cancel'
                  ? 'Alasan Pembatalan'
                  : 'Catatan Internal'
            }
            placeholder={
              promptDialog?.mode === 'reject'
                ? 'Tuliskan alasan penolakan pendaftaran peserta...'
                : promptDialog?.mode === 'cancel'
                  ? 'Tuliskan alasan pembatalan untuk riwayat pendaftaran...'
                  : 'Tuliskan catatan internal administrator...'
            }
            value={promptDialog?.value ?? ''}
            onChange={event =>
              setPromptDialog(prev =>
                prev ? { ...prev, value: event.target.value, error: '' } : null
              )
            }
            error={Boolean(promptDialog?.error)}
            helperText={promptDialog?.error || ' '}
          />
        </DialogContent>

        <Divider />

        <DialogActions className='p-4'>
          <Button
            variant='outlined'
            color='secondary'
            disabled={submittingPrompt}
            onClick={() => setPromptDialog(null)}
          >
            Batal
          </Button>
          <Button
            variant='contained'
            color={promptDialog?.mode === 'note' ? 'primary' : 'error'}
            disabled={submittingPrompt}
            onClick={() => void handleSubmitPromptDialog()}
          >
            {submittingPrompt
              ? 'Menyimpan...'
              : promptDialog?.mode === 'reject'
                ? 'Ya, Tolak'
                : promptDialog?.mode === 'cancel'
                  ? 'Ya, Batalkan'
                  : 'Simpan Catatan'}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  )
}

export default RegistrationListTable
