'use client'

import { memo, useEffect, useMemo, useRef, useState } from 'react'

import Avatar from '@mui/material/Avatar'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import Dialog from '@mui/material/Dialog'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import IconButton from '@mui/material/IconButton'
import Skeleton from '@mui/material/Skeleton'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'

import classnames from 'classnames'

import CustomAvatar from '@core/components/mui/Avatar'
import { getInitials } from '@/utils/getInitials'
import type { ChatMessageItem } from '@/services/chat/chat.service'

type Props = {
  roomId: string
  messages: ChatMessageItem[]
  isGroup: boolean
  loading?: boolean
  hasMore?: boolean
  loadingOlder?: boolean
  searchQuery?: string
  isBelowMdScreen: boolean
  isBelowSmScreen: boolean
  onLoadOlder: () => void
  onReplyMessage: (message: ChatMessageItem) => void
  onDeleteMessage: (messageId: string) => void
}

const formatDayLabel = (iso: string) => {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''

  const now = new Date()
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  const targetStart = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
  const diffDays = Math.round((todayStart - targetStart) / (24 * 60 * 60 * 1000))

  if (diffDays === 0) return 'Hari Ini'
  if (diffDays === 1) return 'Kemarin'

  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric'
  }).format(d)
}

const formatFileSize = (bytes?: number | null) => {
  if (!bytes || bytes <= 0) return ''
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

const formatAudioClock = (sec: number) => {
  if (!Number.isFinite(sec) || sec < 0) return '0:00'
  const whole = Math.floor(sec)
  const mins = Math.floor(whole / 60)
  const rem = whole % 60
  return `${mins}:${String(rem).padStart(2, '0')}`
}

const isAudioAttachment = (msg: ChatMessageItem) =>
  msg.type === 'FILE' &&
  (Boolean(msg.attachmentMime?.startsWith('audio/')) ||
    /\.(webm|ogg|mp3|wav|m4a|aac)(\?|$)/i.test(msg.attachmentUrl || '') ||
    /^voice-note-/i.test(msg.attachmentName || ''))

const getSenderAccentColor = (roleLabel: string) => {
  const lower = roleLabel.toLowerCase()
  if (lower.includes('admin')) return 'error.main'
  if (lower.includes('pegawai')) return 'info.main'
  if (lower.includes('pelatih')) return 'warning.main'
  return 'primary.main'
}

const VoiceNotePlayer = ({
  url,
  isOwn
}: {
  url: string
  isOwn: boolean
}) => {
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const [playing, setPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [rate, setRate] = useState<1 | 1.5 | 2>(1)

  const togglePlay = async () => {
    const audio = audioRef.current
    if (!audio) return
    if (playing) {
      audio.pause()
      setPlaying(false)
    } else {
      try {
        await audio.play()
        setPlaying(true)
      } catch {
        setPlaying(false)
      }
    }
  }

  const cycleRate = () => {
    const next: 1 | 1.5 | 2 = rate === 1 ? 1.5 : rate === 1.5 ? 2 : 1
    setRate(next)
    if (audioRef.current) {
      audioRef.current.playbackRate = next
    }
  }

  const progress = duration > 0 ? Math.min((currentTime / duration) * 100, 100) : 0

  return (
    <div
      className={classnames(
        'mb-1.5 flex min-w-[230px] sm:min-w-[260px] items-center gap-2.5 rounded-xl px-2.5 py-2',
        isOwn ? 'bg-black/15 text-white' : 'bg-actionHover text-textPrimary'
      )}
    >
      <audio
        ref={audioRef}
        preload='metadata'
        src={url}
        onLoadedMetadata={e => {
          const d = e.currentTarget.duration
          if (Number.isFinite(d) && d > 0) setDuration(d)
        }}
        onTimeUpdate={e => {
          setCurrentTime(e.currentTarget.currentTime)
          const d = e.currentTarget.duration
          if (Number.isFinite(d) && d > 0 && duration === 0) setDuration(d)
        }}
        onEnded={() => {
          setPlaying(false)
          setCurrentTime(0)
        }}
      />

      <IconButton
        size='small'
        onClick={() => void togglePlay()}
        aria-label={playing ? 'Jeda pesan suara' : 'Putar pesan suara'}
        sx={{
          width: 34,
          height: 34,
          bgcolor: isOwn ? 'rgba(255,255,255,0.22)' : 'primary.main',
          color: '#ffffff',
          '&:hover': {
            bgcolor: isOwn ? 'rgba(255,255,255,0.32)' : 'primary.dark'
          }
        }}
      >
        <i className={playing ? 'tabler-player-pause text-base' : 'tabler-player-play text-base'} />
      </IconButton>

      <div className='flex min-w-0 flex-1 flex-col gap-1'>
        <div
          className={classnames(
            'relative h-1.5 w-full cursor-pointer overflow-hidden rounded-full',
            isOwn ? 'bg-white/25' : 'bg-primary/20'
          )}
          onClick={e => {
            const audio = audioRef.current
            if (!audio || !duration) return
            const rect = e.currentTarget.getBoundingClientRect()
            const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width))
            audio.currentTime = ratio * duration
            setCurrentTime(audio.currentTime)
          }}
        >
          <div
            className={classnames(
              'h-full rounded-full transition-all duration-100',
              isOwn ? 'bg-white' : 'bg-primary'
            )}
            style={{ width: `${progress}%` }}
          />
        </div>

        <div className='flex items-center justify-between text-[10px] opacity-85'>
          <span className='flex items-center gap-1 font-mono'>
            <i className='tabler-microphone text-[11px]' />
            {formatAudioClock(playing || currentTime > 0 ? currentTime : duration)}
          </span>
          <button
            type='button'
            onClick={cycleRate}
            className={classnames(
              'rounded px-1.5 py-0.5 text-[10px] font-bold transition-colors',
              isOwn ? 'bg-white/20 text-white hover:bg-white/30' : 'bg-primary/10 text-primary hover:bg-primary/20'
            )}
          >
            {rate}x
          </button>
        </div>
      </div>
    </div>
  )
}

const MessageBubble = memo(function MessageBubble({
  msg,
  isGroup,
  isBelowMdScreen,
  isBelowSmScreen,
  onReplyMessage,
  onDeleteMessage,
  onPreviewImage
}: {
  msg: ChatMessageItem
  isGroup: boolean
  isBelowMdScreen: boolean
  isBelowSmScreen: boolean
  onReplyMessage: (message: ChatMessageItem) => void
  onDeleteMessage: (messageId: string) => void
  onPreviewImage: (payload: { url: string; name: string }) => void
}) {
  if (msg.type === 'SYSTEM') {
    return (
      <div className='my-1 flex justify-center'>
        <Chip
          size='small'
          variant='tonal'
          color='info'
          icon={<i className='tabler-phone-call text-sm' />}
          label={msg.body || 'Aktivitas sistem'}
          sx={{ height: 'auto', py: 0.4, '& .MuiChip-label': { whiteSpace: 'normal', textAlign: 'center' } }}
        />
      </div>
    )
  }

  const audioNote = isAudioAttachment(msg)
  const fileExt = (msg.attachmentName?.split('.').pop() || 'FILE').toUpperCase().slice(0, 5)

  return (
    <div
      className={classnames('group flex items-end gap-2', {
        'flex-row-reverse': msg.isOwn
      })}
    >
      {!msg.isOwn &&
        (msg.senderAvatarUrl ? (
          <Avatar
            alt={msg.senderName}
            src={msg.senderAvatarUrl}
            className='is-8 bs-8 shrink-0'
          />
        ) : (
          <CustomAvatar color='primary' skin='light' size={32} className='shrink-0'>
            {getInitials(msg.senderName)}
          </CustomAvatar>
        ))}

      <div
        className={classnames('flex flex-col gap-0.5', {
          'items-end': msg.isOwn,
          'items-start': !msg.isOwn,
          'max-is-[68%]': !isBelowMdScreen,
          'max-is-[76%]': isBelowMdScreen && !isBelowSmScreen,
          'max-is-[82%]': isBelowSmScreen
        })}
      >
        <div
          className={classnames('relative rounded-2xl px-3.5 py-2 shadow-xs', {
            'bg-backgroundPaper border border-divider/60 rounded-bl-xs text-textPrimary':
              !msg.isOwn,
            'bg-primary text-[var(--mui-palette-primary-contrastText)] rounded-br-xs':
              msg.isOwn
          })}
        >
          {isGroup && !msg.isOwn && (
            <Typography
              variant='caption'
              className='mb-1 block font-semibold'
              sx={{ color: getSenderAccentColor(msg.senderRoleLabel) }}
            >
              {msg.senderName}
              {msg.senderRoleLabel ? ` · ${msg.senderRoleLabel}` : ''}
            </Typography>
          )}

          {msg.replyTo && (
            <div
              className={classnames(
                'mb-1.5 rounded-lg border-is-2 px-2.5 py-1.5 text-xs',
                msg.isOwn
                  ? 'border-white/80 bg-black/15 text-white'
                  : 'border-primary bg-actionHover text-textSecondary'
              )}
            >
              <Typography
                variant='caption'
                className='block font-semibold'
                color={msg.isOwn ? 'inherit' : 'primary'}
              >
                {msg.replyTo.senderName}
              </Typography>
              <Typography variant='caption' color='inherit' className='line-clamp-2'>
                {msg.replyTo.body || msg.replyTo.attachmentName || 'Lampiran'}
              </Typography>
            </div>
          )}

          {msg.type === 'IMAGE' && msg.attachmentUrl && (
            <button
              type='button'
              onClick={() =>
                onPreviewImage({
                  url: msg.attachmentUrl!,
                  name: msg.attachmentName || 'Gambar Chat'
                })
              }
              className='mb-1.5 block overflow-hidden rounded-xl border-0 bg-transparent p-0 text-left cursor-pointer'
            >
              <img
                src={msg.attachmentUrl}
                alt={msg.attachmentName || 'Gambar'}
                loading='lazy'
                className='max-h-[240px] w-auto rounded-xl object-cover transition-transform hover:scale-[1.01]'
              />
            </button>
          )}

          {audioNote && msg.attachmentUrl && (
            <VoiceNotePlayer url={msg.attachmentUrl} isOwn={msg.isOwn} />
          )}

          {msg.type === 'FILE' && !audioNote && msg.attachmentUrl && (
            <a
              href={msg.attachmentUrl}
              target='_blank'
              rel='noopener noreferrer'
              download={msg.attachmentName || undefined}
              className={classnames(
                'mb-1.5 flex items-center gap-2.5 rounded-xl px-3 py-2.5 no-underline transition-opacity hover:opacity-90',
                msg.isOwn ? 'bg-black/15 text-white' : 'bg-actionHover text-textPrimary'
              )}
            >
              <div
                className={classnames(
                  'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[10px] font-bold',
                  msg.isOwn ? 'bg-white/20 text-white' : 'bg-primary/10 text-primary'
                )}
              >
                {fileExt}
              </div>
              <div className='min-w-0 flex-1'>
                <Typography variant='body2' color='inherit' className='truncate font-medium'>
                  {msg.attachmentName || 'Unduh File'}
                </Typography>
                {msg.attachmentSize ? (
                  <Typography variant='caption' color='inherit' sx={{ opacity: 0.8 }}>
                    {formatFileSize(msg.attachmentSize)}
                  </Typography>
                ) : null}
              </div>
              <i className='tabler-download text-lg shrink-0 opacity-80' />
            </a>
          )}

          {msg.body && (
            <Typography
              variant='body2'
              color='inherit'
              className='whitespace-pre-wrap leading-relaxed'
              sx={{ overflowWrap: 'anywhere' }}
            >
              {msg.body}
            </Typography>
          )}

          <div className='mt-1 flex items-center justify-end gap-1'>
            <Typography
              variant='caption'
              sx={{
                fontSize: '0.68rem',
                lineHeight: 1,
                opacity: 0.78,
                color: msg.isOwn ? 'inherit' : 'text.secondary'
              }}
            >
              {new Date(msg.createdAt).toLocaleTimeString('id-ID', {
                hour: '2-digit',
                minute: '2-digit'
              })}
            </Typography>

            {msg.isOwn &&
              (msg.isRead ? (
                <i className='tabler-checks text-sm text-info' title='Dibaca' />
              ) : msg.isDelivered ? (
                <i className='tabler-checks text-sm opacity-80' title='Terkirim' />
              ) : (
                <i className='tabler-check text-sm opacity-80' title='Terkirim' />
              ))}
          </div>
        </div>
      </div>

      {/* Reserved slot for hover actions so bubbles never shift horizontally */}
      <div className='flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100 pointer-events-none group-hover:pointer-events-auto'>
        <Tooltip title='Balas'>
          <IconButton
            size='small'
            aria-label='Balas pesan'
            onClick={() => onReplyMessage(msg)}
          >
            <i className='tabler-corner-up-left text-base' />
          </IconButton>
        </Tooltip>
        {msg.isOwn && (
          <Tooltip title='Hapus'>
            <IconButton
              size='small'
              color='error'
              aria-label='Hapus pesan'
              onClick={() => onDeleteMessage(msg.id)}
            >
              <i className='tabler-trash text-base' />
            </IconButton>
          </Tooltip>
        )}
      </div>
    </div>
  )
})

const ChatLog = ({
  roomId,
  messages,
  isGroup,
  loading = false,
  hasMore = false,
  loadingOlder = false,
  searchQuery = '',
  isBelowMdScreen,
  isBelowSmScreen,
  onLoadOlder,
  onReplyMessage,
  onDeleteMessage
}: Props) => {
  const scrollRef = useRef<HTMLDivElement | null>(null)
  const prevRoomIdRef = useRef<string>('')
  const prevLastMsgIdRef = useRef<string | null>(null)
  const [lightboxImage, setLightboxImage] = useState<{ url: string; name: string } | null>(null)

  const filteredMessages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return messages

    return messages.filter(msg =>
      [msg.body ?? '', msg.senderName, msg.attachmentName ?? '']
        .join(' ')
        .toLowerCase()
        .includes(q)
    )
  }, [messages, searchQuery])

  // Smart auto-scroll: hanya scroll ke bawah saat pindah room atau ada pesan baru di akhir
  useEffect(() => {
    const container = scrollRef.current
    if (!container) return

    const lastMsgId = filteredMessages[filteredMessages.length - 1]?.id ?? null
    const switchedRoom = prevRoomIdRef.current !== roomId
    const gotNewTailMessage = lastMsgId !== null && lastMsgId !== prevLastMsgIdRef.current

    if (switchedRoom || gotNewTailMessage) {
      requestAnimationFrame(() => {
        if (scrollRef.current) {
          scrollRef.current.scrollTop = scrollRef.current.scrollHeight
        }
      })
    }

    prevRoomIdRef.current = roomId
    prevLastMsgIdRef.current = lastMsgId
  }, [roomId, filteredMessages])

  let previousDateKey = ''

  return (
    <>
      <div
        ref={scrollRef}
        className='min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-4 py-4 sm:px-6'
        style={{
          backgroundImage:
            'radial-gradient(color-mix(in srgb, var(--mui-palette-text-primary) 6%, transparent) 1px, transparent 0)',
          backgroundSize: '20px 20px'
        }}
      >
        <div className='flex flex-col gap-2.5'>
          {hasMore && (
            <div className='flex justify-center pb-2'>
              <Button
                size='small'
                variant='tonal'
                color='secondary'
                disabled={loadingOlder}
                onClick={onLoadOlder}
                startIcon={<i className='tabler-history' />}
              >
                {loadingOlder ? 'Memuat...' : 'Muat pesan sebelumnya'}
              </Button>
            </div>
          )}

          {isGroup && (
            <div className='mx-auto mb-2 max-w-md rounded-xl border border-divider/60 bg-backgroundPaper/90 px-4 py-2.5 text-center shadow-xs'>
              <Typography variant='caption' color='text.secondary' className='block'>
                <strong className='text-textPrimary'>Grup Pelatihan</strong> — Terhubung otomatis untuk
                admin, pegawai, pelatih, dan peserta pelatihan ini.
              </Typography>
            </div>
          )}

          {loading && filteredMessages.length === 0 ? (
            <div className='flex flex-col gap-3 py-4'>
              <Skeleton variant='rounded' width='55%' height={46} />
              <Skeleton variant='rounded' width='45%' height={46} className='self-end' />
              <Skeleton variant='rounded' width='62%' height={54} />
            </div>
          ) : filteredMessages.length === 0 ? (
            <div className='my-auto py-16 text-center'>
              <div className='mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-backgroundPaper shadow-xs'>
                <i className='tabler-message-dots text-2xl text-primary' />
              </div>
              <Typography variant='body2' color='text.secondary'>
                {searchQuery.trim()
                  ? 'Tidak ada pesan yang cocok dengan kata kunci.'
                  : 'Belum ada pesan. Kirim sapaan pertama Anda!'}
              </Typography>
            </div>
          ) : (
            filteredMessages.map(msg => {
              const d = new Date(msg.createdAt)
              const dayKey = Number.isNaN(d.getTime())
                ? ''
                : `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
              const showDateSeparator = Boolean(dayKey && dayKey !== previousDateKey)
              if (dayKey) previousDateKey = dayKey

              return (
                <div key={msg.id} className='flex flex-col gap-2'>
                  {showDateSeparator && (
                    <div className='my-1.5 flex justify-center'>
                      <Chip
                        size='small'
                        label={formatDayLabel(msg.createdAt)}
                        variant='filled'
                        sx={{
                          height: 22,
                          fontSize: '0.72rem',
                          bgcolor: 'background.paper',
                          color: 'text.secondary',
                          boxShadow: 1
                        }}
                      />
                    </div>
                  )}

                  <MessageBubble
                    msg={msg}
                    isGroup={isGroup}
                    isBelowMdScreen={isBelowMdScreen}
                    isBelowSmScreen={isBelowSmScreen}
                    onReplyMessage={onReplyMessage}
                    onDeleteMessage={onDeleteMessage}
                    onPreviewImage={setLightboxImage}
                  />
                </div>
              )
            })
          )}
        </div>
      </div>

      {/* Lightbox Pratinjau Gambar */}
      <Dialog
        open={Boolean(lightboxImage)}
        onClose={() => setLightboxImage(null)}
        maxWidth='md'
        fullWidth
      >
        {lightboxImage && (
          <>
            <DialogTitle className='flex items-center justify-between gap-3'>
              <Typography variant='subtitle1' className='truncate font-semibold'>
                {lightboxImage.name}
              </Typography>
              <div className='flex items-center gap-1'>
                <Button
                  size='small'
                  variant='tonal'
                  component='a'
                  href={lightboxImage.url}
                  download={lightboxImage.name}
                  target='_blank'
                  rel='noopener noreferrer'
                  startIcon={<i className='tabler-download' />}
                >
                  Unduh
                </Button>
                <IconButton size='small' onClick={() => setLightboxImage(null)}>
                  <i className='tabler-x' />
                </IconButton>
              </div>
            </DialogTitle>
            <DialogContent dividers className='flex items-center justify-center bg-black/90 p-4'>
              <img
                src={lightboxImage.url}
                alt={lightboxImage.name}
                className='max-h-[75vh] max-w-full rounded-lg object-contain'
              />
            </DialogContent>
          </>
        )}
      </Dialog>
    </>
  )
}

export default ChatLog
