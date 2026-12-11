'use client'

// React Imports
import { useCallback, useEffect, useMemo, useState } from 'react'

// Next Imports
import Link from 'next/link'

// MUI Imports
import Card from '@mui/material/Card'
import CardHeader from '@mui/material/CardHeader'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import Chip from '@mui/material/Chip'
import Checkbox from '@mui/material/Checkbox'
import IconButton from '@mui/material/IconButton'
import Tooltip from '@mui/material/Tooltip'
import { styled } from '@mui/material/styles'
import TablePagination from '@mui/material/TablePagination'
import type { TextFieldProps } from '@mui/material/TextField'
import MenuItem from '@mui/material/MenuItem'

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
import type { UsersType } from '@/types/apps/userTypes'

// Component Imports
import TableFilters from './TableFilters'
import AddUserDrawer from './AddUserDrawer'
import ChangeRoleDialog from './ChangeRoleDialog'
import ChangePasswordDialog from './ChangePasswordDialog'
import UserListTableSkeleton from './UserListTableSkeleton'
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

type UsersTypeWithAction = UsersType & {
  action?: string
}

type UserRoleType = {
  [key: string]: {
    icon: string
    color: ThemeColor
    label: string
  }
}

type UserStatusType = {
  [key: string]: ThemeColor
}

type UserAction = {
  text: string
  icon: string
  menuItemProps?: {
    className?: string
    onClick?: () => void
  }
}

type TableProps = {
  tableData?: UsersType[]
  currentUserId?: string | number | null
  loading?: boolean
  readOnly?: boolean
  detailBasePath?: string
  onDataChange?: (data: UsersType[]) => void
  onCreateUser?: (
    payload: Record<string, unknown>
  ) => Promise<{ ok: boolean; message: string; user?: UsersType }>
  onPatchUser?: (
    userId: string | number,
    payload: Record<string, unknown>
  ) => Promise<{ ok: boolean; message: string }>
  onRemoveUser?: (
    userId: string | number
  ) => Promise<{ ok: boolean; message: string }>
}

const Icon = styled('i')({})

const STRICT_ROLE_LABELS: Record<string, string> = {
  admin: 'Administrator',
  pegawai: 'Pegawai',
  pelatih: 'Pelatih',
  peserta: 'Peserta',
  mitra: 'Mitra'
}

const VALID_ROLES = new Set(Object.keys(STRICT_ROLE_LABELS))

const STRICT_PASSWORD_REGEX =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/

const formatPhone62 = (rawPhone?: string | null) => {
  const digits = String(rawPhone ?? '').replace(/\D/g, '')
  if (!digits) return '—'
  if (digits.startsWith('62')) return digits
  if (digits.startsWith('0')) return `62${digits.slice(1)}`

  return `62${digits}`
}

const fuzzyFilter: FilterFn<UsersTypeWithAction> = (row, _columnId, value, addMeta) => {
  const searchValue = String(value ?? '')
    .trim()
    .toLowerCase()

  if (!searchValue) {
    return true
  }

  const user = row.original
  const rawId = String(user.id ?? '')
  const shortCode = rawId.slice(-6).toUpperCase()
  const formattedPhone = formatPhone62(user.phone)

  const searchableText = [
    rawId,
    `USR-${shortCode}`,
    `#USR-${shortCode}`,
    user.fullName,
    user.username,
    user.email,
    user.phone,
    formattedPhone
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
    const timeout = setTimeout(() => {
      onChange(value)
    }, debounce)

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

const userRoleObj: UserRoleType = {
  admin: {
    icon: 'tabler-shield',
    color: 'error',
    label: 'Administrator'
  },
  pegawai: {
    icon: 'tabler-briefcase',
    color: 'info',
    label: 'Pegawai'
  },
  pelatih: {
    icon: 'tabler-chalkboard',
    color: 'success',
    label: 'Pelatih'
  },
  peserta: {
    icon: 'tabler-user',
    color: 'primary',
    label: 'Peserta'
  },
  mitra: {
    icon: 'tabler-building-community',
    color: 'warning',
    label: 'Mitra'
  }
}

const userStatusObj: UserStatusType = {
  active: 'success',
  pending: 'warning',
  inactive: 'secondary'
}

const userStatusLabel: Record<string, string> = {
  active: 'Aktif',
  pending: 'Menunggu',
  inactive: 'Nonaktif'
}

const formatUserId = (id: string | number) => {
  const clean = String(id ?? '').trim()
  if (/^\d+$/.test(clean)) {
    return `#USR-${clean.padStart(6, '0')}`
  }

  return `#USR-${clean.slice(-6).toUpperCase()}`
}

const getAvatar = ({
                     avatar,
                     fullName
                   }: Pick<UsersType, 'avatar' | 'fullName'>) => {
  if (avatar) {
    return <CustomAvatar src={avatar} size={34} />
  }

  return <CustomAvatar size={34}>{getInitials(fullName)}</CustomAvatar>
}

const UserListTable = ({
                         tableData,
                         currentUserId,
                         loading = false,
                         readOnly = false,
                         detailBasePath = '/admin/users',
                         onDataChange,
                         onCreateUser,
                         onPatchUser,
                         onRemoveUser
                       }: TableProps) => {
  const [addUserOpen, setAddUserOpen] = useState(false)
  const [editingUser, setEditingUser] = useState<UsersType | null>(null)

  const [roleDialogUser, setRoleDialogUser] = useState<UsersType | null>(null)
  const [selectedRole, setSelectedRole] = useState<string>('')
  const [isUpdatingRole, setIsUpdatingRole] = useState(false)

  const [passwordDialogUser, setPasswordDialogUser] = useState<UsersType | null>(null)
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false)

  const [rowSelection, setRowSelection] = useState({})
  const [data, setData] = useState<UsersType[]>(tableData ?? [])
  const [filteredData, setFilteredData] = useState<UsersType[]>(tableData ?? [])
  const [globalFilter, setGlobalFilter] = useState('')

  useEffect(() => {
    const nextData = tableData ?? []
    setData(nextData)
    setFilteredData(nextData)
  }, [tableData])

  const syncData = useCallback(
    (nextData: UsersType[]) => {
      setData(nextData)
      onDataChange?.(nextData)
    },
    [onDataChange]
  )

  const handleAddUser = useCallback(() => {
    setEditingUser(null)
    setAddUserOpen(true)
  }, [])

  const handleEditUser = useCallback((user: UsersType) => {
    setEditingUser(user)
    setAddUserOpen(true)
  }, [])

  const handleCloseUserDrawer = useCallback(() => {
    setAddUserOpen(false)
    setEditingUser(null)
  }, [])

  const showSuccessAlert = useCallback(async (title: string, text: string) => {
    await Swal.fire({
      title,
      text,
      icon: 'success',
      confirmButtonText: 'OK',
      confirmButtonColor: '#16805A'
    })
  }, [])

  const showErrorAlert = useCallback(async (title: string, text: string) => {
    await Swal.fire({
      title,
      text,
      icon: 'error',
      confirmButtonText: 'OK',
      confirmButtonColor: '#d32f2f'
    })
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

  // -------------------------------------------------------
  // Create & Update User (Database via onCreateUser / onPatchUser)
  // -------------------------------------------------------

  const handleCreateUserSubmit = useCallback(
    async (payload: Record<string, unknown>) => {
      if (onCreateUser) {
        return onCreateUser(payload)
      }

      const nextId =
        data.length > 0
          ? Math.max(...data.map(item => (typeof item.id === 'number' ? item.id : 0))) + 1
          : 1

      const createdUser: UsersType = {
        id: nextId,
        avatar: `/images/avatars/${Math.floor(Math.random() * 8) + 1}.png`,
        fullName: String(payload.fullName ?? ''),
        username: String(payload.username ?? ''),
        email: String(payload.email ?? ''),
        phone: String(payload.phone ?? ''),
        role: String(payload.role ?? 'peserta'),
        status: payload.status === 'pending' ? 'pending' : 'active',
        emailVerifiedAt: null,
        createdAt: new Date().toISOString()
      }

      syncData([...data, createdUser])
      return { ok: true, message: 'Pengguna berhasil ditambahkan.', user: createdUser }
    },
    [onCreateUser, data, syncData]
  )

  const handleUpdateUserSubmit = useCallback(
    async (userId: string | number, payload: Record<string, unknown>) => {
      if (onPatchUser) {
        return onPatchUser(userId, payload)
      }

      syncData(
        data.map(item => (String(item.id) === String(userId) ? { ...item, ...payload } : item))
      )

return { ok: true, message: 'Data pengguna berhasil diperbarui.' }
    },
    [onPatchUser, data, syncData]
  )

  // -------------------------------------------------------
  // Change Password (Modal + Strict Policy)
  // -------------------------------------------------------

  const handleOpenChangePassword = useCallback((user: UsersType) => {
    setPasswordDialogUser(user)
  }, [])

  const handleClosePasswordDialog = useCallback(() => {
    if (isUpdatingPassword) return
    setPasswordDialogUser(null)
  }, [isUpdatingPassword])

  const handleSubmitPasswordChange = useCallback(
    async (newPassword: string) => {
      if (!passwordDialogUser) return

      const trimmedPassword = newPassword.trim()
      if (!STRICT_PASSWORD_REGEX.test(trimmedPassword)) {
        await showErrorAlert(
          'Password tidak memenuhi aturan strict',
          'Password harus minimal 8 karakter dan mengandung huruf besar, huruf kecil, angka, serta simbol.'
        )
        return
      }

      const targetUser = passwordDialogUser
      setIsUpdatingPassword(true)

      try {
        if (onPatchUser) {
          const res = await onPatchUser(targetUser.id, { password: trimmedPassword })
          if (!res.ok) {
            await showErrorAlert('Gagal mengubah password', res.message)
            return
          }
        }

        setPasswordDialogUser(null)

        await showSuccessAlert(
          'Password berhasil diubah',
          `Password akun ${targetUser.fullName} telah diperbarui.`
        )
      } finally {
        setIsUpdatingPassword(false)
      }
    },
    [passwordDialogUser, onPatchUser, showErrorAlert, showSuccessAlert]
  )

  // -------------------------------------------------------
  // Change Role (Modal + Strict + Self Guard)
  // -------------------------------------------------------

  const handleOpenChangeRole = useCallback(
    async (user: UsersType) => {
      const isSelf =
        currentUserId !== undefined &&
        currentUserId !== null &&
        String(currentUserId).trim() !== '' &&
        String(user.id) === String(currentUserId)

      if (isSelf) {
        await showErrorAlert(
          'Aksi tidak diizinkan',
          'Anda tidak dapat mengubah peran akun Anda sendiri.'
        )
        return
      }

      setRoleDialogUser(user)
      setSelectedRole(VALID_ROLES.has(user.role) ? user.role : '')
    },
    [currentUserId, showErrorAlert]
  )

  const handleCloseRoleDialog = useCallback(() => {
    if (isUpdatingRole) return
    setRoleDialogUser(null)
    setSelectedRole('')
  }, [isUpdatingRole])

  const handleSubmitRoleChange = useCallback(async () => {
    if (!roleDialogUser) return

    const isSelf =
      currentUserId !== undefined &&
      currentUserId !== null &&
      String(currentUserId).trim() !== '' &&
      String(roleDialogUser.id) === String(currentUserId)

    if (isSelf) {
      await showErrorAlert(
        'Aksi tidak diizinkan',
        'Anda tidak dapat mengubah peran akun Anda sendiri.'
      )
      return
    }

    const nextRole = selectedRole.trim().toLowerCase()
    if (!VALID_ROLES.has(nextRole) || nextRole === roleDialogUser.role) {
      return
    }

    const nextLabel = STRICT_ROLE_LABELS[nextRole] ?? nextRole
    const targetUser = roleDialogUser

    setIsUpdatingRole(true)

    try {
      if (onPatchUser) {
        const res = await onPatchUser(targetUser.id, { role: nextRole })
        if (!res.ok) {
          await showErrorAlert('Gagal mengubah peran', res.message)
          return
        }
      } else {
        syncData(
          data.map(item => (item.id === targetUser.id ? { ...item, role: nextRole } : item))
        )
      }

      setRoleDialogUser(null)
      setSelectedRole('')

      await showSuccessAlert(
        'Peran berhasil diubah',
        `${targetUser.fullName} sekarang memiliki peran ${nextLabel}.`
      )
    } finally {
      setIsUpdatingRole(false)
    }
  }, [
    roleDialogUser,
    currentUserId,
    selectedRole,
    onPatchUser,
    syncData,
    data,
    showErrorAlert,
    showSuccessAlert
  ])

  const handleVerifyUser = useCallback(
    async (user: UsersType) => {
      const confirmed = await confirmAction({
        title: 'Verifikasi akun?',
        html: `
          Akun
          <strong>${user.fullName}</strong>
          akan ditandai sebagai
          terverifikasi.
          <br /><br />
          <span style="font-size:13px">
            Verifikasi akun tidak mengubah status aktif akun.
          </span>
        `,
        confirmButtonText: 'Ya, verifikasi'
      })

      if (!confirmed) {
        return
      }

      const verifiedAt = new Date().toISOString()

      if (onPatchUser) {
        const res = await onPatchUser(user.id, { verifyNow: true })
        if (!res.ok) {
          await showErrorAlert('Gagal memverifikasi akun', res.message)
          return
        }
      } else {
        syncData(
          data.map(item =>
            item.id === user.id ? { ...item, emailVerifiedAt: verifiedAt } : item
          )
        )
      }

      await showSuccessAlert(
        'Berhasil diverifikasi',
        `Akun ${user.fullName} telah diverifikasi.`
      )
    },
    [data, syncData, onPatchUser, confirmAction, showSuccessAlert, showErrorAlert]
  )

  const handleActivateUser = useCallback(
    async (user: UsersType) => {
      const confirmed = await confirmAction({
        title: 'Aktifkan akun?',
        html: `
          Akun
          <strong>${user.fullName}</strong>
          akan diubah menjadi
          <strong>Aktif</strong>.
        `,
        confirmButtonText: 'Ya, aktifkan',
        confirmButtonColor: '#16805A'
      })

      if (!confirmed) {
        return
      }

      if (onPatchUser) {
        const res = await onPatchUser(user.id, { status: 'active' })
        if (!res.ok) {
          await showErrorAlert('Gagal mengaktifkan akun', res.message)
          return
        }
      } else {
        syncData(
          data.map(item => (item.id === user.id ? { ...item, status: 'active' } : item))
        )
      }

      await showSuccessAlert('Akun diaktifkan', `Akun ${user.fullName} sekarang aktif.`)
    },
    [data, syncData, onPatchUser, confirmAction, showSuccessAlert, showErrorAlert]
  )

  const handleDeactivateUser = useCallback(
    async (user: UsersType) => {
      const confirmed = await confirmAction({
        title: 'Nonaktifkan akun?',
        html: `
          Anda yakin ingin
          menonaktifkan akun
          <strong>${user.fullName}</strong>?
          <br /><br />
          Status akun akan berubah menjadi
          <strong>Nonaktif</strong>.
        `,
        confirmButtonText: 'Ya, nonaktifkan',
        confirmButtonColor: '#ed6c02'
      })

      if (!confirmed) {
        return
      }

      if (onPatchUser) {
        const res = await onPatchUser(user.id, { status: 'inactive' })
        if (!res.ok) {
          await showErrorAlert('Gagal menonaktifkan akun', res.message)
          return
        }
      } else {
        syncData(
          data.map(item => (item.id === user.id ? { ...item, status: 'inactive' } : item))
        )
      }

      await showSuccessAlert(
        'Akun dinonaktifkan',
        `Akun ${user.fullName} sekarang berstatus nonaktif.`
      )
    },
    [data, syncData, onPatchUser, confirmAction, showSuccessAlert, showErrorAlert]
  )

  const handleDeleteUser = useCallback(
    async (user: UsersType) => {
      const confirmed = await confirmAction({
        title: 'Hapus akun?',
        html: `
          Akun
          <strong>${user.fullName}</strong>
          akan dihapus dari daftar pengguna.
          <br /><br />
          <strong>
            Tindakan ini tidak dapat dibatalkan.
          </strong>
        `,
        confirmButtonText: 'Ya, hapus akun',
        confirmButtonColor: '#d32f2f'
      })

      if (!confirmed) {
        return
      }

      if (onRemoveUser) {
        const res = await onRemoveUser(user.id)
        if (!res.ok) {
          await showErrorAlert('Gagal menghapus akun', res.message)
          return
        }
      } else {
        syncData(data.filter(item => item.id !== user.id))
      }

      await showSuccessAlert('Akun dihapus', `Akun ${user.fullName} berhasil dihapus.`)
    },
    [data, syncData, onRemoveUser, confirmAction, showSuccessAlert, showErrorAlert]
  )

  const handleExportCsv = useCallback(() => {
    const rowsToExport = filteredData.length > 0 ? filteredData : data
    if (!rowsToExport.length) return

    const headers = ['ID', 'Nama Lengkap', 'Username', 'Email', 'No HP', 'Role', 'Status', 'Terdaftar']
    const escapeCsv = (val: unknown) => {
      const str = String(val ?? '')
      return `"${str.replace(/"/g, '""')}"`
    }

    const lines = [
      headers.map(escapeCsv).join(','),
      ...rowsToExport.map(u =>
        [
          formatUserId(u.id),
          u.fullName,
          u.username,
          u.email,
          formatPhone62(u.phone),
          STRICT_ROLE_LABELS[u.role] ?? u.role,
          userStatusLabel[u.status] ?? u.status,
          new Date(u.createdAt).toLocaleDateString('id-ID')
        ]
          .map(escapeCsv)
          .join(',')
      )
    ]

    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.setAttribute('download', `users-${new Date().toISOString().slice(0, 10)}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }, [filteredData, data])

  const getUserActions = useCallback(
    (user: UsersType): UserAction[] => {
      const isSelf =
        currentUserId !== undefined &&
        currentUserId !== null &&
        String(currentUserId).trim() !== '' &&
        String(user.id) === String(currentUserId)

      const actions: UserAction[] = [
        {
          text: 'Edit Pengguna',
          icon: 'tabler-edit',
          menuItemProps: {
            onClick: () => handleEditUser(user)
          }
        },
        {
          text: 'Ubah Password',
          icon: 'tabler-lock-password',
          menuItemProps: {
            onClick: () => handleOpenChangePassword(user)
          }
        }
      ]

      if (!isSelf) {
        actions.push({
          text: 'Ubah Role',
          icon: 'tabler-user-cog',
          menuItemProps: {
            onClick: () => handleOpenChangeRole(user)
          }
        })
      }

      if (!user.emailVerifiedAt) {
        actions.push({
          text: 'Verifikasi Akun',
          icon: 'tabler-user-check',
          menuItemProps: {
            className: 'flex items-center gap-2 text-success',
            onClick: () => handleVerifyUser(user)
          }
        })
      }

      if (user.status === 'active') {
        actions.push({
          text: 'Nonaktifkan Akun',
          icon: 'tabler-user-off',
          menuItemProps: {
            className: 'flex items-center gap-2 text-warning',
            onClick: () => handleDeactivateUser(user)
          }
        })
      }

      if (user.status === 'pending' || user.status === 'inactive') {
        actions.push({
          text: 'Aktifkan Akun',
          icon: 'tabler-user-check',
          menuItemProps: {
            className: 'flex items-center gap-2 text-success',
            onClick: () => handleActivateUser(user)
          }
        })
      }

      actions.push({
        text: 'Hapus Akun',
        icon: 'tabler-trash',
        menuItemProps: {
          className: 'flex items-center gap-2 text-error',
          onClick: () => handleDeleteUser(user)
        }
      })

      return actions
    },
    [
      currentUserId,
      handleEditUser,
      handleOpenChangePassword,
      handleOpenChangeRole,
      handleVerifyUser,
      handleActivateUser,
      handleDeactivateUser,
      handleDeleteUser
    ]
  )

  const columnHelper = createColumnHelper<UsersTypeWithAction>()

  const columns = useMemo<ColumnDef<UsersTypeWithAction, any>[]>(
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
        header: 'ID',
        cell: ({ row }) => (
          <Typography
            variant='body2'
            color='text.secondary'
            className='font-medium whitespace-nowrap'
          >
            {formatUserId(row.original.id)}
          </Typography>
        )
      }),
      columnHelper.accessor('fullName', {
        header: 'Pengguna',
        cell: ({ row }) => (
          <div className='flex items-center gap-4 min-is-[220px]'>
            {getAvatar({
              avatar: row.original.avatar,
              fullName: row.original.fullName
            })}

            <div className='flex flex-col'>
              <Typography color='text.primary' className='font-medium'>
                {row.original.fullName}
              </Typography>

              <Typography variant='body2'>@{row.original.username}</Typography>
            </div>
          </div>
        )
      }),
      columnHelper.accessor('email', {
        header: 'Kontak',
        cell: ({ row }) => (
          <div className='flex flex-col min-is-[220px]'>
            <Typography
              color='text.primary'
              className='font-medium truncate max-is-[260px]'
              title={row.original.email}
            >
              {row.original.email}
            </Typography>

            <Typography variant='body2'>{formatPhone62(row.original.phone)}</Typography>
          </div>
        )
      }),
      columnHelper.accessor('role', {
        header: 'Role',
        cell: ({ row }) => {
          const role = userRoleObj[row.original.role]

          return (
            <div className='flex items-center gap-2 whitespace-nowrap'>
              <Icon
                className={role?.icon ?? 'tabler-user'}
                sx={{
                  color: `var(--mui-palette-${role?.color ?? 'primary'}-main)`
                }}
              />

              <Typography color='text.primary'>
                {role?.label ?? row.original.role}
              </Typography>
            </div>
          )
        }
      }),
      columnHelper.accessor('status', {
        header: 'Status',
        cell: ({ row }) => (
          <Chip
            variant='tonal'
            label={userStatusLabel[row.original.status] ?? row.original.status}
            size='small'
            color={userStatusObj[row.original.status] ?? 'secondary'}
          />
        )
      }),
      columnHelper.accessor('emailVerifiedAt', {
        header: 'Verifikasi',
        cell: ({ row }) => {
          const isVerified = Boolean(row.original.emailVerifiedAt)

          return (
            <Chip
              variant='tonal'
              size='small'
              color={isVerified ? 'success' : 'warning'}
              icon={<i className={isVerified ? 'tabler-circle-check' : 'tabler-clock'} />}
              label={isVerified ? 'Terverifikasi' : 'Belum'}
            />
          )
        }
      }),
      columnHelper.accessor('createdAt', {
        header: 'Terdaftar',
        cell: ({ row }) => (
          <Typography variant='body2' className='whitespace-nowrap'>
            {new Date(row.original.createdAt).toLocaleDateString('id-ID', {
              day: '2-digit',
              month: 'short',
              year: 'numeric'
            })}
          </Typography>
        )
      }),
      columnHelper.display({
        id: 'action',
        header: 'Aksi',
        cell: ({ row }) => {
          const user = row.original

          return (
            <div className='flex items-center justify-end gap-1'>
              <Tooltip title='Lihat detail'>
                <IconButton size='small' component={Link} href={`${detailBasePath}/${user.id}`}>
                  <i className='tabler-eye text-textSecondary' />
                </IconButton>
              </Tooltip>

              {!readOnly && (
                <OptionMenu
                  iconButtonProps={{ size: 'small' }}
                  iconClassName='text-textSecondary'
                  options={getUserActions(user)}
                />
              )}
            </div>
          )
        },
        enableSorting: false
      })
    ],
    [detailBasePath, getUserActions, readOnly]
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
    return <UserListTableSkeleton rows={5} />
  }

  return (
    <>
      <Card>
        <CardHeader title='Filter Pengguna' className='pbe-4' />

        <TableFilters setData={setFilteredData} tableData={data} />

        <div className='flex justify-between flex-col items-start md:flex-row md:items-center p-6 border-bs gap-4'>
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

          <div className='flex flex-col sm:flex-row max-sm:is-full items-start sm:items-center gap-4'>
            <DebouncedInput
              value={globalFilter ?? ''}
              onChange={value => {
                setGlobalFilter(String(value))
              }}
              placeholder='Cari nama, username, email, no. HP, atau ID...'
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

            {!readOnly && (
              <Button
                variant='contained'
                startIcon={<i className='tabler-plus' />}
                onClick={handleAddUser}
                className='max-sm:is-full'
              >
                Tambah Pengguna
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
                <td
                  colSpan={table.getVisibleFlatColumns().length}
                  className='text-center'
                >
                  Belum ada data pengguna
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
          onPageChange={(_, page) => {
            table.setPageIndex(page)
          }}
        />
      </Card>

      <ChangePasswordDialog
        open={Boolean(passwordDialogUser)}
        user={passwordDialogUser}
        isSubmitting={isUpdatingPassword}
        onClose={handleClosePasswordDialog}
        onSubmit={handleSubmitPasswordChange}
      />

      <ChangeRoleDialog
        open={Boolean(roleDialogUser)}
        user={roleDialogUser}
        selectedRole={selectedRole}
        currentUserId={currentUserId}
        allowedRoles={Array.from(VALID_ROLES)}
        isSubmitting={isUpdatingRole}
        onRoleChange={setSelectedRole}
        onClose={handleCloseRoleDialog}
        onSubmit={handleSubmitRoleChange}
      />

      <AddUserDrawer
        open={addUserOpen}
        handleClose={handleCloseUserDrawer}
        userData={data}
        setData={syncData}
        user={editingUser}
        onCreateUser={handleCreateUserSubmit as any}
        onUpdateUser={handleUpdateUserSubmit as any}
      />
    </>
  )
}

export default UserListTable
