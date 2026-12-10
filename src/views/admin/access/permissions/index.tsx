'use client'

import { useMemo, useState } from 'react'

import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Checkbox from '@mui/material/Checkbox'
import Chip from '@mui/material/Chip'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import FormControlLabel from '@mui/material/FormControlLabel'
import Grid from '@mui/material/Grid2'
import IconButton from '@mui/material/IconButton'
import MenuItem from '@mui/material/MenuItem'
import Snackbar from '@mui/material/Snackbar'
import Tab from '@mui/material/Tab'
import TablePagination from '@mui/material/TablePagination'
import Tabs from '@mui/material/Tabs'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'

import type { ThemeColor } from '@core/types'
import CustomTextField from '@core/components/mui/TextField'
import type {
  PermissionItemDTO,
  PermissionRoleDTO,
  PermissionsOverviewDTO
} from '@/services/permission.service'

import tableStyles from '@core/styles/table.module.css'

type Props = {
  initialData: PermissionsOverviewDTO
}

const ACTION_COLORS: Record<string, ThemeColor> = {
  view: 'info',
  manage: 'primary',
  create: 'success',
  update: 'warning',
  delete: 'error'
}

const ROLE_COLORS: Record<string, ThemeColor> = {
  ADMIN: 'error',
  SUPER_ADMIN: 'error',
  STAFF: 'warning',
  PEGAWAI: 'warning',
  TRAINER: 'info',
  PELATIH: 'info',
  PARTICIPANT: 'success',
  PESERTA: 'success',
  VENDOR: 'secondary'
}

const ACTION_PRESETS = ['view', 'manage', 'create', 'update', 'delete']

const SUBJECT_SUGGESTIONS = [
  'admin_dashboard',
  'staff_dashboard',
  'trainer_dashboard',
  'participant_dashboard',
  'users',
  'roles',
  'trainings',
  'participants',
  'registrations',
  'attendances',
  'assessments',
  'certificates',
  'vendors',
  'cms',
  'reports'
]

function formatSubjectTitle(subject: string): string {
  return subject
    .replace(/_/g, ' ')
    .replace(/\b\w/g, ch => ch.toUpperCase())
}

function formatDateId(iso: string): string {
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  }).format(new Date(iso))
}

function resolveRoleColor(role: PermissionRoleDTO): ThemeColor {
  return ROLE_COLORS[role.name.toUpperCase()] ?? ROLE_COLORS[role.panel.toUpperCase()] ?? 'primary'
}

export default function Permissions({ initialData }: Props) {
  const [overview, setOverview] = useState<PermissionsOverviewDTO>(initialData)
  const [activeTab, setActiveTab] = useState<'list' | 'matrix'>('list')

  // Filter & Table States
  const [search, setSearch] = useState('')
  const [actionFilter, setActionFilter] = useState('all')
  const [roleFilter, setRoleFilter] = useState('all')
  const [page, setPage] = useState(0)
  const [rowsPerPage, setRowsPerPage] = useState(10)

  // Modal Create / Edit States
  const [formOpen, setFormOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<PermissionItemDTO | null>(null)
  const [formAction, setFormAction] = useState('view')
  const [formSubject, setFormSubject] = useState('')
  const [formDescription, setFormDescription] = useState('')
  const [formRoleIds, setFormRoleIds] = useState<string[]>([])
  const [savingForm, setSavingForm] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  // Modal Delete States
  const [deleteTarget, setDeleteTarget] = useState<PermissionItemDTO | null>(null)
  const [deleting, setDeleting] = useState(false)

  // Matrix Toggle Busy Key (`roleId:permissionId`)
  const [busyToggleKeys, setBusyToggleKeys] = useState<Record<string, boolean>>({})

  // Refresh & Feedback
  const [refreshing, setRefreshing] = useState(false)
  const [toast, setToast] = useState<{ open: boolean; severity: 'success' | 'error'; message: string }>({
    open: false,
    severity: 'success',
    message: ''
  })

  const showToast = (severity: 'success' | 'error', message: string) => {
    setToast({ open: true, severity, message })
  }

  const refreshFromDb = async () => {
    setRefreshing(true)

    try {
      const res = await fetch('/api/admin/access/permissions', {
        cache: 'no-store',
        credentials: 'include'
      })
      const json = await res.json().catch(() => null)

      if (res.ok && json?.success && json.data) {
        setOverview(json.data)
      }
    } finally {
      setRefreshing(false)
    }
  }

  const availableActions = useMemo(() => {
    const set = new Set<string>(overview.permissions.map(p => p.action))

    return Array.from(set).sort()
  }, [overview.permissions])

  const filteredPermissions = useMemo(() => {
    const q = search.trim().toLowerCase()

    return overview.permissions.filter(item => {
      if (actionFilter !== 'all' && item.action !== actionFilter) return false

      if (roleFilter === 'unassigned') {
        if (item.assignedRoles.length > 0) return false
      } else if (roleFilter !== 'all') {
        if (!item.assignedRoles.some(r => r.id === roleFilter)) return false
      }

      if (!q) return true

      const inRoles = item.assignedRoles.some(
        r =>
          r.name.toLowerCase().includes(q) ||
          r.displayName.toLowerCase().includes(q)
      )

      return (
        item.key.toLowerCase().includes(q) ||
        item.action.toLowerCase().includes(q) ||
        item.subject.toLowerCase().includes(q) ||
        (item.description ?? '').toLowerCase().includes(q) ||
        inRoles
      )
    })
  }, [overview.permissions, search, actionFilter, roleFilter])

  const paginatedPermissions = useMemo(() => {
    const start = page * rowsPerPage

    return filteredPermissions.slice(start, start + rowsPerPage)
  }, [filteredPermissions, page, rowsPerPage])

  const openCreateModal = () => {
    setEditingItem(null)
    setFormAction('view')
    setFormSubject('')
    setFormDescription('')
    setFormRoleIds([])
    setFormError(null)
    setFormOpen(true)
  }

  const openEditModal = (item: PermissionItemDTO) => {
    setEditingItem(item)
    setFormAction(item.action)
    setFormSubject(item.subject)
    setFormDescription(item.description ?? '')
    setFormRoleIds(item.assignedRoles.map(r => r.id))
    setFormError(null)
    setFormOpen(true)
  }

  const toggleFormRoleId = (roleId: string) => {
    setFormRoleIds(prev =>
      prev.includes(roleId) ? prev.filter(id => id !== roleId) : [...prev, roleId]
    )
  }

  const handleSaveForm = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError(null)
    setSavingForm(true)

    try {
      const url = editingItem
        ? `/api/admin/access/permissions/${encodeURIComponent(editingItem.id)}`
        : '/api/admin/access/permissions'
      const method = editingItem ? 'PATCH' : 'POST'

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          action: formAction,
          subject: formSubject,
          description: formDescription,
          roleIds: formRoleIds
        })
      })

      const json = await res.json().catch(() => null)

      if (!res.ok || !json?.success) {
        setFormError(json?.message || 'Gagal menyimpan data hak akses.')
        setSavingForm(false)

        return
      }

      setFormOpen(false)
      showToast('success', json.message || 'Hak akses berhasil disimpan.')
      await refreshFromDb()
    } catch {
      setFormError('Terjadi gangguan koneksi saat menyimpan hak akses.')
    } finally {
      setSavingForm(false)
    }
  }

  const handleDeletePermission = async () => {
    if (!deleteTarget) return
    setDeleting(true)

    try {
      const res = await fetch(
        `/api/admin/access/permissions/${encodeURIComponent(deleteTarget.id)}`,
        {
          method: 'DELETE',
          credentials: 'include'
        }
      )
      const json = await res.json().catch(() => null)

      if (!res.ok || !json?.success) {
        showToast('error', json?.message || 'Gagal menghapus hak akses.')
        setDeleting(false)

        return
      }

      setDeleteTarget(null)
      showToast('success', json.message || 'Hak akses berhasil dihapus.')
      await refreshFromDb()
    } catch {
      showToast('error', 'Terjadi kesalahan jaringan saat menghapus hak akses.')
    } finally {
      setDeleting(false)
    }
  }

  const handleMatrixToggle = async (
    role: PermissionRoleDTO,
    perm: PermissionItemDTO,
    currentlyAssigned: boolean
  ) => {
    const busyKey = `${role.id}:${perm.id}`

    if (busyToggleKeys[busyKey]) return

    const nextAssigned = !currentlyAssigned

    setBusyToggleKeys(prev => ({ ...prev, [busyKey]: true }))

    // Optimistic update
    const snapshot = overview

    setOverview(prev => {
      const permissions = prev.permissions.map(p => {
        if (p.id !== perm.id) return p
        const assignedRoles = nextAssigned
          ? [...p.assignedRoles, role].sort((a, b) => a.name.localeCompare(b.name))
          : p.assignedRoles.filter(r => r.id !== role.id)

        return { ...p, assignedRoles }
      })

      return {
        ...prev,
        permissions,
        stats: {
          ...prev.stats,
          assignedCount: permissions.filter(p => p.assignedRoles.length > 0).length,
          unassignedCount: permissions.filter(p => p.assignedRoles.length === 0).length,
          totalAssignments: permissions.reduce((sum, p) => sum + p.assignedRoles.length, 0)
        }
      }
    })

    try {
      const res = await fetch('/api/admin/access/permissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          mode: 'toggle_role_permission',
          roleId: role.id,
          permissionId: perm.id,
          assigned: nextAssigned
        })
      })
      const json = await res.json().catch(() => null)

      if (!res.ok || !json?.success) {
        setOverview(snapshot)
        showToast('error', json?.message || 'Gagal memperbarui hak akses peran.')
      } else {
        showToast('success', json.message || 'Penugasan hak akses diperbarui.')
      }
    } catch {
      setOverview(snapshot)
      showToast('error', 'Gangguan jaringan saat memperbarui hak akses.')
    } finally {
      setBusyToggleKeys(prev => {
        const next = { ...prev }

        delete next[busyKey]

        return next
      })
    }
  }

  return (
    <div className='flex flex-col gap-6'>
      {/* Header Banner */}
      <div className='flex flex-wrap items-center justify-between gap-4'>
        <div>
          <Typography variant='h4' className='font-bold'>
            Manajemen Hak Akses (Permissions)
          </Typography>
          <Typography variant='body2' color='text.secondary'>
            Kelola daftar hak akses dari database dan atur pemetaan hak akses untuk setiap peran pengguna.
          </Typography>
        </div>
        <div className='flex flex-wrap items-center gap-2'>
          <Button
            variant='outlined'
            color='secondary'
            onClick={() => void refreshFromDb()}
            disabled={refreshing}
            startIcon={
              <i className={refreshing ? 'tabler-loader-2 animate-spin' : 'tabler-refresh'} />
            }
          >
            Muat Ulang
          </Button>
          <Button
            variant='contained'
            color='primary'
            onClick={openCreateModal}
            startIcon={<i className='tabler-plus' />}
          >
            Tambah Hak Akses
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <Grid container spacing={4}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card>
            <CardContent className='flex items-center justify-between'>
              <div>
                <Typography variant='body2' color='text.secondary'>
                  Total Hak Akses
                </Typography>
                <Typography variant='h4' className='mt-1 font-bold'>
                  {overview.stats.totalPermissions}
                </Typography>
              </div>
              <div className='flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary'>
                <i className='tabler-key text-2xl' />
              </div>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card>
            <CardContent className='flex items-center justify-between'>
              <div>
                <Typography variant='body2' color='text.secondary'>
                  Peran Aktif
                </Typography>
                <Typography variant='h4' className='mt-1 font-bold'>
                  {overview.stats.totalRoles}
                </Typography>
              </div>
              <div className='flex h-11 w-11 items-center justify-center rounded-xl bg-info/10 text-info'>
                <i className='tabler-users-group text-2xl' />
              </div>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card>
            <CardContent className='flex items-center justify-between'>
              <div>
                <Typography variant='body2' color='text.secondary'>
                  Penugasan Peran
                </Typography>
                <Typography variant='h4' className='mt-1 font-bold'>
                  {overview.stats.totalAssignments}
                </Typography>
              </div>
              <div className='flex h-11 w-11 items-center justify-center rounded-xl bg-success/10 text-success'>
                <i className='tabler-shield-check text-2xl' />
              </div>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card
            className='cursor-pointer transition hover:border-warning'
            onClick={() => {
              setActiveTab('list')
              setRoleFilter(prev => (prev === 'unassigned' ? 'all' : 'unassigned'))
              setPage(0)
            }}
          >
            <CardContent className='flex items-center justify-between'>
              <div>
                <Typography variant='body2' color='text.secondary'>
                  Belum Ditugaskan
                </Typography>
                <Typography variant='h4' className='mt-1 font-bold'>
                  {overview.stats.unassignedCount}
                </Typography>
              </div>
              <div className='flex h-11 w-11 items-center justify-center rounded-xl bg-warning/10 text-warning'>
                <i className='tabler-alert-circle text-2xl' />
              </div>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Main Card with List & Matrix Tabs */}
      <Card>
        <div className='border-b border-divider px-6 pt-2'>
          <Tabs value={activeTab} onChange={(_, val) => setActiveTab(val)}>
            <Tab
              value='list'
              label='Daftar Hak Akses'
              icon={<i className='tabler-list-details text-lg' />}
              iconPosition='start'
            />
            <Tab
              value='matrix'
              label='Matriks Peran × Hak Akses'
              icon={<i className='tabler-table-options text-lg' />}
              iconPosition='start'
            />
          </Tabs>
        </div>

        {/* Shared Filter Toolbar */}
        <CardContent className='flex flex-col gap-4 border-b border-divider sm:flex-row sm:items-center sm:justify-between'>
          <div className='flex flex-wrap items-center gap-3'>
            <CustomTextField
              size='small'
              placeholder='Cari key, modul, deskripsi, atau peran...'
              value={search}
              onChange={e => {
                setSearch(e.target.value)
                setPage(0)
              }}
              className='min-is-[250px]'
            />

            <CustomTextField
              select
              size='small'
              value={actionFilter}
              onChange={e => {
                setActionFilter(e.target.value)
                setPage(0)
              }}
              className='min-is-[150px]'
            >
              <MenuItem value='all'>Semua Aksi</MenuItem>
              {availableActions.map(act => (
                <MenuItem key={act} value={act}>
                  Aksi: {act}
                </MenuItem>
              ))}
            </CustomTextField>

            <CustomTextField
              select
              size='small'
              value={roleFilter}
              onChange={e => {
                setRoleFilter(e.target.value)
                setPage(0)
              }}
              className='min-is-[180px]'
            >
              <MenuItem value='all'>Semua Peran</MenuItem>
              <MenuItem value='unassigned'>Belum Ditugaskan</MenuItem>
              {overview.roles.map(role => (
                <MenuItem key={role.id} value={role.id}>
                  {role.displayName} ({role.name})
                </MenuItem>
              ))}
            </CustomTextField>
          </div>

          <Typography variant='body2' color='text.secondary'>
            Menampilkan <strong>{filteredPermissions.length}</strong> dari{' '}
            <strong>{overview.permissions.length}</strong> hak akses
          </Typography>
        </CardContent>

        {activeTab === 'list' ? (
          <>
            <div className='overflow-x-auto'>
              <table className={tableStyles.table}>
                <thead>
                  <tr>
                    <th>Hak Akses</th>
                    <th>Modul / Subjek</th>
                    <th>Peran yang Memiliki Akses</th>
                    <th>Tanggal Dibuat</th>
                    <th className='text-right'>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedPermissions.length === 0 ? (
                    <tr>
                      <td colSpan={5} className='py-10 text-center text-textSecondary'>
                        Tidak ada data hak akses yang sesuai dengan filter.
                      </td>
                    </tr>
                  ) : (
                    paginatedPermissions.map(item => (
                      <tr key={item.id}>
                        <td>
                          <div className='flex flex-col gap-1'>
                            <div className='flex flex-wrap items-center gap-2'>
                              <Chip
                                size='small'
                                variant='tonal'
                                color={ACTION_COLORS[item.action] ?? 'secondary'}
                                label={item.action}
                                className='font-semibold uppercase'
                              />
                              <code className='rounded bg-actionHover px-1.5 py-0.5 text-xs font-semibold'>
                                {item.key}
                              </code>
                              {item.isCore ? (
                                <Chip
                                  size='small'
                                  variant='outlined'
                                  color='primary'
                                  label='Inti'
                                />
                              ) : null}
                            </div>
                            <Typography variant='caption' color='text.secondary'>
                              {item.description || 'Belum ada deskripsi'}
                            </Typography>
                          </div>
                        </td>
                        <td>
                          <Typography variant='body2' className='font-medium'>
                            {formatSubjectTitle(item.subject)}
                          </Typography>
                          <Typography variant='caption' color='text.disabled'>
                            {item.subject}
                          </Typography>
                        </td>
                        <td>
                          <div className='flex flex-wrap items-center gap-1.5'>
                            {item.assignedRoles.length === 0 ? (
                              <Chip
                                size='small'
                                variant='outlined'
                                color='warning'
                                label='Belum ditugaskan'
                                onClick={() => openEditModal(item)}
                              />
                            ) : (
                              item.assignedRoles.map(role => (
                                <Chip
                                  key={role.id}
                                  size='small'
                                  variant='tonal'
                                  color={resolveRoleColor(role)}
                                  label={role.displayName}
                                  onClick={() => openEditModal(item)}
                                />
                              ))
                            )}
                          </div>
                        </td>
                        <td>
                          <Typography variant='body2' color='text.secondary'>
                            {formatDateId(item.createdAt)}
                          </Typography>
                        </td>
                        <td className='text-right'>
                          <div className='flex items-center justify-end gap-1'>
                            <Tooltip title='Edit & Atur Peran'>
                              <IconButton size='small' onClick={() => openEditModal(item)}>
                                <i className='tabler-edit text-lg text-textSecondary' />
                              </IconButton>
                            </Tooltip>
                            <Tooltip
                              title={
                                item.isCore
                                  ? 'Hak akses inti sistem tidak dapat dihapus'
                                  : 'Hapus Hak Akses'
                              }
                            >
                              <span>
                                <IconButton
                                  size='small'
                                  color='error'
                                  disabled={item.isCore}
                                  onClick={() => setDeleteTarget(item)}
                                >
                                  <i className='tabler-trash text-lg' />
                                </IconButton>
                              </span>
                            </Tooltip>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <TablePagination
              component='div'
              count={filteredPermissions.length}
              page={page}
              onPageChange={(_, newPage) => setPage(newPage)}
              rowsPerPage={rowsPerPage}
              onRowsPerPageChange={e => {
                setRowsPerPage(parseInt(e.target.value, 10))
                setPage(0)
              }}
              rowsPerPageOptions={[10, 25, 50]}
              labelRowsPerPage='Baris per halaman:'
            />
          </>
        ) : (
          /* MATRIX VIEW */
          <div className='overflow-x-auto'>
            <table className={tableStyles.table}>
              <thead>
                <tr>
                  <th className='min-is-[240px]'>Hak Akses</th>
                  {overview.roles.map(role => (
                    <th key={role.id} className='text-center'>
                      <div className='flex flex-col items-center gap-0.5'>
                        <Chip
                          size='small'
                          variant='tonal'
                          color={resolveRoleColor(role)}
                          label={role.name}
                        />
                        <Typography variant='caption' color='text.secondary'>
                          {role.displayName}
                        </Typography>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filteredPermissions.length === 0 ? (
                  <tr>
                    <td
                      colSpan={overview.roles.length + 1}
                      className='py-10 text-center text-textSecondary'
                    >
                      Tidak ada hak akses yang cocok.
                    </td>
                  </tr>
                ) : (
                  filteredPermissions.map(perm => {
                    const assignedIdSet = new Set(perm.assignedRoles.map(r => r.id))

                    return (
                      <tr key={perm.id}>
                        <td>
                          <div className='flex flex-col'>
                            <div className='flex items-center gap-1.5'>
                              <Chip
                                size='small'
                                variant='tonal'
                                color={ACTION_COLORS[perm.action] ?? 'secondary'}
                                label={perm.action}
                              />
                              <code className='text-xs font-semibold'>{perm.subject}</code>
                            </div>
                            <Typography variant='caption' color='text.secondary'>
                              {perm.description || formatSubjectTitle(perm.subject)}
                            </Typography>
                          </div>
                        </td>
                        {overview.roles.map(role => {
                          const checked = assignedIdSet.has(role.id)
                          const busy = Boolean(busyToggleKeys[`${role.id}:${perm.id}`])

                          return (
                            <td key={role.id} className='text-center'>
                              <Checkbox
                                checked={checked}
                                disabled={busy}
                                onChange={() => void handleMatrixToggle(role, perm, checked)}
                              />
                            </td>
                          )
                        })}
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Dialog Create / Edit Hak Akses & Peran */}
      <Dialog open={formOpen} onClose={() => !savingForm && setFormOpen(false)} maxWidth='sm' fullWidth>
        <form onSubmit={handleSaveForm}>
          <DialogTitle>
            {editingItem ? `Edit Hak Akses: ${editingItem.key}` : 'Tambah Hak Akses Baru'}
          </DialogTitle>
          <DialogContent className='flex flex-col gap-4 pt-2'>
            {formError ? <Alert severity='error'>{formError}</Alert> : null}

            {editingItem?.isCore ? (
              <Alert severity='info' variant='outlined'>
                Key <strong>{editingItem.key}</strong> adalah hak akses inti sistem, sehingga nama aksi & subjek dikunci. Anda dapat mengubah deskripsi serta peran penggunanya.
              </Alert>
            ) : null}

            <div className='grid grid-cols-1 gap-3 sm:grid-cols-2'>
              <CustomTextField
                select
                fullWidth
                required
                disabled={Boolean(editingItem?.isCore)}
                label='Aksi (Action)'
                value={ACTION_PRESETS.includes(formAction) ? formAction : 'custom'}
                onChange={e => {
                  const val = e.target.value

                  setFormAction(val === 'custom' ? '' : val)
                }}
              >
                {ACTION_PRESETS.map(act => (
                  <MenuItem key={act} value={act}>
                    {act}
                  </MenuItem>
                ))}
                <MenuItem value='custom'>Aksi Kustom...</MenuItem>
              </CustomTextField>

              {!ACTION_PRESETS.includes(formAction) ? (
                <CustomTextField
                  fullWidth
                  required
                  disabled={Boolean(editingItem?.isCore)}
                  label='Nama Aksi Kustom'
                  placeholder='contoh: export, approve'
                  value={formAction}
                  onChange={e => setFormAction(e.target.value)}
                />
              ) : null}

              <CustomTextField
                fullWidth
                required
                disabled={Boolean(editingItem?.isCore)}
                label='Subjek / Modul (Subject)'
                placeholder='contoh: trainings, participants'
                value={formSubject}
                onChange={e => setFormSubject(e.target.value)}
                className={ACTION_PRESETS.includes(formAction) ? '' : 'sm:col-span-2'}
              />
            </div>

            {!editingItem ? (
              <div>
                <Typography variant='caption' color='text.secondary' className='mb-1.5 block'>
                  Saran Modul Cepat:
                </Typography>
                <div className='flex flex-wrap gap-1.5'>
                  {SUBJECT_SUGGESTIONS.map(sug => (
                    <Chip
                      key={sug}
                      size='small'
                      label={sug}
                      variant={formSubject === sug ? 'filled' : 'outlined'}
                      color={formSubject === sug ? 'primary' : 'default'}
                      onClick={() => setFormSubject(sug)}
                    />
                  ))}
                </div>
              </div>
            ) : null}

            <CustomTextField
              fullWidth
              multiline
              minRows={2}
              label='Deskripsi Hak Akses'
              placeholder='Jelaskan fungsi hak akses ini secara singkat...'
              value={formDescription}
              onChange={e => setFormDescription(e.target.value)}
            />

            <div className='rounded-xl border border-divider p-3.5'>
              <Typography variant='subtitle2' className='mb-2 font-semibold'>
                Berikan ke Peran ({formRoleIds.length} dipilih)
              </Typography>
              <div className='grid grid-cols-1 gap-1 sm:grid-cols-2'>
                {overview.roles.map(role => (
                  <FormControlLabel
                    key={role.id}
                    control={
                      <Checkbox
                        size='small'
                        checked={formRoleIds.includes(role.id)}
                        onChange={() => toggleFormRoleId(role.id)}
                      />
                    }
                    label={
                      <span className='text-sm'>
                        {role.displayName}{' '}
                        <span className='text-xs text-textSecondary'>({role.name})</span>
                      </span>
                    }
                  />
                ))}
              </div>
            </div>
          </DialogContent>
          <DialogActions className='px-6 pb-5'>
            <Button onClick={() => setFormOpen(false)} disabled={savingForm} color='secondary'>
              Batal
            </Button>
            <Button type='submit' variant='contained' disabled={savingForm}>
              {savingForm ? 'Menyimpan...' : editingItem ? 'Simpan Perubahan' : 'Buat Hak Akses'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* Dialog Konfirmasi Hapus */}
      <Dialog
        open={Boolean(deleteTarget)}
        onClose={() => !deleting && setDeleteTarget(null)}
        maxWidth='xs'
        fullWidth
      >
        <DialogTitle>Hapus Hak Akses?</DialogTitle>
        <DialogContent className='flex flex-col gap-3'>
          <Typography variant='body2'>
            Anda yakin ingin menghapus hak akses{' '}
            <strong>{deleteTarget?.key}</strong>?
          </Typography>
          {deleteTarget && deleteTarget.assignedRoles.length > 0 ? (
            <Alert severity='warning'>
              Hak akses ini masih tertaut ke {deleteTarget.assignedRoles.length} peran (
              {deleteTarget.assignedRoles.map(r => r.displayName).join(', ')}). Menghapusnya akan melepaskan keterkaitan tersebut.
            </Alert>
          ) : null}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteTarget(null)} disabled={deleting} color='secondary'>
            Batal
          </Button>
          <Button
            onClick={() => void handleDeletePermission()}
            disabled={deleting}
            color='error'
            variant='contained'
          >
            {deleting ? 'Menghapus...' : 'Hapus'}
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={toast.open}
        autoHideDuration={3500}
        onClose={() => setToast(prev => ({ ...prev, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert
          severity={toast.severity}
          variant='filled'
          onClose={() => setToast(prev => ({ ...prev, open: false }))}
        >
          {toast.message}
        </Alert>
      </Snackbar>
    </div>
  )
}
