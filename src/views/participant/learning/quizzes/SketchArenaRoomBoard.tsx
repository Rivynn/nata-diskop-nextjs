'use client'

import { useCallback, useEffect, useRef, useState, type PointerEvent } from 'react'

import Alert from '@mui/material/Alert'
import Avatar from '@mui/material/Avatar'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import FormControlLabel from '@mui/material/FormControlLabel'
import Grid from '@mui/material/Grid2'
import MenuItem from '@mui/material/MenuItem'
import Select from '@mui/material/Select'
import Slider from '@mui/material/Slider'
import Switch from '@mui/material/Switch'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'

import { motion } from 'framer-motion'

import CustomAvatar from '@core/components/mui/Avatar'
import { useLivekitDataChannel, type LivekitDataStatus } from '@/libs/livekit-data-room'
import { notify } from '@/libs/toast'
import type { SketchRoomStateDTO, SketchRoomSummaryDTO } from '@/services/quiz-room.service'

type Props = {
  trainingId: string
  arenaId: string
  arenaLocked: boolean
}

type LobbyDataEvent = {
  type: 'lobby_refresh'
}

type RoomDataEvent =
  | {
      type: 'stroke_segment'
      x0: number
      y0: number
      x1: number
      y1: number
      color: string
      size: number
      round: number
    }
  | { type: 'canvas_clear'; round: number }
  | { type: 'room_sync' }

const BRUSH_COLORS = ['#1E293B', '#EA5455', '#28C76F', '#00CFE8', '#7367F0', '#FF9F43', '#EC4899', '#FFFFFF']

function renderRealtimeBadge(status: LivekitDataStatus) {
  if (status === 'connected') {
    return (
      <Chip
        size='small'
        color='success'
        variant='tonal'
        icon={<i className='tabler-bolt text-sm' />}
        label='Live Realtime'
        sx={{ fontWeight: 700 }}
      />
    )
  }

  if (status === 'connecting' || status === 'reconnecting') {
    return (
      <Chip
        size='small'
        color='warning'
        variant='tonal'
        icon={<i className='tabler-refresh text-sm' />}
        label='Menghubungkan...'
      />
    )
  }

  if (status === 'error') {
    return (
      <Chip
        size='small'
        color='secondary'
        variant='tonal'
        icon={<i className='tabler-wifi-off text-sm' />}
        label='Koneksi Terbatas'
      />
    )
  }

  return null
}

const SketchArenaRoomBoard = ({ trainingId, arenaId, arenaLocked }: Props) => {
  const [rooms, setRooms] = useState<SketchRoomSummaryDTO[]>([])
  const [loadingLobby, setLoadingLobby] = useState(true)
  const [activeRoom, setActiveRoom] = useState<SketchRoomStateDTO | null>(null)

  // Create room form
  const [roomName, setRoomName] = useState('')
  const [isSoloDemo, setIsSoloDemo] = useState(false)
  const [totalRounds, setTotalRounds] = useState('4')
  const [drawSec, setDrawSec] = useState('60')
  const [joinCodeInput, setJoinCodeInput] = useState('')
  const [busy, setBusy] = useState(false)

  // Canvas & Chat
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const drawingRef = useRef(false)
  const lastPointRef = useRef<{ x: number; y: number } | null>(null)
  const lastAppliedCanvasRef = useRef<string | null>(null)
  const chatEndRef = useRef<HTMLDivElement | null>(null)
  const activeRoomRef = useRef<SketchRoomStateDTO | null>(null)
  const roundExpiredKeyRef = useRef<string | null>(null)
  const [brushColor, setBrushColor] = useState('#1E293B')
  const [brushSize, setBrushSize] = useState(5)
  const [chatInput, setChatInput] = useState('')
  const [sendingChat, setSendingChat] = useState(false)
  const [displaySecondsLeft, setDisplaySecondsLeft] = useState(0)

  const roomId = activeRoom?.room.id ?? null

  useEffect(() => {
    activeRoomRef.current = activeRoom
  }, [activeRoom])

  const fetchLobby = useCallback(async () => {
    try {
      const res = await fetch(
        `/api/participant/trainings/${encodeURIComponent(trainingId)}/learning/quizzes/${encodeURIComponent(arenaId)}/rooms`,
        { cache: 'no-store' }
      )
      const json = await res.json().catch(() => null)
      if (res.ok && json?.success) {
        setRooms((json.data as SketchRoomSummaryDTO[]) ?? [])
      }
    } finally {
      setLoadingLobby(false)
    }
  }, [arenaId, trainingId])

  const lobbyTokenUrl = !roomId
    ? `/api/participant/trainings/${encodeURIComponent(trainingId)}/learning/quizzes/${encodeURIComponent(arenaId)}/rooms/token`
    : null

  const { status: lobbyLiveStatus, publish: publishLobby } = useLivekitDataChannel<LobbyDataEvent>({
    tokenUrl: lobbyTokenUrl,
    enabled: !roomId,
    onMessage: msg => {
      if (msg.type === 'lobby_refresh') {
        void fetchLobby()
      }
    }
  })

  useEffect(() => {
    if (!roomId) {
      void fetchLobby()
    }
  }, [fetchLobby, roomId])

  const syncActiveRoom = useCallback(async () => {
    if (!roomId) return
    const res = await fetch(
      `/api/participant/trainings/${encodeURIComponent(trainingId)}/learning/quizzes/${encodeURIComponent(arenaId)}/rooms/${encodeURIComponent(roomId)}`,
      { cache: 'no-store' }
    )
    const json = await res.json().catch(() => null)
    if (res.ok && json?.success && json?.data) {
      setActiveRoom(json.data as SketchRoomStateDTO)
    }
  }, [arenaId, roomId, trainingId])

  const roomTokenUrl = roomId
    ? `/api/participant/trainings/${encodeURIComponent(trainingId)}/learning/quizzes/${encodeURIComponent(arenaId)}/rooms/${encodeURIComponent(roomId)}/token`
    : null

  const { status: roomLiveStatus, publish: publishRoom } = useLivekitDataChannel<RoomDataEvent>({
    tokenUrl: roomTokenUrl,
    enabled: Boolean(roomId),
    onMessage: (msg, senderIdentity) => {
      const current = activeRoomRef.current
      if (!current) return

      if (msg.type === 'room_sync') {
        void syncActiveRoom()
        return
      }

      // Hanya gambar dari penggambar resmi ronde aktif yang diterima ke kanvas penonton
      const isValidDrawerPacket =
        senderIdentity !== null &&
        senderIdentity === current.room.currentDrawerUserId &&
        msg.round === current.room.currentRound

      if (!isValidDrawerPacket || current.viewer.canDraw) return

      const canvas = canvasRef.current
      const ctx = canvas?.getContext('2d')
      if (!canvas || !ctx) return

      if (msg.type === 'canvas_clear') {
        ctx.fillStyle = '#FFFFFF'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        lastAppliedCanvasRef.current = null
        return
      }

      if (msg.type === 'stroke_segment') {
        ctx.beginPath()
        ctx.moveTo(msg.x0, msg.y0)
        ctx.lineTo(msg.x1, msg.y1)
        ctx.lineCap = 'round'
        ctx.lineJoin = 'round'
        ctx.strokeStyle = msg.color
        ctx.lineWidth = msg.size
        ctx.stroke()
      }
    }
  })

  // Beritahu pemain lain di room saat koneksi LiveKit kita tersambung (mis. baru masuk room)
  useEffect(() => {
    if (roomId && roomLiveStatus === 'connected') {
      void publishRoom({ type: 'room_sync' })
    }
  }, [publishRoom, roomId, roomLiveStatus])

  // Countdown lokal 1 detik tanpa HTTP polling; sync sekali saat waktu ronde habis
  useEffect(() => {
    if (!activeRoom || activeRoom.room.status !== 'PLAYING' || !activeRoom.room.roundEndsAt) {
      setDisplaySecondsLeft(activeRoom?.room.secondsLeft ?? 0)
      return
    }

    const endMs = new Date(activeRoom.room.roundEndsAt).getTime()
    const roundKey = `${activeRoom.room.id}:${activeRoom.room.currentRound}:${activeRoom.room.roundEndsAt}`

    const tick = () => {
      const rem = Math.max(0, Math.ceil((endMs - Date.now()) / 1000))
      setDisplaySecondsLeft(rem)
      if (rem === 0 && roundExpiredKeyRef.current !== roundKey) {
        roundExpiredKeyRef.current = roundKey
        void syncActiveRoom().then(() => {
          void publishRoom({ type: 'room_sync' })
        })
      }
    }

    tick()
    const timer = window.setInterval(tick, 1000)
    return () => window.clearInterval(timer)
  }, [activeRoom, publishRoom, syncActiveRoom])

  // Render canvas when state updates (always for spectators; when round/cleared for drawer)
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !activeRoom) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const remoteUrl = activeRoom.room.canvasDataUrl
    const isDrawer = activeRoom.viewer.canDraw

    if (!remoteUrl) {
      if (lastAppliedCanvasRef.current !== null || !isDrawer) {
        ctx.fillStyle = '#FFFFFF'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        lastAppliedCanvasRef.current = null
      }
      return
    }

    if (!isDrawer && remoteUrl !== lastAppliedCanvasRef.current) {
      const img = new Image()
      img.onload = () => {
        ctx.fillStyle = '#FFFFFF'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
        lastAppliedCanvasRef.current = remoteUrl
      }
      img.src = remoteUrl
    }
  }, [activeRoom])

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [activeRoom?.messages.length])

  const handleCreateRoom = async () => {
    const cleanName = roomName.trim() || (isSoloDemo ? 'Latihan Sketsa Mandiri' : 'Room Mabar Sketsa')
    setBusy(true)
    try {
      const res = await fetch(
        `/api/participant/trainings/${encodeURIComponent(trainingId)}/learning/quizzes/${encodeURIComponent(arenaId)}/rooms`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: cleanName,
            isSoloDemo,
            maxPlayers: isSoloDemo ? 1 : 12,
            totalRounds: Number(totalRounds) || 4,
            drawDurationSec: Number(drawSec) || 60
          })
        }
      )
      const json = await res.json().catch(() => null)
      if (!res.ok || !json?.success || !json?.data) {
        throw new Error(json?.message || 'Gagal membuat room.')
      }
      lastAppliedCanvasRef.current = null
      void publishLobby({ type: 'lobby_refresh' })
      setActiveRoom(json.data as SketchRoomStateDTO)
      setRoomName('')
      notify.success('Room siap! Bagikan kode room atau mulai permainan.')
    } catch (err) {
      notify.error(err instanceof Error ? err.message : 'Gagal membuat room.')
    } finally {
      setBusy(false)
    }
  }

  const handleJoinRoom = async (roomIdOrCode: string) => {
    if (!roomIdOrCode.trim()) return
    setBusy(true)
    try {
      const res = await fetch(
        `/api/participant/trainings/${encodeURIComponent(trainingId)}/learning/quizzes/${encodeURIComponent(arenaId)}/rooms/join`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ roomIdOrCode: roomIdOrCode.trim() })
        }
      )
      const json = await res.json().catch(() => null)
      if (!res.ok || !json?.success || !json?.data) {
        throw new Error(json?.message || 'Gagal bergabung ke room.')
      }
      lastAppliedCanvasRef.current = null
      void publishLobby({ type: 'lobby_refresh' })
      setActiveRoom(json.data as SketchRoomStateDTO)
      setJoinCodeInput('')
    } catch (err) {
      notify.error(err instanceof Error ? err.message : 'Gagal bergabung ke room.')
    } finally {
      setBusy(false)
    }
  }

  const handleStartRoom = async (allowSoloOverride = false) => {
    if (!activeRoom) return
    setBusy(true)
    try {
      const res = await fetch(
        `/api/participant/trainings/${encodeURIComponent(trainingId)}/learning/quizzes/${encodeURIComponent(arenaId)}/rooms/${encodeURIComponent(activeRoom.room.id)}/start`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ allowSoloOverride })
        }
      )
      const json = await res.json().catch(() => null)
      if (!res.ok || !json?.success || !json?.data) {
        throw new Error(json?.message || 'Gagal memulai permainan.')
      }
      lastAppliedCanvasRef.current = null
      setActiveRoom(json.data as SketchRoomStateDTO)
      void publishRoom({ type: 'room_sync' })
      notify.success('Permainan dimulai! Selamat menggambar & menebak!')
    } catch (err) {
      notify.error(err instanceof Error ? err.message : 'Gagal memulai permainan.')
    } finally {
      setBusy(false)
    }
  }

  const broadcastCanvasToServer = useCallback(
    async (dataUrl: string | null) => {
      if (!activeRoom?.viewer.canDraw) return
      const res = await fetch(
        `/api/participant/trainings/${encodeURIComponent(trainingId)}/learning/quizzes/${encodeURIComponent(arenaId)}/rooms/${encodeURIComponent(activeRoom.room.id)}/draw`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ dataUrl })
        }
      )
      const json = await res.json().catch(() => null)
      if (res.ok && json?.success && json?.data) {
        setActiveRoom(json.data as SketchRoomStateDTO)
      }
    },
    [activeRoom?.room.id, activeRoom?.viewer.canDraw, arenaId, trainingId]
  )

  const getCoords = (e: PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas) return { x: 0, y: 0 }
    const rect = canvas.getBoundingClientRect()
    return {
      x: ((e.clientX - rect.left) * canvas.width) / rect.width,
      y: ((e.clientY - rect.top) * canvas.height) / rect.height
    }
  }

  const handlePointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!activeRoom?.viewer.canDraw) return
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    canvas.setPointerCapture(e.pointerId)
    drawingRef.current = true
    const { x, y } = getCoords(e)
    lastPointRef.current = { x, y }
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + 0.01, y + 0.01)
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.strokeStyle = brushColor
    ctx.lineWidth = brushSize
    ctx.stroke()

    void publishRoom({
      type: 'stroke_segment',
      x0: x,
      y0: y,
      x1: x + 0.01,
      y1: y + 0.01,
      color: brushColor,
      size: brushSize,
      round: activeRoom.room.currentRound
    })
  }

  const handlePointerMove = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!activeRoom?.viewer.canDraw || !drawingRef.current) return
    const ctx = canvasRef.current?.getContext('2d')
    if (!ctx) return
    const { x, y } = getCoords(e)
    const prev = lastPointRef.current ?? { x, y }
    ctx.beginPath()
    ctx.moveTo(prev.x, prev.y)
    ctx.lineTo(x, y)
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.strokeStyle = brushColor
    ctx.lineWidth = brushSize
    ctx.stroke()
    lastPointRef.current = { x, y }

    void publishRoom({
      type: 'stroke_segment',
      x0: prev.x,
      y0: prev.y,
      x1: x,
      y1: y,
      color: brushColor,
      size: brushSize,
      round: activeRoom.room.currentRound
    })
  }

  const handlePointerUp = () => {
    if (!drawingRef.current) return
    drawingRef.current = false
    lastPointRef.current = null
    const canvas = canvasRef.current
    if (canvas) {
      const dataUrl = canvas.toDataURL('image/png')
      lastAppliedCanvasRef.current = dataUrl
      void broadcastCanvasToServer(dataUrl)
    }
  }

  const handleClearCanvas = () => {
    if (!activeRoom?.viewer.canDraw) return
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    ctx.fillStyle = '#FFFFFF'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    const blank = canvas.toDataURL('image/png')
    lastAppliedCanvasRef.current = blank
    void publishRoom({ type: 'canvas_clear', round: activeRoom.room.currentRound })
    void broadcastCanvasToServer(blank)
  }

  const handleSendChat = async () => {
    if (!activeRoom || !chatInput.trim()) return
    setSendingChat(true)
    try {
      const res = await fetch(
        `/api/participant/trainings/${encodeURIComponent(trainingId)}/learning/quizzes/${encodeURIComponent(arenaId)}/rooms/${encodeURIComponent(activeRoom.room.id)}/chat`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ content: chatInput.trim() })
        }
      )
      const json = await res.json().catch(() => null)
      if (!res.ok || !json?.success || !json?.data) {
        throw new Error(json?.message || 'Gagal mengirim pesan.')
      }
      setActiveRoom(json.data as SketchRoomStateDTO)
      setChatInput('')
      void publishRoom({ type: 'room_sync' })
    } catch (err) {
      notify.error(err instanceof Error ? err.message : 'Gagal mengirim pesan.')
    } finally {
      setSendingChat(false)
    }
  }

  // =======================================================
  // VIEW 1: LOBBY DAFTAR ROOM MABAR / BUAT ROOM
  // =======================================================
  if (!activeRoom) {
    return (
      <Grid container spacing={5}>
        <Grid size={{ xs: 12, lg: 7 }}>
          <Card variant='outlined' className='rounded-2xl'>
            <CardContent className='p-5 flex flex-col gap-4'>
              <div className='flex flex-wrap items-center justify-between gap-3'>
                <div>
                  <div className='flex flex-wrap items-center gap-2'>
                    <Typography variant='h6' className='font-bold'>
                      Lobby Room Mabar Sketsa Konsep
                    </Typography>
                    {renderRealtimeBadge(lobbyLiveStatus)}
                  </div>
                  <Typography variant='caption' color='text.secondary'>
                    Gabung room peserta lain secara real-time atau masukkan kode room.
                  </Typography>
                </div>

                <div className='flex items-center gap-2'>
                  <TextField
                    size='small'
                    placeholder='Kode (mis: SKT-4821)'
                    value={joinCodeInput}
                    onChange={e => setJoinCodeInput(e.target.value)}
                    sx={{ width: 170 }}
                  />
                  <Button
                    size='small'
                    variant='contained'
                    disabled={busy || !joinCodeInput.trim()}
                    onClick={() => void handleJoinRoom(joinCodeInput)}
                  >
                    Gabung
                  </Button>
                </div>
              </div>

              {loadingLobby ? (
                <Typography variant='body2' color='text.secondary'>
                  Memuat daftar room...
                </Typography>
              ) : rooms.length === 0 ? (
                <Box className='rounded-xl border border-dashed border-divider py-12 text-center'>
                  <CustomAvatar variant='rounded' skin='light' color='primary' size={48} className='mx-auto mb-2'>
                    <i className='tabler-palette text-2xl' />
                  </CustomAvatar>
                  <Typography variant='subtitle1' className='font-bold'>
                    Belum Ada Room Aktif
                  </Typography>
                  <Typography variant='body2' color='text.secondary'>
                    Jadilah yang pertama membuat room mabar atau mainkan Mode Demo Sendiri di sebelah kanan!
                  </Typography>
                </Box>
              ) : (
                <div className='flex flex-col gap-3'>
                  {rooms.map(r => (
                    <Box
                      key={r.id}
                      className='flex flex-wrap items-center justify-between gap-3 rounded-xl border border-divider p-3.5 hover:bg-actionHover/40'
                    >
                      <div className='min-w-0 flex-1'>
                        <div className='flex flex-wrap items-center gap-2 mb-1'>
                          <Chip size='small' color='primary' variant='tonal' label={r.roomCode} sx={{ fontWeight: 700 }} />
                          <Chip
                            size='small'
                            color={
                              r.status === 'WAITING'
                                ? 'success'
                                : r.status === 'PLAYING'
                                  ? 'warning'
                                  : 'secondary'
                            }
                            label={
                              r.status === 'WAITING'
                                ? 'Menunggu Pemain'
                                : r.status === 'PLAYING'
                                  ? `Berlangsung (${r.currentRound}/${r.totalRounds})`
                                  : 'Selesai'
                            }
                          />
                          {r.isSoloDemo && (
                            <Chip size='small' variant='outlined' color='info' label='Mode Demo Sendiri' />
                          )}
                        </div>
                        <Typography variant='subtitle2' className='font-bold truncate'>
                          {r.name}
                        </Typography>
                        <Typography variant='caption' color='text.secondary'>
                          Host: {r.hostName} • {r.playerCount}/{r.maxPlayers} Pemain • {r.drawDurationSec} dtk/ronde
                        </Typography>
                      </div>

                      <Button
                        size='small'
                        variant='contained'
                        disabled={busy || r.status === 'FINISHED'}
                        onClick={() => void handleJoinRoom(r.id)}
                      >
                        {r.status === 'FINISHED' ? 'Selesai' : 'Masuk Room'}
                      </Button>
                    </Box>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, lg: 5 }}>
          <Card variant='outlined' className='rounded-2xl'>
            <CardContent className='p-5 flex flex-col gap-4'>
              <div className='flex items-center gap-2.5'>
                <CustomAvatar variant='rounded' skin='light' color='error' size={40}>
                  <i className='tabler-plus text-xl' />
                </CustomAvatar>
                <div>
                  <Typography variant='h6' className='font-bold'>
                    Buat Room Mabar Baru
                  </Typography>
                  <Typography variant='caption' color='text.secondary'>
                    Atur mode bersama teman kelas atau uji sendiri (demo).
                  </Typography>
                </div>
              </div>

              <TextField
                fullWidth
                size='small'
                label='Nama Room'
                placeholder='Contoh: Mabar Kelas Pagi / Room Istilah UMKM'
                value={roomName}
                onChange={e => setRoomName(e.target.value)}
              />

              <Grid container spacing={2.5}>
                <Grid size={{ xs: 6 }}>
                  <Typography variant='caption' color='text.secondary' className='block mb-1'>
                    Jumlah Ronde
                  </Typography>
                  <Select fullWidth size='small' value={totalRounds} onChange={e => setTotalRounds(e.target.value)}>
                    <MenuItem value='3'>3 Ronde</MenuItem>
                    <MenuItem value='4'>4 Ronde</MenuItem>
                    <MenuItem value='6'>6 Ronde</MenuItem>
                    <MenuItem value='8'>8 Ronde</MenuItem>
                  </Select>
                </Grid>
                <Grid size={{ xs: 6 }}>
                  <Typography variant='caption' color='text.secondary' className='block mb-1'>
                    Waktu / Ronde
                  </Typography>
                  <Select fullWidth size='small' value={drawSec} onChange={e => setDrawSec(e.target.value)}>
                    <MenuItem value='45'>45 Detik</MenuItem>
                    <MenuItem value='60'>60 Detik</MenuItem>
                    <MenuItem value='90'>90 Detik</MenuItem>
                  </Select>
                </Grid>
              </Grid>

              <FormControlLabel
                control={
                  <Switch checked={isSoloDemo} onChange={e => setIsSoloDemo(e.target.checked)} />
                }
                label={
                  <div>
                    <Typography variant='body2' className='font-semibold'>
                      Mode Demo / Main Sendiri
                    </Typography>
                    <Typography variant='caption' color='text.secondary' className='block'>
                      Aktifkan agar bisa mulai menggambar &amp; mengetes tanpa menunggu peserta lain.
                    </Typography>
                  </div>
                }
              />

              <Button
                fullWidth
                variant='contained'
                color='primary'
                disabled={busy || arenaLocked}
                startIcon={<i className='tabler-player-play' />}
                onClick={() => void handleCreateRoom()}
              >
                {busy ? 'Membuat Room...' : 'Buat & Masuk Room'}
              </Button>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    )
  }

  // =======================================================
  // VIEW 2: INSIDE ROOM (WAITING / PLAYING / FINISHED)
  // =======================================================
  const { room, viewer, currentTurn, players, messages } = activeRoom

  return (
    <Box className='flex flex-col gap-5'>
      {/* Room Header Bar */}
      <Card variant='outlined' className='rounded-2xl'>
        <CardContent className='p-4 flex flex-wrap items-center justify-between gap-3'>
          <div className='flex flex-wrap items-center gap-2.5'>
            <Button
              size='small'
              variant='tonal'
              color='secondary'
              startIcon={<i className='tabler-arrow-left' />}
              onClick={() => {
                setActiveRoom(null)
                void fetchLobby()
              }}
            >
              Keluar ke Lobby
            </Button>
            <Chip size='small' color='primary' label={`Kode: ${room.roomCode}`} sx={{ fontWeight: 700 }} />
            <Typography variant='subtitle1' className='font-bold'>
              {room.name}
            </Typography>
            <Chip
              size='small'
              variant='tonal'
              color={
                room.status === 'WAITING'
                  ? 'info'
                  : room.status === 'PLAYING'
                    ? 'success'
                    : 'secondary'
              }
              label={
                room.status === 'WAITING'
                  ? 'Ruang Tunggu'
                  : room.status === 'PLAYING'
                    ? `Ronde ${room.currentRound}/${room.totalRounds}`
                    : 'Permainan Selesai'
              }
            />
          </div>

          <div className='flex items-center gap-2'>
            {renderRealtimeBadge(roomLiveStatus)}
            {room.status === 'PLAYING' && (
              <Chip
                color={displaySecondsLeft <= 10 ? 'error' : 'warning'}
                icon={<i className='tabler-clock text-base' />}
                label={`${displaySecondsLeft} dtk`}
                sx={{ fontWeight: 700 }}
              />
            )}

            {room.status === 'WAITING' && viewer.isHost && (
              <div className='flex flex-wrap items-center gap-2'>
                {players.length < 2 && !room.isSoloDemo && (
                  <Button
                    size='small'
                    variant='tonal'
                    color='info'
                    disabled={busy}
                    onClick={() => void handleStartRoom(true)}
                  >
                    Mulai Mode Demo Sendiri
                  </Button>
                )}
                <Button
                  size='small'
                  variant='contained'
                  color='success'
                  disabled={busy || (!room.isSoloDemo && players.length < 2)}
                  startIcon={<i className='tabler-player-play' />}
                  onClick={() => void handleStartRoom(false)}
                >
                  Mulai Permainan
                </Button>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {room.status === 'WAITING' && (
        <Alert severity='info'>
          Bagikan kode room <strong>{room.roomCode}</strong> kepada peserta lain. Setelah pemain bergabung,{' '}
          <strong>pemilik room</strong> menekan <strong>Mulai Permainan</strong> (atau gunakan{' '}
          <em>Mulai Mode Demo Sendiri</em> untuk mencoba sendiri).
        </Alert>
      )}

      {room.status === 'FINISHED' && (
        <Alert severity='success'>
          Permainan selesai! Skor &amp; XP telah tercatat ke Papan Peringkat Live pelatihan &amp; global.
        </Alert>
      )}

      <Grid container spacing={4}>
        {/* Left/Center: Turn Banner + Canvas + Players Roster */}
        <Grid size={{ xs: 12, lg: 8 }}>
          <div className='flex flex-col gap-4'>
            {room.status === 'PLAYING' && currentTurn && (
              <Card
                variant='outlined'
                className='rounded-2xl'
                sx={{
                  borderColor: viewer.isDrawer ? 'error.main' : 'primary.main',
                  background: viewer.isDrawer
                    ? 'linear-gradient(125deg, rgba(234, 84, 85, 0.08) 0%, transparent 100%)'
                    : 'linear-gradient(125deg, rgba(115, 103, 240, 0.06) 0%, transparent 100%)'
                }}
              >
                <CardContent className='p-4 flex flex-wrap items-center justify-between gap-3'>
                  <div>
                    <div className='flex flex-wrap items-center gap-2 mb-1'>
                      <Chip size='small' color='info' label={`Bahasa: ${currentTurn.language}`} />
                      {currentTurn.categoryHint && (
                        <Chip size='small' variant='tonal' label={`Topik: ${currentTurn.categoryHint}`} />
                      )}
                      <Chip
                        size='small'
                        variant='tonal'
                        color={viewer.isDrawer ? 'error' : 'secondary'}
                        label={
                          viewer.isDrawer
                            ? 'Giliran Kamu Menggambar!'
                            : `Penggambar: ${room.currentDrawerName || 'Peserta'}`
                        }
                      />
                    </div>

                    {viewer.isDrawer && currentTurn.secretWord ? (
                      <Typography variant='h6' color='error.main' className='font-bold'>
                        Gambarlah Konsep: &ldquo;{currentTurn.secretWord}&rdquo;
                      </Typography>
                    ) : (
                      <Typography variant='h6' color='primary.main' className='font-bold tracking-widest'>
                        Tebak Kata: {currentTurn.letterHint}
                      </Typography>
                    )}

                    {currentTurn.prompt && viewer.isDrawer && (
                      <Typography variant='caption' color='text.secondary' className='block mt-0.5'>
                        {currentTurn.prompt}
                      </Typography>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Live Canvas */}
            <Card variant='outlined' className='rounded-2xl overflow-hidden'>
              <Box className='bg-white border-b border-divider'>
                <canvas
                  ref={canvasRef}
                  width={760}
                  height={380}
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerLeave={handlePointerUp}
                  className='w-full h-auto block touch-none'
                  style={{ cursor: viewer.canDraw ? 'crosshair' : 'not-allowed' }}
                />
              </Box>

              {viewer.canDraw ? (
                <Box className='p-3 flex flex-wrap items-center justify-between gap-3 bg-actionHover/30'>
                  <div className='flex flex-wrap items-center gap-1.5'>
                    {BRUSH_COLORS.map(c => (
                      <button
                        key={c}
                        type='button'
                        aria-label={`Warna ${c}`}
                        onClick={() => setBrushColor(c)}
                        className='h-6 w-6 rounded-full border transition-transform'
                        style={{
                          backgroundColor: c,
                          borderColor: brushColor === c ? '#7367F0' : '#CBD5E1',
                          transform: brushColor === c ? 'scale(1.2)' : 'scale(1)'
                        }}
                      />
                    ))}
                  </div>

                  <div className='flex items-center gap-2'>
                    <Typography variant='caption' color='text.secondary'>
                      Tebal Kuas
                    </Typography>
                    <Slider
                      size='small'
                      min={2}
                      max={24}
                      value={brushSize}
                      onChange={(_, v) => setBrushSize(Number(v))}
                      sx={{ width: 90 }}
                    />
                  </div>

                  <Button size='small' variant='tonal' color='secondary' onClick={handleClearCanvas}>
                    Bersihkan Kanvas
                  </Button>
                </Box>
              ) : (
                <Box className='px-4 py-2.5 bg-actionHover/30 flex items-center justify-between'>
                  <Typography variant='caption' color='text.secondary'>
                    <i className='tabler-eye text-sm align-text-bottom mr-1' />
                    Mode Menonton &amp; Menebak — Hanya pemain yang mendapat giliran yang dapat menggambar di kanvas.
                  </Typography>
                </Box>
              )}
            </Card>

            {/* Pemain & Skor Room */}
            <Card variant='outlined' className='rounded-2xl'>
              <CardContent className='p-4'>
                <Typography variant='subtitle2' className='font-bold mb-3'>
                  Pemain di Room ({players.length}/{room.maxPlayers})
                </Typography>
                <Grid container spacing={2}>
                  {players.map((p, idx) => (
                    <Grid key={p.id} size={{ xs: 12, sm: 6 }}>
                      <Box
                        className='flex items-center justify-between gap-2 rounded-xl border p-2.5'
                        sx={{
                          borderColor: p.isDrawer ? 'error.main' : p.guessedCurrentRound ? 'success.main' : 'divider',
                          bgcolor: p.guessedCurrentRound ? 'success.lightOpacity' : 'transparent'
                        }}
                      >
                        <div className='flex items-center gap-2 min-w-0'>
                          <Typography variant='caption' className='font-bold w-5'>
                            #{idx + 1}
                          </Typography>
                          <Avatar src={p.avatarUrl || undefined} sx={{ width: 30, height: 30 }}>
                            {p.fullName.charAt(0)}
                          </Avatar>
                          <div className='min-w-0'>
                            <Typography variant='body2' className='font-semibold truncate'>
                              {p.fullName} {p.isHost ? '👑' : ''} {p.isDrawer ? '🎨' : ''}
                            </Typography>
                            <Typography variant='caption' color='text.secondary'>
                              {p.score} pts • {p.xpEarned} XP
                            </Typography>
                          </div>
                        </div>
                        <div className='flex items-center gap-1'>
                          {p.streak >= 2 && (
                            <motion.div
                              animate={{ scale: [1, 1.12, 1] }}
                              transition={{ repeat: Infinity, duration: 1.5 }}
                            >
                              <Chip size='small' color='error' label={`🔥${p.streak}`} sx={{ fontWeight: 700 }} />
                            </motion.div>
                          )}
                        </div>
                      </Box>
                    </Grid>
                  ))}
                </Grid>
              </CardContent>
            </Card>
          </div>
        </Grid>

        {/* Right: Real-Time Room Chat + Live Answer Box */}
        <Grid size={{ xs: 12, lg: 4 }}>
          <Card variant='outlined' className='rounded-2xl h-full flex flex-col'>
            <CardContent className='p-4 flex flex-col flex-1 gap-3'>
              <div className='flex items-center justify-between'>
                <Typography variant='subtitle1' className='font-bold flex items-center gap-1.5'>
                  <i className='tabler-messages text-lg text-primary' />
                  Obrolan &amp; Tebakan Live
                </Typography>
                <Chip size='small' variant='tonal' color='success' label='LIVE' />
              </div>

              <Box className='flex-1 min-h-[340px] max-h-[460px] overflow-y-auto rounded-xl border border-divider bg-actionHover/20 p-3 flex flex-col gap-2'>
                {messages.map(msg => {
                  if (msg.kind === 'SYSTEM') {
                    return (
                      <Box key={msg.id} className='rounded-lg bg-info/10 px-2.5 py-1.5 text-center'>
                        <Typography variant='caption' color='info.main' className='font-semibold'>
                          {msg.content}
                        </Typography>
                      </Box>
                    )
                  }
                  if (msg.kind === 'CORRECT_GUESS') {
                    return (
                      <Box key={msg.id} className='rounded-lg border border-success/40 bg-success/10 px-2.5 py-1.5'>
                        <Typography variant='caption' color='success.main' className='font-bold'>
                          {msg.content}
                        </Typography>
                      </Box>
                    )
                  }
                  if (msg.kind === 'CLOSE_HINT') {
                    return (
                      <Box key={msg.id} className='rounded-lg bg-warning/10 px-2.5 py-1.5'>
                        <Typography variant='caption' color='warning.main' className='font-semibold'>
                          ✨ {msg.content}
                        </Typography>
                      </Box>
                    )
                  }
                  return (
                    <Box key={msg.id} className='rounded-lg bg-backgroundPaper border border-divider px-2.5 py-1.5'>
                      <Typography variant='caption' color='primary.main' className='font-bold block'>
                        {msg.user?.fullName || 'Pemain'}
                      </Typography>
                      <Typography variant='body2'>{msg.content}</Typography>
                    </Box>
                  )
                })}
                <div ref={chatEndRef} />
              </Box>

              <div className='flex items-center gap-2'>
                <TextField
                  fullWidth
                  size='small'
                  placeholder={
                    viewer.canGuess
                      ? 'Ketik tebakan konsep atau obrolan...'
                      : 'Tulis obrolan ruangan...'
                  }
                  value={chatInput}
                  onChange={e => setChatInput(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault()
                      void handleSendChat()
                    }
                  }}
                />
                <Button
                  variant='contained'
                  disabled={sendingChat || !chatInput.trim()}
                  onClick={() => void handleSendChat()}
                >
                  Kirim
                </Button>
              </div>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  )
}

export default SketchArenaRoomBoard
