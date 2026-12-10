'use client'

// React Imports
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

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
import type { TextFieldProps } from '@mui/material/TextField'
import MenuItem from '@mui/material/MenuItem'
import Drawer from '@mui/material/Drawer'
import Divider from '@mui/material/Divider'
import Box from '@mui/material/Box'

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

// Component Imports
import TableFilters from './TableFilters'
import ContactInquiryTableSkeleton from './ContactInquiryTableSkeleton'
import OptionMenu from '@core/components/option-menu'
import TablePaginationComponent from '@components/TablePaginationComponent'
import CustomTextField from '@core/components/mui/TextField'
import CustomAvatar from '@core/components/mui/Avatar'

// Util Imports
import { getInitials } from '@/utils/getInitials'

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

export type InquiryStatus = 'NEW' | 'READ' | 'REPLIED' | 'ARCHIVED' | 'SPAM'

export type BanTargetType = 'EMAIL' | 'IP' | 'BOTH'

export type BanDurationOption = 'NONE' | '24H' | '7D' | '30D' | 'PERMANENT'

export type BanPayload = {
  target: BanTargetType
  email?: string
  ipAddress?: string | null
  duration: BanDurationOption
  reason?: string | null
}

export type ContactInquiryItem = {
  id: string
  publicId?: string
  fullName: string
  email: string
  message: string
  status: InquiryStatus
  adminNotes?: string | null
  ipAddress?: string | null
  userAgent?: string | null
  isBanned?: boolean
  bannedEmail?: boolean
  bannedIp?: boolean
  banExpiresAt?: string | null
  createdAt: string
  updatedAt: string
}

type ContactInquiryRow = ContactInquiryItem & {
  action?: string
}

type ActionResult = { ok: boolean; message: string }

type ContactInquiryTableProps = {
  tableData?: ContactInquiryItem[]
  loading?: boolean
  canDelete?: boolean
  activeFilterId?: string
  onClearFilterId?: () => void
  onRefresh?: () => Promise<void> | void
  onPatchInquiry?: (
    id: string,
    payload: { status?: InquiryStatus; adminNotes?: string | null }
  ) => Promise<ActionResult>
  onDeleteInquiry?: (id: string) => Promise<ActionResult>
  onMarkSpam?: (item: ContactInquiryItem) => Promise<ActionResult>
  onBanSender?: (item: ContactInquiryItem, payload: BanPayload) => Promise<ActionResult>
  onUnbanSender?: (item: ContactInquiryItem, target: BanTargetType) => Promise<ActionResult>
}

const STATUS_COLOR_MAP: Record<InquiryStatus, ThemeColor> = {
  NEW: 'info',
  READ: 'warning',
  REPLIED: 'success',
  ARCHIVED: 'secondary',
  SPAM: 'error'
}

const STATUS_LABEL_MAP: Record<InquiryStatus, string> = {
  NEW: 'Baru',
  READ: 'Dibaca',
  REPLIED: 'Ditindaklanjuti',
  ARCHIVED: 'Diarsipkan',
  SPAM: 'Spam'
}

const BAN_DURATION_LABEL_MAP: Record<BanDurationOption, string> = {
  NONE: 'Tanpa Durasi (Opsional)',
  '24H': '24 Jam',
  '7D': '7 Hari',
  '30D': '30 Hari',
  PERMANENT: 'Permanen'
}

const formatInquiryCode = (item: ContactInquiryItem) => {
  const raw = String(item.publicId || item.id || '').trim()
  return `INQ-${raw.slice(-6).toUpperCase()}`
}

const formatDateTime = (iso?: string | null) => {
  if (!iso) return '—'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'

  return date.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

const isItemBanned = (item: ContactInquiryItem) =>
  Boolean(item.isBanned || item.bannedEmail || item.bannedIp)

const fuzzyFilter: FilterFn<ContactInquiryRow> = (row, _columnId, value, addMeta) => {
  const searchValue = String(value ?? '')
    .trim()
    .toLowerCase()

  if (!searchValue) return true

  const item = row.original
  const searchableText = [
    item.id,
    item.publicId,
    formatInquiryCode(item),
    item.fullName,
    item.email,
    item.ipAddress,
    item.message,
    item.adminNotes,
    STATUS_LABEL_MAP[item.status],
    isItemBanned(item) ? 'banned diblokir' : ''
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
    const timeout = setTimeout(() => {
      onChange(value)
    }, debounce)

    return () => clearTimeout(timeout)
  }, [value, debounce, onChange])

  return <CustomTextField {...props} value={value} onChange={e => setValue(e.target.value)} />
}

const ContactInquiryTable = ({
                               tableData = [],
                               loading = false,
                               canDelete = false,
                               activeFilterId,
                               onClearFilterId,
                               onRefresh,
                               onPatchInquiry,
                               onDeleteInquiry,
                               onMarkSpam,
                               onBanSender,
                               onUnbanSender
                             }: ContactInquiryTableProps) => {
  const [filteredData, setFilteredData] = useState<ContactInquiryItem[]>(tableData)
  const [globalFilter, setGlobalFilter] = useState<string>('')
  const [rowSelection, setRowSelection] = useState({})

  const [selectedInquiry, setSelectedInquiry] = useState<ContactInquiryItem | null>(null)
  const [drawerStatus, setDrawerStatus] = useState<InquiryStatus>('READ')
  const [drawerNotes, setDrawerNotes] = useState<string>('')
  const [isSavingDrawer, setIsSavingDrawer] = useState<boolean>(false)

  const autoOpenedIdRef = useRef<string | null>(null)

  useEffect(() => {
    setFilteredData(tableData)
  }, [tableData])

  const syncLocalItem = useCallback((id: string, updater: (prev: ContactInquiryItem) => ContactInquiryItem) => {
    setFilteredData(prev => prev.map(row => (row.id === id ? updater(row) : row)))
    setSelectedInquiry(prev => (prev && prev.id === id ? updater(prev) : prev))
  }, [])

  const showAlert = useCallback(async (icon: 'success' | 'error' | 'info', title: string, text: string) => {
    await Swal.fire({
      icon,
      title,
      text,
      confirmButtonText: 'OK',
      confirmButtonColor: icon === 'error' ? '#d32f2f' : '#16805A'
    })
  }, [])

  const handleOpenDetail = useCallback(
    async (item: ContactInquiryItem) => {
      let currentItem = item

      if (item.status === 'NEW' && onPatchInquiry) {
        const res = await onPatchInquiry(item.id, { status: 'READ' })
        if (res.ok) {
          currentItem = { ...item, status: 'READ', updatedAt: new Date().toISOString() }
        }
      }

      setSelectedInquiry(currentItem)
      setDrawerStatus(currentItem.status === 'NEW' ? 'READ' : currentItem.status)
      setDrawerNotes(currentItem.adminNotes ?? '')
    },
    [onPatchInquiry]
  )

  useEffect(() => {
    if (!activeFilterId) {
      autoOpenedIdRef.current = null
      return
    }

    if (autoOpenedIdRef.current === activeFilterId) return

    const matched = tableData.find(item => item.id === activeFilterId)
    if (matched) {
      autoOpenedIdRef.current = activeFilterId
      void handleOpenDetail(matched)
    }
  }, [activeFilterId, tableData, handleOpenDetail])

  const handleCloseDetail = useCallback(() => {
    if (isSavingDrawer) return
    setSelectedInquiry(null)
  }, [isSavingDrawer])

  const handleSaveDrawer = useCallback(async () => {
    if (!selectedInquiry) return

    setIsSavingDrawer(true)

    try {
      const normalizedNotes = drawerNotes.trim() ? drawerNotes.trim() : null

      if (onPatchInquiry) {
        const res = await onPatchInquiry(selectedInquiry.id, {
          status: drawerStatus,
          adminNotes: normalizedNotes
        })

        if (!res.ok) {
          await showAlert('error', 'Gagal menyimpan', res.message)
          return
        }
      }

      syncLocalItem(selectedInquiry.id, prev => ({
        ...prev,
        status: drawerStatus,
        adminNotes: normalizedNotes,
        updatedAt: new Date().toISOString()
      }))
      setDrawerStatus(drawerStatus)

      await showAlert('success', 'Tersimpan', 'Status dan catatan tindak lanjut berhasil diperbarui.')
    } finally {
      setIsSavingDrawer(false)
    }
  }, [selectedInquiry, drawerStatus, drawerNotes, onPatchInquiry, syncLocalItem, showAlert])

  const handleQuickStatusChange = useCallback(
    async (item: ContactInquiryItem, nextStatus: InquiryStatus) => {
      if (nextStatus === 'SPAM' && onMarkSpam) {
        const res = await onMarkSpam(item)
        if (!res.ok) {
          await showAlert('error', 'Gagal menandai spam', res.message)
          return
        }
        syncLocalItem(item.id, prev => ({
          ...prev,
          status: 'SPAM',
          updatedAt: new Date().toISOString()
        }))
        if (selectedInquiry?.id === item.id) setDrawerStatus('SPAM')
        await showAlert('success', 'Ditandai Spam', 'Pesan ditandai sebagai spam.')
        return
      }

      if (onPatchInquiry) {
        const res = await onPatchInquiry(item.id, { status: nextStatus })
        if (!res.ok) {
          await showAlert('error', 'Gagal mengubah status', res.message)
          return
        }
      }

      syncLocalItem(item.id, prev => ({
        ...prev,
        status: nextStatus,
        updatedAt: new Date().toISOString()
      }))
      if (selectedInquiry?.id === item.id) setDrawerStatus(nextStatus)

      await showAlert(
        'success',
        'Status diperbarui',
        `Pesan ditandai sebagai ${STATUS_LABEL_MAP[nextStatus]}.`
      )
    },
    [onMarkSpam, onPatchInquiry, syncLocalItem, selectedInquiry, showAlert]
  )

  const handleBanDialog = useCallback(
    async (item: ContactInquiryItem, defaultTarget: BanTargetType) => {
      const hasIp = Boolean(item.ipAddress?.trim())
      const targetOptionsHtml = [
        `<option value="EMAIL" ${defaultTarget === 'EMAIL' ? 'selected' : ''}>Ban Email (${item.email})</option>`,
        hasIp
          ? `<option value="IP" ${defaultTarget === 'IP' ? 'selected' : ''}>Ban IP (${item.ipAddress})</option>`
          : '',
        hasIp
          ? `<option value="BOTH" ${defaultTarget === 'BOTH' ? 'selected' : ''}>Ban Email & IP Sekaligus</option>`
          : ''
      ]
        .filter(Boolean)
        .join('')

      const result = await Swal.fire<{
        target: BanTargetType
        duration: BanDurationOption
        reason: string
      }>({
        title: 'Blokir / Ban Pengirim',
        html: `
<div style="text-align:left;display:flex;flex-direction:column;gap:12px;margin-top:8px;">
  <div>
    <label style="display:block;font-size:12px;font-weight:600;margin-bottom:4px;">Target Blokir</label>
    <select id="swal-ban-target" class="swal2-select" style="width:100%;margin:0;font-size:14px;">
      ${targetOptionsHtml}
    </select>
  </div>
  <div>
    <label style="display:block;font-size:12px;font-weight:600;margin-bottom:4px;">Durasi Ban (Opsional)</label>
    <select id="swal-ban-duration" class="swal2-select" style="width:100%;margin:0;font-size:14px;">
      <option value="NONE">Tanpa Durasi (Opsional)</option>
      <option value="24H">24 Jam</option>
      <option value="7D" selected>7 Hari</option>
      <option value="30D">30 Hari</option>
      <option value="PERMANENT">Permanen</option>
    </select>
  </div>
  <div>
    <label style="display:block;font-size:12px;font-weight:600;margin-bottom:4px;">Alasan (Opsional)</label>
    <input id="swal-ban-reason" class="swal2-input" placeholder="Contoh: Spam promosi / bot berulang" style="width:100%;margin:0;font-size:14px;" />
  </div>
</div>
        `,
        showCancelButton: true,
        confirmButtonText: 'Terapkan Ban',
        cancelButtonText: 'Batal',
        reverseButtons: true,
        confirmButtonColor: '#d32f2f',
        preConfirm: () => {
          const targetEl = document.getElementById('swal-ban-target') as HTMLSelectElement | null
          const durationEl = document.getElementById('swal-ban-duration') as HTMLSelectElement | null
          const reasonEl = document.getElementById('swal-ban-reason') as HTMLInputElement | null

          return {
            target: (targetEl?.value as BanTargetType) || defaultTarget,
            duration: (durationEl?.value as BanDurationOption) || 'NONE',
            reason: reasonEl?.value?.trim() || ''
          }
        }
      })

      if (!result.isConfirmed || !result.value) return

      const payload: BanPayload = {
        target: result.value.target,
        email: item.email,
        ipAddress: item.ipAddress ?? null,
        duration: result.value.duration,
        reason: result.value.reason || null
      }

      if (onBanSender) {
        const res = await onBanSender(item, payload)
        if (!res.ok) {
          await showAlert('error', 'Gagal memblokir', res.message)
          return
        }
      }

      const nowMs = Date.now()
      const expiresAt =
        payload.duration === '24H'
          ? new Date(nowMs + 24 * 60 * 60 * 1000).toISOString()
          : payload.duration === '7D'
            ? new Date(nowMs + 7 * 24 * 60 * 60 * 1000).toISOString()
            : payload.duration === '30D'
              ? new Date(nowMs + 30 * 24 * 60 * 60 * 1000).toISOString()
              : null

      syncLocalItem(item.id, prev => ({
        ...prev,
        status: 'SPAM',
        isBanned: true,
        bannedEmail: payload.target === 'EMAIL' || payload.target === 'BOTH' ? true : prev.bannedEmail,
        bannedIp: payload.target === 'IP' || payload.target === 'BOTH' ? true : prev.bannedIp,
        banExpiresAt: expiresAt,
        updatedAt: new Date().toISOString()
      }))
      if (selectedInquiry?.id === item.id) setDrawerStatus('SPAM')

      await showAlert(
        'success',
        'Berhasil Diblokir',
        `Ban (${BAN_DURATION_LABEL_MAP[payload.duration]}) diterapkan untuk ${item.email}${
          payload.target !== 'EMAIL' && item.ipAddress ? ` / IP ${item.ipAddress}` : ''
        }.`
      )
    },
    [onBanSender, syncLocalItem, selectedInquiry, showAlert]
  )

  const handleUnbanDialog = useCallback(
    async (item: ContactInquiryItem) => {
      const hasEmailBan = Boolean(item.bannedEmail || item.isBanned)
      const hasIpBan = Boolean(item.bannedIp)

      const defaultTarget: BanTargetType =
        hasEmailBan && hasIpBan ? 'BOTH' : hasIpBan ? 'IP' : 'EMAIL'

      const confirm = await Swal.fire({
        title: 'Buka blokir (Unban)?',
        html: `Cabut status ban untuk <strong>${item.email}</strong>${
          item.ipAddress ? `(IP: <strong>${item.ipAddress}</strong>)` : ''
        } agar dapat mengirim pesan kembali?`,
        icon: 'question',
        showCancelButton: true,
        confirmButtonText: 'Ya, buka ban',
        cancelButtonText: 'Batal',
        reverseButtons: true,
        confirmButtonColor: '#16805A'
      })

      if (!confirm.isConfirmed) return

      if (onUnbanSender) {
        const res = await onUnbanSender(item, defaultTarget)
        if (!res.ok) {
          await showAlert('error', 'Gagal membuka ban', res.message)
          return
        }
      }

      syncLocalItem(item.id, prev => ({
        ...prev,
        isBanned: false,
        bannedEmail: false,
        bannedIp: false,
        banExpiresAt: null,
        updatedAt: new Date().toISOString()
      }))

      await showAlert('success', 'Ban Dibuka', 'Blokir pengirim telah dicabut.')
    },
    [onUnbanSender, syncLocalItem, showAlert]
  )

  const handleDelete = useCallback(
    async (item: ContactInquiryItem) => {
      if (!canDelete) {
        await showAlert(
          'error',
          'Akses terbatas',
          'Anda tidak memiliki hak akses untuk menghapus pesan masuk.'
        )
        return
      }

      const confirm = await Swal.fire({
        title: 'Hapus pesan masuk?',
        html: `Pesan dari <strong>${item.fullName}</strong> (${item.email}) akan dihapus permanen.`,
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Ya, hapus',
        cancelButtonText: 'Batal',
        reverseButtons: true,
        confirmButtonColor: '#d32f2f',
        cancelButtonColor: '#6c757d'
      })

      if (!confirm.isConfirmed) return

      if (onDeleteInquiry) {
        const res = await onDeleteInquiry(item.id)
        if (!res.ok) {
          await showAlert('error', 'Gagal menghapus', res.message)
          return
        }
      }

      setFilteredData(prev => prev.filter(row => row.id !== item.id))
      if (selectedInquiry?.id === item.id) {
        setSelectedInquiry(null)
      }

      await showAlert('success', 'Dihapus', 'Pesan masuk berhasil dihapus.')
    },
    [canDelete, onDeleteInquiry, selectedInquiry, showAlert]
  )

  const handleCopyEmail = useCallback(
    async (email: string) => {
      try {
        await navigator.clipboard.writeText(email)
        await showAlert('success', 'Email disalin', `${email} telah disalin ke clipboard.`)
      } catch {
        await showAlert('error', 'Gagal menyalin', 'Tidak dapat menyalin alamat email.')
      }
    },
    [showAlert]
  )

  const columnHelper = createColumnHelper<ContactInquiryRow>()

  const columns = useMemo<ColumnDef<ContactInquiryRow, any>[]>(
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
      columnHelper.accessor('id', {
        header: 'Kode',
        cell: ({ row }) => (
          <Typography variant='body2' color='text.secondary' className='font-medium whitespace-nowrap'>
            {formatInquiryCode(row.original)}
          </Typography>
        )
      }),
      columnHelper.accessor('fullName', {
        header: 'Pengirim',
        cell: ({ row }) => (
          <div className='flex items-center gap-3 min-is-[220px]'>
            <CustomAvatar size={34} skin='light' color={STATUS_COLOR_MAP[row.original.status]}>
              {getInitials(row.original.fullName)}
            </CustomAvatar>

            <div className='flex flex-col min-is-0'>
              <div className='flex items-center gap-1.5 min-is-0'>
                <Typography color='text.primary' className='font-medium truncate'>
                  {row.original.fullName}
                </Typography>
                {isItemBanned(row.original) && (
                  <Chip size='small' variant='tonal' color='error' label='Banned' />
                )}
              </div>

              <Typography variant='body2' color='text.secondary' className='truncate'>
                {row.original.email}
              </Typography>
            </div>
          </div>
        )
      }),
      columnHelper.accessor('message', {
        header: 'Pesan / Kebutuhan',
        cell: ({ row }) => (
          <div className='flex flex-col gap-0.5 max-is-[380px] min-is-[240px]'>
            <Typography
              variant='body2'
              color='text.primary'
              className={classnames('line-clamp-2', row.original.status === 'NEW' && 'font-medium')}
            >
              {row.original.message}
            </Typography>

            {row.original.adminNotes && (
              <Typography variant='caption' color='text.secondary' className='line-clamp-1'>
                Catatan: {row.original.adminNotes}
              </Typography>
            )}
          </div>
        )
      }),
      columnHelper.accessor('status', {
        header: 'Status',
        cell: ({ row }) => (
          <Chip
            variant='tonal'
            size='small'
            color={STATUS_COLOR_MAP[row.original.status] ?? 'secondary'}
            label={STATUS_LABEL_MAP[row.original.status] ?? row.original.status}
          />
        )
      }),
      columnHelper.accessor('createdAt', {
        header: 'Tanggal Masuk',
        cell: ({ row }) => (
          <Typography variant='body2' className='whitespace-nowrap'>
            {formatDateTime(row.original.createdAt)}
          </Typography>
        )
      }),
      columnHelper.display({
        id: 'action',
        header: 'Aksi',
        cell: ({ row }) => {
          const item = row.original
          const banned = isItemBanned(item)

          return (
            <div className='flex items-center justify-end gap-1'>
              <Tooltip title='Baca & tindak lanjuti'>
                <IconButton size='small' onClick={() => void handleOpenDetail(item)}>
                  <i className='tabler-eye text-textSecondary' />
                </IconButton>
              </Tooltip>

              <OptionMenu
                iconButtonProps={{ size: 'small' }}
                iconClassName='text-textSecondary'
                options={[
                  {
                    text: 'Lihat Detail & Catatan',
                    icon: 'tabler-eye',
                    menuItemProps: { onClick: () => void handleOpenDetail(item) }
                  },
                  {
                    text: 'Tandai Dibaca',
                    icon: 'tabler-mail-opened',
                    menuItemProps: { onClick: () => void handleQuickStatusChange(item, 'READ') }
                  },
                  {
                    text: 'Tandai Ditindaklanjuti',
                    icon: 'tabler-check',
                    menuItemProps: {
                      className: 'flex items-center gap-2 text-success',
                      onClick: () => void handleQuickStatusChange(item, 'REPLIED')
                    }
                  },
                  {
                    text: 'Arsipkan',
                    icon: 'tabler-archive',
                    menuItemProps: { onClick: () => void handleQuickStatusChange(item, 'ARCHIVED') }
                  },
                  { divider: true },
                  ...(item.status !== 'SPAM'
                    ? [
                      {
                        text: 'Tandai Spam',
                        icon: 'tabler-alert-octagon',
                        menuItemProps: {
                          className: 'flex items-center gap-2 text-warning',
                          onClick: () => void handleQuickStatusChange(item, 'SPAM')
                        }
                      }
                    ]
                    : []),
                  ...(banned
                    ? [
                      {
                        text: 'Buka Ban Pengirim',
                        icon: 'tabler-lock-open',
                        menuItemProps: {
                          className: 'flex items-center gap-2 text-success',
                          onClick: () => void handleUnbanDialog(item)
                        }
                      }
                    ]
                    : [
                      {
                        text: 'Ban Email...',
                        icon: 'tabler-mail-off',
                        menuItemProps: {
                          className: 'flex items-center gap-2 text-error',
                          onClick: () => void handleBanDialog(item, 'EMAIL')
                        }
                      },
                      ...(item.ipAddress
                        ? [
                          {
                            text: 'Ban IP...',
                            icon: 'tabler-ban',
                            menuItemProps: {
                              className: 'flex items-center gap-2 text-error',
                              onClick: () => void handleBanDialog(item, 'IP')
                            }
                          }
                        ]
                        : [])
                    ]),
                  { divider: true },
                  {
                    text: 'Salin Email',
                    icon: 'tabler-copy',
                    menuItemProps: { onClick: () => void handleCopyEmail(item.email) }
                  },
                  ...(canDelete
                    ? [
                      {
                        text: 'Hapus Pesan',
                        icon: 'tabler-trash',
                        menuItemProps: {
                          className: 'flex items-center gap-2 text-error',
                          onClick: () => void handleDelete(item)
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
    [
      canDelete,
      handleOpenDetail,
      handleQuickStatusChange,
      handleBanDialog,
      handleUnbanDialog,
      handleCopyEmail,
      handleDelete
    ]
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

  if (loading) {
    return <ContactInquiryTableSkeleton rows={5} />
  }

  return (
    <>
      <Card>
        <CardHeader
          title='Filter Pesan Masuk'
          subheader='Pesan, pertanyaan, dan pengajuan kerja sama dari section Contact Us landing page'
          className='pbe-4'
        />

        <TableFilters setData={setFilteredData} tableData={tableData} />

        <div className='flex justify-between flex-col items-start md:flex-row md:items-center p-6 border-bs gap-4'>
          <div className='flex flex-wrap items-center gap-3'>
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

            {activeFilterId && (
              <Chip
                size='small'
                variant='tonal'
                color='primary'
                icon={<i className='tabler-filter text-base' />}
                label={`ID: ${activeFilterId.slice(-8)}`}
                onDelete={onClearFilterId}
              />
            )}
          </div>

          <div className='flex flex-col sm:flex-row max-sm:is-full items-start sm:items-center gap-4'>
            <DebouncedInput
              value={globalFilter ?? ''}
              onChange={value => setGlobalFilter(String(value))}
              placeholder='Cari nama, email, pesan, atau kode...'
              className='max-sm:is-full'
            />

            {onRefresh && (
              <Button
                color='secondary'
                variant='tonal'
                startIcon={<i className='tabler-refresh' />}
                onClick={() => void onRefresh()}
                disabled={loading}
                className='max-sm:is-full'
              >
                Muat Ulang
              </Button>
            )}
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

            {table.getFilteredRowModel().rows.length === 0 ? (
              <tbody>
              <tr>
                <td colSpan={table.getVisibleFlatColumns().length} className='text-center p-6'>
                  Belum ada pesan masuk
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

      <Drawer
        anchor='right'
        open={Boolean(selectedInquiry)}
        onClose={handleCloseDetail}
        PaperProps={{
          sx: { width: { xs: '100%', sm: 460 } }
        }}
      >
        {selectedInquiry && (
          <Box className='flex flex-col h-full justify-between'>
            <div className='overflow-y-auto'>
              <div className='flex items-center justify-between p-5'>
                <div className='flex flex-col'>
                  <Typography variant='h6' className='font-semibold'>
                    Detail Pesan Masuk
                  </Typography>
                  <Typography variant='caption' color='text.secondary'>
                    {formatInquiryCode(selectedInquiry)} • {formatDateTime(selectedInquiry.createdAt)}
                  </Typography>
                </div>

                <IconButton size='small' onClick={handleCloseDetail} disabled={isSavingDrawer}>
                  <i className='tabler-x' />
                </IconButton>
              </div>

              <Divider />

              <div className='flex flex-col gap-5 p-5'>
                <div className='flex items-center justify-between gap-3'>
                  <div className='flex items-center gap-3 min-is-0'>
                    <CustomAvatar
                      size={40}
                      skin='light'
                      color={STATUS_COLOR_MAP[selectedInquiry.status]}
                    >
                      {getInitials(selectedInquiry.fullName)}
                    </CustomAvatar>
                    <div className='min-is-0'>
                      <div className='flex items-center gap-1.5'>
                        <Typography color='text.primary' className='font-medium truncate'>
                          {selectedInquiry.fullName}
                        </Typography>
                        {isItemBanned(selectedInquiry) && (
                          <Chip size='small' variant='tonal' color='error' label='Banned' />
                        )}
                      </div>
                      <Typography variant='body2' color='text.secondary' className='truncate'>
                        {selectedInquiry.email}
                      </Typography>
                    </div>
                  </div>

                  <div className='flex items-center gap-1'>
                    <Tooltip title='Salin email'>
                      <IconButton size='small' onClick={() => void handleCopyEmail(selectedInquiry.email)}>
                        <i className='tabler-copy' />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title='Buka di aplikasi email'>
                      <IconButton
                        size='small'
                        component='a'
                        href={`mailto:${selectedInquiry.email}?subject=${encodeURIComponent(
                          `Tanggapan Pesan DISKOP (${formatInquiryCode(selectedInquiry)})`
                        )}`}
                      >
                        <i className='tabler-mail-forward' />
                      </IconButton>
                    </Tooltip>
                  </div>
                </div>

                <div>
                  <Typography
                    variant='caption'
                    color='text.secondary'
                    className='block mbe-1.5 font-medium'
                  >
                    Isi Pesan / Kebutuhan
                  </Typography>
                  <div className='p-4 rounded border bg-actionHover/40 whitespace-pre-wrap'>
                    <Typography variant='body2' color='text.primary'>
                      {selectedInquiry.message}
                    </Typography>
                  </div>
                </div>

                <CustomTextField
                  select
                  fullWidth
                  label='Status Tindak Lanjut'
                  value={drawerStatus}
                  onChange={e => setDrawerStatus(e.target.value as InquiryStatus)}
                >
                  <MenuItem value='NEW'>Baru</MenuItem>
                  <MenuItem value='READ'>Dibaca</MenuItem>
                  <MenuItem value='REPLIED'>Ditindaklanjuti</MenuItem>
                  <MenuItem value='ARCHIVED'>Diarsipkan</MenuItem>
                  <MenuItem value='SPAM'>Spam</MenuItem>
                </CustomTextField>

                <CustomTextField
                  fullWidth
                  multiline
                  rows={4}
                  label='Catatan Tindak Lanjut'
                  placeholder='Catat tindak lanjut, kontak yang dihubungi, atau keterangan lainnya...'
                  value={drawerNotes}
                  onChange={e => setDrawerNotes(e.target.value)}
                />

                {(selectedInquiry.ipAddress || selectedInquiry.userAgent || isItemBanned(selectedInquiry)) && (
                  <div className='p-3 rounded border flex flex-col gap-1'>
                    <Typography variant='caption' color='text.secondary' className='font-medium'>
                      Informasi Pengiriman
                    </Typography>
                    {selectedInquiry.ipAddress && (
                      <Typography variant='caption' color='text.secondary'>
                        IP: {selectedInquiry.ipAddress}
                      </Typography>
                    )}
                    {selectedInquiry.userAgent && (
                      <Typography variant='caption' color='text.secondary' className='break-all'>
                        Agent: {selectedInquiry.userAgent}
                      </Typography>
                    )}
                    {isItemBanned(selectedInquiry) && (
                      <Typography variant='caption' color='error.main' className='font-medium'>
                        Status Ban:{' '}
                        {selectedInquiry.banExpiresAt
                          ? `Aktif s.d. ${formatDateTime(selectedInquiry.banExpiresAt)}`
                          : 'Aktif (Tanpa durasi / Permanen)'}
                      </Typography>
                    )}
                  </div>
                )}

                <div className='flex flex-wrap items-center gap-2'>
                  {selectedInquiry.status !== 'SPAM' && (
                    <Button
                      size='small'
                      color='warning'
                      variant='tonal'
                      startIcon={<i className='tabler-alert-octagon' />}
                      onClick={() => void handleQuickStatusChange(selectedInquiry, 'SPAM')}
                      disabled={isSavingDrawer}
                    >
                      Tandai Spam
                    </Button>
                  )}

                  {isItemBanned(selectedInquiry) ? (
                    <Button
                      size='small'
                      color='success'
                      variant='tonal'
                      startIcon={<i className='tabler-lock-open' />}
                      onClick={() => void handleUnbanDialog(selectedInquiry)}
                      disabled={isSavingDrawer}
                    >
                      Buka Ban
                    </Button>
                  ) : (
                    <>
                      <Button
                        size='small'
                        color='error'
                        variant='tonal'
                        startIcon={<i className='tabler-mail-off' />}
                        onClick={() => void handleBanDialog(selectedInquiry, 'EMAIL')}
                        disabled={isSavingDrawer}
                      >
                        Ban Email
                      </Button>
                      {selectedInquiry.ipAddress && (
                        <Button
                          size='small'
                          color='error'
                          variant='tonal'
                          startIcon={<i className='tabler-ban' />}
                          onClick={() => void handleBanDialog(selectedInquiry, 'IP')}
                          disabled={isSavingDrawer}
                        >
                          Ban IP
                        </Button>
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>

            <div>
              <Divider />
              <div className='flex items-center justify-between gap-3 p-4'>
                {canDelete ? (
                  <Button
                    color='error'
                    variant='tonal'
                    startIcon={<i className='tabler-trash' />}
                    onClick={() => void handleDelete(selectedInquiry)}
                    disabled={isSavingDrawer}
                  >
                    Hapus
                  </Button>
                ) : (
                  <div />
                )}

                <div className='flex items-center gap-2'>
                  <Button
                    color='secondary'
                    variant='tonal'
                    onClick={handleCloseDetail}
                    disabled={isSavingDrawer}
                  >
                    Tutup
                  </Button>
                  <Button variant='contained' onClick={() => void handleSaveDrawer()} disabled={isSavingDrawer}>
                    {isSavingDrawer ? 'Menyimpan...' : 'Simpan'}
                  </Button>
                </div>
              </div>
            </div>
          </Box>
        )}
      </Drawer>
    </>
  )
}

export default ContactInquiryTable
