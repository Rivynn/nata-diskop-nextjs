'use client'

import { useEffect, useState } from 'react'
import type { RefObject } from 'react'

import Avatar from '@mui/material/Avatar'
import AvatarGroup from '@mui/material/AvatarGroup'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import IconButton from '@mui/material/IconButton'
import InputAdornment from '@mui/material/InputAdornment'
import TextField from '@mui/material/TextField'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'

import CustomAvatar from '@core/components/mui/Avatar'
import type { UploadedChatAttachment } from '@/hooks/chat/useChatWorkspace'
import type {
  ChatMemberInfo,
  ChatMessageItem,
  ChatRoomSummary
} from '@/services/chat/chat.service'
import type { ActiveCallSummary, CallMediaMode } from '@/services/chat/livekit-call.service'
import AvatarWithBadge from './AvatarWithBadge'
import ChatLog from './ChatLog'
import SendMsgForm from './SendMsgForm'
import UserProfileRight from './UserProfileRight'

type Props = {
  room: ChatRoomSummary | null
  currentUserId: string
  messages: ChatMessageItem[]
  hasMoreMessages: boolean
  loadingOlder: boolean
  roomMembers: ChatMemberInfo[]
  loadingMembers: boolean
  loadingMessages: boolean
  sending: boolean
  uploading: boolean
  startingCall: boolean
  activeRoomCall: ActiveCallSummary | null
  isCallActiveInRoom: boolean
  backdropOpen: boolean
  setBackdropOpen: (open: boolean) => void
  setSidebarOpen: (open: boolean) => void
  isBelowMdScreen: boolean
  isBelowSmScreen: boolean
  messageInputRef: RefObject<HTMLDivElement>
  onLoadOlderMessages: () => void
  onFetchRoomMembers: (roomId: string) => Promise<void>
  onOpenDirectChat: (targetUserId: string) => Promise<string>
  onUploadAttachment: (file: File) => Promise<UploadedChatAttachment>
  onSendMessage: (input: {
    body?: string
    attachment?: UploadedChatAttachment | null
    replyToId?: string | null
  }) => Promise<unknown>
  onDeleteMessage: (messageId: string) => void
  onStartCall: (roomId: string, mode: CallMediaMode) => void
}

const ChatContent = (props: Props) => {
  const {
    room,
    currentUserId,
    messages,
    hasMoreMessages,
    loadingOlder,
    roomMembers,
    loadingMembers,
    loadingMessages,
    sending,
    uploading,
    startingCall,
    activeRoomCall,
    isCallActiveInRoom,
    backdropOpen,
    setBackdropOpen,
    setSidebarOpen,
    isBelowMdScreen,
    isBelowSmScreen,
    messageInputRef,
    onLoadOlderMessages,
    onFetchRoomMembers,
    onOpenDirectChat,
    onUploadAttachment,
    onSendMessage,
    onDeleteMessage,
    onStartCall
  } = props

  const [infoDrawerOpen, setInfoDrawerOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [replyTo, setReplyTo] = useState<ChatMessageItem | null>(null)

  useEffect(() => {
    if (!backdropOpen && infoDrawerOpen) {
      setInfoDrawerOpen(false)
    }
  }, [backdropOpen, infoDrawerOpen])

  useEffect(() => {
    setInfoDrawerOpen(false)
    setSearchOpen(false)
    setSearchQuery('')
    setReplyTo(null)
  }, [room?.id])

  const handleOpenSidebar = () => {
    setSidebarOpen(true)
    setBackdropOpen(true)
  }

  const handleOpenInfo = () => {
    setInfoDrawerOpen(true)
    setBackdropOpen(true)
    if (room && room.type === 'TRAINING_GROUP') {
      void onFetchRoomMembers(room.id)
    }
  }

  if (!room) {
    return (
      <CardContent className='flex flex-auto flex-col items-center justify-center gap-4 bg-backgroundChat'>
        <CustomAvatar variant='circular' size={88} color='primary' skin='light'>
          <i className='tabler-messages text-[44px]' />
        </CustomAvatar>

        <div className='max-w-md text-center'>
          <Typography variant='h6' className='mb-1'>
            Komunikasi & Grup Pelatihan
          </Typography>
          <Typography variant='body2' color='text.secondary'>
            Pilih kontak di sebelah kiri untuk chat pribadi atau buka grup pelatihan khusus untuk berdiskusi bersama admin, pegawai, pelatih, dan peserta.
          </Typography>
        </div>

        {isBelowMdScreen && (
          <Button
            variant='contained'
            className='rounded-full'
            onClick={handleOpenSidebar}
          >
            Buka Daftar Chat
          </Button>
        )}
      </CardContent>
    )
  }

  const isGroup = room.type === 'TRAINING_GROUP'

  return (
    <>
      <div className='flex min-w-0 flex-auto flex-col bs-full bg-backgroundChat'>
        {/* Fixed 72px Header matching SidebarLeft */}
        <div className='flex bs-[72px] shrink-0 items-center justify-between gap-3 border-be bg-backgroundPaper px-4 sm:px-5'>
          <div className='flex min-w-0 items-center gap-3'>
            {isBelowMdScreen && (
              <IconButton
                color='secondary'
                onClick={handleOpenSidebar}
                aria-label='Buka daftar percakapan'
              >
                <i className='tabler-menu-2' />
              </IconButton>
            )}

            <Box
              onClick={handleOpenInfo}
              className='flex min-w-0 cursor-pointer items-center gap-3'
            >
              {isGroup ? (
                <Avatar
                  sx={{
                    width: 42,
                    height: 42,
                    bgcolor: 'primary.main',
                    color: 'primary.contrastText'
                  }}
                >
                  <i className='tabler-users-group text-xl' />
                </Avatar>
              ) : (
                <AvatarWithBadge
                  alt={room.title}
                  src={room.avatarUrl ?? undefined}
                  color='primary'
                  badgeColor='success'
                />
              )}

              <div className='min-w-0'>
                <div className='flex items-center gap-2'>
                  <Typography color='text.primary' className='truncate font-semibold'>
                    {room.title}
                  </Typography>
                  {!isGroup && room.peerUser?.roleLabel && (
                    <Chip
                      size='small'
                      variant='tonal'
                      color='primary'
                      label={room.peerUser.roleLabel}
                      sx={{ height: 20, fontSize: '0.68rem' }}
                    />
                  )}
                </div>

                <Typography variant='caption' color='text.secondary' className='truncate block'>
                  {isGroup
                    ? `${room.memberCount} anggota${room.trainingCode ? ` · ${room.trainingCode}` : ''}`
                    : room.peerUser?.email || room.peerUser?.subtitle || 'Online'}
                </Typography>
              </div>
            </Box>
          </div>

          <div className='flex shrink-0 items-center gap-1.5'>
            {isGroup && !isBelowSmScreen && room.memberPreviews.length > 0 && (
              <Tooltip title='Lihat semua anggota'>
                <div onClick={handleOpenInfo} className='cursor-pointer me-1'>
                  <AvatarGroup max={3} sx={{ '& .MuiAvatar-root': { width: 26, height: 26, fontSize: 11 } }}>
                    {room.memberPreviews.map(member => (
                      <Avatar
                        key={member.userId}
                        src={member.avatarUrl ?? undefined}
                        alt={member.fullName}
                      >
                        {member.fullName.charAt(0)}
                      </Avatar>
                    ))}
                  </AvatarGroup>
                </div>
              </Tooltip>
            )}

            <Tooltip title={isGroup ? 'Telepon Suara Grup' : 'Telepon Suara'}>
              <span>
                <IconButton
                  size='small'
                  disabled={startingCall}
                  aria-label='Telepon suara'
                  onClick={() => onStartCall(room.id, 'AUDIO')}
                  sx={{
                    bgcolor: 'success.lighterOpacity',
                    color: 'success.main',
                    '&:hover': { bgcolor: 'success.main', color: '#fff' }
                  }}
                >
                  <i className='tabler-phone text-xl' />
                </IconButton>
              </span>
            </Tooltip>

            <Tooltip title={isGroup ? 'Video Call Grup' : 'Video Call'}>
              <span>
                <IconButton
                  size='small'
                  disabled={startingCall}
                  aria-label='Video call'
                  onClick={() => onStartCall(room.id, 'VIDEO')}
                  sx={{
                    bgcolor: 'primary.lighterOpacity',
                    color: 'primary.main',
                    '&:hover': { bgcolor: 'primary.main', color: '#fff' }
                  }}
                >
                  <i className='tabler-video text-xl' />
                </IconButton>
              </span>
            </Tooltip>

            <Tooltip title='Cari pesan dalam obrolan'>
              <IconButton
                size='small'
                color={searchOpen ? 'primary' : 'secondary'}
                aria-label='Cari pesan'
                onClick={() => {
                  setSearchOpen(prev => !prev)
                  setSearchQuery('')
                }}
              >
                <i className='tabler-search text-xl' />
              </IconButton>
            </Tooltip>

            <Tooltip title={isGroup ? 'Anggota Grup' : 'Info Kontak'}>
              <IconButton
                size='small'
                color='secondary'
                aria-label='Info percakapan'
                onClick={handleOpenInfo}
              >
                <i className='tabler-info-circle text-xl' />
              </IconButton>
            </Tooltip>
          </div>
        </div>

        {/* Ongoing LiveKit Call Banner */}
        {activeRoomCall?.active && !isCallActiveInRoom && (
          <div className='shrink-0 flex flex-wrap items-center justify-between gap-3 border-be bg-emerald-500/10 px-4 py-2.5 sm:px-5'>
            <div className='flex min-w-0 items-center gap-2.5'>
              <span className='relative flex h-2.5 w-2.5 shrink-0'>
                <span className='absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-75' />
                <span className='relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500' />
              </span>
              <Typography variant='body2' className='truncate font-medium text-textPrimary'>
                <strong className='text-success'>
                  {activeRoomCall.mode === 'VIDEO' ? 'Video Call' : 'Panggilan Suara'} sedang berlangsung
                </strong>
                {activeRoomCall.callerName ? ` · oleh ${activeRoomCall.callerName}` : ''} (
                {activeRoomCall.participantCount} peserta)
              </Typography>
            </div>
            <div className='flex items-center gap-2'>
              <Button
                size='small'
                variant='contained'
                color='success'
                disabled={startingCall}
                startIcon={
                  <i
                    className={
                      activeRoomCall.mode === 'VIDEO' ? 'tabler-video' : 'tabler-phone-call'
                    }
                  />
                }
                onClick={() => onStartCall(room.id, activeRoomCall.mode)}
              >
                Gabung Sekarang
              </Button>
            </div>
          </div>
        )}

        {/* In-chat Search Bar */}
        {searchOpen && (
          <div className='shrink-0 border-be bg-backgroundPaper px-4 py-2'>
            <TextField
              fullWidth
              size='small'
              autoFocus
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder='Cari kata dalam percakapan ini...'
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position='start'>
                      <i className='tabler-search text-base' />
                    </InputAdornment>
                  ),
                  endAdornment: searchQuery ? (
                    <InputAdornment position='end'>
                      <IconButton size='small' onClick={() => setSearchQuery('')}>
                        <i className='tabler-x text-base' />
                      </IconButton>
                    </InputAdornment>
                  ) : undefined
                }
              }}
            />
          </div>
        )}

        {/* Messages */}
        <ChatLog
          roomId={room.id}
          messages={messages}
          isGroup={isGroup}
          loading={loadingMessages}
          hasMore={hasMoreMessages}
          loadingOlder={loadingOlder}
          searchQuery={searchQuery}
          isBelowMdScreen={isBelowMdScreen}
          isBelowSmScreen={isBelowSmScreen}
          onLoadOlder={() => void onLoadOlderMessages()}
          onReplyMessage={msg => {
            setReplyTo(msg)
            requestAnimationFrame(() => messageInputRef.current?.focus())
          }}
          onDeleteMessage={onDeleteMessage}
        />

        {/* Composer */}
        <SendMsgForm
          room={room}
          isBelowSmScreen={isBelowSmScreen}
          messageInputRef={messageInputRef}
          replyTo={replyTo}
          onCancelReply={() => setReplyTo(null)}
          sending={sending}
          uploading={uploading}
          onUploadAttachment={onUploadAttachment}
          onSendMessage={onSendMessage}
        />
      </div>

      <UserProfileRight
        open={infoDrawerOpen}
        handleClose={() => {
          setInfoDrawerOpen(false)
          setBackdropOpen(false)
        }}
        room={room}
        members={roomMembers}
        loadingMembers={loadingMembers}
        currentUserId={currentUserId}
        isBelowSmScreen={isBelowSmScreen}
        onStartDirectChat={userId => void onOpenDirectChat(userId)}
      />
    </>
  )
}

export default ChatContent
