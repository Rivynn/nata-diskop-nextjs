'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import Avatar from '@mui/material/Avatar'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import CircularProgress from '@mui/material/CircularProgress'
import Dialog from '@mui/material/Dialog'
import IconButton from '@mui/material/IconButton'
import Paper from '@mui/material/Paper'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'

import {
  ConnectionState,
  Room,
  RoomEvent,
  Track,
  VideoPresets,
  type LocalParticipant,
  type Participant,
  type RemoteParticipant,
  type TrackPublication
} from 'livekit-client'

import { notify } from '@/libs/toast'
import type { JoinCallPayload } from '@/services/chat/livekit-call.service'

type Props = {
  session: JoinCallPayload | null
  onClose: (chatRoomId: string) => void
}

type ParticipantSnapshot = {
  sid: string
  identity: string
  name: string
  avatarUrl: string | null
  roleLabel: string | null
  isLocal: boolean
  isSpeaking: boolean
  isMicEnabled: boolean
  isCamEnabled: boolean
  isScreenSharing: boolean
  videoTrack: Track | null
  screenTrack: Track | null
  audioTrack: Track | null
  participant: Participant
}

function parseParticipantMeta(raw?: string): {
  avatarUrl: string | null
  roleLabel: string | null
} {
  if (!raw) return { avatarUrl: null, roleLabel: null }
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>
    return {
      avatarUrl: typeof parsed.avatarUrl === 'string' ? parsed.avatarUrl : null,
      roleLabel: typeof parsed.roleLabel === 'string' ? parsed.roleLabel : null
    }
  } catch {
    return { avatarUrl: null, roleLabel: null }
  }
}

function formatCallDuration(totalSeconds: number) {
  const h = Math.floor(totalSeconds / 3600)
  const m = Math.floor((totalSeconds % 3600) / 60)
  const s = totalSeconds % 60
  if (h > 0) {
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  }
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

function buildSnapshot(p: Participant, isLocal: boolean): ParticipantSnapshot {
  const meta = parseParticipantMeta(p.metadata)
  const videoPubs = Array.from(p.videoTrackPublications.values()) as TrackPublication[]
  const audioPubs = Array.from(p.audioTrackPublications.values()) as TrackPublication[]

  const camPub = videoPubs.find(pub => pub.source === Track.Source.Camera && pub.track && !pub.isMuted)
    ?? videoPubs.find(pub => pub.source !== Track.Source.ScreenShare && pub.track && !pub.isMuted)
  const screenPub = videoPubs.find(pub => pub.source === Track.Source.ScreenShare && pub.track && !pub.isMuted)
  const micPub = audioPubs.find(pub => pub.track)

  return {
    sid: p.sid || p.identity,
    identity: p.identity,
    name: p.name || 'Pengguna',
    avatarUrl: meta.avatarUrl,
    roleLabel: meta.roleLabel,
    isLocal,
    isSpeaking: p.isSpeaking,
    isMicEnabled: p.isMicrophoneEnabled,
    isCamEnabled: Boolean(camPub?.track) && p.isCameraEnabled,
    isScreenSharing: Boolean(screenPub?.track),
    videoTrack: (camPub?.track as Track | undefined) ?? null,
    screenTrack: (screenPub?.track as Track | undefined) ?? null,
    audioTrack: (!isLocal ? (micPub?.track as Track | undefined) : undefined) ?? null,
    participant: p
  }
}

const TrackVideoView = ({
  track,
  mirror = false,
  contain = false
}: {
  track: Track
  mirror?: boolean
  contain?: boolean
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null)

  useEffect(() => {
    const el = videoRef.current
    if (!el || !track) return

    track.attach(el)
    return () => {
      track.detach(el)
    }
  }, [track])

  return (
    <video
      ref={videoRef}
      autoPlay
      playsInline
      muted
      className={`h-full w-full ${contain ? 'object-contain bg-black' : 'object-cover'} ${
        mirror ? '-scale-x-100' : ''
      }`}
    />
  )
}

const RemoteAudioRenderer = ({ track }: { track: Track }) => {
  const audioRef = useRef<HTMLAudioElement | null>(null)

  useEffect(() => {
    const el = audioRef.current
    if (!el || !track) return

    track.attach(el)
    return () => {
      track.detach(el)
    }
  }, [track])

  return <audio ref={audioRef} autoPlay playsInline className='hidden' />
}

const ParticipantTile = ({
  snap,
  compact = false
}: {
  snap: ParticipantSnapshot
  compact?: boolean
}) => {
  return (
    <Box
      className='relative flex flex-col items-center justify-center overflow-hidden rounded-2xl transition-all duration-200'
      sx={{
        minHeight: compact ? 170 : 230,
        height: '100%',
        width: '100%',
        background: 'linear-gradient(160deg, rgba(30,41,59,0.92) 0%, rgba(15,23,42,0.98) 100%)',
        border: snap.isSpeaking ? '2px solid #34d399' : '1px solid rgba(148,163,184,0.18)',
        boxShadow: snap.isSpeaking
          ? '0 0 28px rgba(52, 211, 153, 0.28)'
          : '0 8px 24px rgba(0, 0, 0, 0.28)'
      }}
    >
      {snap.videoTrack && snap.isCamEnabled ? (
        <TrackVideoView track={snap.videoTrack} mirror={snap.isLocal} />
      ) : (
        <div className='flex flex-col items-center justify-center gap-3 p-4 text-center'>
          <div
            className={`relative rounded-full p-1 transition-all duration-200 ${
              snap.isSpeaking
                ? 'ring-4 ring-emerald-400/60 bg-emerald-500/20'
                : 'ring-2 ring-white/15 bg-white/5'
            }`}
          >
            <Avatar
              src={snap.avatarUrl || undefined}
              alt={snap.name}
              sx={{
                width: compact ? 64 : 84,
                height: compact ? 64 : 84,
                fontSize: compact ? 24 : 30,
                fontWeight: 700,
                bgcolor: 'primary.main',
                color: '#ffffff'
              }}
            >
              {snap.name.charAt(0).toUpperCase()}
            </Avatar>
          </div>

          <div>
            <Typography
              variant={compact ? 'body2' : 'subtitle1'}
              className='font-semibold text-white'
            >
              {snap.name} {snap.isLocal ? '(Anda)' : ''}
            </Typography>
            {snap.roleLabel && (
              <Typography variant='caption' sx={{ color: 'rgba(203,213,225,0.78)' }}>
                {snap.roleLabel}
              </Typography>
            )}
          </div>
        </div>
      )}

      {/* Bottom Nameplate Overlay */}
      <div className='pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 bg-gradient-to-t from-black/80 via-black/40 to-transparent px-3.5 py-2.5'>
        <div className='flex min-w-0 items-center gap-2'>
          {snap.isSpeaking && (
            <span className='inline-block h-2 w-2 shrink-0 animate-pulse rounded-full bg-emerald-400' />
          )}
          <Typography variant='caption' className='truncate font-semibold text-white'>
            {snap.name}
            {snap.isLocal ? ' (Anda)' : ''}
          </Typography>
        </div>

        <div className='flex items-center gap-1'>
          {!snap.isMicEnabled && (
            <span className='flex h-6 w-6 items-center justify-center rounded-full bg-rose-500/90 text-white'>
              <i className='tabler-microphone-off text-[14px]' />
            </span>
          )}
          {!snap.isCamEnabled && (
            <span className='flex h-6 w-6 items-center justify-center rounded-full bg-slate-800/80 text-slate-200'>
              <i className='tabler-video-off text-[14px]' />
            </span>
          )}
        </div>
      </div>
    </Box>
  )
}

const LivekitCallModal = ({ session, onClose }: Props) => {
  const roomRef = useRef<Room | null>(null)
  const [connState, setConnState] = useState<ConnectionState>(ConnectionState.Disconnected)
  const [snapshots, setSnapshots] = useState<ParticipantSnapshot[]>([])
  const [micEnabled, setMicEnabled] = useState(true)
  const [camEnabled, setCamEnabled] = useState(false)
  const [screenEnabled, setScreenEnabled] = useState(false)
  const [minimized, setMinimized] = useState(false)
  const [elapsedSec, setElapsedSec] = useState(0)
  const [connectError, setConnectError] = useState<string | null>(null)
  const [togglingMedia, setTogglingMedia] = useState(false)

  const syncParticipants = useCallback((room: Room) => {
    const localSnap = buildSnapshot(room.localParticipant as LocalParticipant, true)
    const remoteSnaps = Array.from(room.remoteParticipants.values()).map(
      (rp: RemoteParticipant) => buildSnapshot(rp, false)
    )
    setSnapshots([localSnap, ...remoteSnaps])
    setMicEnabled(room.localParticipant.isMicrophoneEnabled)
    setCamEnabled(room.localParticipant.isCameraEnabled)
    setScreenEnabled(room.localParticipant.isScreenShareEnabled)
  }, [])

  useEffect(() => {
    if (!session) return

    let disposed = false
    setMinimized(false)
    setElapsedSec(0)
    setConnectError(null)
    setConnState(ConnectionState.Connecting)

    const room = new Room({
      adaptiveStream: true,
      dynacast: true,
      videoCaptureDefaults: {
        resolution: VideoPresets.h720.resolution
      }
    })

    roomRef.current = room

    const refresh = () => {
      if (!disposed) syncParticipants(room)
    }

    room.on(RoomEvent.ConnectionStateChanged, state => {
      if (!disposed) setConnState(state)
    })
    room.on(RoomEvent.ParticipantConnected, refresh)
    room.on(RoomEvent.ParticipantDisconnected, refresh)
    room.on(RoomEvent.TrackSubscribed, refresh)
    room.on(RoomEvent.TrackUnsubscribed, refresh)
    room.on(RoomEvent.LocalTrackPublished, refresh)
    room.on(RoomEvent.LocalTrackUnpublished, refresh)
    room.on(RoomEvent.TrackMuted, refresh)
    room.on(RoomEvent.TrackUnmuted, refresh)
    room.on(RoomEvent.ActiveSpeakersChanged, refresh)
    room.on(RoomEvent.Disconnected, () => {
      if (!disposed) {
        setConnState(ConnectionState.Disconnected)
      }
    })

    const connectToLivekit = async () => {
      try {
        await room.connect(session.serverUrl, session.token)
        if (disposed) {
          await room.disconnect()
          return
        }

        try {
          await room.localParticipant.setMicrophoneEnabled(true)
        } catch {
          notify.warning('Mikrofon tidak diizinkan atau tidak tersedia.')
        }

        if (session.mode === 'VIDEO') {
          try {
            await room.localParticipant.setCameraEnabled(true)
          } catch {
            notify.warning('Kamera tidak tersedia — terhubung dengan audio.')
          }
        }

        refresh()
      } catch (err) {
        if (!disposed) {
          const message =
            err instanceof Error ? err.message : 'Gagal terhubung ke ruang panggilan.'
          setConnectError(message)
          notify.error(message)
        }
      }
    }

    void connectToLivekit()

    return () => {
      disposed = true
      void room.disconnect()
      roomRef.current = null
      setSnapshots([])
    }
  }, [session, syncParticipants])

  useEffect(() => {
    if (!session || connState !== ConnectionState.Connected) return
    const timer = window.setInterval(() => {
      setElapsedSec(prev => prev + 1)
    }, 1000)
    return () => window.clearInterval(timer)
  }, [session, connState])

  const handleToggleMic = async () => {
    const room = roomRef.current
    if (!room || togglingMedia) return
    setTogglingMedia(true)
    try {
      await room.localParticipant.setMicrophoneEnabled(!micEnabled)
      syncParticipants(room)
    } catch {
      notify.error('Gagal mengubah status mikrofon.')
    } finally {
      setTogglingMedia(false)
    }
  }

  const handleToggleCam = async () => {
    const room = roomRef.current
    if (!room || togglingMedia) return
    setTogglingMedia(true)
    try {
      await room.localParticipant.setCameraEnabled(!camEnabled)
      syncParticipants(room)
    } catch {
      notify.error('Kamera tidak dapat diakses pada perangkat ini.')
    } finally {
      setTogglingMedia(false)
    }
  }

  const handleToggleScreen = async () => {
    const room = roomRef.current
    if (!room || togglingMedia) return
    setTogglingMedia(true)
    try {
      await room.localParticipant.setScreenShareEnabled(!screenEnabled)
      syncParticipants(room)
    } catch {
      notify.warning('Berbagi layar dibatalkan atau tidak didukung.')
    } finally {
      setTogglingMedia(false)
    }
  }

  const handleEndCall = async () => {
    const targetRoomId = session?.chatRoomId
    if (roomRef.current) {
      await roomRef.current.disconnect().catch(() => undefined)
      roomRef.current = null
    }
    if (targetRoomId) {
      onClose(targetRoomId)
    }
  }

  const remoteAudios = useMemo(
    () => snapshots.filter(s => !s.isLocal && Boolean(s.audioTrack)),
    [snapshots]
  )

  const activeScreenShare = useMemo(
    () => snapshots.find(s => Boolean(s.screenTrack)) ?? null,
    [snapshots]
  )

  if (!session) return null

  const remoteCount = snapshots.filter(s => !s.isLocal).length
  const totalCount = Math.max(snapshots.length, 1)
  const isConnected = connState === ConnectionState.Connected

  return (
    <>
      {/* Always keep remote audio attached even when minimized */}
      {remoteAudios.map(s =>
        s.audioTrack ? <RemoteAudioRenderer key={`aud-${s.sid}`} track={s.audioTrack} /> : null
      )}

      {/* Floating Minimized Call Widget */}
      {minimized && (
        <Paper
          elevation={12}
          sx={{
            position: 'fixed',
            bottom: 24,
            right: 24,
            zIndex: 1450,
            width: 310,
            borderRadius: 4,
            overflow: 'hidden',
            color: '#fff',
            background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
            border: '1px solid rgba(255,255,255,0.16)'
          }}
        >
          <div className='flex items-center justify-between gap-2 px-4 py-3'>
            <div className='min-w-0 flex-1'>
              <div className='flex items-center gap-1.5'>
                <span className='inline-block h-2 w-2 animate-pulse rounded-full bg-emerald-400' />
                <Typography variant='caption' sx={{ color: '#34d399', fontWeight: 700 }}>
                  {isConnected ? formatCallDuration(elapsedSec) : 'Menghubungkan...'}
                </Typography>
              </div>
              <Typography variant='body2' className='truncate font-semibold text-white'>
                {session.chatRoomTitle}
              </Typography>
              <Typography variant='caption' sx={{ color: 'rgba(226,232,240,0.72)' }}>
                {totalCount} peserta di ruangan
              </Typography>
            </div>

            <div className='flex items-center gap-1'>
              <Tooltip title='Buka layar panggilan'>
                <IconButton
                  size='small'
                  sx={{ color: '#fff', bgcolor: 'rgba(255,255,255,0.1)' }}
                  onClick={() => setMinimized(false)}
                >
                  <i className='tabler-arrows-maximize text-lg' />
                </IconButton>
              </Tooltip>
              <Tooltip title='Akhiri panggilan'>
                <IconButton
                  size='small'
                  sx={{ color: '#fff', bgcolor: '#ef4444', '&:hover': { bgcolor: '#dc2626' } }}
                  onClick={() => void handleEndCall()}
                >
                  <i className='tabler-phone-off text-lg' />
                </IconButton>
              </Tooltip>
            </div>
          </div>
        </Paper>
      )}

      {/* Full Premium Call Stage Dialog */}
      <Dialog
        open={!minimized}
        maxWidth='lg'
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: 4,
            overflow: 'hidden',
            bgcolor: '#0b1120',
            color: '#f8fafc',
            backgroundImage:
              'radial-gradient(circle at 18% 15%, rgba(56, 189, 248, 0.14), transparent 42%), radial-gradient(circle at 82% 85%, rgba(16, 185, 129, 0.12), transparent 44%)',
            border: '1px solid rgba(148, 163, 184, 0.2)',
            minHeight: { xs: '78vh', md: '74vh' },
            display: 'flex',
            flexDirection: 'column'
          }
        }}
      >
        {/* Top Studio Bar */}
        <div className='flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-slate-950/55 px-5 py-3.5 backdrop-blur-md'>
          <div className='flex min-w-0 items-center gap-3'>
            <div className='flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-400/30'>
              <i
                className={`${
                  session.mode === 'VIDEO' ? 'tabler-video' : 'tabler-phone-call'
                } text-xl`}
              />
            </div>

            <div className='min-w-0'>
              <div className='flex flex-wrap items-center gap-2'>
                <Typography variant='subtitle1' className='truncate font-bold text-white'>
                  {session.chatRoomTitle}
                </Typography>
                <Chip
                  size='small'
                  label={
                    session.chatRoomType === 'TRAINING_GROUP'
                      ? 'Grup Pelatihan'
                      : 'Panggilan Pribadi'
                  }
                  sx={{
                    height: 20,
                    fontSize: '0.68rem',
                    fontWeight: 600,
                    bgcolor: 'rgba(99, 102, 241, 0.22)',
                    color: '#c7d2fe'
                  }}
                />
              </div>

              <div className='mt-0.5 flex items-center gap-2.5 text-xs text-slate-300'>
                <span className='flex items-center gap-1.5'>
                  <span
                    className={`inline-block h-2 w-2 rounded-full ${
                      isConnected ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
                    }`}
                  />
                  {connectError
                    ? 'Koneksi Bermasalah'
                    : isConnected
                      ? `Panggilan Terenkripsi • ${formatCallDuration(elapsedSec)}`
                      : 'Menghubungkan...'}
                </span>
                <span>•</span>
                <span>{totalCount} peserta</span>
              </div>
            </div>
          </div>

          <div className='flex items-center gap-2'>
            <Tooltip title='Perkecil jendela (tetap tersambung sambil chat)'>
              <IconButton
                size='small'
                onClick={() => setMinimized(true)}
                sx={{
                  color: '#e2e8f0',
                  bgcolor: 'rgba(255,255,255,0.08)',
                  '&:hover': { bgcolor: 'rgba(255,255,255,0.16)' }
                }}
              >
                <i className='tabler-arrows-minimize text-lg' />
              </IconButton>
            </Tooltip>
          </div>
        </div>

        {/* Main Stage */}
        <div className='relative flex min-h-0 flex-1 flex-col gap-3 p-4 sm:p-5 overflow-y-auto'>
          {connectError ? (
            <div className='m-auto flex max-w-md flex-col items-center gap-3 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-6 text-center'>
              <i className='tabler-wifi-off text-4xl text-rose-400' />
              <Typography variant='h6' className='font-bold text-white'>
                Gagal Tersambung ke Panggilan
              </Typography>
              <Typography variant='body2' sx={{ color: 'rgba(226,232,240,0.85)' }}>
                {connectError}
              </Typography>
              <Button
                variant='contained'
                color='error'
                onClick={() => void handleEndCall()}
              >
                Tutup
              </Button>
            </div>
          ) : !isConnected ? (
            <div className='m-auto flex flex-col items-center gap-4 py-12 text-center'>
              <CircularProgress size={44} sx={{ color: '#34d399' }} />
              <div>
                <Typography variant='subtitle1' className='font-semibold text-white'>
                  Menyiapkan Ruang Panggilan...
                </Typography>
                <Typography variant='caption' sx={{ color: 'rgba(203,213,225,0.75)' }}>
                  Mengamankan jalur audio &amp; video real-time
                </Typography>
              </div>
            </div>
          ) : (
            <>
              {activeScreenShare?.screenTrack && (
                <Box
                  className='relative overflow-hidden rounded-2xl border border-indigo-400/40 bg-black'
                  sx={{ height: { xs: 240, md: 360 } }}
                >
                  <TrackVideoView track={activeScreenShare.screenTrack} contain />
                  <div className='absolute top-3 left-3 flex items-center gap-2 rounded-full bg-black/70 px-3 py-1 text-xs font-semibold text-white backdrop-blur-sm'>
                    <i className='tabler-screen-share text-indigo-300' />
                    <span>{activeScreenShare.name} membagikan layar</span>
                  </div>
                </Box>
              )}

              {remoteCount === 0 && (
                <div className='flex items-center justify-center rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-center'>
                  <Typography variant='caption' sx={{ color: '#cbd5e1' }}>
                    Panggilan aktif &amp; undangan telah dikirim ke{' '}
                    {session.chatRoomType === 'TRAINING_GROUP' ? 'anggota grup' : 'lawan bicara'}. Menunggu peserta lain bergabung...
                  </Typography>
                </div>
              )}

              <div
                className={`grid flex-1 gap-3.5 ${
                  snapshots.length <= 1
                    ? 'grid-cols-1 max-w-2xl w-full mx-auto'
                    : snapshots.length === 2
                      ? 'grid-cols-1 md:grid-cols-2'
                      : snapshots.length <= 4
                        ? 'grid-cols-1 sm:grid-cols-2'
                        : 'grid-cols-2 lg:grid-cols-3'
                }`}
              >
                {snapshots.map(snap => (
                  <ParticipantTile
                    key={snap.sid}
                    snap={snap}
                    compact={snapshots.length > 2 || Boolean(activeScreenShare)}
                  />
                ))}
              </div>
            </>
          )}
        </div>

        {/* Bottom Glass Controls Bar */}
        <div className='flex items-center justify-center border-t border-white/10 bg-slate-950/75 px-4 py-3.5 backdrop-blur-md'>
          <div className='flex flex-wrap items-center justify-center gap-3 rounded-full border border-white/10 bg-white/5 px-5 py-2'>
            <Tooltip title={micEnabled ? 'Matikan Mikrofon' : 'Nyalakan Mikrofon'}>
              <span>
                <IconButton
                  disabled={!isConnected || togglingMedia}
                  onClick={() => void handleToggleMic()}
                  sx={{
                    width: 46,
                    height: 46,
                    color: '#fff',
                    bgcolor: micEnabled ? 'rgba(255,255,255,0.12)' : '#ef4444',
                    '&:hover': {
                      bgcolor: micEnabled ? 'rgba(255,255,255,0.22)' : '#dc2626'
                    }
                  }}
                >
                  <i
                    className={`${
                      micEnabled ? 'tabler-microphone' : 'tabler-microphone-off'
                    } text-xl`}
                  />
                </IconButton>
              </span>
            </Tooltip>

            <Tooltip title={camEnabled ? 'Matikan Kamera' : 'Nyalakan Kamera'}>
              <span>
                <IconButton
                  disabled={!isConnected || togglingMedia}
                  onClick={() => void handleToggleCam()}
                  sx={{
                    width: 46,
                    height: 46,
                    color: '#fff',
                    bgcolor: camEnabled ? 'rgba(255,255,255,0.12)' : 'rgba(148,163,184,0.24)',
                    '&:hover': {
                      bgcolor: camEnabled ? 'rgba(255,255,255,0.22)' : 'rgba(148,163,184,0.34)'
                    }
                  }}
                >
                  <i
                    className={`${
                      camEnabled ? 'tabler-video' : 'tabler-video-off'
                    } text-xl`}
                  />
                </IconButton>
              </span>
            </Tooltip>

            <Tooltip title={screenEnabled ? 'Hentikan Berbagi Layar' : 'Bagikan Layar'}>
              <span>
                <IconButton
                  disabled={!isConnected || togglingMedia}
                  onClick={() => void handleToggleScreen()}
                  sx={{
                    width: 46,
                    height: 46,
                    color: '#fff',
                    bgcolor: screenEnabled ? '#6366f1' : 'rgba(255,255,255,0.12)',
                    '&:hover': {
                      bgcolor: screenEnabled ? '#4f46e5' : 'rgba(255,255,255,0.22)'
                    }
                  }}
                >
                  <i
                    className={`${
                      screenEnabled ? 'tabler-screen-share-off' : 'tabler-screen-share'
                    } text-xl`}
                  />
                </IconButton>
              </span>
            </Tooltip>

            <Button
              variant='contained'
              color='error'
              onClick={() => void handleEndCall()}
              startIcon={<i className='tabler-phone-off text-lg' />}
              sx={{
                height: 46,
                px: 3,
                borderRadius: 999,
                fontWeight: 700,
                boxShadow: '0 8px 20px rgba(239,68,68,0.35)'
              }}
            >
              Akhiri
            </Button>
          </div>
        </div>
      </Dialog>
    </>
  )
}

export default LivekitCallModal
