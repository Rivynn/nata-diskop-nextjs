'use client'

import { useEffect, useMemo, useRef, useState, useCallback } from 'react'

import Link from 'next/link'
import { useRouter } from 'next/navigation'

import Card from '@mui/material/Card'
import CardHeader from '@mui/material/CardHeader'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import Chip from '@mui/material/Chip'
import Checkbox from '@mui/material/Checkbox'
import IconButton from '@mui/material/IconButton'
import MenuItem from '@mui/material/MenuItem'
import TablePagination from '@mui/material/TablePagination'
import Tooltip from '@mui/material/Tooltip'
import Box from '@mui/material/Box'
import InputAdornment from '@mui/material/InputAdornment'
import type { TextFieldProps } from '@mui/material/TextField'

import classnames from 'classnames'
import Swal from 'sweetalert2'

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

import { rankItem } from '@tanstack/match-sorter-utils'
import type { RankingInfo } from '@tanstack/match-sorter-utils'

import type { ThemeColor } from '@core/types'
import type {
  ParticipantListItemType,
  ParticipantsTypeWithAction,
  ParticipantVerificationLabel
} from '@/types/apps/participantTypes'

import TableFilters from './TableFilters'
import ParticipantFormDialog from './ParticipantFormDialog'
import OptionMenu from '@core/components/option-menu'
import TablePaginationComponent from '@components/TablePaginationComponent'
import CustomTextField from '@core/components/mui/TextField'
import CustomAvatar from '@core/components/mui/Avatar'

import { getInitials } from '@/utils/getInitials'

import tableStyles from '@core/styles/table.module.css'

declare module '@tanstack/table-core' {
  interface FilterFns {
    fuzzy: FilterFn<unknown>
  }

  interface FilterMeta {
    itemRank: RankingInfo
  }
}

type VerificationMeta = {
  label: string
  color: ThemeColor
  icon: string
}

const verificationConfig: Record<ParticipantVerificationLabel, VerificationMeta> = {
  PENDING: {
    label: 'Belum Diverifikasi',
    color: 'warning',
    icon: 'tabler-clock-hour-4'
  },
  VERIFIED: {
    label: 'Terverifikasi',
    color: 'success',
    icon: 'tabler-circle-check'
  },
  REJECTED: {
    label: 'Ditolak',
    color: 'error',
    icon: 'tabler-circle-x'
  }
}

const getVerificationMeta = (status?: string | null): VerificationMeta => {
  const key = String(status || 'PENDING')
    .trim()
    .toUpperCase() as ParticipantVerificationLabel
  return verificationConfig[key] ?? verificationConfig.PENDING
}

const accountStatusConfig: Record<
  ParticipantListItemType['userStatus'],
  { label: string; color: ThemeColor }
> = {
  ACTIVE: { label: 'Akun Aktif', color: 'success' },
  PENDING: { label: 'Menunggu Aktivasi', color: 'warning' },
  INACTIVE: { label: 'Nonaktif', color: 'secondary' },
  SUSPENDED: { label: 'Ditangguhkan', color: 'error' }
}

const getAccountMeta = (status?: string | null) => {
  const key = String(status || 'PENDING')
    .trim()
    .toUpperCase() as ParticipantListItemType['userStatus']
  return accountStatusConfig[key] ?? accountStatusConfig.PENDING
}

const columnHelper = createColumnHelper<ParticipantsTypeWithAction>()

const fuzzyFilter: FilterFn<ParticipantsTypeWithAction> = (
  row,
  columnId,
  value,
  addMeta
) => {
  const itemRank = rankItem(row.getValue(columnId), value)
  addMeta({ itemRank })
  return itemRank.passed
}

const getValue = (value?: string | number | null) => {
  if (value === undefined || value === null || String(value).trim() === '') {
    return '—'
  }
  return String(value)
}

const getName = (p: ParticipantListItemType) =>
  p.fullName?.trim() || p.username?.trim() || `Peserta #${p.id}`

const getCode = (p: ParticipantListItemType) =>
  p.participantCode?.trim() || `PST-${String(p.id).slice(0, 6).toUpperCase()}`

const formatPhone = (phone?: string | null) => {
  if (!phone?.trim()) return null

  const digits = phone.replace(/\D/g, '')
  let number = digits

  if (number.startsWith('62')) number = number.slice(2)
  else if (number.startsWith('0')) number = number.slice(1)

  if (!/^8\d{8,11}$/.test(number)) return phone

  const first = number.slice(0, 3)
  const second = number.slice(3, 7)
  const third = number.slice(7)

  return ['+62', first, second, third].filter(Boolean).join(' ')
}

const formatDate = (value?: string | null) => {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value.slice(0, 10)
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  }).format(date)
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
    const timeout = setTimeout(() => onChange(value), debounce)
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

const ParticipantListTable = ({
                                tableData = [],
                                onRefresh
                              }: {
  tableData?: ParticipantListItemType[] | null
  onRefresh?: () => Promise<void> | void
}) => {
  const router = useRouter()
  const isMountedRef = useRef(false)

  const [data, setData] = useState<ParticipantListItemType[]>(tableData ?? [])
  const [filteredData, setFilteredData] = useState<ParticipantListItemType[]>(
    tableData ?? []
  )
  const [rowSelection, setRowSelection] = useState<Record<string, boolean>>({})
  const [globalFilter, setGlobalFilter] = useState('')
  const [busyId, setBusyId] = useState<string | null>(null)
  const [bulkDeleting, setBulkDeleting] = useState(false)
  const [formDialogOpen, setFormDialogOpen] = useState(false)
  const [editingParticipant, setEditingParticipant] = useState<ParticipantListItemType | null>(null)

  const handleOpenCreate = useCallback(() => {
    setEditingParticipant(null)
    setFormDialogOpen(true)
  }, [])

  const handleOpenEdit = useCallback((participant: ParticipantListItemType) => {
    setEditingParticipant(participant)
    setFormDialogOpen(true)
  }, [])

  const handleFormSaved = useCallback(
    async (saved: ParticipantListItemType, mode: 'create' | 'edit') => {
      if (mode === 'create') {
        setData(current => [saved, ...current])
        setFilteredData(current => [saved, ...current])
      } else {
        setData(current => current.map(item => (item.id === saved.id ? saved : item)))
        setFilteredData(current => current.map(item => (item.id === saved.id ? saved : item)))
      }

      await onRefresh?.()

      await Swal.fire({
        title: mode === 'create' ? 'Peserta Ditambahkan' : 'Peserta Diperbarui',
        text:
          mode === 'create'
            ? `${saved.fullName} berhasil ditambahkan.`
            : `Data ${saved.fullName} berhasil diperbarui.`,
        icon: 'success',
        confirmButtonText: 'Selesai'
      })
    },
    [onRefresh]
  )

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

  const handleSearchChange = useCallback((value: string | number) => {
    setGlobalFilter(String(value))
  }, [])

  const syncRowUpdate = useCallback(
    (
      id: string,
      updater: (item: ParticipantListItemType) => ParticipantListItemType
    ) => {
      setData(current =>
        current.map(item => (item.id === id ? updater(item) : item))
      )
      setFilteredData(current =>
        current.map(item => (item.id === id ? updater(item) : item))
      )
    },
    []
  )

  const syncRowRemove = useCallback((id: string) => {
    setData(current => current.filter(item => item.id !== id))
    setFilteredData(current => current.filter(item => item.id !== id))
  }, [])

  const handleVerifyParticipant = useCallback(
    async (
      participant: ParticipantListItemType,
      nextVerification: ParticipantVerificationLabel
    ) => {
      const name = getName(participant)
      const targetMeta = getVerificationMeta(nextVerification)
      const titleMap: Record<ParticipantVerificationLabel, string> = {
        VERIFIED: 'Verifikasi Akun Peserta?',
        REJECTED: 'Tolak Verifikasi Peserta?',
        PENDING: 'Kembalikan ke Status Pending?'
      }

      const confirm = await Swal.fire({
        title: titleMap[nextVerification],
        html: `<div style="font-size:13px;color:#6b7280">Akun <strong>${name}</strong> akan diubah menjadi <strong>${targetMeta.label}</strong>.</div>`,
        icon: 'question',
        showCancelButton: true,
        confirmButtonText: 'Ya, Lanjutkan',
        cancelButtonText: 'Batal',
        reverseButtons: true
      })

      if (!confirm.isConfirmed || !isMountedRef.current) return

      setBusyId(participant.id)
      try {
        const res = await fetch(
          `/api/admin/participants/${encodeURIComponent(participant.id)}/verify`,
          {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({
              verificationStatus: nextVerification,
              activateAccount: nextVerification === 'VERIFIED'
            })
          }
        )
        const json = await res.json().catch(() => null)
        if (!res.ok || json?.success === false) {
          throw new Error(
            json?.message || 'Gagal memperbarui status verifikasi peserta.'
          )
        }

        if (!isMountedRef.current) return

        syncRowUpdate(participant.id, item => ({
          ...item,
          verificationStatus: nextVerification,
          verifiedAt:
            nextVerification === 'VERIFIED' ? new Date().toISOString() : null,
          userStatus:
            nextVerification === 'VERIFIED' ? 'ACTIVE' : item.userStatus,
          isActive: nextVerification === 'VERIFIED' ? true : item.isActive
        }))
        await onRefresh?.()

        if (!isMountedRef.current) return

        await Swal.fire({
          title: 'Berhasil',
          text: `Status verifikasi ${name} diperbarui.`,
          icon: 'success',
          confirmButtonText: 'Selesai'
        })
      } catch (err) {
        if (!isMountedRef.current) return
        await Swal.fire({
          title: 'Gagal',
          text:
            err instanceof Error
              ? err.message
              : 'Gagal memperbarui verifikasi peserta.',
          icon: 'error'
        })
      } finally {
        if (isMountedRef.current) {
          setBusyId(null)
        }
      }
    },
    [onRefresh, syncRowUpdate]
  )

  const handleDeleteParticipant = useCallback(
    async (participant: ParticipantListItemType) => {
      const name = getName(participant)

      const confirm = await Swal.fire({
        title: 'Hapus Akun Peserta?',
        html: `<div style="font-size:13px;color:#6b7280">Akun peserta <strong>${name}</strong> akan dihapus dari daftar.</div>`,
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Ya, Hapus',
        cancelButtonText: 'Batal',
        reverseButtons: true,
        confirmButtonColor: '#d32f2f'
      })

      if (!confirm.isConfirmed || !isMountedRef.current) return

      setBusyId(participant.id)
      try {
        const res = await fetch(
          `/api/admin/participants/${encodeURIComponent(participant.id)}`,
          {
            method: 'DELETE',
            credentials: 'include'
          }
        )
        const json = await res.json().catch(() => null)
        if (!res.ok || json?.success === false) {
          throw new Error(json?.message || 'Gagal menghapus data peserta.')
        }

        if (!isMountedRef.current) return

        syncRowRemove(participant.id)
        await onRefresh?.()

        if (!isMountedRef.current) return

        await Swal.fire({
          title: 'Peserta Dihapus',
          text: `${name} berhasil dihapus.`,
          icon: 'success',
          confirmButtonText: 'Selesai'
        })
      } catch (err) {
        if (!isMountedRef.current) return
        await Swal.fire({
          title: 'Gagal',
          text:
            err instanceof Error ? err.message : 'Gagal menghapus data peserta.',
          icon: 'error'
        })
      } finally {
        if (isMountedRef.current) {
          setBusyId(null)
        }
      }
    },
    [onRefresh, syncRowRemove]
  )

  const columns = useMemo<ColumnDef<ParticipantsTypeWithAction, any>[]>(
    () => [
      {
        id: 'select',
        header: ({ table }) => (
          <Checkbox
            checked={table.getIsAllPageRowsSelected()}
            indeterminate={table.getIsSomePageRowsSelected()}
            onChange={table.getToggleAllPageRowsSelectedHandler()}
            inputProps={{
              'aria-label': 'Pilih semua peserta di halaman ini'
            }}
          />
        ),
        cell: ({ row }) => (
          <Checkbox
            checked={row.getIsSelected()}
            indeterminate={row.getIsSomeSelected()}
            disabled={!row.getCanSelect()}
            onChange={row.getToggleSelectedHandler()}
            inputProps={{ 'aria-label': `Pilih ${getName(row.original)}` }}
          />
        ),
        enableSorting: false
      },

      columnHelper.accessor(row => getName(row), {
        id: 'participant',
        header: 'Peserta',
        cell: ({ row }) => {
          const p = row.original
          const name = getName(p)
          const verMeta = getVerificationMeta(p.verificationStatus)

          return (
            <div className='flex items-center gap-3.5 py-0.5'>
              {p.avatarUrl ? (
                <CustomAvatar
                  src={p.avatarUrl}
                  size={42}
                  sx={{
                    border: '2px solid',
                    borderColor: `${verMeta.color}.light`
                  }}
                />
              ) : (
                <CustomAvatar
                  skin='light'
                  color={verMeta.color}
                  size={42}
                  className='font-semibold'
                >
                  {getInitials(name)}
                </CustomAvatar>
              )}

              <div className='flex flex-col min-w-0'>
                <Typography
                  variant='body1'
                  color='text.primary'
                  className='font-semibold truncate'
                >
                  {name}
                </Typography>

                <div className='flex items-center flex-wrap gap-1.5 mt-0.5'>
                  <Typography variant='caption' color='text.secondary'>
                    {p.username
                      ? `@${p.username.replace(/^@/, '')}`
                      : 'Tanpa username'}
                  </Typography>

                  <Box
                    component='span'
                    sx={{
                      px: 1,
                      py: 0.15,
                      borderRadius: 1,
                      fontSize: '0.6875rem',
                      fontWeight: 500,
                      color: 'text.secondary',
                      backgroundColor: 'action.hover',
                      fontVariantNumeric: 'tabular-nums'
                    }}
                  >
                    {getCode(p)}
                  </Box>
                </div>
              </div>
            </div>
          )
        }
      }),

      columnHelper.accessor(row => `${row.email ?? ''} ${row.phone ?? ''}`, {
        id: 'contact',
        header: 'Kontak Akun',
        cell: ({ row }) => {
          const p = row.original
          const phone = formatPhone(p.phone)

          return (
            <div className='flex flex-col gap-1'>
              <div className='flex items-center gap-1.5'>
                <i className='tabler-mail text-base text-textSecondary shrink-0' />
                <Typography
                  variant='body2'
                  color={p.email ? 'text.primary' : 'text.disabled'}
                  className='truncate'
                  sx={{ maxWidth: 210 }}
                >
                  {p.email || 'Email belum diisi'}
                </Typography>
              </div>

              <div className='flex items-center gap-1.5'>
                <i className='tabler-phone text-base text-textSecondary shrink-0' />
                <Typography
                  variant='caption'
                  color={phone ? 'text.secondary' : 'text.disabled'}
                  sx={{ fontVariantNumeric: 'tabular-nums' }}
                >
                  {phone || 'No. HP belum diisi'}
                </Typography>
              </div>
            </div>
          )
        }
      }),

      columnHelper.accessor(row => row.nik ?? '', {
        id: 'nik',
        header: 'NIK',
        cell: ({ row }) => (
          <Typography
            variant='body2'
            color={row.original.nik ? 'text.primary' : 'text.disabled'}
            className='font-medium'
            sx={{
              fontVariantNumeric: 'tabular-nums',
              letterSpacing: row.original.nik ? '0.02em' : 'normal'
            }}
          >
            {getValue(row.original.nik)}
          </Typography>
        )
      }),

      columnHelper.accessor(
        row => `${row.businessName ?? ''} ${row.occupation ?? ''}`,
        {
          id: 'profileInfo',
          header: 'Usaha & Latar Belakang',
          cell: ({ row }) => {
            const p = row.original
            const primary = p.businessName || p.occupation
            const secondary = p.businessField || p.institution || p.education

            if (!primary && !secondary) {
              return (
                <Typography variant='body2' color='text.disabled'>
                  —
                </Typography>
              )
            }

            return (
              <div className='flex flex-col gap-0.5'>
                <Typography
                  variant='body2'
                  color='text.primary'
                  className='font-medium truncate'
                  sx={{ maxWidth: 210 }}
                >
                  {primary || 'Belum diisi'}
                </Typography>
                {secondary && (
                  <Tooltip title={secondary}>
                    <Typography
                      variant='caption'
                      color='text.secondary'
                      className='truncate'
                      sx={{ maxWidth: 210 }}
                    >
                      {secondary}
                    </Typography>
                  </Tooltip>
                )}
              </div>
            )
          }
        }
      ),

      columnHelper.accessor(row => row.verificationStatus, {
        id: 'verificationStatus',
        header: 'Status & Verifikasi',
        cell: ({ row }) => {
          const p = row.original
          const verMeta = getVerificationMeta(p.verificationStatus)
          const accMeta = getAccountMeta(p.userStatus)

          return (
            <div className='flex flex-col items-start gap-1.5'>
              <Chip
                variant='tonal'
                size='small'
                color={verMeta.color}
                icon={<i className={`${verMeta.icon} text-sm`} />}
                label={verMeta.label}
                sx={{ fontWeight: 600 }}
              />
              <Chip
                variant='outlined'
                size='small'
                color={accMeta.color}
                label={accMeta.label}
                sx={{ height: 22, fontSize: '0.7rem' }}
              />
            </div>
          )
        }
      }),

      columnHelper.accessor(row => row.createdAt, {
        id: 'createdAt',
        header: 'Terdaftar',
        cell: ({ row }) => (
          <Typography
            variant='body2'
            color='text.secondary'
            sx={{ fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}
          >
            {formatDate(row.original.createdAt)}
          </Typography>
        )
      }),

      columnHelper.accessor('action', {
        header: 'Aksi',
        cell: ({ row }) => {
          const p = row.original
          const name = getName(p)
          const detailHref = `/admin/participants/${p.id}`
          const isBusy = busyId === p.id
          const currentVer = getVerificationMeta(p.verificationStatus)

          return (
            <div className='flex items-center gap-1'>
              <Tooltip title='Lihat detail akun'>
                <IconButton
                  component={Link}
                  href={detailHref}
                  aria-label={`Lihat detail ${name}`}
                  disabled={isBusy}
                  sx={{
                    width: 36,
                    height: 36,
                    borderRadius: 2,
                    color: 'text.secondary',
                    transition: 'all 180ms ease',
                    '&:hover': {
                      color: 'primary.main',
                      backgroundColor: 'primary.lightOpacity'
                    }
                  }}
                >
                  <i className='tabler-eye text-lg' />
                </IconButton>
              </Tooltip>

              <OptionMenu
                iconButtonProps={{
                  size: 'medium',
                  disabled: isBusy,
                  'aria-label': `Menu aksi ${name}`,
                  sx: {
                    width: 36,
                    height: 36,
                    borderRadius: 2,
                    color: 'text.secondary',
                    transition: 'all 180ms ease',
                    '&:hover': {
                      color: 'primary.main',
                      backgroundColor: 'action.hover'
                    }
                  }
                }}
                iconClassName='text-lg'
                options={[
                  {
                    text: 'Lihat detail akun',
                    icon: 'tabler-user-circle',
                    menuItemProps: {
                      onClick: () => router.push(detailHref)
                    }
                  },
                  {
                    text: 'Edit data peserta',
                    icon: 'tabler-edit',
                    menuItemProps: {
                      onClick: () => handleOpenEdit(p)
                    }
                  },
                  ...(currentVer.label !== 'Terverifikasi'
                    ? [
                      {
                        text: 'Verifikasi akun peserta',
                        icon: 'tabler-circle-check',
                        menuItemProps: {
                          onClick: () =>
                            void handleVerifyParticipant(p, 'VERIFIED'),
                          sx: {
                            color: 'success.main',
                            '& i': { color: 'success.main' }
                          }
                        }
                      }
                    ]
                    : []),
                  ...(currentVer.label !== 'Ditolak'
                    ? [
                      {
                        text: 'Tolak verifikasi',
                        icon: 'tabler-circle-x',
                        menuItemProps: {
                          onClick: () =>
                            void handleVerifyParticipant(p, 'REJECTED'),
                          sx: {
                            color: 'warning.main',
                            '& i': { color: 'warning.main' }
                          }
                        }
                      }
                    ]
                    : []),
                  {
                    text: 'Hapus peserta',
                    icon: 'tabler-trash',
                    menuItemProps: {
                      onClick: () => void handleDeleteParticipant(p),
                      sx: {
                        color: 'error.main',
                        '& i': {
                          color: 'error.main'
                        }
                      }
                    }
                  }
                ]}
              />
            </div>
          )
        },
        enableSorting: false
      })
    ],
    [busyId, handleDeleteParticipant, handleOpenEdit, handleVerifyParticipant, router]
  )

  const table = useReactTable({
    data: filteredData as ParticipantsTypeWithAction[],
    columns,
    autoResetPageIndex: false,
    filterFns: { fuzzy: fuzzyFilter },
    state: { rowSelection, globalFilter },
    initialState: {
      pagination: {
        pageSize: 10
      }
    },
    enableRowSelection: true,
    globalFilterFn: (row, _columnId, filterValue) => {
      const p = row.original
      const query = String(filterValue ?? '').toLowerCase().trim()

      if (!query) return true

      const values = [
        p.id,
        p.participantCode,
        p.fullName,
        p.username,
        p.email,
        p.phone,
        p.nik,
        p.institution,
        p.education,
        p.occupation,
        p.businessName,
        p.businessField,
        p.verificationStatus,
        p.userStatus
      ]

      return values.some(val =>
        String(val ?? '').toLowerCase().includes(query)
      )
    },
    onRowSelectionChange: setRowSelection,
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel()
  })

  const selectedRows = table.getSelectedRowModel().rows.map(r => r.original)
  const visibleRowCount = table.getFilteredRowModel().rows.length

  const handleBulkDelete = async () => {
    if (selectedRows.length === 0) return

    const confirm = await Swal.fire({
      title: `Hapus ${selectedRows.length} Peserta?`,
      html: `<div style="font-size:13px;color:#6b7280"><strong>${selectedRows.length}</strong> data peserta terpilih akan dihapus.</div>`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Ya, Hapus Semua',
      cancelButtonText: 'Batal',
      reverseButtons: true,
      confirmButtonColor: '#d32f2f'
    })

    if (!confirm.isConfirmed || !isMountedRef.current) return

    setBulkDeleting(true)
    try {
      for (const item of selectedRows) {
        const res = await fetch(
          `/api/admin/participants/${encodeURIComponent(item.id)}`,
          { method: 'DELETE', credentials: 'include' }
        )
        const json = await res.json().catch(() => null)
        if (!res.ok || json?.success === false) {
          throw new Error(
            json?.message || `Gagal menghapus ${getName(item)}.`
          )
        }
        if (!isMountedRef.current) return
        syncRowRemove(item.id)
      }

      if (!isMountedRef.current) return

      setRowSelection({})
      await onRefresh?.()

      if (!isMountedRef.current) return

      await Swal.fire({
        title: 'Berhasil Dihapus',
        text: `${selectedRows.length} data peserta berhasil dihapus.`,
        icon: 'success',
        confirmButtonText: 'Selesai'
      })
    } catch (err) {
      if (!isMountedRef.current) return

      await Swal.fire({
        title: 'Gagal',
        text:
          err instanceof Error
            ? err.message
            : 'Gagal menghapus data peserta terpilih.',
        icon: 'error'
      })
    } finally {
      if (isMountedRef.current) {
        setBulkDeleting(false)
      }
    }
  }

  const handleExport = () => {
    const rows = table.getFilteredRowModel().rows.map(row => row.original)

    const headers = [
      'ID',
      'Kode Peserta',
      'Nama Lengkap',
      'Username',
      'Email',
      'Nomor HP',
      'NIK',
      'Usaha / Pekerjaan',
      'Bidang Usaha / Institusi',
      'Pendidikan',
      'Status Verifikasi',
      'Status Akun',
      'Tanggal Daftar'
    ]

    const csvRows = rows.map(p => [
      p.id,
      p.participantCode,
      p.fullName,
      p.username,
      p.email,
      p.phone,
      p.nik,
      p.businessName || p.occupation,
      p.businessField || p.institution,
      p.education,
      getVerificationMeta(p.verificationStatus).label,
      p.userStatus,
      p.createdAt.slice(0, 10)
    ])

    const escapeCSV = (value: unknown) =>
      `"${String(value ?? '').replace(/"/g, '""')}"`

    const csv = [headers, ...csvRows]
      .map(row => row.map(escapeCSV).join(','))
      .join('\r\n')

    const blob = new Blob(['\uFEFF' + csv], {
      type: 'text/csv;charset=utf-8;'
    })

    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')

    anchor.href = url
    anchor.download = `data-seluruh-peserta-${new Date().toISOString().slice(0, 10)}.csv`

    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()

    URL.revokeObjectURL(url)
  }

  return (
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
              Daftar Seluruh Peserta
            </Typography>
            <Chip
              size='small'
              variant='tonal'
              color='primary'
              label={`${visibleRowCount} Data`}
              sx={{ fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}
            />
          </div>
        }
        subheader='Kelola seluruh akun peserta termasuk yang baru mendaftar dan belum diverifikasi.'
        className='pbe-4'
      />

      <TableFilters tableData={data} setData={setFilteredData} />

      <div className='flex justify-between flex-col items-start md:flex-row md:items-center p-6 border-bs gap-4'>
        <div className='flex items-center gap-3 flex-wrap'>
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

          {selectedRows.length > 0 && (
            <Button
              color='error'
              variant='tonal'
              size='small'
              disabled={bulkDeleting}
              startIcon={<i className='tabler-trash' />}
              onClick={() => void handleBulkDelete()}
            >
              {bulkDeleting ? 'Menghapus...' : `Hapus (${selectedRows.length})`}
            </Button>
          )}
        </div>

        <div className='flex flex-col sm:flex-row max-sm:is-full items-stretch sm:items-center gap-3'>
          <DebouncedInput
            size='small'
            value={globalFilter ?? ''}
            onChange={handleSearchChange}
            placeholder='Cari nama, email, NIK, usaha...'
            className='max-sm:is-full sm:is-[260px]'
          />

          <Button
            color='secondary'
            variant='tonal'
            size='small'
            startIcon={<i className='tabler-download' />}
            className='max-sm:is-full'
            onClick={handleExport}
            sx={{ height: 38.13, px: 3.5 }}
          >
            Export CSV
          </Button>

          <Button
            color='primary'
            variant='contained'
            size='small'
            startIcon={<i className='tabler-user-plus' />}
            className='max-sm:is-full'
            onClick={handleOpenCreate}
            sx={{ height: 38.13, px: 3.5 }}
          >
            Tambah Peserta
          </Button>
        </div>
      </div>

      <div className='overflow-x-auto'>
        <table className={tableStyles.table}>
          <thead>
          {table.getHeaderGroups().map(headerGroup => (
            <tr key={headerGroup.id}>
              {headerGroup.headers.map(header => (
                <th
                  key={header.id}
                  style={{
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    letterSpacing: '0.03em',
                    textTransform: 'uppercase'
                  }}
                >
                  {header.isPlaceholder ? null : (
                    <div
                      className={classnames({
                        'flex items-center gap-1': true,
                        'cursor-pointer select-none': header.column.getCanSort()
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

          {table.getFilteredRowModel().rows.length === 0 ? (
            <tbody>
            <tr>
              <td
                colSpan={table.getVisibleFlatColumns().length}
                className='text-center'
              >
                <Box py={8} display='flex' flexDirection='column' alignItems='center' gap={1.5}>
                  <CustomAvatar skin='light' color='secondary' size={48}>
                    <i className='tabler-users-off text-2xl' />
                  </CustomAvatar>
                  <Typography variant='body1' fontWeight={600} color='text.primary'>
                    Tidak ada data peserta
                  </Typography>
                  <Typography variant='caption' color='text.secondary'>
                    Coba ubah kata kunci pencarian atau filter status verifikasi.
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
                className={classnames({
                  selected: row.getIsSelected()
                })}
                style={{ transition: 'background-color 160ms ease' }}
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
        count={visibleRowCount}
        rowsPerPage={table.getState().pagination.pageSize}
        page={table.getState().pagination.pageIndex}
        onPageChange={(_, page) => table.setPageIndex(page)}
      />

      <ParticipantFormDialog
        open={formDialogOpen}
        participant={editingParticipant}
        onClose={() => setFormDialogOpen(false)}
        onSaved={handleFormSaved}
      />
    </Card>
  )
}

export default ParticipantListTable
