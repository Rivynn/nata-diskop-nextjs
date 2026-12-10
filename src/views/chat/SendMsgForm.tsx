'use client'

import { useEffect, useRef, useState } from 'react'
import type { ChangeEvent, FormEvent, KeyboardEvent, RefObject } from 'react'

import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import ClickAwayListener from '@mui/material/ClickAwayListener'
import Fade from '@mui/material/Fade'
import IconButton from '@mui/material/IconButton'
import Paper from '@mui/material/Paper'
import Popper from '@mui/material/Popper'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'

import CustomIconButton from '@core/components/mui/IconButton'
import type { UploadedChatAttachment } from '@/hooks/chat/useChatWorkspace'
import type { ChatMessageItem, ChatRoomSummary } from '@/services/chat/chat.service'

const QUICK_EMOJIS = [
  '😀', '😃', '😄', '😁', '😊', '🥰', '😍', '🤩',
  '😅', '😂', '🤣', '😉', '🙂', '🤔', '🫡', '🙏',
  '👍', '👎', '👏', '🙌', '🤝', '💪', '🎉', '🔥',
  '❤️', '✨', '✅', '❌', '📌', '📝', '📅', '📢'
]

type Props = {
  room: ChatRoomSummary
  isBelowSmScreen: boolean
  messageInputRef: RefObject<HTMLDivElement>
  replyTo: ChatMessageItem | null
  onCancelReply: () => void
  sending: boolean
  uploading: boolean
  onUploadAttachment: (file: File) => Promise<UploadedChatAttachment>
  onSendMessage: (input: {
    body?: string
    attachment?: UploadedChatAttachment | null
    replyToId?: string | null
  }) => Promise<unknown>
}

const SendMsgForm = ({
  room,
  isBelowSmScreen,
  messageInputRef,
  replyTo,
  onCancelReply,
  sending,
  uploading,
  onUploadAttachment,
  onSendMessage
}: Props) => {
  const [msg, setMsg] = useState('')
  const [pendingAttachment, setPendingAttachment] =
    useState<UploadedChatAttachment | null>(null)
  const [openEmojiPicker, setOpenEmojiPicker] = useState(false)

  const anchorRef = useRef<HTMLButtonElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setMsg('')
    setPendingAttachment(null)
    setOpenEmojiPicker(false)
  }, [room.id])

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    const uploaded = await onUploadAttachment(file)
    setPendingAttachment(uploaded)
    requestAnimationFrame(() => {
      messageInputRef.current?.focus()
    })
  }

  const handleSendMsg = async (
    event: FormEvent<HTMLFormElement> | KeyboardEvent<HTMLDivElement>
  ) => {
    event.preventDefault()

    const trimmedMessage = msg.trim()
    if ((!trimmedMessage && !pendingAttachment) || sending || uploading) return

    await onSendMessage({
      body: trimmedMessage,
      attachment: pendingAttachment,
      replyToId: replyTo?.id ?? null
    })

    setMsg('')
    setPendingAttachment(null)
    setOpenEmojiPicker(false)
    onCancelReply()

    requestAnimationFrame(() => {
      messageInputRef.current?.focus()
    })
  }

  const appendEmoji = (value: string) => {
    setMsg(prev => prev + value)
    setOpenEmojiPicker(false)
    requestAnimationFrame(() => {
      messageInputRef.current?.focus()
    })
  }

  if (!room.canSendMessage) {
    return (
      <div className='shrink-0 border-bs bg-backgroundPaper px-6 py-4 text-center'>
        <Typography variant='body2' color='text.secondary'>
          Mode baca saja — hanya admin atau pelatih yang dapat mengirim pesan di grup ini.
        </Typography>
      </div>
    )
  }

  const canSubmit = Boolean(msg.trim() || pendingAttachment) && !sending && !uploading

  return (
    <form
      autoComplete='off'
      onSubmit={handleSendMsg}
      className='shrink-0 border-bs bg-backgroundPaper px-4 py-3'
    >
      {replyTo && (
        <div className='mb-2 flex items-center justify-between gap-3 rounded-lg bg-actionHover px-3 py-2'>
          <div className='min-w-0 flex-1 border-is-2 border-primary ps-2.5'>
            <Typography variant='caption' color='primary' className='block font-semibold'>
              Membalas {replyTo.senderName}
            </Typography>
            <Typography variant='caption' color='text.secondary' className='truncate block'>
              {replyTo.body || replyTo.attachmentName || 'Lampiran'}
            </Typography>
          </div>
          <IconButton size='small' onClick={onCancelReply} aria-label='Batal balas'>
            <i className='tabler-x text-base' />
          </IconButton>
        </div>
      )}

      {pendingAttachment && (
        <div className='mb-2 flex items-center justify-between gap-2 rounded-lg bg-actionHover px-3 py-1.5'>
          <Chip
            size='small'
            variant='tonal'
            color='primary'
            icon={
              <i
                className={
                  pendingAttachment.messageType === 'IMAGE'
                    ? 'tabler-photo'
                    : 'tabler-paperclip'
                }
              />
            }
            label={pendingAttachment.name}
            onDelete={() => setPendingAttachment(null)}
          />
          <Typography variant='caption' color='text.secondary'>
            Siap dikirim
          </Typography>
        </div>
      )}

      <div className='flex items-end gap-2'>
        <IconButton
          ref={anchorRef}
          size='small'
          onClick={() => setOpenEmojiPicker(prev => !prev)}
          aria-label='Pilih emoji'
        >
          <i className='tabler-mood-smile text-xl text-textSecondary' />
        </IconButton>

        <Popper
          open={openEmojiPicker}
          transition
          disablePortal
          placement='top-start'
          className='z-[20]'
          anchorEl={anchorRef.current}
        >
          {({ TransitionProps }) => (
            <Fade {...TransitionProps}>
              <Paper className='mb-2 w-[264px] p-2.5 shadow-lg border border-divider'>
                <ClickAwayListener onClickAway={() => setOpenEmojiPicker(false)}>
                  <div className='grid grid-cols-8 gap-1'>
                    {QUICK_EMOJIS.map(emoji => (
                      <button
                        key={emoji}
                        type='button'
                        onClick={() => appendEmoji(emoji)}
                        className='flex h-8 w-8 items-center justify-center rounded-md text-lg hover:bg-actionHover transition-colors'
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                </ClickAwayListener>
              </Paper>
            </Fade>
          )}
        </Popper>

        <IconButton
          size='small'
          aria-label='Lampirkan file'
          title='Lampirkan gambar atau dokumen'
          disabled={uploading}
          onClick={() => fileInputRef.current?.click()}
        >
          <i className='tabler-paperclip text-xl text-textSecondary' />
        </IconButton>

        <input
          ref={fileInputRef}
          hidden
          type='file'
          onChange={e => void handleFileChange(e)}
        />

        <TextField
          fullWidth
          multiline
          maxRows={4}
          size='small'
          placeholder={
            room.type === 'TRAINING_GROUP'
              ? `Kirim pesan ke grup ${room.title}...`
              : `Ketik pesan...`
          }
          value={msg}
          onChange={event => setMsg(event.target.value)}
          sx={{
            '& .MuiOutlinedInput-root': {
              borderRadius: 3,
              bgcolor: 'action.hover',
              '& fieldset': { borderColor: 'transparent' },
              '&:hover fieldset': { borderColor: 'divider' },
              '&.Mui-focused fieldset': { borderColor: 'primary.main' }
            }
          }}
          onKeyDown={(event: KeyboardEvent<HTMLDivElement>) => {
            if (event.key === 'Enter' && !event.shiftKey) {
              event.preventDefault()
              event.currentTarget.closest('form')?.requestSubmit()
            }
          }}
          inputRef={messageInputRef}
        />

        {isBelowSmScreen ? (
          <CustomIconButton
            variant='contained'
            color='primary'
            type='submit'
            disabled={!canSubmit}
            aria-label='Kirim pesan'
          >
            <i className='tabler-send' />
          </CustomIconButton>
        ) : (
          <Button
            variant='contained'
            color='primary'
            type='submit'
            disabled={!canSubmit}
            className='shrink-0 rounded-xl px-4'
            endIcon={<i className='tabler-send' />}
          >
            {sending ? 'Mengirim...' : uploading ? 'Mengunggah...' : 'Kirim'}
          </Button>
        )}
      </div>
    </form>
  )
}

export default SendMsgForm
