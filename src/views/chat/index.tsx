'use client'

import { useEffect, useRef, useState } from 'react'

import Alert from '@mui/material/Alert'
import Backdrop from '@mui/material/Backdrop'
import LinearProgress from '@mui/material/LinearProgress'
import Snackbar from '@mui/material/Snackbar'
import useMediaQuery from '@mui/material/useMediaQuery'
import type { Theme } from '@mui/material/styles'

import classNames from 'classnames'

import { useSettings } from '@core/hooks/useSettings'
import { useChatWorkspace } from '@/hooks/chat/useChatWorkspace'
import { commonLayoutClasses } from '@layouts/utils/layoutClasses'
import ChatContent from './ChatContent'
import SidebarLeft from './SidebarLeft'

const ChatWrapper = () => {
  const [backdropOpen, setBackdropOpen] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const messageInputRef = useRef<HTMLDivElement>(null)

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
    deleteMessage
  } = useChatWorkspace()

  const isBelowMdScreen = useMediaQuery((theme: Theme) => theme.breakpoints.down('md'))
  const isBelowSmScreen = useMediaQuery((theme: Theme) => theme.breakpoints.down('sm'))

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

  return (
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
      />

      <Backdrop
        open={backdropOpen}
        onClick={() => setBackdropOpen(false)}
        className='absolute z-10'
      />

      <Snackbar
        open={Boolean(error)}
        autoHideDuration={4500}
        onClose={() => setError(null)}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
      >
        <Alert severity='error' onClose={() => setError(null)} variant='filled'>
          {error}
        </Alert>
      </Snackbar>
    </div>
  )
}

export default ChatWrapper
