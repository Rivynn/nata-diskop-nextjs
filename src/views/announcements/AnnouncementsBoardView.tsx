'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import Alert from '@mui/material/Alert'
import Autocomplete from '@mui/material/Autocomplete'
import Avatar from '@mui/material/Avatar'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import CircularProgress from '@mui/material/CircularProgress'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import Divider from '@mui/material/Divider'
import FormControlLabel from '@mui/material/FormControlLabel'
import Grid from '@mui/material/Grid2'
import IconButton from '@mui/material/IconButton'
import InputAdornment from '@mui/material/InputAdornment'
import LinearProgress from '@mui/material/LinearProgress'
import MenuItem from '@mui/material/MenuItem'
import Stack from '@mui/material/Stack'
import Switch from '@mui/material/Switch'
import Tab from '@mui/material/Tab'
import Tabs from '@mui/material/Tabs'
import TextField from '@mui/material/TextField'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'

import type {
  AnnouncementCategoryKey,
  AnnouncementClassOption,
  AnnouncementListResult,
  AnnouncementRecord,
  AnnouncementScopeKey
} from '@/services/announcement.service'

type Props = {
  panelTitle?: string
}

const CATEGORY_META: Record<
  AnnouncementCategoryKey,
  {
    label: string
    icon: string
    color: 'primary' | 'warning' | 'error' | 'info' | 'secondary'
    accentHex: string
  }
> = {
  INFO: {
    label: 'Informasi',
    icon: 'tabler-info-circle',
    color: 'primary',
    accentHex: '#7367F0'
  },
  SCHEDULE_CHANGE: {
    label: 'Perubahan Jadwal',
    icon: 'tabler-calendar-time',
    color: 'warning',
    accentHex: '#FF9F43'
  },
  CANCELLATION: {
    label: 'Kelas Dibatalkan',
    icon: 'tabler-calendar-off',
    color: 'error',
    accentHex: '#EA5455'
  },
  URGENT: {
    label: 'Penting / Mendesak',
    icon: 'tabler-urgent',
    color: 'error',
    accentHex: '#EA5455'
  },
  SYSTEM: {
    label: 'Sistem & Maintenance',
    icon: 'tabler-tools',
    color: 'info',
    accentHex: '#00CFE8'
  }
}

const formatDateTimeId = (value?: string | null) => {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '-'

  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  }).format(date)
}

const formatRelativeTime = (value?: string | null) => {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const diffMin = Math.floor((Date.now() - date.getTime()) / 60000)
  if (diffMin < 1) return 'Baru saja'
  if (diffMin < 60) return `${diffMin} menit lalu`
  const diffHour = Math.floor(diffMin / 60)
  if (diffHour < 24) return `${diffHour} jam lalu`
  const diffDay = Math.floor(diffHour / 24)
  if (diffDay < 7) return `${diffDay} hari lalu`
  return formatDateTimeId(value)
}

const toLocalDatetimeInput = (iso?: string | null) => {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`
}

const AnnouncementsBoardView = ({ panelTitle }: Props) => {
  const [data, setData] = useState<AnnouncementListResult | null>(null)
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [toastMsg, setToastMsg] = useState<string | null>(null)

  // Filters
  const [scopeTab, setScopeTab] = useState<'ALL' | 'GLOBAL' | 'CLASS' | 'UNREAD'>(
    'ALL'
  )
  const [searchQuery, setSearchQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL')
  const [trainingFilter, setTrainingFilter] = useState<string>('ALL')

  // Reader modal
  const [readingItem, setReadingItem] = useState<AnnouncementRecord | null>(null)

  // Composer / Edit modal
  const [composerOpen, setComposerOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<AnnouncementRecord | null>(null)
  const [saving, setSaving] = useState(false)
  const [uploadingImage, setUploadingImage] = useState(false)
  const [formError, setFormError] = useState('')

  const [formScope, setFormScope] = useState<AnnouncementScopeKey>('CLASS')
  const [formCategory, setFormCategory] =
    useState<AnnouncementCategoryKey>('INFO')
  const [formTrainingId, setFormTrainingId] = useState<string>('')
  const [formTitle, setFormTitle] = useState('')
  const [formContent, setFormContent] = useState('')
  const [formImageUrl, setFormImageUrl] = useState('')
  const [formPinned, setFormPinned] = useState(false)
  const [formScheduledAt, setFormScheduledAt] = useState('')
  const [formExpiresAt, setFormExpiresAt] = useState('')
  const [formSendNotif, setFormSendNotif] = useState(true)

  // Delete confirmation
  const [deletingItem, setDeletingItem] = useState<AnnouncementRecord | null>(
    null
  )
  const [deleting, setDeleting] = useState(false)

  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const fetchAnnouncements = useCallback(async () => {
    setLoading(true)
    setErrorMsg(null)

    try {
      const res = await fetch('/api/announcements', {
        method: 'GET',
        cache: 'no-store',
        credentials: 'include'
      })
      const json = await res.json().catch(() => null)
      if (!res.ok || json?.success === false) {
        throw new Error(json?.message || 'Gagal memuat papan pengumuman.')
      }
      setData(json.data as AnnouncementListResult)
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal memuat papan pengumuman.'
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void fetchAnnouncements()
  }, [fetchAnnouncements])

  const items = useMemo(() => data?.items ?? [], [data?.items])
  const stats = data?.stats ?? {
    total: 0,
    unread: 0,
    global: 0,
    urgent: 0,
    pinned: 0
  }
  const trainingOptions = useMemo(
    () => data?.trainingOptions ?? [],
    [data?.trainingOptions]
  )
  const permissions = data?.permissions ?? {
    canCreateClass: false,
    canCreateGlobal: false,
    viewerRoleLabel: panelTitle || 'Pengguna'
  }

  const filteredItems = useMemo(() => {
    const keyword = searchQuery.trim().toLowerCase()

    return items.filter(item => {
      if (scopeTab === 'GLOBAL' && item.scope !== 'GLOBAL') return false
      if (scopeTab === 'CLASS' && item.scope !== 'CLASS') return false
      if (scopeTab === 'UNREAD' && item.isRead) return false
      if (categoryFilter !== 'ALL' && item.category !== categoryFilter) {
        return false
      }
      if (trainingFilter !== 'ALL' && item.trainingId !== trainingFilter) {
        return false
      }
      if (keyword) {
        const hay = [
          item.title,
          item.content,
          item.author.name,
          item.training?.title ?? '',
          item.training?.code ?? ''
        ]
          .join(' ')
          .toLowerCase()
        if (!hay.includes(keyword)) return false
      }
      return true
    })
  }, [items, scopeTab, categoryFilter, trainingFilter, searchQuery])

  const pinnedItems = useMemo(
    () => filteredItems.filter(item => item.isPinned),
    [filteredItems]
  )
  const regularItems = useMemo(
    () => filteredItems.filter(item => !item.isPinned),
    [filteredItems]
  )

  const openReader = async (item: AnnouncementRecord) => {
    setReadingItem(item)
    if (!item.isRead) {
      setData(prev => {
        if (!prev) return prev
        const nextItems = prev.items.map(i =>
          i.id === item.id
            ? { ...i, isRead: true, readCount: i.readCount + 1 }
            : i
        )
        return {
          ...prev,
          items: nextItems,
          stats: {
            ...prev.stats,
            unread: Math.max(0, prev.stats.unread - 1)
          }
        }
      })

      void fetch('/api/announcements/read', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ announcementId: item.id })
      }).catch(() => undefined)
    }
  }

  const handleMarkAllRead = async () => {
    try {
      await fetch('/api/announcements/read', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ all: true })
      })
      setData(prev => {
        if (!prev) return prev
        return {
          ...prev,
          items: prev.items.map(i => ({ ...i, isRead: true })),
          stats: { ...prev.stats, unread: 0 }
        }
      })
      setToastMsg('Semua pengumuman ditandai telah dibaca.')
    } catch {
      // ignore
    }
  }

  const openCreateModal = (defaultScope?: AnnouncementScopeKey) => {
    const initialScope: AnnouncementScopeKey =
      defaultScope === 'GLOBAL' && permissions.canCreateGlobal
        ? 'GLOBAL'
        : permissions.canCreateClass
          ? 'CLASS'
          : permissions.canCreateGlobal
            ? 'GLOBAL'
            : 'CLASS'

    setEditingItem(null)
    setFormScope(initialScope)
    setFormCategory(initialScope === 'GLOBAL' ? 'SYSTEM' : 'INFO')
    setFormTrainingId(
      trainingFilter !== 'ALL'
        ? trainingFilter
        : trainingOptions[0]?.id ?? ''
    )
    setFormTitle('')
    setFormContent('')
    setFormImageUrl('')
    setFormPinned(false)
    setFormScheduledAt('')
    setFormExpiresAt('')
    setFormSendNotif(true)
    setFormError('')
    setComposerOpen(true)
  }

  const openEditModal = (item: AnnouncementRecord) => {
    setEditingItem(item)
    setFormScope(item.scope)
    setFormCategory(item.category)
    setFormTrainingId(item.trainingId ?? '')
    setFormTitle(item.title)
    setFormContent(item.content)
    setFormImageUrl(item.imageUrl ?? '')
    setFormPinned(item.isPinned)
    setFormScheduledAt(toLocalDatetimeInput(item.scheduledAt))
    setFormExpiresAt(toLocalDatetimeInput(item.expiresAt))
    setFormSendNotif(false)
    setFormError('')
    setComposerOpen(true)
  }

  const handleUploadImage = async (file?: File | null) => {
    if (!file) return
    setUploadingImage(true)
    setFormError('')

    try {
      const fd = new FormData()
      fd.append('file', file)
      const res = await fetch('/api/announcements/upload', {
        method: 'POST',
        body: fd
      })
      const json = await res.json().catch(() => null)
      if (!res.ok || json?.success === false) {
        throw new Error(json?.message || 'Gagal mengunggah foto.')
      }
      setFormImageUrl(String(json.data.url))
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Gagal mengunggah foto.'
      )
    } finally {
      setUploadingImage(false)
    }
  }

  const handleSaveAnnouncement = async () => {
    setFormError('')
    if (formTitle.trim().length < 3) {
      setFormError('Judul pengumuman minimal 3 karakter.')
      return
    }
    if (formContent.trim().length < 5) {
      setFormError('Isi pengumuman minimal 5 karakter.')
      return
    }
    if (formScope === 'CLASS' && !formTrainingId) {
      setFormError('Pilih kelas pelatihan tujuan terlebih dahulu.')
      return
    }
    if (formScope === 'GLOBAL' && !permissions.canCreateGlobal) {
      setFormError('Pengumuman global hanya boleh dikelola oleh Admin.')
      return
    }

    setSaving(true)
    try {
      const payload = {
        scope: formScope,
        category: formCategory,
        trainingId: formScope === 'CLASS' ? formTrainingId : null,
        title: formTitle.trim(),
        content: formContent.trim(),
        imageUrl: formImageUrl.trim() || null,
        isPinned: formPinned,
        scheduledAt: formScheduledAt
          ? new Date(formScheduledAt).toISOString()
          : null,
        expiresAt: formExpiresAt ? new Date(formExpiresAt).toISOString() : null,
        sendNotification: formSendNotif
      }

      const url = editingItem
        ? `/api/announcements/${encodeURIComponent(editingItem.id)}`
        : '/api/announcements'
      const method = editingItem ? 'PATCH' : 'POST'

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })
      const json = await res.json().catch(() => null)
      if (!res.ok || json?.success === false) {
        throw new Error(json?.message || 'Gagal menyimpan pengumuman.')
      }

      setComposerOpen(false)
      setToastMsg(
        editingItem
          ? 'Pengumuman berhasil diperbarui.'
          : 'Pengumuman berhasil dipublikasikan ke papan siaran.'
      )
      await fetchAnnouncements()
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Gagal menyimpan pengumuman.'
      )
    } finally {
      setSaving(false)
    }
  }

  const handleTogglePin = async (item: AnnouncementRecord) => {
    try {
      const res = await fetch(
        `/api/announcements/${encodeURIComponent(item.id)}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ isPinned: !item.isPinned })
        }
      )
      const json = await res.json().catch(() => null)
      if (!res.ok || json?.success === false) {
        throw new Error(json?.message || 'Gagal memperbarui pin.')
      }
      setToastMsg(
        !item.isPinned
          ? 'Pengumuman disematkan ke posisi teratas.'
          : 'Semat pengumuman dilepaskan.'
      )
      await fetchAnnouncements()
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal mengubah status pin.'
      )
    }
  }

  const handleConfirmDelete = async () => {
    if (!deletingItem) return
    setDeleting(true)
    try {
      const res = await fetch(
        `/api/announcements/${encodeURIComponent(deletingItem.id)}`,
        { method: 'DELETE' }
      )
      const json = await res.json().catch(() => null)
      if (!res.ok || json?.success === false) {
        throw new Error(json?.message || 'Gagal menghapus pengumuman.')
      }
      setDeletingItem(null)
      if (readingItem?.id === deletingItem.id) {
        setReadingItem(null)
      }
      setToastMsg('Pengumuman berhasil dihapus.')
      await fetchAnnouncements()
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal menghapus pengumuman.'
      )
    } finally {
      setDeleting(false)
    }
  }

  const canCreateAny = permissions.canCreateClass || permissions.canCreateGlobal

  const renderCard = (item: AnnouncementRecord, isSpotlight = false) => {
    const meta = CATEGORY_META[item.category] ?? CATEGORY_META.INFO
    const isGlobal = item.scope === 'GLOBAL'

    return (
      <Card
        key={item.id}
        className={`group relative flex h-full flex-col overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${
          isSpotlight ? 'border-2' : 'border'
        }`}
        sx={{
          borderColor: !item.isRead
            ? meta.accentHex
            : isSpotlight
              ? `${meta.accentHex}88`
              : 'divider',
          borderLeftWidth: isSpotlight ? '4px' : undefined,
          borderLeftColor: isSpotlight ? meta.accentHex : undefined
        }}
      >
        {item.imageUrl && (
          <Box
            onClick={() => openReader(item)}
            className='relative h-44 w-full cursor-pointer overflow-hidden bg-actionHover'
          >
            <img
              src={item.imageUrl}
              alt={item.title}
              className='h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]'
            />
            <Box className='absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent' />
            <Box className='absolute left-3 top-3 flex flex-wrap items-center gap-1.5'>
              {item.isPinned && (
                <Chip
                  size='small'
                  color='warning'
                  icon={<i className='tabler-pin-filled text-xs' />}
                  label='Disematkan'
                />
              )}
              <Chip
                size='small'
                color={isGlobal ? 'secondary' : 'primary'}
                icon={
                  <i
                    className={`${
                      isGlobal ? 'tabler-world' : 'tabler-chalkboard'
                    } text-xs`}
                  />
                }
                label={isGlobal ? 'Global • Semua Pengguna' : 'Pengumuman Kelas'}
              />
            </Box>
          </Box>
        )}

        <CardContent className='flex flex-1 flex-col gap-3 p-5'>
          {/* Top badges when no cover image */}
          {!item.imageUrl && (
            <Box className='flex flex-wrap items-center justify-between gap-2'>
              <Box className='flex flex-wrap items-center gap-1.5'>
                {item.isPinned && (
                  <Chip
                    size='small'
                    variant='tonal'
                    color='warning'
                    icon={<i className='tabler-pin-filled text-xs' />}
                    label='Disematkan'
                  />
                )}
                <Chip
                  size='small'
                  variant='tonal'
                  color={isGlobal ? 'secondary' : 'primary'}
                  icon={
                    <i
                      className={`${
                        isGlobal ? 'tabler-world' : 'tabler-chalkboard'
                      } text-xs`}
                    />
                  }
                  label={isGlobal ? 'Global • Sistem' : 'Pengumuman Kelas'}
                />
                <Chip
                  size='small'
                  variant='tonal'
                  color={meta.color}
                  icon={<i className={`${meta.icon} text-xs`} />}
                  label={meta.label}
                />
              </Box>

              {!item.isRead && (
                <Chip
                  size='small'
                  color='error'
                  label='Baru'
                  className='h-5 font-semibold'
                />
              )}
            </Box>
          )}

          {item.imageUrl && (
            <Box className='flex flex-wrap items-center justify-between gap-2'>
              <Chip
                size='small'
                variant='tonal'
                color={meta.color}
                icon={<i className={`${meta.icon} text-xs`} />}
                label={meta.label}
              />
              {!item.isRead && (
                <Chip
                  size='small'
                  color='error'
                  label='Baru'
                  className='h-5 font-semibold'
                />
              )}
            </Box>
          )}

          {/* Target class badge */}
          {item.training && (
            <Box className='inline-flex w-fit items-center gap-1.5 rounded-md bg-actionHover px-2.5 py-1 text-xs font-medium text-textPrimary'>
              <i className='tabler-school text-sm text-primary' />
              <span className='line-clamp-1'>
                {item.training.code} — {item.training.title}
                {item.training.batchLabel ? ` (${item.training.batchLabel})` : ''}
              </span>
            </Box>
          )}

          {/* Headline + Content Preview */}
          <Box
            onClick={() => openReader(item)}
            className='cursor-pointer'
          >
            <Typography
              variant='h6'
              className='font-bold leading-snug transition-colors group-hover:text-primary'
            >
              {item.title}
            </Typography>

            <Typography
              variant='body2'
              color='text.secondary'
              className='mt-2 line-clamp-3 whitespace-pre-line leading-relaxed'
            >
              {item.content}
            </Typography>
          </Box>

          {/* Optional Effective/Maintenance Schedule */}
          {(item.scheduledAt || item.expiresAt) && (
            <Box className='flex flex-wrap items-center gap-2 rounded-lg border border-dashed border-divider bg-actionHover/40 px-3 py-2 text-xs'>
              <i className='tabler-calendar-clock text-base text-warning' />
              <span className='font-medium text-textPrimary'>
                {item.scheduledAt
                  ? `Waktu Efektif: ${formatDateTimeId(item.scheduledAt)}`
                  : ''}
                {item.scheduledAt && item.expiresAt ? ' • ' : ''}
                {item.expiresAt
                  ? `Berakhir: ${formatDateTimeId(item.expiresAt)}`
                  : ''}
              </span>
            </Box>
          )}

          <Divider className='mt-auto' />

          {/* Author & Actions Footer */}
          <Box className='flex items-center justify-between gap-2 pt-0.5'>
            <Box className='flex min-w-0 items-center gap-2.5'>
              <Avatar
                src={item.author.avatarUrl || undefined}
                className='bs-8 is-8 bg-primaryLight text-xs font-semibold text-primary'
              >
                {item.author.name.charAt(0).toUpperCase()}
              </Avatar>
              <Box className='min-w-0'>
                <Typography
                  variant='body2'
                  className='truncate font-semibold leading-tight'
                >
                  {item.author.name}
                </Typography>
                <Typography
                  variant='caption'
                  color='text.secondary'
                  className='block truncate'
                >
                  {item.authorRole} • {formatRelativeTime(item.publishedAt)}
                </Typography>
              </Box>
            </Box>

            <Box className='flex shrink-0 items-center gap-1'>
              <Tooltip title='Baca pengumuman lengkap'>
                <Button
                  size='small'
                  variant='tonal'
                  onClick={() => openReader(item)}
                  endIcon={<i className='tabler-arrow-up-right text-sm' />}
                >
                  Detail
                </Button>
              </Tooltip>

              {item.canEdit && (
                <Tooltip
                  title={item.isPinned ? 'Lepas sematan' : 'Sematkan ke atas'}
                >
                  <IconButton
                    size='small'
                    color={item.isPinned ? 'warning' : 'default'}
                    onClick={() => handleTogglePin(item)}
                  >
                    <i
                      className={
                        item.isPinned
                          ? 'tabler-pin-filled text-lg'
                          : 'tabler-pin text-lg'
                      }
                    />
                  </IconButton>
                </Tooltip>
              )}

              {item.canEdit && (
                <Tooltip title='Edit pengumuman'>
                  <IconButton
                    size='small'
                    onClick={() => openEditModal(item)}
                  >
                    <i className='tabler-edit text-lg' />
                  </IconButton>
                </Tooltip>
              )}

              {item.canDelete && (
                <Tooltip title='Hapus pengumuman'>
                  <IconButton
                    size='small'
                    color='error'
                    onClick={() => setDeletingItem(item)}
                  >
                    <i className='tabler-trash text-lg' />
                  </IconButton>
                </Tooltip>
              )}
            </Box>
          </Box>
        </CardContent>
      </Card>
    )
  }

  return (
    <Box className='flex flex-col gap-5'>
      {loading && <LinearProgress />}

      {toastMsg && (
        <Alert severity='success' onClose={() => setToastMsg(null)}>
          {toastMsg}
        </Alert>
      )}

      {errorMsg && (
        <Alert
          severity='error'
          action={
            <Button
              color='inherit'
              size='small'
              onClick={() => fetchAnnouncements()}
            >
              Muat ulang
            </Button>
          }
        >
          {errorMsg}
        </Alert>
      )}

      {data && !data.schemaReady && (
        <Alert severity='warning'>
          Tabel database <code>announcements</code> belum disinkronkan di MySQL.
          Jalankan <code>npx prisma db push</code> agar pengumuman tersimpan permanen.
        </Alert>
      )}

      {/* Hero Editorial Header */}
      <Card
        className='overflow-hidden border'
        sx={{
          background:
            'linear-gradient(135deg, rgba(115, 103, 240, 0.12) 0%, rgba(0, 207, 232, 0.08) 55%, rgba(255, 159, 67, 0.06) 100%)'
        }}
      >
        <CardContent className='flex flex-col justify-between gap-4 p-6 md:flex-row md:items-center'>
          <Box className='max-w-2xl'>
            <Box className='mb-2 flex flex-wrap items-center gap-2'>
              <Chip
                size='small'
                color='primary'
                variant='tonal'
                icon={<i className='tabler-speakerphone text-sm' />}
                label='PUSAT PENGUMUMAN RESMI'
              />
              <Chip
                size='small'
                variant='outlined'
                label={`Akses: ${permissions.viewerRoleLabel}`}
              />
            </Box>

            <Typography variant='h4' className='font-bold tracking-tight'>
              Papan Pengumuman Kelas & Global
            </Typography>

            <Typography variant='body2' color='text.secondary' className='mt-1.5 leading-relaxed'>
              Informasi resmi perubahan jadwal, pembatalan sesi kelas, pengumuman instruktur,
              serta siaran sistem global — tertata terpisah agar pengumuman krusial tidak tenggelam.
            </Typography>
          </Box>

          <Box className='flex flex-wrap items-center gap-2.5'>
            {stats.unread > 0 && (
              <Button
                variant='tonal'
                color='secondary'
                startIcon={<i className='tabler-checks' />}
                onClick={handleMarkAllRead}
              >
                Tandai Semua Dibaca ({stats.unread})
              </Button>
            )}

            {canCreateAny && (
              <Button
                variant='contained'
                size='large'
                startIcon={<i className='tabler-plus' />}
                onClick={() => openCreateModal()}
              >
                Buat Pengumuman
              </Button>
            )}
          </Box>
        </CardContent>
      </Card>

      {/* KPI Metrics Row */}
      <Grid container spacing={4}>
        {[
          {
            label: 'Total Pengumuman',
            value: stats.total,
            desc: 'Aktif di papan Anda',
            icon: 'tabler-speakerphone',
            color: 'bg-primaryLight text-primary'
          },
          {
            label: 'Belum Dibaca',
            value: stats.unread,
            desc: stats.unread > 0 ? 'Perlu perhatian Anda' : 'Semua sudah terbaca',
            icon: 'tabler-bell-ringing',
            color: 'bg-warningLight text-warning'
          },
          {
            label: 'Pengumuman Global',
            value: stats.global,
            desc: 'Siaran sistem (Admin)',
            icon: 'tabler-world',
            color: 'bg-infoLight text-info'
          },
          {
            label: 'Penting & Kelas Batal',
            value: stats.urgent,
            desc: 'Mendesak / Perubahan kritis',
            icon: 'tabler-alert-triangle',
            color: 'bg-errorLight text-error'
          }
        ].map(stat => (
          <Grid key={stat.label} size={{ xs: 12, sm: 6, lg: 3 }}>
            <Card className='h-full border'>
              <CardContent className='flex items-start justify-between gap-3 p-5'>
                <Box className='min-w-0'>
                  <Typography variant='body2' color='text.secondary'>
                    {stat.label}
                  </Typography>
                  <Typography variant='h4' className='mt-1.5 font-bold'>
                    {stat.value}
                  </Typography>
                  <Typography variant='caption' color='text.secondary'>
                    {stat.desc}
                  </Typography>
                </Box>
                <Avatar variant='rounded' className={`bs-11 is-11 ${stat.color}`}>
                  <i className={`${stat.icon} text-2xl`} />
                </Avatar>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Filter & Search Toolbar */}
      <Card className='border'>
        <CardContent className='flex flex-col gap-4 p-4 sm:p-5'>
          <Box className='flex flex-col justify-between gap-3 lg:flex-row lg:items-center'>
            <Tabs
              value={scopeTab}
              onChange={(_, val) => setScopeTab(val)}
              variant='scrollable'
              scrollButtons='auto'
            >
              <Tab
                value='ALL'
                label={`Semua (${stats.total})`}
                icon={<i className='tabler-layout-grid text-lg' />}
                iconPosition='start'
              />
              <Tab
                value='CLASS'
                label='Pengumuman Kelas'
                icon={<i className='tabler-chalkboard text-lg' />}
                iconPosition='start'
              />
              <Tab
                value='GLOBAL'
                label={`Global & Sistem (${stats.global})`}
                icon={<i className='tabler-world text-lg' />}
                iconPosition='start'
              />
              <Tab
                value='UNREAD'
                label={`Belum Dibaca (${stats.unread})`}
                icon={<i className='tabler-mail-opened text-lg' />}
                iconPosition='start'
              />
            </Tabs>

            <TextField
              size='small'
              placeholder='Cari judul, isi, kelas, atau pembuat...'
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className='w-full lg:w-72'
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position='start'>
                      <i className='tabler-search text-lg' />
                    </InputAdornment>
                  )
                }
              }}
            />
          </Box>

          <Divider />

          <Box className='grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3'>
            <TextField
              select
              size='small'
              label='Filter Kategori'
              value={categoryFilter}
              onChange={e => setCategoryFilter(e.target.value)}
            >
              <MenuItem value='ALL'>Semua Kategori</MenuItem>
              {Object.entries(CATEGORY_META).map(([key, meta]) => (
                <MenuItem key={key} value={key}>
                  {meta.label}
                </MenuItem>
              ))}
            </TextField>

            <TextField
              select
              size='small'
              label='Filter Kelas Pelatihan'
              value={trainingFilter}
              onChange={e => setTrainingFilter(e.target.value)}
            >
              <MenuItem value='ALL'>Semua Kelas / Pelatihan</MenuItem>
              {trainingOptions.map(tr => (
                <MenuItem key={tr.id} value={tr.id}>
                  {tr.code} — {tr.title}
                </MenuItem>
              ))}
            </TextField>

            <Box className='flex items-center justify-end gap-2'>
              {(searchQuery ||
                categoryFilter !== 'ALL' ||
                trainingFilter !== 'ALL' ||
                scopeTab !== 'ALL') && (
                <Button
                  size='small'
                  variant='outlined'
                  color='secondary'
                  startIcon={<i className='tabler-refresh' />}
                  onClick={() => {
                    setScopeTab('ALL')
                    setSearchQuery('')
                    setCategoryFilter('ALL')
                    setTrainingFilter('ALL')
                  }}
                >
                  Reset Filter
                </Button>
              )}
            </Box>
          </Box>
        </CardContent>
      </Card>

      {/* Spotlight / Pinned Section */}
      {pinnedItems.length > 0 && (
        <Box className='flex flex-col gap-3'>
          <Box className='flex items-center gap-2'>
            <i className='tabler-pin-filled text-xl text-warning' />
            <Typography variant='h6' className='font-bold'>
              Pengumuman Disematkan ({pinnedItems.length})
            </Typography>
          </Box>

          <Grid container spacing={4}>
            {pinnedItems.map(item => (
              <Grid
                key={item.id}
                size={{
                  xs: 12,
                  md: pinnedItems.length === 1 ? 12 : 6
                }}
              >
                {renderCard(item, true)}
              </Grid>
            ))}
          </Grid>
        </Box>
      )}

      {/* Regular Feed Section */}
      <Box className='flex flex-col gap-3'>
        {pinnedItems.length > 0 && regularItems.length > 0 && (
          <Typography variant='h6' className='font-bold'>
            Semua Pengumuman Terbaru ({regularItems.length})
          </Typography>
        )}

        {regularItems.length > 0 ? (
          <Grid container spacing={4}>
            {regularItems.map(item => (
              <Grid key={item.id} size={{ xs: 12, md: 6, xl: 4 }}>
                {renderCard(item, false)}
              </Grid>
            ))}
          </Grid>
        ) : pinnedItems.length === 0 && !loading ? (
          <Card className='border'>
            <CardContent className='flex flex-col items-center justify-center py-16 text-center'>
              <Avatar
                variant='rounded'
                className='mb-4 bs-16 is-16 bg-primaryLight text-primary'
              >
                <i className='tabler-speakerphone text-3xl' />
              </Avatar>
              <Typography variant='h6' className='font-semibold'>
                Belum ada pengumuman
              </Typography>
              <Typography
                variant='body2'
                color='text.secondary'
                className='mt-1 max-w-md'
              >
                {searchQuery || categoryFilter !== 'ALL' || trainingFilter !== 'ALL'
                  ? 'Tidak ditemukan pengumuman yang cocok dengan filter pencarian Anda.'
                  : 'Pengumuman kelas dan informasi sistem penting akan tampil rapi di halaman ini.'}
              </Typography>

              {canCreateAny && (
                <Button
                  variant='contained'
                  className='mt-5'
                  startIcon={<i className='tabler-plus' />}
                  onClick={() => openCreateModal()}
                >
                  Buat Pengumuman Pertama
                </Button>
              )}
            </CardContent>
          </Card>
        ) : null}
      </Box>

      {/* ================= READER MODAL ================= */}
      <Dialog
        open={Boolean(readingItem)}
        onClose={() => setReadingItem(null)}
        fullWidth
        maxWidth='md'
      >
        {readingItem && (
          <>
            <DialogTitle className='flex items-start gap-3 pb-3'>
              <Avatar
                variant='rounded'
                className='bs-11 is-11 bg-primaryLight text-primary'
              >
                <i
                  className={`${
                    CATEGORY_META[readingItem.category]?.icon ||
                    'tabler-speakerphone'
                  } text-xl`}
                />
              </Avatar>
              <Box className='min-w-0 flex-1'>
                <Box className='mb-1.5 flex flex-wrap items-center gap-1.5'>
                  <Chip
                    size='small'
                    variant='tonal'
                    color={
                      readingItem.scope === 'GLOBAL' ? 'secondary' : 'primary'
                    }
                    label={
                      readingItem.scope === 'GLOBAL'
                        ? 'Global • Semua Pengguna'
                        : 'Pengumuman Kelas'
                    }
                  />
                  <Chip
                    size='small'
                    variant='tonal'
                    color={CATEGORY_META[readingItem.category]?.color || 'primary'}
                    label={CATEGORY_META[readingItem.category]?.label || 'Informasi'}
                  />
                  {readingItem.isPinned && (
                    <Chip
                      size='small'
                      variant='tonal'
                      color='warning'
                      icon={<i className='tabler-pin-filled text-xs' />}
                      label='Disematkan'
                    />
                  )}
                </Box>
                <Typography variant='h5' className='font-bold'>
                  {readingItem.title}
                </Typography>
              </Box>
              <IconButton
                size='small'
                onClick={() => setReadingItem(null)}
                aria-label='Tutup'
              >
                <i className='tabler-x text-xl' />
              </IconButton>
            </DialogTitle>

            <Divider />

            <DialogContent className='flex flex-col gap-4 pt-4'>
              {readingItem.imageUrl && (
                <Box className='overflow-hidden rounded-xl border border-divider bg-actionHover'>
                  <img
                    src={readingItem.imageUrl}
                    alt={readingItem.title}
                    className='max-h-96 w-full object-cover'
                  />
                </Box>
              )}

              {readingItem.training && (
                <Box className='flex items-center gap-2.5 rounded-xl border border-divider bg-actionHover/50 p-3.5'>
                  <Avatar
                    variant='rounded'
                    className='bs-9 is-9 bg-primaryLight text-primary'
                  >
                    <i className='tabler-school text-lg' />
                  </Avatar>
                  <Box>
                    <Typography variant='caption' color='text.secondary'>
                      Target Kelas Pelatihan
                    </Typography>
                    <Typography variant='subtitle2' className='font-semibold'>
                      {readingItem.training.code} — {readingItem.training.title}
                      {readingItem.training.batchLabel
                        ? ` (${readingItem.training.batchLabel})`
                        : ''}
                    </Typography>
                  </Box>
                </Box>
              )}

              {(readingItem.scheduledAt || readingItem.expiresAt) && (
                <Alert
                  severity={
                    readingItem.category === 'CANCELLATION' ||
                    readingItem.category === 'URGENT'
                      ? 'warning'
                      : 'info'
                  }
                  icon={<i className='tabler-calendar-clock text-xl' />}
                >
                  {readingItem.scheduledAt && (
                    <div>
                      <strong>Jadwal Efektif:</strong>{' '}
                      {formatDateTimeId(readingItem.scheduledAt)}
                    </div>
                  )}
                  {readingItem.expiresAt && (
                    <div>
                      <strong>Berlaku Sampai:</strong>{' '}
                      {formatDateTimeId(readingItem.expiresAt)}
                    </div>
                  )}
                </Alert>
              )}

              <Typography
                variant='body1'
                className='whitespace-pre-line leading-relaxed text-textPrimary'
              >
                {readingItem.content}
              </Typography>

              <Divider />

              <Box className='flex flex-wrap items-center justify-between gap-3'>
                <Box className='flex items-center gap-3'>
                  <Avatar src={readingItem.author.avatarUrl || undefined}>
                    {readingItem.author.name.charAt(0).toUpperCase()}
                  </Avatar>
                  <Box>
                    <Typography variant='subtitle2' className='font-semibold'>
                      {readingItem.author.name}
                    </Typography>
                    <Typography variant='caption' color='text.secondary'>
                      {readingItem.authorRole} • Dipublikasikan{' '}
                      {formatDateTimeId(readingItem.publishedAt)}
                    </Typography>
                  </Box>
                </Box>

                <Chip
                  size='small'
                  variant='outlined'
                  icon={<i className='tabler-eye text-sm' />}
                  label={`${readingItem.readCount} telah membaca`}
                />
              </Box>
            </DialogContent>

            <Divider />

            <DialogActions sx={{ px: 3, py: 2 }}>
              {readingItem.canEdit && (
                <Button
                  variant='tonal'
                  color='primary'
                  startIcon={<i className='tabler-edit' />}
                  onClick={() => {
                    const target = readingItem
                    setReadingItem(null)
                    openEditModal(target)
                  }}
                >
                  Edit Pengumuman
                </Button>
              )}
              <Button
                variant='contained'
                onClick={() => setReadingItem(null)}
              >
                Tutup
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>

      {/* ================= COMPOSER / EDIT MODAL ================= */}
      <Dialog
        open={composerOpen}
        onClose={() => !saving && setComposerOpen(false)}
        fullWidth
        maxWidth='md'
      >
        <DialogTitle className='flex items-start gap-3 pb-3'>
          <Avatar
            variant='rounded'
            className='bs-11 is-11 bg-primaryLight text-primary'
          >
            <i
              className={`${
                editingItem ? 'tabler-edit' : 'tabler-speakerphone'
              } text-xl`}
            />
          </Avatar>
          <Box className='min-w-0 flex-1'>
            <Typography variant='h6' className='font-semibold'>
              {editingItem ? 'Edit Pengumuman' : 'Buat Pengumuman Baru'}
            </Typography>
            <Typography variant='body2' color='text.secondary'>
              {permissions.canCreateGlobal
                ? 'Anda dapat membuat pengumuman kelas maupun siaran global seluruh sistem.'
                : 'Buat pengumuman khusus untuk peserta dan tim pengajar di kelas pelatihan.'}
            </Typography>
          </Box>
          <IconButton
            size='small'
            disabled={saving}
            onClick={() => setComposerOpen(false)}
          >
            <i className='tabler-x text-xl' />
          </IconButton>
        </DialogTitle>

        <Divider />

        <DialogContent className='pt-4'>
          <Stack spacing={3}>
            {formError && <Alert severity='error'>{formError}</Alert>}

            {/* Scope Selector */}
            <Box>
              <Typography variant='subtitle2' className='mb-2 font-semibold'>
                Jangkauan Pengumuman
              </Typography>
              <Box className='grid grid-cols-1 gap-3 sm:grid-cols-2'>
                <Box
                  onClick={() => {
                    if (permissions.canCreateClass) {
                      setFormScope('CLASS')
                    }
                  }}
                  className={`cursor-pointer rounded-xl border p-3.5 transition-all ${
                    formScope === 'CLASS'
                      ? 'border-primary bg-primaryLight/40'
                      : 'border-divider hover:border-primary/50'
                  }`}
                >
                  <Box className='flex items-center gap-2.5'>
                    <Avatar
                      variant='rounded'
                      className='bs-9 is-9 bg-primaryLight text-primary'
                    >
                      <i className='tabler-chalkboard text-lg' />
                    </Avatar>
                    <Box>
                      <Typography variant='subtitle2' className='font-semibold'>
                        Pengumuman Kelas
                      </Typography>
                      <Typography variant='caption' color='text.secondary'>
                        Broadcast khusus peserta & pelatih kelas tertentu
                      </Typography>
                    </Box>
                  </Box>
                </Box>

                <Box
                  onClick={() => {
                    if (permissions.canCreateGlobal) {
                      setFormScope('GLOBAL')
                    }
                  }}
                  className={`rounded-xl border p-3.5 transition-all ${
                    !permissions.canCreateGlobal
                      ? 'cursor-not-allowed opacity-60'
                      : 'cursor-pointer'
                  } ${
                    formScope === 'GLOBAL'
                      ? 'border-secondary bg-secondaryLight/40'
                      : 'border-divider hover:border-secondary/50'
                  }`}
                >
                  <Box className='flex items-center gap-2.5'>
                    <Avatar
                      variant='rounded'
                      className='bs-9 is-9 bg-secondaryLight text-secondary'
                    >
                      <i className='tabler-world text-lg' />
                    </Avatar>
                    <Box>
                      <Typography variant='subtitle2' className='font-semibold'>
                        Pengumuman Global
                      </Typography>
                      <Typography variant='caption' color='text.secondary'>
                        {permissions.canCreateGlobal
                          ? 'Maintenance sistem & pengumuman seluruh user'
                          : 'Khusus Administrator'}
                      </Typography>
                    </Box>
                  </Box>
                </Box>
              </Box>
            </Box>

            {/* Target Training Selector for CLASS */}
            {formScope === 'CLASS' && (
              <Autocomplete
                options={trainingOptions}
                value={
                  trainingOptions.find(t => t.id === formTrainingId) ?? null
                }
                onChange={(_, val) => setFormTrainingId(val?.id ?? '')}
                getOptionLabel={(opt: AnnouncementClassOption) =>
                  `${opt.code} — ${opt.title}${opt.batchLabel ? ` (${opt.batchLabel})` : ''}`
                }
                isOptionEqualToValue={(a, b) => a.id === b.id}
                renderInput={params => (
                  <TextField
                    {...params}
                    required
                    label='Pilih Kelas / Pelatihan Tujuan'
                    placeholder='Cari nama atau kode pelatihan...'
                  />
                )}
              />
            )}

            {/* Category Selector */}
            <Box>
              <Typography variant='subtitle2' className='mb-2 font-semibold'>
                Kategori Pengumuman
              </Typography>
              <Box className='flex flex-wrap gap-2'>
                {(
                  Object.entries(CATEGORY_META) as Array<
                    [AnnouncementCategoryKey, (typeof CATEGORY_META)['INFO']]
                  >
                ).map(([key, meta]) => {
                  const selected = formCategory === key
                  return (
                    <Chip
                      key={key}
                      clickable
                      variant={selected ? 'filled' : 'outlined'}
                      color={selected ? meta.color : 'default'}
                      icon={<i className={`${meta.icon} text-base`} />}
                      label={meta.label}
                      onClick={() => setFormCategory(key)}
                    />
                  )
                })}
              </Box>
            </Box>

            <TextField
              fullWidth
              required
              label='Judul Pengumuman'
              placeholder={
                formScope === 'GLOBAL'
                  ? 'Contoh: Maintenance Sistem Terjadwal Tanggal 16 Desember'
                  : 'Contoh: Pemberitahuan Pergeseran Jadwal Sesi 3'
              }
              value={formTitle}
              onChange={e => setFormTitle(e.target.value)}
            />

            <TextField
              fullWidth
              required
              multiline
              minRows={4}
              label='Isi Pengumuman'
              placeholder='Tuliskan detail informasi, alasan perubahan, instruksi lanjutan, atau kontak narahubung...'
              value={formContent}
              onChange={e => setFormContent(e.target.value)}
            />

            {/* Optional Photo Upload */}
            <Box>
              <Typography variant='subtitle2' className='mb-2 font-semibold'>
                Foto / Poster Pengumuman (Opsional)
              </Typography>

              <input
                ref={fileInputRef}
                type='file'
                accept='image/png,image/jpeg,image/webp,image/gif'
                hidden
                onChange={e => {
                  const file = e.target.files?.[0]
                  if (file) void handleUploadImage(file)
                  e.target.value = ''
                }}
              />

              {formImageUrl ? (
                <Box className='relative overflow-hidden rounded-xl border border-divider bg-actionHover'>
                  <img
                    src={formImageUrl}
                    alt='Preview foto pengumuman'
                    className='max-h-56 w-full object-cover'
                  />
                  <Box className='flex items-center justify-between gap-2 bg-backgroundPaper px-3 py-2'>
                    <Typography
                      variant='caption'
                      color='text.secondary'
                      className='truncate'
                    >
                      {formImageUrl}
                    </Typography>
                    <Box className='flex items-center gap-1'>
                      <Button
                        size='small'
                        variant='tonal'
                        onClick={() => fileInputRef.current?.click()}
                        disabled={uploadingImage}
                      >
                        Ganti Foto
                      </Button>
                      <Button
                        size='small'
                        variant='tonal'
                        color='error'
                        onClick={() => setFormImageUrl('')}
                      >
                        Hapus
                      </Button>
                    </Box>
                  </Box>
                </Box>
              ) : (
                <Box
                  onClick={() => !uploadingImage && fileInputRef.current?.click()}
                  className='flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-divider bg-actionHover/30 px-4 py-6 text-center transition-colors hover:border-primary hover:bg-actionHover/60'
                >
                  {uploadingImage ? (
                    <CircularProgress size={26} />
                  ) : (
                    <i className='tabler-photo-plus text-3xl text-primary' />
                  )}
                  <Typography variant='body2' className='mt-2 font-semibold'>
                    {uploadingImage
                      ? 'Mengunggah foto...'
                      : 'Klik untuk unggah foto / poster pengumuman'}
                  </Typography>
                  <Typography variant='caption' color='text.secondary'>
                    PNG, JPG, WEBP atau GIF maksimal 5 MB (Opsional)
                  </Typography>
                </Box>
              )}
            </Box>

            {/* Schedule Window */}
            <Box className='grid grid-cols-1 gap-3 sm:grid-cols-2'>
              <TextField
                fullWidth
                type='datetime-local'
                label='Waktu Efektif / Jadwal (Opsional)'
                value={formScheduledAt}
                onChange={e => setFormScheduledAt(e.target.value)}
                slotProps={{ inputLabel: { shrink: true } }}
                helperText='Contoh: waktu maintenance atau jadwal kelas pengganti'
              />
              <TextField
                fullWidth
                type='datetime-local'
                label='Berlaku Sampai (Opsional)'
                value={formExpiresAt}
                onChange={e => setFormExpiresAt(e.target.value)}
                slotProps={{ inputLabel: { shrink: true } }}
                helperText='Kapan pengumuman selesai berlaku'
              />
            </Box>

            {/* Toggles */}
            <Box className='flex flex-col gap-1 rounded-xl border border-divider bg-actionHover/30 p-3.5'>
              <FormControlLabel
                control={
                  <Switch
                    color='warning'
                    checked={formPinned}
                    onChange={e => setFormPinned(e.target.checked)}
                  />
                }
                label='Sematkan (Pin) pengumuman ini di posisi paling atas'
              />
              {!editingItem && (
                <FormControlLabel
                  control={
                    <Switch
                      color='primary'
                      checked={formSendNotif}
                      onChange={e => setFormSendNotif(e.target.checked)}
                    />
                  }
                  label='Kirim notifikasi lonceng & saluran eksternal ke penerima target'
                />
              )}
            </Box>
          </Stack>
        </DialogContent>

        <Divider />

        <DialogActions sx={{ px: 3, py: 2.5 }}>
          <Button
            color='secondary'
            variant='tonal'
            disabled={saving}
            onClick={() => setComposerOpen(false)}
            startIcon={<i className='tabler-x' />}
          >
            Batal
          </Button>
          <Button
            variant='contained'
            disabled={saving || uploadingImage}
            onClick={handleSaveAnnouncement}
            startIcon={
              saving ? (
                <CircularProgress size={16} color='inherit' />
              ) : (
                <i className='tabler-send' />
              )
            }
          >
            {saving
              ? 'Menyimpan...'
              : editingItem
                ? 'Simpan Perubahan'
                : 'Publikasikan Pengumuman'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ================= DELETE CONFIRMATION ================= */}
      <Dialog
        open={Boolean(deletingItem)}
        onClose={() => !deleting && setDeletingItem(null)}
        maxWidth='xs'
        fullWidth
      >
        <DialogTitle className='flex items-center gap-2.5'>
          <Avatar variant='rounded' className='bs-10 is-10 bg-errorLight text-error'>
            <i className='tabler-trash text-xl' />
          </Avatar>
          <span>Hapus Pengumuman?</span>
        </DialogTitle>
        <DialogContent>
          <Typography variant='body2' color='text.secondary'>
            Pengumuman <strong>{deletingItem?.title}</strong> akan dihapus dari
            papan pengumuman semua pengguna terkait.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button
            variant='tonal'
            color='secondary'
            disabled={deleting}
            onClick={() => setDeletingItem(null)}
          >
            Batal
          </Button>
          <Button
            variant='contained'
            color='error'
            disabled={deleting}
            onClick={handleConfirmDelete}
          >
            {deleting ? 'Menghapus...' : 'Ya, Hapus'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}

export default AnnouncementsBoardView
