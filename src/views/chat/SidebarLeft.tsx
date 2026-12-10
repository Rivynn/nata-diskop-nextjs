'use client'

import { memo, useEffect, useMemo, useState } from 'react'
import type { RefObject } from 'react'

import Avatar from '@mui/material/Avatar'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import Dialog from '@mui/material/Dialog'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import Drawer from '@mui/material/Drawer'
import IconButton from '@mui/material/IconButton'
import InputAdornment from '@mui/material/InputAdornment'
import Skeleton from '@mui/material/Skeleton'
import TextField from '@mui/material/TextField'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'

import classnames from 'classnames'

import CustomAvatar from '@core/components/mui/Avatar'
import AvatarWithBadge from './AvatarWithBadge'
import { getInitials } from '@/utils/getInitials'
import type {
  ChatContactItem,
  ChatRoomSummary,
  ChatWorkspacePayload
} from '@/services/chat/chat.service'
import type { StatusObjType } from '@/types/apps/chatTypes'

export const statusObj: StatusObjType = {
  busy: 'error',
  away: 'warning',
  online: 'success',
  offline: 'secondary'
}

type FilterTab = 'ALL' | 'DIRECT' | 'TRAINING_GROUP' | 'UNREAD'

type Props = {
  workspace: ChatWorkspacePayload | null
  loadingWorkspace: boolean
  activeRoomId: string | null
  contacts: ChatContactItem[]
  loadingContacts: boolean
  backdropOpen: boolean
  setBackdropOpen: (value: boolean) => void
  sidebarOpen: boolean
  setSidebarOpen: (value: boolean) => void
  isBelowMdScreen: boolean
  isBelowSmScreen: boolean
  messageInputRef: RefObject<HTMLDivElement>
  onSelectRoom: (roomId: string) => void
  onSearchContacts: (query: string) => Promise<void>
  onOpenDirectChat: (targetUserId: string) => Promise<string>
  onOpenTrainingGroup: (trainingId: string) => Promise<string>
  onRefresh: () => void
}

const formatRoomTime = (iso?: string | null) => {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''

  const now = new Date()
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  const targetStart = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
  const diffDays = Math.round((todayStart - targetStart) / (24 * 60 * 60 * 1000))

  if (diffDays === 0) {
    return d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
  }
  if (diffDays === 1) {
    return 'Kemarin'
  }
  return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' })
}

const RoomListItem = memo(function RoomListItem({
  room,
  active,
  onClick
}: {
  room: ChatRoomSummary
  active: boolean
  onClick: () => void
}) {
  const isGroup = room.type === 'TRAINING_GROUP'
  const previewText = room.lastMessagePreview
    ? isGroup && room.lastMessageSenderName
      ? `${room.lastMessageSenderName}: ${room.lastMessagePreview}`
      : room.lastMessagePreview
    : isGroup
      ? 'Diskusi grup pelatihan'
      : room.peerUser?.roleLabel || 'Belum ada pesan'

  return (
    <li>
      <button
        type='button'
        onClick={onClick}
        className={classnames(
          'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors duration-150',
          {
            'bg-primary/10 ring-1 ring-primary/25': active,
            'hover:bg-actionHover': !active
          }
        )}
      >
        {isGroup ? (
          <Box
            className='relative flex shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary'
            sx={{ width: 44, height: 44 }}
          >
            <i className='tabler-users-group text-xl' />
          </Box>
        ) : (
          <AvatarWithBadge
            src={room.avatarUrl ?? undefined}
            isChatActive={active}
            alt={room.title}
            badgeColor='success'
            color='primary'
            className='bs-[44px] is-[44px]'
          />
        )}

        <div className='min-w-0 flex-1'>
          <div className='flex items-center justify-between gap-2'>
            <Typography
              variant='body2'
              color={active ? 'primary.main' : 'text.primary'}
              className='truncate font-semibold'
            >
              {room.title}
            </Typography>

            <Typography
              variant='caption'
              color={room.unreadCount > 0 ? 'primary.main' : 'text.disabled'}
              className='shrink-0 font-medium'
            >
              {formatRoomTime(room.lastMessageAt)}
            </Typography>
          </div>

          <div className='mt-0.5 flex items-center justify-between gap-2'>
            <Typography variant='caption' color='text.secondary' className='truncate block'>
              {previewText}
            </Typography>

            {room.unreadCount > 0 && (
              <Box
                className='flex shrink-0 items-center justify-center rounded-full bg-primary text-white'
                sx={{
                  minWidth: 19,
                  height: 19,
                  px: 0.6,
                  fontSize: '0.68rem',
                  fontWeight: 700
                }}
              >
                {room.unreadCount > 99 ? '99+' : room.unreadCount}
              </Box>
            )}
          </div>

          <div className='mt-1 flex items-center gap-1.5'>
            <Chip
              size='small'
              variant='tonal'
              color={isGroup ? 'info' : 'secondary'}
              label={
                isGroup
                  ? `Grup · ${room.memberCount} anggota`
                  : room.peerUser?.roleLabel || 'Personal'
              }
              sx={{ height: 18, fontSize: '0.65rem', '& .MuiChip-label': { px: 1 } }}
            />
            {isGroup && room.trainingCode && (
              <Typography variant='caption' color='text.disabled' className='truncate'>
                {room.trainingCode}
              </Typography>
            )}
          </div>
        </div>
      </button>
    </li>
  )
})

const SidebarLeft = (props: Props) => {
  const {
    workspace,
    loadingWorkspace,
    activeRoomId,
    contacts,
    loadingContacts,
    backdropOpen,
    setBackdropOpen,
    sidebarOpen,
    setSidebarOpen,
    isBelowMdScreen,
    isBelowSmScreen,
    messageInputRef,
    onSelectRoom,
    onSearchContacts,
    onOpenDirectChat,
    onOpenTrainingGroup,
    onRefresh
  } = props

  const [searchValue, setSearchValue] = useState('')
  const [activeTab, setActiveTab] = useState<FilterTab>('ALL')
  const [newChatOpen, setNewChatOpen] = useState(false)
  const [groupDialogOpen, setGroupDialogOpen] = useState(false)
  const [contactSearch, setContactSearch] = useState('')
  const [trainingSearch, setTrainingSearch] = useState('')
  const [openingId, setOpeningId] = useState<string | null>(null)

  const rooms = useMemo(() => workspace?.rooms ?? [], [workspace?.rooms])
  const trainings = useMemo(() => workspace?.trainings ?? [], [workspace?.trainings])

  // Lazy load contacts only when dialog opens or contact search changes
  useEffect(() => {
    if (!newChatOpen) return
    const timer = window.setTimeout(() => {
      void onSearchContacts(contactSearch)
    }, 200)
    return () => window.clearTimeout(timer)
  }, [newChatOpen, contactSearch, onSearchContacts])

  // Lazy load quick contacts only while user types in sidebar search
  useEffect(() => {
    const q = searchValue.trim()
    if (q.length < 2) return
    const timer = window.setTimeout(() => {
      void onSearchContacts(q)
    }, 250)
    return () => window.clearTimeout(timer)
  }, [searchValue, onSearchContacts])

  const filteredRooms = useMemo(() => {
    const q = searchValue.trim().toLowerCase()

    return rooms.filter(room => {
      if (activeTab === 'DIRECT' && room.type !== 'DIRECT') return false
      if (activeTab === 'TRAINING_GROUP' && room.type !== 'TRAINING_GROUP') return false
      if (activeTab === 'UNREAD' && room.unreadCount <= 0) return false

      if (!q) return true

      return [
        room.title,
        room.trainingCode ?? '',
        room.trainingTitle ?? '',
        room.peerUser?.roleLabel ?? '',
        room.peerUser?.email ?? '',
        room.lastMessagePreview ?? ''
      ]
        .join(' ')
        .toLowerCase()
        .includes(q)
    })
  }, [rooms, activeTab, searchValue])

  const matchingContacts = useMemo(() => {
    const q = searchValue.trim().toLowerCase()
    if (q.length < 2) return []

    return contacts
      .filter(c =>
        [c.fullName, c.email ?? '', c.roleLabel, c.subtitle]
          .join(' ')
          .toLowerCase()
          .includes(q)
      )
      .slice(0, 5)
  }, [contacts, searchValue])

  const dialogTrainings = useMemo(() => {
    const q = trainingSearch.trim().toLowerCase()
    if (!q) return trainings

    return trainings.filter(t =>
      [t.title, t.code, t.status].join(' ').toLowerCase().includes(q)
    )
  }, [trainings, trainingSearch])

  const handleSelectRoom = (roomId: string) => {
    onSelectRoom(roomId)

    if (isBelowMdScreen) {
      setSidebarOpen(false)
      if (backdropOpen) setBackdropOpen(false)
    }

    requestAnimationFrame(() => {
      messageInputRef.current?.focus()
    })
  }

  const handleStartDirectChat = async (contact: ChatContactItem) => {
    try {
      setOpeningId(contact.userId)
      await onOpenDirectChat(contact.userId)
      setSearchValue('')
      setNewChatOpen(false)

      if (isBelowMdScreen) {
        setSidebarOpen(false)
        setBackdropOpen(false)
      }

      requestAnimationFrame(() => {
        messageInputRef.current?.focus()
      })
    } finally {
      setOpeningId(null)
    }
  }

  const handleOpenGroup = async (trainingId: string) => {
    try {
      setOpeningId(trainingId)
      await onOpenTrainingGroup(trainingId)
      setGroupDialogOpen(false)

      if (isBelowMdScreen) {
        setSidebarOpen(false)
        setBackdropOpen(false)
      }

      requestAnimationFrame(() => {
        messageInputRef.current?.focus()
      })
    } finally {
      setOpeningId(null)
    }
  }

  const currentUser = workspace?.currentUser
  const filterTabs: Array<{ key: FilterTab; label: string }> = [
    { key: 'ALL', label: 'Semua' },
    { key: 'DIRECT', label: 'Personal' },
    { key: 'TRAINING_GROUP', label: 'Grup' },
    { key: 'UNREAD', label: 'Belum Dibaca' }
  ]

  return (
    <>
      <Drawer
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        className='bs-full'
        variant={!isBelowMdScreen ? 'permanent' : 'persistent'}
        ModalProps={{
          disablePortal: true,
          keepMounted: true
        }}
        sx={{
          zIndex: isBelowMdScreen && sidebarOpen ? 11 : 10,
          position: !isBelowMdScreen ? 'static' : 'absolute',
          ...(isBelowSmScreen && sidebarOpen && { width: '100%' }),
          '& .MuiDrawer-paper': {
            overflow: 'hidden',
            boxShadow: 'none',
            width: isBelowSmScreen ? '100%' : '350px',
            position: !isBelowMdScreen ? 'static' : 'absolute',
            bgcolor: 'background.paper',
            borderRight: '1px solid var(--mui-palette-divider)',
            display: 'flex',
            flexDirection: 'column'
          }
        }}
      >
        {/* Fixed Header (72px) */}
        <div className='flex bs-[72px] shrink-0 items-center gap-3 border-be px-4'>
          <AvatarWithBadge
            alt={currentUser?.fullName || 'Pengguna'}
            src={currentUser?.avatarUrl ?? undefined}
            badgeColor='success'
            color='primary'
          />

          <div className='min-w-0 flex-1'>
            <Typography variant='subtitle2' className='truncate font-semibold'>
              {currentUser?.fullName || 'Pesan & Grup'}
            </Typography>
            <Typography variant='caption' color='text.secondary' className='truncate block'>
              {currentUser?.roleLabel || 'Komunikasi Pelatihan'}
            </Typography>
          </div>

          <Tooltip title='Chat Pribadi Baru'>
            <IconButton
              size='small'
              aria-label='Chat pribadi baru'
              onClick={() => setNewChatOpen(true)}
            >
              <i className='tabler-message-plus text-xl' />
            </IconButton>
          </Tooltip>

          <Tooltip title='Grup Pelatihan'>
            <IconButton
              size='small'
              aria-label='Grup pelatihan'
              onClick={() => setGroupDialogOpen(true)}
            >
              <i className='tabler-users-group text-xl' />
            </IconButton>
          </Tooltip>

          <Tooltip title='Sinkronkan'>
            <IconButton size='small' aria-label='Segarkan percakapan' onClick={onRefresh}>
              <i className='tabler-refresh text-xl' />
            </IconButton>
          </Tooltip>

          {isBelowMdScreen && (
            <IconButton
              size='small'
              onClick={() => {
                setSidebarOpen(false)
                setBackdropOpen(false)
              }}
            >
              <i className='tabler-x text-xl' />
            </IconButton>
          )}
        </div>

        {/* Stable Search & Filter Chips */}
        <div className='shrink-0 border-be px-4 py-3 flex flex-col gap-2.5'>
          <TextField
            fullWidth
            size='small'
            value={searchValue}
            onChange={event => setSearchValue(event.target.value)}
            placeholder='Cari percakapan atau pengguna...'
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position='start'>
                    <i className='tabler-search text-lg text-textSecondary' />
                  </InputAdornment>
                ),
                endAdornment: searchValue ? (
                  <InputAdornment position='end'>
                    <IconButton
                      size='small'
                      edge='end'
                      aria-label='Hapus pencarian'
                      onClick={() => setSearchValue('')}
                    >
                      <i className='tabler-x text-base' />
                    </IconButton>
                  </InputAdornment>
                ) : undefined
              }
            }}
          />

          <div className='flex items-center gap-1.5 overflow-x-auto no-scrollbar'>
            {filterTabs.map(tab => {
              const selected = activeTab === tab.key
              return (
                <Chip
                  key={tab.key}
                  size='small'
                  clickable
                  label={tab.label}
                  color={selected ? 'primary' : 'default'}
                  variant={selected ? 'filled' : 'tonal'}
                  onClick={() => setActiveTab(tab.key)}
                  sx={{ fontWeight: selected ? 600 : 500, fontSize: '0.72rem' }}
                />
              )
            })}
          </div>
        </div>

        {/* Scrollable Room & Contact List */}
        <div className='min-h-0 flex-1 overflow-y-auto px-2.5 py-2'>
          {loadingWorkspace && rooms.length === 0 ? (
            <div className='flex flex-col gap-2 p-2'>
              {Array.from({ length: 6 }).map((_, idx) => (
                <div key={idx} className='flex items-center gap-3 py-1.5'>
                  <Skeleton variant='circular' width={44} height={44} />
                  <div className='flex-1'>
                    <Skeleton variant='text' width='65%' height={18} />
                    <Skeleton variant='text' width='85%' height={14} />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <>
              {matchingContacts.length > 0 && (
                <div className='mb-3'>
                  <Typography
                    variant='caption'
                    color='text.disabled'
                    className='px-2.5 pb-1 block uppercase font-semibold'
                  >
                    Kontak Baru
                  </Typography>
                  <div className='flex flex-col gap-0.5'>
                    {matchingContacts.map(contact => (
                      <button
                        key={`quick-contact-${contact.userId}`}
                        type='button'
                        disabled={openingId === contact.userId}
                        onClick={() => void handleStartDirectChat(contact)}
                        className='flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors hover:bg-actionHover'
                      >
                        {contact.avatarUrl ? (
                          <Avatar
                            src={contact.avatarUrl}
                            alt={contact.fullName}
                            sx={{ width: 36, height: 36 }}
                          />
                        ) : (
                          <CustomAvatar skin='light' color='primary' size={36}>
                            {getInitials(contact.fullName)}
                          </CustomAvatar>
                        )}
                        <div className='min-w-0 flex-1'>
                          <Typography variant='body2' className='truncate font-medium'>
                            {contact.fullName}
                          </Typography>
                          <Typography variant='caption' color='text.secondary' className='truncate block'>
                            {contact.roleLabel}
                          </Typography>
                        </div>
                        <i className='tabler-message-plus text-lg text-primary' />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <ul className='flex flex-col gap-1 list-none m-0 p-0'>
                {filteredRooms.map(room => (
                  <RoomListItem
                    key={room.id}
                    room={room}
                    active={activeRoomId === room.id}
                    onClick={() => handleSelectRoom(room.id)}
                  />
                ))}
              </ul>

              {filteredRooms.length === 0 && matchingContacts.length === 0 && (
                <div className='flex flex-col items-center px-4 py-12 text-center'>
                  <div className='mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-actionHover'>
                    <i className='tabler-message-circle-search text-2xl text-textSecondary' />
                  </div>

                  <Typography variant='subtitle2' className='font-semibold'>
                    {searchValue.trim()
                      ? 'Percakapan tidak ditemukan'
                      : 'Belum ada percakapan'}
                  </Typography>

                  <Typography variant='caption' color='text.secondary' className='mt-1'>
                    {searchValue.trim()
                      ? 'Coba nama pengguna atau pelatihan lain.'
                      : 'Mulai chat pribadi atau buka grup pelatihan Anda.'}
                  </Typography>

                  <div className='mt-4 flex flex-wrap justify-center gap-2'>
                    <Button
                      size='small'
                      variant='contained'
                      startIcon={<i className='tabler-message-plus' />}
                      onClick={() => setNewChatOpen(true)}
                    >
                      Chat Baru
                    </Button>
                    <Button
                      size='small'
                      variant='tonal'
                      startIcon={<i className='tabler-users-group' />}
                      onClick={() => setGroupDialogOpen(true)}
                    >
                      Grup Pelatihan
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </Drawer>

      {/* Dialog Mulai Chat Pribadi */}
      <Dialog open={newChatOpen} onClose={() => setNewChatOpen(false)} fullWidth maxWidth='xs'>
        <DialogTitle className='flex items-center justify-between'>
          <span>Mulai Percakapan Baru</span>
          <IconButton size='small' onClick={() => setNewChatOpen(false)}>
            <i className='tabler-x' />
          </IconButton>
        </DialogTitle>
        <DialogContent dividers>
          <TextField
            fullWidth
            size='small'
            value={contactSearch}
            onChange={e => setContactSearch(e.target.value)}
            placeholder='Cari nama atau email pengguna...'
            className='mb-3'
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

          <div className='flex max-h-[360px] flex-col gap-1 overflow-y-auto'>
            {loadingContacts ? (
              Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} variant='rounded' height={52} className='mb-1' />
              ))
            ) : contacts.length === 0 ? (
              <Typography variant='body2' color='text.secondary' className='py-6 text-center'>
                Tidak ada kontak yang sesuai.
              </Typography>
            ) : (
              contacts.map(contact => (
                <button
                  key={contact.userId}
                  type='button'
                  disabled={openingId === contact.userId}
                  onClick={() => void handleStartDirectChat(contact)}
                  className='flex items-center gap-3 rounded-lg p-2.5 text-left transition-colors hover:bg-actionHover'
                >
                  {contact.avatarUrl ? (
                    <Avatar src={contact.avatarUrl} alt={contact.fullName} />
                  ) : (
                    <CustomAvatar skin='light' color='primary'>
                      {getInitials(contact.fullName)}
                    </CustomAvatar>
                  )}
                  <div className='min-w-0 flex-1'>
                    <Typography variant='body2' className='truncate font-medium'>
                      {contact.fullName}
                    </Typography>
                    <Typography variant='caption' color='text.secondary' className='truncate block'>
                      {contact.roleLabel}
                      {contact.email ? ` • ${contact.email}` : ''}
                    </Typography>
                  </div>
                  <Chip
                    size='small'
                    variant='tonal'
                    color={contact.directRoomId ? 'success' : 'primary'}
                    label={contact.directRoomId ? 'Buka' : 'Chat'}
                  />
                </button>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog Grup Pelatihan Khusus */}
      <Dialog
        open={groupDialogOpen}
        onClose={() => setGroupDialogOpen(false)}
        fullWidth
        maxWidth='xs'
      >
        <DialogTitle className='flex items-center justify-between'>
          <span>Grup Pelatihan Khusus</span>
          <IconButton size='small' onClick={() => setGroupDialogOpen(false)}>
            <i className='tabler-x' />
          </IconButton>
        </DialogTitle>
        <DialogContent dividers>
          <TextField
            fullWidth
            size='small'
            value={trainingSearch}
            onChange={e => setTrainingSearch(e.target.value)}
            placeholder='Cari judul atau kode pelatihan...'
            className='mb-3'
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

          <div className='flex max-h-[360px] flex-col gap-1.5 overflow-y-auto'>
            {dialogTrainings.length === 0 ? (
              <Typography variant='body2' color='text.secondary' className='py-6 text-center'>
                Belum ada grup pelatihan yang tersedia untuk akun Anda.
              </Typography>
            ) : (
              dialogTrainings.map(training => (
                <button
                  key={training.id}
                  type='button'
                  disabled={openingId === training.id}
                  onClick={() => void handleOpenGroup(training.id)}
                  className='flex items-center gap-3 rounded-lg border border-divider p-2.5 text-left transition-colors hover:bg-actionHover'
                >
                  <CustomAvatar variant='rounded' skin='light' color='primary' size={38}>
                    <i className='tabler-users-group text-xl' />
                  </CustomAvatar>
                  <div className='min-w-0 flex-1'>
                    <Typography variant='body2' className='truncate font-medium'>
                      {training.title}
                    </Typography>
                    <Typography variant='caption' color='text.secondary' className='truncate block'>
                      {training.code}
                    </Typography>
                  </div>
                  <Chip size='small' variant='tonal' color='primary' label='Buka Grup' />
                </button>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}

export default SidebarLeft
