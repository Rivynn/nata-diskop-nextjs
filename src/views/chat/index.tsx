'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

import Avatar from '@mui/material/Avatar'
import Backdrop from '@mui/material/Backdrop'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import LinearProgress from '@mui/material/LinearProgress'
import Paper from '@mui/material/Paper'
import Typography from '@mui/material/Typography'
import useMediaQuery from '@mui/material/useMediaQuery'
import type { Theme } from '@mui/material/styles'

import classNames from 'classnames'

import LivekitCallModal from '@/components/chat/LivekitCallModal'
import { notify } from '@/libs/toast'
import type { CallMediaMode, JoinCallPayload } from '@/services/chat/livekit-call.service'

import { useSettings } from '@core/hooks/useSettings'
import { useChatWorkspace } from '@/hooks/chat/useChatWorkspace'
import { commonLayoutClasses } from '@layouts/utils/layoutClasses'
import ChatContent from './ChatContent'
import SidebarLeft from './SidebarLeft'

const ChatWrapper = () => {
  const [backdropOpen, setBackdropOpen] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [activeCallSession, setActiveCallSession] = useState<JoinCallPayload | null>(null)
  const [dismissedCallIds, setDismissedCallIds] = useState<string[]>([])
  const messageInputRef = useRef<HTMLDivElement>(null)
  const deepLinkAppliedRef = useRef(false)

  const { settings } = useSettings()
  const {
    workspace,
    activeRoomId,
    activeRoom,
    messages,
    hasMoreMessages,
    loadingOlder,
    contacts,
    loadingContacts,
    roomMembers,
    loadingMembers,
    loadingWorkspace,
    loadingMessages,
    sending,
    uploading,
    startingCall,
    incomingCalls,
    activeRoomCall,
    error,
    setError,
    refreshWorkspace,
    selectRoom,
    loadOlderMessages,
    searchContacts,
    fetchRoomMembers,
    openDirectChat,
    openTrainingGroup,
    uploadAttachment,
    sendMessage,
    deleteMessage,
    startOrJoinCall,
    leaveOrEndCall
  } = useChatWorkspace()

  const isBelowMdScreen = useMediaQuery((theme: Theme) => theme.breakpoints.down('md'))
  const isBelowSmScreen = useMediaQuery((theme: Theme) => theme.breakpoints.down('sm'))

  const handleStartCall = useCallback(
    async (roomId: string, mode: CallMediaMode) => {
      try {
        const session = await startOrJoinCall(roomId, mode)
        setActiveCallSession(session)
      } catch {
        // Error surfaced by notify via workspace error effect
      }
    },
    [startOrJoinCall]
  )

  const handleEndCall = useCallback(
    (roomId: string) => {
      setActiveCallSession(null)
      void leaveOrEndCall(roomId)
    },
    [leaveOrEndCall]
  )

  // Deep-link support: ?roomId=...&joinCall=video|audio
  useEffect(() => {
    if (deepLinkAppliedRef.current || !workspace || typeof window === 'undefined') return
    const params = new URLSearchParams(window.location.search)
    const roomIdParam = params.get('roomId')
    const joinCallParam = params.get('joinCall')

    if (roomIdParam && workspace.rooms.some(r => r.id === roomIdParam)) {
      deepLinkAppliedRef.current = true
      selectRoom(roomIdParam)
      if (joinCallParam === 'video' || joinCallParam === 'audio') {
        void handleStartCall(roomIdParam, joinCallParam === 'audio' ? 'AUDIO' : 'VIDEO')
      }
    }
  }, [handleStartCall, selectRoom, workspace])

  useEffect(() => {
    if (!isBelowMdScreen && backdropOpen && sidebarOpen) {
      setBackdropOpen(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isBelowMdScreen])

  useEffect(() => {
    if (!isBelowSmScreen && sidebarOpen) {
      setBackdropOpen(true)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isBelowSmScreen])

  useEffect(() => {
    if (!backdropOpen && sidebarOpen) {
      setSidebarOpen(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [backdropOpen])

  useEffect(() => {
    if (error) {
      notify.error(error)
      setError(null)
    }
  }, [error, setError])

  useEffect(() => {
    const activeNames = new Set(incomingCalls.map(c => c.livekitRoomName))
    setDismissedCallIds(prev => {
      const next = prev.filter(id => activeNames.has(id))
      return next.length === prev.length ? prev : next
    })
  }, [incomingCalls])

  const ringingCall = !activeCallSession
    ? incomingCalls.find(c => !dismissedCallIds.includes(c.livekitRoomName)) ?? null
    : null

  return (
    <>
      <div
        className={classNames(
          commonLayoutClasses.contentHeightFixed,
          'flex is-full overflow-hidden rounded-xl relative bg-backgroundPaper',
          {
            border: settings.skin === 'bordered',
            'shadow-md': settings.skin !== 'bordered'
          }
        )}
      >
        {loadingWorkspace && (
          <LinearProgress
            sx={{
              position: 'absolute',
              top: 0,
              insetInline: 0,
              zIndex: 30,
              height: 2
            }}
          />
        )}

        <SidebarLeft
          workspace={workspace}
          loadingWorkspace={loadingWorkspace}
          activeRoomId={activeRoomId}
          contacts={contacts}
          loadingContacts={loadingContacts}
          backdropOpen={backdropOpen}
          setBackdropOpen={setBackdropOpen}
          sidebarOpen={sidebarOpen}
          setSidebarOpen={setSidebarOpen}
          isBelowMdScreen={isBelowMdScreen}
          isBelowSmScreen={isBelowSmScreen}
          messageInputRef={messageInputRef}
          onSelectRoom={selectRoom}
          onSearchContacts={searchContacts}
          onOpenDirectChat={openDirectChat}
          onOpenTrainingGroup={openTrainingGroup}
          onRefresh={() => void refreshWorkspace()}
        />

        <ChatContent
          room={activeRoom}
          currentUserId={workspace?.currentUser.id ?? ''}
          messages={messages}
          hasMoreMessages={hasMoreMessages}
          loadingOlder={loadingOlder}
          roomMembers={roomMembers}
          loadingMembers={loadingMembers}
          loadingMessages={loadingMessages}
          sending={sending}
          uploading={uploading}
          startingCall={startingCall}
          activeRoomCall={activeRoomCall}
          isCallActiveInRoom={Boolean(
            activeCallSession && activeCallSession.chatRoomId === activeRoom?.id
          )}
          backdropOpen={backdropOpen}
          setBackdropOpen={setBackdropOpen}
          setSidebarOpen={setSidebarOpen}
          isBelowMdScreen={isBelowMdScreen}
          isBelowSmScreen={isBelowSmScreen}
          messageInputRef={messageInputRef}
          onLoadOlderMessages={loadOlderMessages}
          onFetchRoomMembers={fetchRoomMembers}
          onOpenDirectChat={openDirectChat}
          onUploadAttachment={uploadAttachment}
          onSendMessage={sendMessage}
          onDeleteMessage={id => void deleteMessage(id)}
          onStartCall={(roomId, mode) => void handleStartCall(roomId, mode)}
        />

        <Backdrop
          open={backdropOpen}
          onClick={() => setBackdropOpen(false)}
          className='absolute z-10'
        />
      </div>

      {/* Floating Incoming Call Invitation */}
      {ringingCall && (
        <Paper
          elevation={12}
          sx={{
            position: 'fixed',
            top: 24,
            right: 24,
            zIndex: 1400,
            width: { xs: 'calc(100vw - 32px)', sm: 360 },
            borderRadius: 4,
            p: 2.5,
            color: '#fff',
            background: 'linear-gradient(145deg, #0f172a 0%, #1e293b 100%)',
            border: '1px solid rgba(52, 211, 153, 0.4)',
            boxShadow: '0 20px 48px rgba(15, 23, 42, 0.45)'
          }}
        >
          <div className='flex items-start gap-3'>
            <Avatar
              src={ringingCall.callerAvatarUrl || undefined}
              alt={ringingCall.callerName || ringingCall.chatRoomTitle}
              sx={{ width: 46, height: 46, bgcolor: 'success.main' }}
            >
              {(ringingCall.callerName || ringingCall.chatRoomTitle).charAt(0).toUpperCase()}
            </Avatar>
            <div className='min-w-0 flex-1'>
              <div className='flex items-center gap-1.5'>
                <span className='inline-block h-2 w-2 animate-ping rounded-full bg-emerald-400' />
                <Typography variant='caption' sx={{ color: '#34d399', fontWeight: 700 }}>
                  {ringingCall.mode === 'VIDEO' ? 'Video Call Masuk' : 'Panggilan Suara Masuk'}
                </Typography>
              </div>
              <Typography variant='subtitle2' className='truncate font-bold text-white'>
                {ringingCall.chatRoomTitle}
              </Typography>
              <Typography variant='caption' sx={{ color: 'rgba(226,232,240,0.78)' }}>
                {ringingCall.callerName || 'Peserta'} ({ringingCall.participantCount} di ruang)
              </Typography>
            </div>
            <IconButton
              size='small'
              sx={{ color: 'rgba(226,232,240,0.7)' }}
              onClick={() =>
                setDismissedCallIds(prev => [...prev, ringingCall.livekitRoomName])
              }
            >
              <i className='tabler-x text-lg' />
            </IconButton>
          </div>

          <div className='mt-3 flex items-center gap-2'>
            <Button
              fullWidth
              size='small'
              variant='contained'
              color='success'
              startIcon={<i className='tabler-phone' />}
              onClick={() => {
                selectRoom(ringingCall.chatRoomId)
                void handleStartCall(ringingCall.chatRoomId, 'AUDIO')
              }}
            >
              Suara
            </Button>
            <Button
              fullWidth
              size='small'
              variant='contained'
              color='primary'
              startIcon={<i className='tabler-video' />}
              onClick={() => {
                selectRoom(ringingCall.chatRoomId)
                void handleStartCall(ringingCall.chatRoomId, 'VIDEO')
              }}
            >
              Video
            </Button>
          </div>
        </Paper>
      )}

      {/* LiveKit Call Studio Modal */}
      <LivekitCallModal
        session={activeCallSession}
        onClose={handleEndCall}
      />
    </>
  )
}

export default ChatWrapper
