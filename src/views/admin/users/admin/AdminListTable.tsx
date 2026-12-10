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
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogContentText from '@mui/material/DialogContentText'
import DialogActions from '@mui/material/DialogActions'
import CircularProgress from '@mui/material/CircularProgress'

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
  getPaginationRowModel,
  getSortedRowModel
} from '@tanstack/react-table'
import type { ColumnDef, FilterFn } from '@tanstack/react-table'
import type { RankingInfo } from '@tanstack/match-sorter-utils'

// Type Imports
import type { UsersType } from '@/types/apps/userTypes'

// Hook Imports
import { useAdminManagement } from '@/hooks/admin/useAdminManagement'

// Component Imports
import AddUserDrawer from '../all/AddUserDrawer'
import ChangeRoleDialog from '../all/ChangeRoleDialog'
import ChangePasswordDialog from '../all/ChangePasswordDialog'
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

type AdminTypeWithAction = UsersType & {
  action?: string
}

type AdminAction = {
  text: string
  icon: string
  menuItemProps?: {
    className?: string
    onClick?: () => void
  }
}

type AdminListTableProps = {
  adminData?: UsersType[]
  primaryAdminId?: string | number | null
  currentUserId?: string | number | null
  onDataChange?: (data: UsersType[]) => void
}

const Icon = styled('i')({})

const STRICT_ROLE_LABELS: Record<string, string> = {
  admin: 'Administrator',
  pegawai: 'Pegawai',
  pelatih: 'Pelatih',
  peserta: 'Peserta',
  mitra: 'Mitra'
}

const STRICT_PASSWORD_REGEX =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/

const isSameId = (a?: string | number | null, b?: string | number | null) => {
  if (a === undefined || a === null || b === undefined || b === null) return false
  return String(a).trim() !== '' && String(a).trim() === String(b).trim()
}

const fuzzyFilter: FilterFn<AdminTypeWithAction> = (row, _columnId, value, addMeta) => {
  const searchValue = String(value ?? '')
    .trim()
    .toLowerCase()

  if (!searchValue) return true

  const admin = row.original
  const rawId = String(admin.id ?? '')
  const shortCode = rawId.slice(-4).toUpperCase()

  const searchableText = [
    rawId,
    `ADM-${shortCode}`,
    `#ADM-${shortCode}`,
    admin.fullName,
    admin.username,
    admin.email,
    admin.phone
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
      onChange={event => setValue(event.target.value)}
    />
  )
}

const formatAdminId = (id: string | number) => {
  const clean = String(id ?? '').trim()
  if (/^\d+$/.test(clean)) {
    return `#ADM-${clean.padStart(4, '0')}`
  }

  return `#ADM-${clean.slice(-4).toUpperCase()}`
}

const getAvatar = ({ avatar, fullName }: Pick<UsersType, 'avatar' | 'fullName'>) => {
  if (avatar) {
    return <CustomAvatar src={avatar} size={38} />
  }

  return (
    <CustomAvatar size={38} color='primary'>
      {getInitials(fullName)}
    </CustomAvatar>
  )
}

const AdminListTable = ({
                          adminData,
                          primaryAdminId,
                          currentUserId,
                          onDataChange
                        }: AdminListTableProps) => {
  const {
    admins: data,
    setAdmins: setData,
    activePrimaryId,
    primaryAdmin,
    transferCandidates,
    canTransferOwnership,
    canManageCriticalOnTarget,
    isMutating,
    createAdmin,
    patchAdmin,
    deleteAdmin,
    transferPrimaryAdmin
  } = useAdminManagement({
    initialData: adminData,
    primaryAdminId,
    currentUserId,
    onDataChange
  })

  const [addUserOpen, setAddUserOpen] = useState(false)
  const [editingUser, setEditingUser] = useState<UsersType | null>(null)

  const [roleDialogOpen, setRoleDialogOpen] = useState(false)
  const [roleUser, setRoleUser] = useState<UsersType | null>(null)
  const [selectedRole, setSelectedRole] = useState('admin')

  const [passwordDialogOpen, setPasswordDialogOpen] = useState(false)
  const [passwordUser, setPasswordUser] = useState<UsersType | null>(null)

  const [transferDialogOpen, setTransferDialogOpen] = useState(false)
  const [transferTargetId, setTransferTargetId] = useState<string>('')

  const [rowSelection, setRowSelection] = useState({})
  const [globalFilter, setGlobalFilter] = useState('')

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

  const handleAddAdmin = useCallback(() => {
    setEditingUser(null)
    setAddUserOpen(true)
  }, [])

  const handleEditAdmin = useCallback((user: UsersType) => {
    setEditingUser(user)
    setAddUserOpen(true)
  }, [])

  const handleCloseUserDrawer = useCallback(() => {
    setAddUserOpen(false)
    setEditingUser(null)
  }, [])

  const handleOpenTransferDialog = useCallback(async () => {
    if (!canTransferOwnership) {
      await showErrorAlert(
        'Aksi tidak diizinkan',
        'Hanya Administrator Utama yang dapat mentransfer kepemilikan akun utama.'
      )
      return
    }
    setTransferTargetId(String(transferCandidates[0]?.id ?? ''))
    setTransferDialogOpen(true)
  }, [canTransferOwnership, transferCandidates, showErrorAlert])

  const handleCloseTransferDialog = useCallback(() => {
    if (isMutating) return
    setTransferDialogOpen(false)
    setTransferTargetId('')
  }, [isMutating])

  const handleConfirmTransferOwnership = useCallback(async () => {
    if (!primaryAdmin || !transferTargetId || !canTransferOwnership) return

    const targetAdmin = transferCandidates.find(
      item => String(item.id) === String(transferTargetId)
    )
    if (!targetAdmin) return

    const confirmed = await confirmAction({
      title: 'Transfer kepemilikan Admin Utama?',
      html: `
        Kepemilikan <strong>Administrator Utama</strong> akan dipindahkan dari
        <strong>${primaryAdmin.fullName}</strong> kepada
        <strong>${targetAdmin.fullName}</strong>.
        <br /><br />
        <span style="font-size:13px">
          Hanya ada <strong>satu</strong> Administrator Utama.
        </span>
      `,
      confirmButtonText: 'Ya, transfer kepemilikan',
      confirmButtonColor: '#16805A'
    })

    if (!confirmed) return

    const res = await transferPrimaryAdmin(targetAdmin.id)
    if (!res.ok) {
      await showErrorAlert('Gagal mentransfer kepemilikan', res.message)
      return
    }

    setTransferDialogOpen(false)
    setTransferTargetId('')
    await showSuccessAlert(
      'Kepemilikan berhasil ditransfer',
      `${targetAdmin.fullName} kini resmi menjadi Administrator Utama.`
    )
  }, [
    primaryAdmin,
    transferTargetId,
    canTransferOwnership,
    transferCandidates,
    confirmAction,
    transferPrimaryAdmin,
    showErrorAlert,
    showSuccessAlert
  ])

  const handleOpenRoleDialog = useCallback(
    async (user: UsersType) => {
      if (isSameId(user.id, activePrimaryId)) {
        await showErrorAlert('Aksi dilindungi', 'Peran Administrator Utama tidak dapat diubah.')
        return
      }
      setRoleUser(user)
      setSelectedRole(user.role)
      setRoleDialogOpen(true)
    },
    [activePrimaryId, showErrorAlert]
  )

  const handleCloseRoleDialog = useCallback(() => {
    setRoleDialogOpen(false)
    setRoleUser(null)
    setSelectedRole('admin')
  }, [])

  const handleSaveRole = useCallback(async () => {
    if (!roleUser || !selectedRole) return

    if (isSameId(roleUser.id, activePrimaryId)) {
      handleCloseRoleDialog()
      await showErrorAlert('Aksi dilindungi', 'Peran Administrator Utama tidak dapat diubah.')
      return
    }

    if (selectedRole === roleUser.role) {
      handleCloseRoleDialog()
      return
    }

    const roleLabel = STRICT_ROLE_LABELS[selectedRole] ?? selectedRole
    const confirmed = await confirmAction({
      title: 'Simpan perubahan role?',
      html: `Role pengguna <strong>${roleUser.fullName}</strong> akan diubah menjadi <strong>${roleLabel}</strong>.`,
      confirmButtonText: 'Ya, ubah role'
    })

    if (!confirmed) return

    const res = await patchAdmin(roleUser.id, { role: selectedRole })
    if (!res.ok) {
      await showErrorAlert('Gagal mengubah role', res.message)
      return
    }

    handleCloseRoleDialog()
    await showSuccessAlert(
      'Role berhasil diubah',
      `${roleUser.fullName} sekarang memiliki role ${roleLabel}.`
    )
  }, [
    roleUser,
    selectedRole,
    activePrimaryId,
    patchAdmin,
    confirmAction,
    showErrorAlert,
    showSuccessAlert,
    handleCloseRoleDialog
  ])

  const handleOpenPasswordDialog = useCallback(
    async (user: UsersType) => {
      if (!canManageCriticalOnTarget(user)) {
        await showErrorAlert(
          'Aksi dilindungi',
          'Password Administrator Utama tidak dapat direset oleh administrator lain.'
        )
        return
      }
      setPasswordUser(user)
      setPasswordDialogOpen(true)
    },
    [canManageCriticalOnTarget, showErrorAlert]
  )

  const handleClosePasswordDialog = useCallback(() => {
    setPasswordDialogOpen(false)
    setPasswordUser(null)
  }, [])

  const handleSavePassword = useCallback(
    async (password: string) => {
      if (!passwordUser) return

      if (!canManageCriticalOnTarget(passwordUser)) {
        handleClosePasswordDialog()
        await showErrorAlert(
          'Aksi dilindungi',
          'Password Administrator Utama tidak dapat direset oleh administrator lain.'
        )
        return
      }

      const trimmedPassword = password.trim()
      if (!STRICT_PASSWORD_REGEX.test(trimmedPassword)) {
        await showErrorAlert(
          'Password tidak memenuhi aturan strict',
          'Password harus minimal 8 karakter dan mengandung huruf besar, huruf kecil, angka, serta simbol.'
        )
        return
      }

      const confirmed = await confirmAction({
        title: 'Ubah password?',
        html: `Password akun <strong>${passwordUser.fullName}</strong> akan diubah.`,
        confirmButtonText: 'Ya, ubah password'
      })

      if (!confirmed) return

      const res = await patchAdmin(passwordUser.id, { password: trimmedPassword })
      if (!res.ok) {
        await showErrorAlert('Gagal mengubah password', res.message)
        return
      }

      const userName = passwordUser.fullName
      handleClosePasswordDialog()
      await showSuccessAlert(
        'Password berhasil diubah',
        `Password akun ${userName} berhasil diperbarui.`
      )
    },
    [
      passwordUser,
      canManageCriticalOnTarget,
      patchAdmin,
      confirmAction,
      handleClosePasswordDialog,
      showErrorAlert,
      showSuccessAlert
    ]
  )

  const handleActivateAdmin = useCallback(
    async (user: UsersType) => {
      const confirmed = await confirmAction({
        title: 'Aktifkan administrator?',
        html: `Akun administrator <strong>${user.fullName}</strong> akan diaktifkan kembali.`,
        confirmButtonText: 'Ya, aktifkan'
      })
      if (!confirmed) return

      const res = await patchAdmin(user.id, { status: 'active' })
      if (!res.ok) {
        await showErrorAlert('Gagal mengaktifkan administrator', res.message)
        return
      }
      await showSuccessAlert('Administrator diaktifkan', `${user.fullName} sekarang aktif.`)
    },
    [patchAdmin, confirmAction, showErrorAlert, showSuccessAlert]
  )

  const handleDeactivateAdmin = useCallback(
    async (user: UsersType) => {
      if (isSameId(user.id, activePrimaryId)) {
        await showErrorAlert('Aksi dilindungi', 'Administrator Utama tidak dapat dinonaktifkan.')
        return
      }

      const confirmed = await confirmAction({
        title: 'Nonaktifkan administrator?',
        html: `Administrator <strong>${user.fullName}</strong> akan dinonaktifkan.`,
        confirmButtonText: 'Ya, nonaktifkan',
        confirmButtonColor: '#ed6c02'
      })
      if (!confirmed) return

      const res = await patchAdmin(user.id, { status: 'inactive' })
      if (!res.ok) {
        await showErrorAlert('Gagal menonaktifkan administrator', res.message)
        return
      }
      await showSuccessAlert(
        'Administrator dinonaktifkan',
        `${user.fullName} sekarang berstatus nonaktif.`
      )
    },
    [activePrimaryId, patchAdmin, confirmAction, showErrorAlert, showSuccessAlert]
  )

  const handleDeleteAdmin = useCallback(
    async (user: UsersType) => {
      if (isSameId(user.id, activePrimaryId)) {
        await showErrorAlert(
          'Aksi dilindungi',
          'Akun Administrator Utama tidak dapat dihapus.'
        )
        return
      }

      const confirmed = await confirmAction({
        title: 'Hapus administrator?',
        html: `
          Akun administrator <strong>${user.fullName}</strong> akan dihapus.
          <br /><br />
          <strong>Tindakan ini tidak dapat dibatalkan.</strong>
        `,
        confirmButtonText: 'Ya, hapus administrator',
        confirmButtonColor: '#d32f2f'
      })
      if (!confirmed) return

      const res = await deleteAdmin(user.id)
      if (!res.ok) {
        await showErrorAlert('Gagal menghapus administrator', res.message)
        return
      }
      await showSuccessAlert('Administrator dihapus', `Akun ${user.fullName} berhasil dihapus.`)
    },
    [activePrimaryId, deleteAdmin, confirmAction, showErrorAlert, showSuccessAlert]
  )

  const getAdminActions = useCallback(
    (user: UsersType): AdminAction[] => {
      const isPrimary = isSameId(user.id, activePrimaryId)
      const canResetPassword = canManageCriticalOnTarget(user)

      const actions: AdminAction[] = [
        {
          text: 'Edit Administrator',
          icon: 'tabler-edit',
          menuItemProps: { onClick: () => handleEditAdmin(user) }
        }
      ]

      if (canResetPassword) {
        actions.push({
          text: 'Ubah Password',
          icon: 'tabler-lock-password',
          menuItemProps: { onClick: () => handleOpenPasswordDialog(user) }
        })
      }

      if (isPrimary && canTransferOwnership) {
        actions.push({
          text: 'Transfer Kepemilikan',
          icon: 'tabler-shield-share',
          menuItemProps: {
            className: 'flex items-center gap-2 text-primary',
            onClick: handleOpenTransferDialog
          }
        })
      }

      if (!isPrimary) {
        actions.push({
          text: 'Ubah Role',
          icon: 'tabler-user-cog',
          menuItemProps: { onClick: () => handleOpenRoleDialog(user) }
        })

        if (user.status === 'active') {
          actions.push({
            text: 'Nonaktifkan Administrator',
            icon: 'tabler-user-off',
            menuItemProps: {
              className: 'flex items-center gap-2 text-warning',
              onClick: () => handleDeactivateAdmin(user)
            }
          })
        } else {
          actions.push({
            text: 'Aktifkan Administrator',
            icon: 'tabler-user-check',
            menuItemProps: {
              className: 'flex items-center gap-2 text-success',
              onClick: () => handleActivateAdmin(user)
            }
          })
        }

        actions.push({
          text: 'Hapus Administrator',
          icon: 'tabler-trash',
          menuItemProps: {
            className: 'flex items-center gap-2 text-error',
            onClick: () => handleDeleteAdmin(user)
          }
        })
      }

      return actions
    },
    [
      activePrimaryId,
      canManageCriticalOnTarget,
      canTransferOwnership,
      handleEditAdmin,
      handleOpenPasswordDialog,
      handleOpenTransferDialog,
      handleOpenRoleDialog,
      handleActivateAdmin,
      handleDeactivateAdmin,
      handleDeleteAdmin
    ]
  )

  const columnHelper = createColumnHelper<AdminTypeWithAction>()

  const columns = useMemo<ColumnDef<AdminTypeWithAction, any>[]>(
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
        cell: ({ row }) => {
          const isPrimary = isSameId(row.original.id, activePrimaryId)
          return (
            <Checkbox
              checked={row.getIsSelected()}
              disabled={!row.getCanSelect() || isPrimary}
              indeterminate={row.getIsSomeSelected()}
              onChange={row.getToggleSelectedHandler()}
            />
          )
        },
        enableSorting: false
      },
      columnHelper.accessor('id', {
        header: 'Admin ID',
        cell: ({ row }) => (
          <Typography
            variant='body2'
            color='text.secondary'
            className='font-medium whitespace-nowrap'
          >
            {formatAdminId(row.original.id)}
          </Typography>
        )
      }),
      columnHelper.accessor('fullName', {
        header: 'Administrator',
        cell: ({ row }) => {
          const isPrimary = isSameId(row.original.id, activePrimaryId)
          return (
            <div className='flex items-center gap-4 min-is-[250px]'>
              {getAvatar({ avatar: row.original.avatar, fullName: row.original.fullName })}
              <div className='flex min-w-0 flex-col'>
                <div className='flex items-center gap-2'>
                  <Typography color='text.primary' className='font-medium'>
                    {row.original.fullName}
                  </Typography>
                  {isPrimary && (
                    <Tooltip title='Administrator Utama (Hanya Satu Akun)'>
                      <Chip
                        size='small'
                        variant='tonal'
                        color='error'
                        icon={<i className='tabler-shield-lock' />}
                        label='Utama'
                      />
                    </Tooltip>
                  )}
                </div>
                <Typography variant='body2'>@{row.original.username}</Typography>
              </div>
            </div>
          )
        }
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
            <Typography variant='body2' color='text.secondary'>
              {row.original.phone}
            </Typography>
          </div>
        )
      }),
      columnHelper.accessor('status', {
        header: 'Status Akun',
        cell: ({ row }) => {
          const status = row.original.status
          const isActive = status === 'active'
          const isPending = status === 'pending'

          return (
            <Chip
              variant='tonal'
              size='small'
              color={isActive ? 'success' : isPending ? 'warning' : 'secondary'}
              icon={
                <i
                  className={
                    isActive
                      ? 'tabler-circle-check'
                      : isPending
                        ? 'tabler-clock'
                        : 'tabler-ban'
                  }
                />
              }
              label={isActive ? 'Aktif' : isPending ? 'Menunggu' : 'Nonaktif'}
            />
          )
        }
      }),
      columnHelper.accessor('emailVerifiedAt', {
        header: 'Email',
        cell: ({ row }) => {
          const verified = Boolean(row.original.emailVerifiedAt)
          return (
            <Chip
              variant='tonal'
              size='small'
              color={verified ? 'success' : 'secondary'}
              icon={<i className={verified ? 'tabler-mail-check' : 'tabler-mail-off'} />}
              label={verified ? 'Terverifikasi' : 'Belum'}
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
          const isPrimary = isSameId(user.id, activePrimaryId)

          return (
            <div className='flex items-center justify-end gap-1'>
              <Tooltip title='Lihat detail'>
                <IconButton size='small' component={Link} href={`/admin/users/${user.id}`}>
                  <i className='tabler-eye text-textSecondary' />
                </IconButton>
              </Tooltip>

              {isPrimary && (
                <Tooltip title='Administrator utama dilindungi'>
                  <IconButton size='small' color='error'>
                    <i className='tabler-shield-lock' />
                  </IconButton>
                </Tooltip>
              )}

              <OptionMenu
                iconButtonProps={{ size: 'small' }}
                iconClassName='text-textSecondary'
                options={getAdminActions(user)}
              />
            </div>
          )
        },
        enableSorting: false
      })
    ],
    [activePrimaryId, getAdminActions]
  )

  const table = useReactTable({
    data,
    columns,
    getRowId: row => String(row.id),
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

  return (
    <>
      <Card>
        <CardHeader
          title='Daftar Administrator'
          subheader='Kelola akun administrator dan hak akses pengelolaan sistem DISKOP.'
          action={
            <div className='flex flex-wrap items-center gap-2'>
              {canTransferOwnership && (
                <Button
                  variant='tonal'
                  color='warning'
                  disabled={isMutating}
                  startIcon={<i className='tabler-shield-share' />}
                  onClick={handleOpenTransferDialog}
                >
                  Transfer Admin Utama
                </Button>
              )}

              <Button
                variant='contained'
                disabled={isMutating}
                startIcon={<i className='tabler-plus' />}
                onClick={handleAddAdmin}
              >
                Tambah Administrator
              </Button>
            </div>
          }
        />

        <div className='flex justify-between flex-col items-start md:flex-row md:items-center p-6 border-bs gap-4'>
          <CustomTextField
            select
            value={table.getState().pagination.pageSize}
            onChange={event => {
              table.setPageSize(Number(event.target.value))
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
              placeholder='Cari administrator, username, email, no. HP, atau ID...'
              className='max-sm:is-full'
            />

            <Button
              color='secondary'
              variant='tonal'
              startIcon={<i className='tabler-upload' />}
              className='max-sm:is-full'
            >
              Export
            </Button>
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
                <td colSpan={table.getVisibleFlatColumns().length} className='text-center'>
                  <div className='flex flex-col items-center justify-center gap-2 py-8'>
                    <i className='tabler-shield-off text-3xl text-textSecondary' />
                    <Typography color='text.primary' className='font-medium'>
                      Belum ada administrator
                    </Typography>
                    <Typography variant='body2' color='text.secondary'>
                      Administrator yang terdaftar akan muncul di sini.
                    </Typography>
                  </div>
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
          onPageChange={(_, page) => {
            table.setPageIndex(page)
          }}
        />
      </Card>

      <Dialog
        open={transferDialogOpen}
        onClose={handleCloseTransferDialog}
        maxWidth='xs'
        fullWidth
      >
        <DialogTitle>Transfer Kepemilikan Admin Utama</DialogTitle>
        <DialogContent className='flex flex-col gap-4 pt-2'>
          <DialogContentText>
            Pilih administrator tujuan untuk menjadi <strong>Administrator Utama</strong> baru.
            Hanya ada satu Administrator Utama pada sistem.
          </DialogContentText>

          <CustomTextField
            select
            fullWidth
            label='Administrator Tujuan'
            value={transferTargetId}
            disabled={isMutating}
            onChange={e => setTransferTargetId(String(e.target.value))}
          >
            {transferCandidates.map(candidate => (
              <MenuItem key={candidate.id} value={String(candidate.id)}>
                {candidate.fullName} (@{candidate.username})
              </MenuItem>
            ))}
          </CustomTextField>
        </DialogContent>
        <DialogActions>
          <Button
            variant='tonal'
            color='secondary'
            disabled={isMutating}
            onClick={handleCloseTransferDialog}
          >
            Batal
          </Button>
          <Button
            variant='contained'
            color='primary'
            disabled={isMutating || !transferTargetId}
            startIcon={
              isMutating ? (
                <CircularProgress size={16} color='inherit' />
              ) : (
                <i className='tabler-shield-share' />
              )
            }
            onClick={handleConfirmTransferOwnership}
          >
            {isMutating ? 'Memproses...' : 'Lanjutkan'}
          </Button>
        </DialogActions>
      </Dialog>

      <AddUserDrawer
        open={addUserOpen}
        handleClose={handleCloseUserDrawer}
        userData={data}
        setData={setData}
        user={editingUser}
        onCreateUser={createAdmin}
        onUpdateUser={patchAdmin}
      />

      <ChangeRoleDialog
        open={roleDialogOpen}
        user={roleUser}
        selectedRole={selectedRole}
        onRoleChange={setSelectedRole}
        onClose={handleCloseRoleDialog}
        onSubmit={handleSaveRole}
      />

      <ChangePasswordDialog
        open={passwordDialogOpen}
        user={passwordUser}
        onClose={handleClosePasswordDialog}
        onSubmit={handleSavePassword}
      />
    </>
  )
}

export default AdminListTable
