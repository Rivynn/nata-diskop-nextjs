'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import type { ChangeEvent, ClipboardEvent, FormEvent, KeyboardEvent, RefObject } from 'react'

import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import ClickAwayListener from '@mui/material/ClickAwayListener'
import Fade from '@mui/material/Fade'
import IconButton from '@mui/material/IconButton'
import Paper from '@mui/material/Paper'
import Popper from '@mui/material/Popper'
import TextField from '@mui/material/TextField'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'

import CustomIconButton from '@core/components/mui/IconButton'
import { notify } from '@/libs/toast'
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

const formatDurationSec = (sec: number) => {
  const m = Math.floor(sec / 60)
  const s = sec % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

const pickAudioRecorderMime = () => {
  if (typeof MediaRecorder === 'undefined') return { mimeType: '', ext: 'webm' }
  const candidates = [
    { mimeType: 'audio/webm;codecs=opus', ext: 'webm' },
    { mimeType: 'audio/webm', ext: 'webm' },
    { mimeType: 'audio/ogg;codecs=opus', ext: 'ogg' },
    { mimeType: 'audio/mp4', ext: 'm4a' }
  ]
  for (const c of candidates) {
    if (MediaRecorder.isTypeSupported(c.mimeType)) return c
  }
  return { mimeType: '', ext: 'webm' }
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

  // Voice Note state
  const [isRecordingVoice, setIsRecordingVoice] = useState(false)
  const [recordingSeconds, setRecordingSeconds] = useState(0)

  const anchorRef = useRef<HTMLButtonElement>(null)
  const imageInputRef = useRef<HTMLInputElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const mediaStreamRef = useRef<MediaStream | null>(null)
  const audioChunksRef = useRef<Blob[]>([])
  const recordTimerRef = useRef<number | null>(null)
  const recordActionRef = useRef<'CANCEL' | 'PREVIEW' | 'SEND'>('PREVIEW')
  const recordExtRef = useRef<string>('webm')
  const recordMimeRef = useRef<string>('audio/webm')

  const cleanupRecorderResources = useCallback(() => {
    if (recordTimerRef.current !== null) {
      window.clearInterval(recordTimerRef.current)
      recordTimerRef.current = null
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach(t => t.stop())
      mediaStreamRef.current = null
    }
    mediaRecorderRef.current = null
    audioChunksRef.current = []
    setIsRecordingVoice(false)
    setRecordingSeconds(0)
  }, [])

  useEffect(() => {
    return () => {
      cleanupRecorderResources()
    }
  }, [cleanupRecorderResources])

  useEffect(() => {
    setMsg('')
    setPendingAttachment(null)
    setOpenEmojiPicker(false)
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      recordActionRef.current = 'CANCEL'
      mediaRecorderRef.current.stop()
    } else {
      cleanupRecorderResources()
    }
  }, [room.id, cleanupRecorderResources])

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    try {
      const uploaded = await onUploadAttachment(file)
      setPendingAttachment(uploaded)
      requestAnimationFrame(() => {
        messageInputRef.current?.focus()
      })
    } catch {
      // Error surfaced via useChatWorkspace
    }
  }

  const handlePaste = async (event: ClipboardEvent<HTMLDivElement>) => {
    const items = event.clipboardData?.items
    if (!items) return

    for (const item of Array.from(items)) {
      if (item.type.startsWith('image/')) {
        const file = item.getAsFile()
        if (file) {
          event.preventDefault()
          try {
            const uploaded = await onUploadAttachment(file)
            setPendingAttachment(uploaded)
          } catch {
            // Error handled by workspace
          }
          break
        }
      }
    }
  }

  const startVoiceRecording = async () => {
    if (isRecordingVoice || uploading || sending) return

    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      notify.error('Browser Anda tidak mendukung perekaman pesan suara.')
      return
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const picked = pickAudioRecorderMime()
      const recorder = picked.mimeType
        ? new MediaRecorder(stream, { mimeType: picked.mimeType })
        : new MediaRecorder(stream)

      recordExtRef.current = picked.ext
      recordMimeRef.current = picked.mimeType || recorder.mimeType || 'audio/webm'
      mediaStreamRef.current = stream
      mediaRecorderRef.current = recorder
      audioChunksRef.current = []
      recordActionRef.current = 'PREVIEW'

      recorder.ondataavailable = e => {
        if (e.data && e.data.size > 0) {
          audioChunksRef.current.push(e.data)
        }
      }

      recorder.onstop = async () => {
        const action = recordActionRef.current
        const chunks = [...audioChunksRef.current]
        const mime = recordMimeRef.current
        const ext = recordExtRef.current

        cleanupRecorderResources()

        if (action === 'CANCEL' || chunks.length === 0) return

        const blob = new Blob(chunks, { type: mime })
        if (blob.size < 256) {
          notify.warning('Rekaman suara terlalu singkat.')
          return
        }

        const voiceFile = new File([blob], `voice-note-${Date.now()}.${ext}`, {
          type: mime
        })

        try {
          const uploaded = await onUploadAttachment(voiceFile)
          if (action === 'SEND') {
            await onSendMessage({
              attachment: uploaded,
              replyToId: replyTo?.id ?? null
            })
            onCancelReply()
          } else {
            setPendingAttachment(uploaded)
          }
        } catch {
          // Error handled via hook
        }
      }

      recorder.start(250)
      setIsRecordingVoice(true)
      setRecordingSeconds(0)
      recordTimerRef.current = window.setInterval(() => {
        setRecordingSeconds(prev => prev + 1)
      }, 1000)
    } catch {
      cleanupRecorderResources()
      notify.error('Akses mikrofon ditolak atau perangkat audio tidak tersedia.')
    }
  }

  const stopVoiceRecording = (mode: 'CANCEL' | 'PREVIEW' | 'SEND') => {
    const recorder = mediaRecorderRef.current
    if (!recorder || recorder.state === 'inactive') {
      cleanupRecorderResources()
      return
    }
    recordActionRef.current = mode
    recorder.stop()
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

  const isPendingAudio =
    Boolean(pendingAttachment?.mime?.startsWith('audio/')) ||
    Boolean(pendingAttachment && /^voice-note-/i.test(pendingAttachment.name))

  const canSubmit = Boolean(msg.trim() || pendingAttachment) && !sending && !uploading

  return (
    <form
      autoComplete='off'
      onSubmit={handleSendMsg}
      className='shrink-0 border-bs bg-backgroundPaper px-3 sm:px-4 py-3'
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
        <div className='mb-2 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-divider bg-actionHover/60 px-3 py-2'>
          <div className='flex min-w-0 flex-1 items-center gap-2.5'>
            {pendingAttachment.messageType === 'IMAGE' ? (
              <img
                src={pendingAttachment.url}
                alt={pendingAttachment.name}
                className='h-12 w-12 shrink-0 rounded-lg border border-divider object-cover'
              />
            ) : null}

            {isPendingAudio ? (
              <div className='flex min-w-0 flex-1 items-center gap-2'>
                <i className='tabler-microphone text-xl text-primary shrink-0' />
                <audio
                  controls
                  src={pendingAttachment.url}
                  className='h-8 max-w-[260px] flex-1'
                />
              </div>
            ) : (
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
            )}
          </div>

          <div className='flex items-center gap-2'>
            <Typography variant='caption' color='text.secondary'>
              Siap dikirim
            </Typography>
            {isPendingAudio && (
              <IconButton
                size='small'
                color='error'
                onClick={() => setPendingAttachment(null)}
                aria-label='Hapus pesan suara'
              >
                <i className='tabler-trash text-base' />
              </IconButton>
            )}
          </div>
        </div>
      )}

      {isRecordingVoice ? (
        <div className='flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-error/30 bg-error/5 px-4 py-2'>
          <div className='flex items-center gap-3'>
            <span className='relative flex h-3 w-3'>
              <span className='absolute inline-flex h-full w-full animate-ping rounded-full bg-error opacity-75' />
              <span className='relative inline-flex h-3 w-3 rounded-full bg-error' />
            </span>
            <div>
              <Typography variant='body2' className='font-semibold text-error leading-tight'>
                Merekam Pesan Suara...
              </Typography>
              <Typography variant='caption' className='font-mono text-textSecondary'>
                {formatDurationSec(recordingSeconds)}
              </Typography>
            </div>
          </div>

          <div className='flex items-center gap-2'>
            <Tooltip title='Batalkan rekaman'>
              <IconButton
                size='small'
                color='error'
                onClick={() => stopVoiceRecording('CANCEL')}
                aria-label='Batalkan rekaman suara'
              >
                <i className='tabler-trash text-lg' />
              </IconButton>
            </Tooltip>

            <Button
              size='small'
              variant='tonal'
              color='secondary'
              startIcon={<i className='tabler-player-stop' />}
              onClick={() => stopVoiceRecording('PREVIEW')}
            >
              Pratinjau
            </Button>

            <Button
              size='small'
              variant='contained'
              color='primary'
              startIcon={<i className='tabler-send' />}
              onClick={() => stopVoiceRecording('SEND')}
            >
              Kirim Suara
            </Button>
          </div>
        </div>
      ) : (
        <div className='flex items-end gap-1.5 sm:gap-2'>
          <Tooltip title='Emoji'>
            <IconButton
              ref={anchorRef}
              size='small'
              onClick={() => setOpenEmojiPicker(prev => !prev)}
              aria-label='Pilih emoji'
            >
              <i className='tabler-mood-smile text-xl text-textSecondary' />
            </IconButton>
          </Tooltip>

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

          <Tooltip title='Kirim Gambar'>
            <span>
              <IconButton
                size='small'
                aria-label='Kirim gambar'
                disabled={uploading}
                onClick={() => imageInputRef.current?.click()}
              >
                <i className='tabler-photo text-xl text-textSecondary' />
              </IconButton>
            </span>
          </Tooltip>

          <Tooltip title='Lampirkan Dokumen / File'>
            <span>
              <IconButton
                size='small'
                aria-label='Lampirkan file'
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
              >
                <i className='tabler-paperclip text-xl text-textSecondary' />
              </IconButton>
            </span>
          </Tooltip>

          <input
            ref={imageInputRef}
            hidden
            type='file'
            accept='image/png,image/jpeg,image/webp,image/gif'
            onChange={e => void handleFileChange(e)}
          />

          <input
            ref={fileInputRef}
            hidden
            type='file'
            accept='.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.zip,audio/*,image/*'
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
                : 'Ketik pesan atau tempel gambar...'
            }
            value={msg}
            onChange={event => setMsg(event.target.value)}
            onPaste={e => void handlePaste(e)}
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

          {!msg.trim() && !pendingAttachment && !uploading ? (
            <Tooltip title='Rekam Pesan Suara (Voice Note)'>
              <CustomIconButton
                variant='tonal'
                color='primary'
                type='button'
                onClick={() => void startVoiceRecording()}
                aria-label='Rekam pesan suara'
                className='shrink-0'
              >
                <i className='tabler-microphone text-xl' />
              </CustomIconButton>
            </Tooltip>
          ) : isBelowSmScreen ? (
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
      )}
    </form>
  )
}

export default SendMsgForm
