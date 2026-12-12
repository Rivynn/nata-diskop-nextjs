'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'

import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import Divider from '@mui/material/Divider'
import Grid from '@mui/material/Grid2'
import IconButton from '@mui/material/IconButton'
import MenuItem from '@mui/material/MenuItem'
import Step from '@mui/material/Step'
import StepLabel from '@mui/material/StepLabel'
import Stepper from '@mui/material/Stepper'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'

import { Chess, type Square } from 'chess.js'
import { Chessboard } from 'react-chessboard'
import type { Arrow, PieceDropHandlerArgs, PieceHandlerArgs, SquareHandlerArgs } from 'react-chessboard'

import CustomAvatar from '@core/components/mui/Avatar'
import { pickBotMove, suggestBestMove, type ChessBotDifficulty } from '@/libs/chess-bot'
import { useLivekitDataChannel, type LivekitDataStatus } from '@/libs/livekit-data-room'
import { notify } from '@/libs/toast'
import type {
  PublicChessRoomStateDTO,
  PublicChessRoomSummaryDTO
} from '@/services/public-chess.service'
import frontCommonStyles from '@views/front-pages/styles.module.css'
import {
  computeMaterialStatus,
  DIFFICULTY_META,
  parsePgnMovePairs,
  PromotionDialog
} from './ChessSharedWidgets'

type ChessArenaMode = 'VS_BOT' | 'PVP_ONLINE'
type PvpSubAction = 'CREATE' | 'JOIN'
type ScreenPhase = 'SETUP' | 'PLAYING'

type LobbyDataEvent = { type: 'lobby_refresh' }
type MatchDataEvent =
  | { type: 'room_sync' }
  | { type: 'move_applied'; fen: string }

const STORAGE_TOKEN_KEY = 'diskop_chess_guest_token'
const STORAGE_NAME_KEY = 'diskop_chess_guest_name'

const WIZARD_STEPS = ['Pilih Mode Bermain', 'Atur Meja / Lawan', 'Fokus Pertandingan']

function renderRealtimeStatusChip(status: LivekitDataStatus) {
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
  return null
}

function buildSquareHighlightStyles(
  chess: Chess,
  selectedSquare: Square | null,
  lastMove: { from: string; to: string } | null
): Record<string, React.CSSProperties> {
  const styles: Record<string, React.CSSProperties> = {}

  if (lastMove) {
    styles[lastMove.from] = { backgroundColor: 'rgba(255, 214, 102, 0.42)' }
    styles[lastMove.to] = { backgroundColor: 'rgba(255, 214, 102, 0.52)' }
  }

  if (chess.inCheck()) {
    const board = chess.board()
    const kingColor = chess.turn()
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const piece = board[r]?.[c]
        if (piece && piece.type === 'k' && piece.color === kingColor) {
          const file = String.fromCharCode(97 + c)
          const rank = String(8 - r)
          styles[`${file}${rank}`] = {
            background: 'radial-gradient(circle, rgba(234,84,85,0.85) 0%, rgba(234,84,85,0.28) 75%)'
          }
        }
      }
    }
  }

  if (selectedSquare) {
    styles[selectedSquare] = {
      ...(styles[selectedSquare] || {}),
      backgroundColor: 'rgba(22, 128, 90, 0.45)'
    }
    const moves = chess.moves({ square: selectedSquare, verbose: true })
    for (const m of moves) {
      const hasCapture = Boolean(chess.get(m.to))
      styles[m.to] = {
        ...(styles[m.to] || {}),
        background: hasCapture
          ? 'radial-gradient(circle, transparent 58%, rgba(22, 128, 90, 0.65) 62%)'
          : 'radial-gradient(circle, rgba(22, 128, 90, 0.55) 22%, transparent 25%)'
      }
    }
  }

  return styles
}

function isPromotionMove(chess: Chess, from: Square, to: Square): boolean {
  const piece = chess.get(from)
  if (!piece || piece.type !== 'p') return false
  const targetRank = to[1]
  return (piece.color === 'w' && targetRank === '8') || (piece.color === 'b' && targetRank === '1')
}

const PublicChessArenaView = () => {
  const searchParams = useSearchParams()
  const roomQueryParam = searchParams.get('room')

  // Player identity (Guest or Logged-in)
  const [playerToken, setPlayerToken] = useState<string>('')
  const [playerName, setPlayerName] = useState<string>('Pemain Tamu')
  const [isGuest, setIsGuest] = useState<boolean>(true)
  const [editingName, setEditingName] = useState<string>('Pemain Tamu')

  // Stepper & Screen Phase
  const [screenPhase, setScreenPhase] = useState<ScreenPhase>('SETUP')
  const [setupStep, setSetupStep] = useState<number>(roomQueryParam ? 1 : 0)
  const [mode, setMode] = useState<ChessArenaMode>(roomQueryParam ? 'PVP_ONLINE' : 'VS_BOT')
  const [pvpSubAction, setPvpSubAction] = useState<PvpSubAction>(roomQueryParam ? 'JOIN' : 'CREATE')
  const [confirmExitOpen, setConfirmExitOpen] = useState(false)

  // ======================
  // BOT MODE CONFIG & STATE (Locked during PLAYING)
  // ======================
  const [setupBotDifficulty, setSetupBotDifficulty] = useState<ChessBotDifficulty>('MEDIUM')
  const [setupBotSideChoice, setSetupBotSideChoice] = useState<'w' | 'b' | 'random'>('w')

  const [lockedDifficulty, setLockedDifficulty] = useState<ChessBotDifficulty>('MEDIUM')
  const [playerBotSide, setPlayerBotSide] = useState<'w' | 'b'>('w')
  const [botBoardOrientation, setBotBoardOrientation] = useState<'white' | 'black'>('white')
  const [botFen, setBotFen] = useState<string>(() => new Chess().fen())
  const [botPgn, setBotPgn] = useState<string>('')
  const [botLastMove, setBotLastMove] = useState<{ from: string; to: string } | null>(null)
  const [botSelectedSquare, setBotSelectedSquare] = useState<Square | null>(null)
  const [botHintArrow, setBotHintArrow] = useState<Arrow[]>([])
  const [botThinking, setBotThinking] = useState(false)
  const [pendingBotPromo, setPendingBotPromo] = useState<{ from: Square; to: Square } | null>(null)

  // ======================
  // PVP REALTIME STATE
  // ======================
  const [rooms, setRooms] = useState<PublicChessRoomSummaryDTO[]>([])
  const [loadingRooms, setLoadingRooms] = useState(false)
  const [activeMatch, setActiveMatch] = useState<PublicChessRoomStateDTO | null>(null)
  const [pvpOrientation, setPvpOrientation] = useState<'white' | 'black'>('white')
  const [createTitle, setCreateTitle] = useState('')
  const [createColor, setCreateColor] = useState<'w' | 'b' | 'random'>('w')
  const [joinCode, setJoinCode] = useState(roomQueryParam || '')
  const [pvpBusy, setPvpBusy] = useState(false)
  const [pvpSelectedSquare, setPvpSelectedSquare] = useState<Square | null>(null)
  const [pendingPvpPromo, setPendingPvpPromo] = useState<{ from: Square; to: Square } | null>(null)
  const [chatInput, setChatInput] = useState('')
  const [sendingChat, setSendingChat] = useState(false)
  const autoJoinedParamRef = useRef<string | null>(null)
  const matchEndChatRef = useRef<HTMLDivElement | null>(null)

  // Initialize Identity (Logged-in session OR persistent Guest ID)
  useEffect(() => {
    let cancelled = false

    const initIdentity = async () => {
      let guestToken = ''
      let guestName = ''

      try {
        guestToken = window.localStorage.getItem(STORAGE_TOKEN_KEY) || ''
        guestName = window.localStorage.getItem(STORAGE_NAME_KEY) || ''
      } catch {
        // ignore storage restrictions
      }

      if (!guestToken) {
        const rand = Math.floor(1000 + Math.random() * 9000)
        guestToken = `guest_${Date.now().toString(36)}_${rand}`
        guestName = guestName || `Tamu #${rand}`
        try {
          window.localStorage.setItem(STORAGE_TOKEN_KEY, guestToken)
          window.localStorage.setItem(STORAGE_NAME_KEY, guestName)
        } catch {
          // ignore
        }
      }

      try {
        const res = await fetch('/api/auth/me', { cache: 'no-store' })
        if (res.ok) {
          const json = await res.json().catch(() => null)
          const user = json?.user ?? json?.data?.user ?? json?.data
          if (!cancelled && user && typeof user === 'object' && typeof user.id === 'string') {
            const fullName = String(user.fullName || user.name || 'Pengguna').trim()
            setPlayerToken(`user_${user.id}`)
            setPlayerName(fullName)
            setEditingName(fullName)
            setIsGuest(false)
            return
          }
        }
      } catch {
        // Tetap gunakan identitas Tamu
      }

      if (!cancelled) {
        const fallbackName = guestName || 'Tamu Catur'
        setPlayerToken(guestToken)
        setPlayerName(fallbackName)
        setEditingName(fallbackName)
        setIsGuest(true)
      }
    }

    void initIdentity()
    return () => {
      cancelled = true
    }
  }, [])

  const handleSaveNickname = () => {
    const clean = editingName.trim().slice(0, 40)
    if (!clean) return
    setPlayerName(clean)
    try {
      window.localStorage.setItem(STORAGE_NAME_KEY, clean)
    } catch {
      // ignore
    }
    notify.success(`Nama tampilan diperbarui menjadi "${clean}".`)
  }

  // ======================
  // BOT GAME LOGIC
  // ======================
  const botChess = useMemo(() => {
    const c = new Chess()
    if (botPgn.trim()) {
      try {
        c.loadPgn(botPgn)
        return c
      } catch {
        // fallback ke fen
      }
    }
    c.load(botFen)
    return c
  }, [botFen, botPgn])

  const startBotSession = () => {
    const resolvedSide: 'w' | 'b' =
      setupBotSideChoice === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : setupBotSideChoice
    const fresh = new Chess()
    setLockedDifficulty(setupBotDifficulty)
    setPlayerBotSide(resolvedSide)
    setBotBoardOrientation(resolvedSide === 'w' ? 'white' : 'black')
    setBotFen(fresh.fen())
    setBotPgn('')
    setBotLastMove(null)
    setBotSelectedSquare(null)
    setBotHintArrow([])
    setBotThinking(false)
    setPendingBotPromo(null)
    setMode('VS_BOT')
    setScreenPhase('PLAYING')
  }

  const restartSameBotMatch = () => {
    const fresh = new Chess()
    setBotFen(fresh.fen())
    setBotPgn('')
    setBotLastMove(null)
    setBotSelectedSquare(null)
    setBotHintArrow([])
    setBotThinking(false)
    setPendingBotPromo(null)
  }

  // Trigger AI Bot turn whenever it is Bot's turn
  useEffect(() => {
    if (screenPhase !== 'PLAYING' || mode !== 'VS_BOT') return
    if (botChess.isGameOver()) return
    if (botChess.turn() === playerBotSide) return

    setBotThinking(true)
    const timer = window.setTimeout(() => {
      const move = pickBotMove(botChess.fen(), lockedDifficulty)
      if (move) {
        const next = new Chess()
        if (botPgn.trim()) {
          try {
            next.loadPgn(botPgn)
          } catch {
            next.load(botChess.fen())
          }
        } else {
          next.load(botChess.fen())
        }
        const applied = next.move({ from: move.from, to: move.to, promotion: move.promotion || 'q' })
        if (applied) {
          setBotFen(next.fen())
          setBotPgn(next.pgn())
          setBotLastMove({ from: applied.from, to: applied.to })
          setBotHintArrow([])
        }
      }
      setBotThinking(false)
    }, 320)

    return () => window.clearTimeout(timer)
  }, [botChess, botPgn, lockedDifficulty, mode, playerBotSide, screenPhase])

  const executeBotMove = useCallback(
    (from: Square, to: Square, promotion?: 'q' | 'r' | 'b' | 'n') => {
      if (botThinking || botChess.isGameOver() || botChess.turn() !== playerBotSide) return false

      if (!promotion && isPromotionMove(botChess, from, to)) {
        const legal = botChess.moves({ square: from, verbose: true }).some(m => m.to === to)
        if (legal) {
          setPendingBotPromo({ from, to })
          return true
        }
        return false
      }

      const next = new Chess()
      if (botPgn.trim()) {
        try {
          next.loadPgn(botPgn)
        } catch {
          next.load(botChess.fen())
        }
      } else {
        next.load(botChess.fen())
      }

      try {
        const applied = next.move({ from, to, promotion: promotion || 'q' })
        if (!applied) return false
        setBotFen(next.fen())
        setBotPgn(next.pgn())
        setBotLastMove({ from: applied.from, to: applied.to })
        setBotSelectedSquare(null)
        setBotHintArrow([])
        return true
      } catch {
        return false
      }
    },
    [botChess, botPgn, botThinking, playerBotSide]
  )

  const handleBotPieceDrop = ({ sourceSquare, targetSquare }: PieceDropHandlerArgs) => {
    if (!targetSquare) return false
    return executeBotMove(sourceSquare as Square, targetSquare as Square)
  }

  const handleBotSquareClick = ({ square }: SquareHandlerArgs) => {
    if (botThinking || botChess.isGameOver() || botChess.turn() !== playerBotSide) return
    const sq = square as Square

    if (botSelectedSquare) {
      if (botSelectedSquare === sq) {
        setBotSelectedSquare(null)
        return
      }
      const moved = executeBotMove(botSelectedSquare, sq)
      if (moved) return
    }

    const piece = botChess.get(sq)
    if (piece && piece.color === playerBotSide) {
      setBotSelectedSquare(sq)
    } else {
      setBotSelectedSquare(null)
    }
  }

  const handleBotUndo = () => {
    if (botThinking) return
    const next = new Chess()
    if (botPgn.trim()) {
      try {
        next.loadPgn(botPgn)
      } catch {
        return
      }
    }
    if (next.history().length >= 2) {
      next.undo()
      next.undo()
    } else if (next.history().length === 1) {
      next.undo()
    } else {
      return
    }
    const hist = next.history({ verbose: true })
    const last = hist[hist.length - 1]
    setBotFen(next.fen())
    setBotPgn(next.pgn())
    setBotLastMove(last ? { from: last.from, to: last.to } : null)
    setBotSelectedSquare(null)
    setBotHintArrow([])
  }

  const handleBotHint = () => {
    if (botThinking || botChess.isGameOver() || botChess.turn() !== playerBotSide) return
    const best = suggestBestMove(botChess.fen())
    if (!best) return
    setBotHintArrow([{ startSquare: best.from, endSquare: best.to, color: 'rgba(22, 128, 90, 0.78)' }])
    notify.info(`Saran langkah terbaik: ${best.san}`)
  }

  // ======================
  // PVP REALTIME LOGIC (LIVEKIT)
  // ======================
  const activeMatchId = activeMatch?.room.id ?? null

  const fetchRooms = useCallback(async () => {
    setLoadingRooms(true)
    try {
      const res = await fetch('/api/public/chess/rooms', { cache: 'no-store' })
      const json = await res.json().catch(() => null)
      if (res.ok && json?.success) {
        setRooms((json.data as PublicChessRoomSummaryDTO[]) ?? [])
      }
    } finally {
      setLoadingRooms(false)
    }
  }, [])

  const syncMatch = useCallback(async () => {
    if (!activeMatchId || !playerToken) return
    const res = await fetch(
      `/api/public/chess/rooms/${encodeURIComponent(activeMatchId)}?playerToken=${encodeURIComponent(playerToken)}`,
      { cache: 'no-store' }
    )
    const json = await res.json().catch(() => null)
    if (res.ok && json?.success && json?.data) {
      setActiveMatch(json.data as PublicChessRoomStateDTO)
    }
  }, [activeMatchId, playerToken])

  const lobbyTokenUrl =
    screenPhase === 'SETUP' && mode === 'PVP_ONLINE' && setupStep === 1 && !activeMatchId && playerToken
      ? `/api/public/chess/rooms/token?playerToken=${encodeURIComponent(playerToken)}&playerName=${encodeURIComponent(playerName)}`
      : null

  const { status: lobbyLiveStatus, publish: publishLobby } = useLivekitDataChannel<LobbyDataEvent>({
    tokenUrl: lobbyTokenUrl,
    enabled: Boolean(lobbyTokenUrl),
    onMessage: msg => {
      if (msg.type === 'lobby_refresh') {
        void fetchRooms()
      }
    }
  })

  const matchTokenUrl =
    screenPhase === 'PLAYING' && mode === 'PVP_ONLINE' && activeMatchId && playerToken
      ? `/api/public/chess/rooms/${encodeURIComponent(activeMatchId)}/token?playerToken=${encodeURIComponent(playerToken)}&playerName=${encodeURIComponent(playerName)}`
      : null

  const { status: matchLiveStatus, publish: publishMatch } = useLivekitDataChannel<MatchDataEvent>({
    tokenUrl: matchTokenUrl,
    enabled: Boolean(matchTokenUrl),
    onMessage: msg => {
      if (msg.type === 'room_sync' || msg.type === 'move_applied') {
        void syncMatch()
      }
    }
  })

  useEffect(() => {
    if (screenPhase === 'SETUP' && mode === 'PVP_ONLINE' && setupStep === 1) {
      void fetchRooms()
    }
  }, [fetchRooms, mode, screenPhase, setupStep])

  useEffect(() => {
    if (activeMatchId && matchLiveStatus === 'connected') {
      void publishMatch({ type: 'room_sync' })
    }
  }, [activeMatchId, matchLiveStatus, publishMatch])

  useEffect(() => {
    matchEndChatRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [activeMatch?.messages.length])

  const handleCreateRoom = async () => {
    if (!playerToken) return
    setPvpBusy(true)
    try {
      const res = await fetch('/api/public/chess/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          playerToken,
          playerName,
          isGuest,
          title: createTitle.trim() || undefined,
          preferredColor: createColor
        })
      })
      const json = await res.json().catch(() => null)
      if (!res.ok || !json?.success || !json?.data) {
        throw new Error(json?.message || 'Gagal membuat meja catur.')
      }
      const nextState = json.data as PublicChessRoomStateDTO
      void publishLobby({ type: 'lobby_refresh' })
      setActiveMatch(nextState)
      setPvpOrientation(nextState.viewer.side === 'b' ? 'black' : 'white')
      setCreateTitle('')
      setMode('PVP_ONLINE')
      setScreenPhase('PLAYING')
      notify.success('Meja catur siap! Bagikan link undangan kepada lawan mainmu.')
    } catch (err) {
      notify.error(err instanceof Error ? err.message : 'Gagal membuat meja catur.')
    } finally {
      setPvpBusy(false)
    }
  }

  const handleJoinRoom = useCallback(
    async (roomIdOrCode: string) => {
      if (!playerToken || !roomIdOrCode.trim()) return
      setPvpBusy(true)
      try {
        const res = await fetch('/api/public/chess/rooms/join', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            roomIdOrCode: roomIdOrCode.trim(),
            playerToken,
            playerName,
            isGuest
          })
        })
        const json = await res.json().catch(() => null)
        if (!res.ok || !json?.success || !json?.data) {
          throw new Error(json?.message || 'Gagal bergabung ke meja catur.')
        }
        const nextState = json.data as PublicChessRoomStateDTO
        void publishLobby({ type: 'lobby_refresh' })
        setActiveMatch(nextState)
        setPvpOrientation(nextState.viewer.side === 'b' ? 'black' : 'white')
        setJoinCode('')
        setMode('PVP_ONLINE')
        setScreenPhase('PLAYING')
      } catch (err) {
        notify.error(err instanceof Error ? err.message : 'Gagal bergabung ke meja catur.')
      } finally {
        setPvpBusy(false)
      }
    },
    [isGuest, playerName, playerToken, publishLobby]
  )

  useEffect(() => {
    if (
      roomQueryParam &&
      playerToken &&
      !activeMatch &&
      autoJoinedParamRef.current !== roomQueryParam
    ) {
      autoJoinedParamRef.current = roomQueryParam
      setMode('PVP_ONLINE')
      setSetupStep(1)
      setPvpSubAction('JOIN')
      void handleJoinRoom(roomQueryParam)
    }
  }, [activeMatch, handleJoinRoom, playerToken, roomQueryParam])

  const pvpChess = useMemo(() => {
    if (!activeMatch) return new Chess()
    try {
      return new Chess(activeMatch.room.fen)
    } catch {
      return new Chess()
    }
  }, [activeMatch])

  const executePvpMove = useCallback(
    async (from: Square, to: Square, promotion?: 'q' | 'r' | 'b' | 'n') => {
      if (!activeMatch || !activeMatch.viewer.canMove) return false

      if (!promotion && isPromotionMove(pvpChess, from, to)) {
        const legal = pvpChess.moves({ square: from, verbose: true }).some(m => m.to === to)
        if (legal) {
          setPendingPvpPromo({ from, to })
          return true
        }
        return false
      }

      const probe = new Chess(pvpChess.fen())
      const legalMove = probe.move({ from, to, promotion: promotion || 'q' })
      if (!legalMove) return false

      setPvpSelectedSquare(null)

      const res = await fetch(
        `/api/public/chess/rooms/${encodeURIComponent(activeMatch.room.id)}/move`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            playerToken,
            from,
            to,
            promotion: promotion || 'q'
          })
        }
      )
      const json = await res.json().catch(() => null)
      if (!res.ok || !json?.success || !json?.data) {
        notify.error(json?.message || 'Langkah gagal dikirim.')
        void syncMatch()
        return false
      }
      const nextState = json.data as PublicChessRoomStateDTO
      setActiveMatch(nextState)
      void publishMatch({ type: 'move_applied', fen: nextState.room.fen })
      return true
    },
    [activeMatch, playerToken, publishMatch, pvpChess, syncMatch]
  )

  const handlePvpPieceDrop = ({ sourceSquare, targetSquare }: PieceDropHandlerArgs) => {
    if (!targetSquare || !activeMatch?.viewer.canMove) return false
    void executePvpMove(sourceSquare as Square, targetSquare as Square)
    return true
  }

  const handlePvpSquareClick = ({ square }: SquareHandlerArgs) => {
    if (!activeMatch || !activeMatch.viewer.canMove) return
    const sq = square as Square

    if (pvpSelectedSquare) {
      if (pvpSelectedSquare === sq) {
        setPvpSelectedSquare(null)
        return
      }
      const probe = new Chess(pvpChess.fen())
      const canLand = probe.moves({ square: pvpSelectedSquare, verbose: true }).some(m => m.to === sq)
      if (canLand) {
        void executePvpMove(pvpSelectedSquare, sq)
        return
      }
    }

    const piece = pvpChess.get(sq)
    if (piece && piece.color === activeMatch.viewer.side) {
      setPvpSelectedSquare(sq)
    } else {
      setPvpSelectedSquare(null)
    }
  }

  const handlePvpAction = async (
    action: 'resign' | 'offer_draw' | 'accept_draw' | 'rematch' | 'chat',
    message?: string
  ) => {
    if (!activeMatch || !playerToken) return
    if (action === 'chat') setSendingChat(true)
    try {
      const res = await fetch(
        `/api/public/chess/rooms/${encodeURIComponent(activeMatch.room.id)}/action`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            playerToken,
            playerName,
            isGuest,
            action,
            message
          })
        }
      )
      const json = await res.json().catch(() => null)
      if (!res.ok || !json?.success || !json?.data) {
        throw new Error(json?.message || 'Aksi gagal diproses.')
      }
      const next = json.data as PublicChessRoomStateDTO
      setActiveMatch(next)
      if (action === 'rematch') {
        setPvpOrientation(next.viewer.side === 'b' ? 'black' : 'white')
      }
      if (action === 'chat') setChatInput('')
      void publishMatch({ type: 'room_sync' })
    } catch (err) {
      notify.error(err instanceof Error ? err.message : 'Aksi gagal diproses.')
    } finally {
      if (action === 'chat') setSendingChat(false)
    }
  }

  const handleCopyInviteLink = () => {
    if (!activeMatch || typeof window === 'undefined') return
    const url = `${window.location.origin}/catur?room=${encodeURIComponent(activeMatch.room.roomCode)}`
    void navigator.clipboard?.writeText(url)
    notify.success(`Tautan meja (${activeMatch.room.roomCode}) disalin! Kirim ke teman Anda.`)
  }

  // Exit active game session back to setup stepper
  const performExitSession = () => {
    setConfirmExitOpen(false)
    setActiveMatch(null)
    setBotSelectedSquare(null)
    setPvpSelectedSquare(null)
    setBotHintArrow([])
    setScreenPhase('SETUP')
    setSetupStep(0)
  }

  const handleRequestExitSession = () => {
    if (mode === 'VS_BOT') {
      const hasProgress = botChess.history().length > 0 && !botChess.isGameOver()
      if (hasProgress) {
        setConfirmExitOpen(true)
        return
      }
      performExitSession()
      return
    }

    const isOngoingPvp = activeMatch?.room.status === 'PLAYING'
    if (isOngoingPvp) {
      setConfirmExitOpen(true)
      return
    }
    performExitSession()
  }

  // Computed Bot & PvP data
  const botGameStatus = useMemo(() => {
    if (botChess.isCheckmate()) {
      const winnerIsPlayer = botChess.turn() !== playerBotSide
      return {
        severity: (winnerIsPlayer ? 'success' : 'error') as 'success' | 'error',
        text: winnerIsPlayer ? '🏆 Skakmat! Kamu menang melawan Bot!' : '♟️ Skakmat! Bot memenangkan pertandingan.'
      }
    }
    if (botChess.isDraw() || botChess.isStalemate() || botChess.isThreefoldRepetition()) {
      return { severity: 'info' as const, text: '🤝 Pertandingan berakhir Seri (Remis)!' }
    }
    if (botChess.inCheck()) {
      return {
        severity: 'warning' as const,
        text: botChess.turn() === playerBotSide ? '⚠️ Raja kamu dalam posisi Skak!' : '🔥 Skak! Raja Bot terancam!'
      }
    }
    return null
  }, [botChess, playerBotSide])

  const botMaterial = useMemo(() => computeMaterialStatus(botFen), [botFen])
  const botMovePairs = useMemo(() => parsePgnMovePairs(botPgn), [botPgn])
  const botSquareStyles = useMemo(
    () => buildSquareHighlightStyles(botChess, botSelectedSquare, botLastMove),
    [botChess, botLastMove, botSelectedSquare]
  )

  const pvpMaterial = useMemo(
    () => (activeMatch ? computeMaterialStatus(activeMatch.room.fen) : null),
    [activeMatch]
  )
  const pvpMovePairs = useMemo(
    () => (activeMatch ? parsePgnMovePairs(activeMatch.room.pgn) : []),
    [activeMatch]
  )
  const pvpSquareStyles = useMemo(
    () =>
      buildSquareHighlightStyles(
        pvpChess,
        pvpSelectedSquare,
        activeMatch?.room.lastMoveFrom && activeMatch.room.lastMoveTo
          ? { from: activeMatch.room.lastMoveFrom, to: activeMatch.room.lastMoveTo }
          : null
      ),
    [activeMatch?.room.lastMoveFrom, activeMatch?.room.lastMoveTo, pvpChess, pvpSelectedSquare]
  )

  // ======================================================
  // RENDER VIEW A: PRE-GAME STEPPER WIZARD (CLEAN SETUP)
  // ======================================================
  if (screenPhase === 'SETUP') {
    return (
      <Box className='py-10 md:py-16 bg-backgroundDefault min-h-[82vh]'>
        <div className={frontCommonStyles.layoutSpacing}>
          <Box className='mx-auto max-w-[960px]'>
            {/* Stepper Header */}
            <div className='text-center mb-8'>
              <Chip
                size='small'
                color='primary'
                variant='tonal'
                icon={<i className='tabler-chess-knight text-base' />}
                label='Arena Catur Publik Nata · Bebas Main Tanpa Login'
                className='mb-3 font-bold'
              />
              <Typography variant='h3' className='font-extrabold tracking-tight'>
                Siapkan Pertandingan Caturmu
              </Typography>
              <Typography variant='body1' color='text.secondary' className='mt-2'>
                Pilih mode permainan terlebih dahulu agar papan pertandingan tampil penuh dan fokus tanpa gangguan.
              </Typography>
            </div>

            <Card variant='outlined' className='rounded-3xl shadow-sm overflow-hidden'>
              <Box className='px-4 sm:px-8 pt-6 pb-4 bg-actionHover/25 border-b border-divider'>
                <Stepper activeStep={setupStep} alternativeLabel>
                  {WIZARD_STEPS.map(label => (
                    <Step key={label}>
                      <StepLabel>{label}</StepLabel>
                    </Step>
                  ))}
                </Stepper>
              </Box>

              <CardContent className='p-5 sm:p-8'>
                {/* STEP 0: IDENTITAS + PILIH MODE */}
                {setupStep === 0 && (
                  <div className='flex flex-col gap-6'>
                    {/* Identity bar */}
                    <Box className='rounded-2xl border border-divider bg-actionHover/30 p-4 flex flex-wrap items-center justify-between gap-3'>
                      <div className='flex items-center gap-3'>
                        <CustomAvatar variant='rounded' skin='filled' color={isGuest ? 'info' : 'primary'} size={42}>
                          <i className={isGuest ? 'tabler-user-question text-xl' : 'tabler-user-check text-xl'} />
                        </CustomAvatar>
                        <div>
                          <div className='flex items-center gap-2'>
                            <Typography variant='subtitle2' className='font-bold'>
                              Nama Pemain Anda
                            </Typography>
                            <Chip
                              size='small'
                              color={isGuest ? 'info' : 'primary'}
                              variant='tonal'
                              label={isGuest ? 'Mode Tamu' : 'Akun Terdaftar'}
                            />
                          </div>
                          <Typography variant='caption' color='text.secondary'>
                            Nama ini akan tampil di papan permainan &amp; meja multiplayer.
                          </Typography>
                        </div>
                      </div>

                      <div className='flex items-center gap-2'>
                        <TextField
                          size='small'
                          value={editingName}
                          onChange={e => setEditingName(e.target.value)}
                          onKeyDown={e => {
                            if (e.key === 'Enter') handleSaveNickname()
                          }}
                          sx={{ width: 200 }}
                        />
                        <Button size='small' variant='tonal' onClick={handleSaveNickname}>
                          Simpan
                        </Button>
                      </div>
                    </Box>

                    {/* 2 Big Choice Cards */}
                    <div>
                      <Typography variant='subtitle1' className='font-bold mb-3'>
                        Langkah 1 — Mau bermain dengan siapa?
                      </Typography>
                      <Grid container spacing={4}>
                        <Grid size={{ xs: 12, md: 6 }}>
                          <Box
                            role='button'
                            tabIndex={0}
                            onClick={() => {
                              setMode('VS_BOT')
                              setSetupStep(1)
                            }}
                            onKeyDown={e => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                setMode('VS_BOT')
                                setSetupStep(1)
                              }
                            }}
                            className='h-full cursor-pointer rounded-2xl border border-divider p-6 transition-all hover:border-primary hover:shadow-lg bg-backgroundPaper flex flex-col gap-3'
                          >
                            <div className='flex items-center justify-between'>
                              <CustomAvatar variant='rounded' skin='light' color='primary' size={54}>
                                <i className='tabler-cpu text-3xl' />
                              </CustomAvatar>
                              <Chip size='small' color='primary' variant='tonal' label='Solo · 4 Level' />
                            </div>
                            <Typography variant='h5' className='font-extrabold mt-1'>
                              Lawan Bot AI
                            </Typography>
                            <Typography variant='body2' color='text.secondary' className='leading-relaxed'>
                              Uji strategi melawan komputer dari level Pemula hingga Master. Tingkat kesulitan terkunci
                              sepanjang sesi agar latihan lebih serius.
                            </Typography>
                            <Button
                              variant='contained'
                              color='primary'
                              endIcon={<i className='tabler-arrow-right' />}
                              className='mt-auto self-start'
                            >
                              Pilih Lawan Bot
                            </Button>
                          </Box>
                        </Grid>

                        <Grid size={{ xs: 12, md: 6 }}>
                          <Box
                            role='button'
                            tabIndex={0}
                            onClick={() => {
                              setMode('PVP_ONLINE')
                              setSetupStep(1)
                            }}
                            onKeyDown={e => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                setMode('PVP_ONLINE')
                                setSetupStep(1)
                              }
                            }}
                            className='h-full cursor-pointer rounded-2xl border border-divider p-6 transition-all hover:border-success hover:shadow-lg bg-backgroundPaper flex flex-col gap-3'
                          >
                            <div className='flex items-center justify-between'>
                              <CustomAvatar variant='rounded' skin='light' color='success' size={54}>
                                <i className='tabler-swords text-3xl' />
                              </CustomAvatar>
                              <Chip size='small' color='success' variant='tonal' label='Real-Time PvP' />
                            </div>
                            <Typography variant='h5' className='font-extrabold mt-1'>
                              Main Bersama Player
                            </Typography>
                            <Typography variant='body2' color='text.secondary' className='leading-relaxed'>
                              Buat meja baru atau gabung kode meja teman secara real-time. Bisa dimainkan antar{' '}
                              <strong>Guest vs Guest</strong> maupun akun terdaftar!
                            </Typography>
                            <Button
                              variant='contained'
                              color='success'
                              endIcon={<i className='tabler-arrow-right' />}
                              className='mt-auto self-start'
                            >
                              Pilih Mabar Player
                            </Button>
                          </Box>
                        </Grid>
                      </Grid>
                    </div>
                  </div>
                )}

                {/* STEP 1A: KONFIGURASI LAWAN BOT */}
                {setupStep === 1 && mode === 'VS_BOT' && (
                  <div className='flex flex-col gap-6'>
                    <div className='flex items-center justify-between flex-wrap gap-2'>
                      <Button
                        size='small'
                        variant='tonal'
                        color='secondary'
                        startIcon={<i className='tabler-arrow-left' />}
                        onClick={() => setSetupStep(0)}
                      >
                        Kembali Pilih Mode
                      </Button>
                      <Chip size='small' color='primary' label='Mode: Lawan Bot AI' />
                    </div>

                    <div>
                      <Typography variant='subtitle1' className='font-bold mb-1'>
                        Langkah 2 — Pilih Tingkat Kesulitan Bot
                      </Typography>
                      <Typography variant='caption' color='text.secondary' className='block mb-3'>
                        Pilihan ini akan terkunci selama pertandingan berlangsung. Mengganti kesulitan berarti memulai sesi
                        baru.
                      </Typography>

                      <Grid container spacing={3}>
                        {(Object.keys(DIFFICULTY_META) as ChessBotDifficulty[]).map(lvl => {
                          const meta = DIFFICULTY_META[lvl]
                          const selected = setupBotDifficulty === lvl
                          return (
                            <Grid key={lvl} size={{ xs: 12, sm: 6, md: 3 }}>
                              <Box
                                role='button'
                                tabIndex={0}
                                onClick={() => setSetupBotDifficulty(lvl)}
                                onKeyDown={e => {
                                  if (e.key === 'Enter' || e.key === ' ') setSetupBotDifficulty(lvl)
                                }}
                                className='h-full cursor-pointer rounded-2xl border p-4 transition-all'
                                sx={{
                                  borderWidth: selected ? 2 : 1,
                                  borderColor: selected ? `${meta.color}.main` : 'divider',
                                  bgcolor: selected
                                    ? `rgba(var(--mui-palette-${meta.color}-mainChannel) / 0.08)`
                                    : 'transparent'
                                }}
                              >
                                <div className='flex items-center justify-between mb-2'>
                                  <CustomAvatar variant='rounded' skin='light' color={meta.color} size={36}>
                                    <i className={`${meta.icon} text-lg`} />
                                  </CustomAvatar>
                                  {selected && <Chip size='small' color={meta.color} label='Dipilih' />}
                                </div>
                                <Typography variant='subtitle1' className='font-bold'>
                                  {meta.label}
                                </Typography>
                                <Typography variant='caption' color='text.secondary' className='block mt-0.5'>
                                  {meta.subtitle}
                                </Typography>
                              </Box>
                            </Grid>
                          )
                        })}
                      </Grid>
                    </div>

                    <div>
                      <Typography variant='subtitle2' className='font-bold mb-2'>
                        Pilih Bidak Anda
                      </Typography>
                      <div className='flex flex-wrap gap-2.5'>
                        <Button
                          variant={setupBotSideChoice === 'w' ? 'contained' : 'tonal'}
                          onClick={() => setSetupBotSideChoice('w')}
                        >
                          Putih ♔ (Jalan Duluan)
                        </Button>
                        <Button
                          variant={setupBotSideChoice === 'b' ? 'contained' : 'tonal'}
                          onClick={() => setSetupBotSideChoice('b')}
                        >
                          Hitam ♚ (Jalan Kedua)
                        </Button>
                        <Button
                          variant={setupBotSideChoice === 'random' ? 'contained' : 'tonal'}
                          onClick={() => setSetupBotSideChoice('random')}
                        >
                          Acak Otomatis
                        </Button>
                      </div>
                    </div>

                    <Divider />

                    <div className='flex justify-end'>
                      <Button
                        size='large'
                        variant='contained'
                        color='primary'
                        startIcon={<i className='tabler-player-play' />}
                        onClick={startBotSession}
                        className='px-8 font-bold'
                      >
                        Mulai Pertandingan
                      </Button>
                    </div>
                  </div>
                )}

                {/* STEP 1B: PILIH BUAT MEJA ATAU GABUNG MEJA (PVP) */}
                {setupStep === 1 && mode === 'PVP_ONLINE' && (
                  <div className='flex flex-col gap-6'>
                    <div className='flex items-center justify-between flex-wrap gap-2'>
                      <Button
                        size='small'
                        variant='tonal'
                        color='secondary'
                        startIcon={<i className='tabler-arrow-left' />}
                        onClick={() => setSetupStep(0)}
                      >
                        Kembali Pilih Mode
                      </Button>
                      <div className='flex items-center gap-2'>
                        {renderRealtimeStatusChip(lobbyLiveStatus)}
                        <Chip size='small' color='success' label='Mode: Main Bersama Player' />
                      </div>
                    </div>

                    {/* Choice between Create Room vs Join Room */}
                    <Grid container spacing={3}>
                      <Grid size={{ xs: 12, sm: 6 }}>
                        <Box
                          role='button'
                          tabIndex={0}
                          onClick={() => setPvpSubAction('CREATE')}
                          className='cursor-pointer rounded-2xl border p-4 transition-all flex items-center gap-3'
                          sx={{
                            borderWidth: pvpSubAction === 'CREATE' ? 2 : 1,
                            borderColor: pvpSubAction === 'CREATE' ? 'success.main' : 'divider',
                            bgcolor:
                              pvpSubAction === 'CREATE' ? 'rgba(40, 199, 111, 0.08)' : 'transparent'
                          }}
                        >
                          <CustomAvatar variant='rounded' skin='light' color='success' size={42}>
                            <i className='tabler-plus text-xl' />
                          </CustomAvatar>
                          <div>
                            <Typography variant='subtitle1' className='font-bold'>
                              Buat Meja Baru (Create Room)
                            </Typography>
                            <Typography variant='caption' color='text.secondary'>
                              Bikin ruangan duel lalu bagikan kode ke lawan
                            </Typography>
                          </div>
                        </Box>
                      </Grid>

                      <Grid size={{ xs: 12, sm: 6 }}>
                        <Box
                          role='button'
                          tabIndex={0}
                          onClick={() => setPvpSubAction('JOIN')}
                          className='cursor-pointer rounded-2xl border p-4 transition-all flex items-center gap-3'
                          sx={{
                            borderWidth: pvpSubAction === 'JOIN' ? 2 : 1,
                            borderColor: pvpSubAction === 'JOIN' ? 'primary.main' : 'divider',
                            bgcolor:
                              pvpSubAction === 'JOIN' ? 'rgba(115, 103, 240, 0.08)' : 'transparent'
                          }}
                        >
                          <CustomAvatar variant='rounded' skin='light' color='primary' size={42}>
                            <i className='tabler-login text-xl' />
                          </CustomAvatar>
                          <div>
                            <Typography variant='subtitle1' className='font-bold'>
                              Gabung Meja (Join Room)
                            </Typography>
                            <Typography variant='caption' color='text.secondary'>
                              Masukkan kode meja atau pilih dari daftar meja aktif
                            </Typography>
                          </div>
                        </Box>
                      </Grid>
                    </Grid>

                    {pvpSubAction === 'CREATE' ? (
                      <Box className='rounded-2xl border border-divider p-5 flex flex-col gap-4'>
                        <TextField
                          fullWidth
                          size='small'
                          label='Nama Meja (Opsional)'
                          placeholder={`Meja Santai ${playerName}`}
                          value={createTitle}
                          onChange={e => setCreateTitle(e.target.value)}
                        />

                        <TextField
                          select
                          fullWidth
                          size='small'
                          label='Pilih Warna Bidak'
                          value={createColor}
                          onChange={e => setCreateColor(e.target.value as 'w' | 'b' | 'random')}
                        >
                          <MenuItem value='w'>Putih ♔ (Jalan Duluan)</MenuItem>
                          <MenuItem value='b'>Hitam ♚</MenuItem>
                          <MenuItem value='random'>Acak Otomatis</MenuItem>
                        </TextField>

                        <div className='flex justify-end'>
                          <Button
                            variant='contained'
                            color='success'
                            size='large'
                            disabled={pvpBusy}
                            startIcon={<i className='tabler-swords' />}
                            onClick={() => void handleCreateRoom()}
                            className='px-8 font-bold'
                          >
                            {pvpBusy ? 'Membuat Meja...' : 'Buat & Masuk Meja'}
                          </Button>
                        </div>
                      </Box>
                    ) : (
                      <Box className='rounded-2xl border border-divider p-5 flex flex-col gap-4'>
                        <div className='flex flex-wrap items-center gap-2'>
                          <TextField
                            fullWidth
                            size='small'
                            label='Kode Meja Undangan'
                            placeholder='Contoh: CATUR-4821'
                            value={joinCode}
                            onChange={e => setJoinCode(e.target.value)}
                            sx={{ flex: 1, minWidth: 200 }}
                          />
                          <Button
                            variant='contained'
                            color='primary'
                            size='medium'
                            disabled={pvpBusy || !joinCode.trim()}
                            onClick={() => void handleJoinRoom(joinCode)}
                          >
                            Gabung Sekarang
                          </Button>
                        </div>

                        <Divider />

                        <div className='flex items-center justify-between'>
                          <Typography variant='subtitle2' className='font-bold'>
                            Daftar Meja Terbuka
                          </Typography>
                          <Button
                            size='small'
                            variant='text'
                            startIcon={<i className='tabler-refresh text-sm' />}
                            onClick={() => void fetchRooms()}
                          >
                            Segarkan
                          </Button>
                        </div>

                        {loadingRooms ? (
                          <Typography variant='body2' color='text.secondary'>
                            Memuat meja aktif...
                          </Typography>
                        ) : rooms.length === 0 ? (
                          <Alert severity='info'>
                            Belum ada meja aktif saat ini. Pindah ke <strong>Buat Meja Baru</strong> atau minta kode
                            dari teman Anda.
                          </Alert>
                        ) : (
                          <div className='flex flex-col gap-2.5 max-h-[280px] overflow-y-auto'>
                            {rooms.map(r => (
                              <Box
                                key={r.id}
                                className='flex flex-wrap items-center justify-between gap-3 rounded-xl border border-divider p-3 hover:bg-actionHover/40'
                              >
                                <div className='min-w-0 flex-1'>
                                  <div className='flex flex-wrap items-center gap-2 mb-0.5'>
                                    <Chip size='small' color='primary' variant='tonal' label={r.roomCode} />
                                    <Chip
                                      size='small'
                                      color={r.status === 'WAITING' ? 'success' : 'warning'}
                                      label={
                                        r.status === 'WAITING'
                                          ? 'Menunggu Lawan'
                                          : `Berlangsung (${r.moveCount} langkah)`
                                      }
                                    />
                                  </div>
                                  <Typography variant='subtitle2' className='font-bold truncate'>
                                    {r.title}
                                  </Typography>
                                  <Typography variant='caption' color='text.secondary'>
                                    ♔ {r.whiteName || 'Kursi Kosong'} vs ♚ {r.blackName || 'Kursi Kosong'}
                                  </Typography>
                                </div>

                                <Button
                                  size='small'
                                  variant={r.status === 'WAITING' ? 'contained' : 'tonal'}
                                  disabled={pvpBusy}
                                  onClick={() => void handleJoinRoom(r.id)}
                                >
                                  {r.status === 'WAITING' ? 'Gabung & Main' : 'Masuk / Tonton'}
                                </Button>
                              </Box>
                            ))}
                          </div>
                        )}
                      </Box>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </Box>
        </div>
      </Box>
    )
  }

  // ======================================================
  // RENDER VIEW B: WIDE DISTRACTION-FREE FOCUS GAME STAGE
  // ======================================================
  return (
    <Box className='py-5 md:py-8 bg-backgroundDefault min-h-[85vh]'>
      <div className={frontCommonStyles.layoutSpacing}>
        {/* Slim Focus Match Control Bar (NO TABS) */}
        <Card variant='outlined' className='rounded-2xl mb-5'>
          <CardContent className='p-3.5 sm:px-5 flex flex-wrap items-center justify-between gap-3'>
            <div className='flex flex-wrap items-center gap-2.5'>
              <Button
                size='small'
                variant='tonal'
                color='secondary'
                startIcon={<i className='tabler-arrow-left' />}
                onClick={handleRequestExitSession}
              >
                Ganti Mode / Akhiri Sesi
              </Button>

              {mode === 'VS_BOT' ? (
                <>
                  <Chip
                    size='small'
                    color={DIFFICULTY_META[lockedDifficulty].color}
                    icon={<i className='tabler-lock text-xs' />}
                    label={`Bot: ${DIFFICULTY_META[lockedDifficulty].label}`}
                    sx={{ fontWeight: 700 }}
                  />
                  <Typography variant='caption' color='text.secondary' className='hidden sm:inline'>
                    Kesulitan terkunci selama sesi ini
                  </Typography>
                </>
              ) : (
                activeMatch && (
                  <>
                    <Chip
                      size='small'
                      color='primary'
                      label={activeMatch.room.roomCode}
                      sx={{ fontWeight: 700 }}
                    />
                    <Typography variant='subtitle2' className='font-bold'>
                      {activeMatch.room.title}
                    </Typography>
                    {renderRealtimeStatusChip(matchLiveStatus)}
                  </>
                )
              )}
            </div>

            <div className='flex flex-wrap items-center gap-2'>
              {mode === 'VS_BOT' ? (
                <>
                  <Button
                    size='small'
                    variant='tonal'
                    color='warning'
                    startIcon={<i className='tabler-arrow-back-up text-base' />}
                    disabled={botThinking || botMovePairs.length === 0}
                    onClick={handleBotUndo}
                  >
                    Undo
                  </Button>
                  <Button
                    size='small'
                    variant='tonal'
                    color='info'
                    startIcon={<i className='tabler-bulb text-base' />}
                    disabled={botThinking || botChess.isGameOver() || botChess.turn() !== playerBotSide}
                    onClick={handleBotHint}
                  >
                    Saran
                  </Button>
                  <Button
                    size='small'
                    variant='tonal'
                    color='secondary'
                    startIcon={<i className='tabler-arrows-exchange text-base' />}
                    onClick={() =>
                      setBotBoardOrientation(prev => (prev === 'white' ? 'black' : 'white'))
                    }
                  >
                    Putar
                  </Button>
                  <Button
                    size='small'
                    variant='contained'
                    color='primary'
                    startIcon={<i className='tabler-refresh text-base' />}
                    onClick={restartSameBotMatch}
                  >
                    Main Ulang
                  </Button>
                </>
              ) : (
                activeMatch && (
                  <>
                    <Button
                      size='small'
                      variant='tonal'
                      color='info'
                      startIcon={<i className='tabler-link text-base' />}
                      onClick={handleCopyInviteLink}
                    >
                      Salin Link Lawan
                    </Button>
                    <Button
                      size='small'
                      variant='tonal'
                      color='secondary'
                      startIcon={<i className='tabler-arrows-exchange text-base' />}
                      onClick={() =>
                        setPvpOrientation(prev => (prev === 'white' ? 'black' : 'white'))
                      }
                    >
                      Putar
                    </Button>
                    {activeMatch.viewer.side !== 'spectator' &&
                      activeMatch.room.status === 'PLAYING' && (
                        <>
                          <Button
                            size='small'
                            variant='tonal'
                            color='warning'
                            onClick={() => void handlePvpAction('offer_draw')}
                          >
                            Tawar Seri
                          </Button>
                          <Button
                            size='small'
                            variant='tonal'
                            color='error'
                            onClick={() => void handlePvpAction('resign')}
                          >
                            Menyerah
                          </Button>
                        </>
                      )}
                  </>
                )
              )}
            </div>
          </CardContent>
        </Card>

        {/* WIDE BOARD-FIRST STAGE */}
        {mode === 'VS_BOT' ? (
          <Grid container spacing={5} alignItems='start'>
            {/* Big Wide Board Column */}
            <Grid size={{ xs: 12, lg: 8 }}>
              <Card variant='outlined' className='rounded-3xl'>
                <CardContent className='p-4 sm:p-6 flex flex-col gap-4'>
                  {/* Opponent Bar (Bot) */}
                  <div className='flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-actionHover/50 px-4 py-2.5'>
                    <div className='flex items-center gap-3'>
                      <CustomAvatar
                        variant='rounded'
                        skin='light'
                        color={DIFFICULTY_META[lockedDifficulty].color}
                        size={38}
                      >
                        <i className={`${DIFFICULTY_META[lockedDifficulty].icon} text-xl`} />
                      </CustomAvatar>
                      <div>
                        <Typography variant='subtitle2' className='font-bold'>
                          NataBot · {DIFFICULTY_META[lockedDifficulty].label}
                        </Typography>
                        <Typography variant='caption' color='text.secondary'>
                          {botThinking
                            ? 'Bot sedang berpikir...'
                            : botChess.turn() !== playerBotSide && !botChess.isGameOver()
                              ? 'Giliran Bot'
                              : 'Siap menantang'}
                        </Typography>
                      </div>
                    </div>

                    <div className='flex items-center gap-2 text-lg'>
                      <span>
                        {(playerBotSide === 'w' ? botMaterial.capturedByBlack : botMaterial.capturedByWhite).join(' ')}
                      </span>
                      {playerBotSide === 'w' && botMaterial.whiteAdvantage < 0 && (
                        <Chip size='small' label={`+${Math.abs(botMaterial.whiteAdvantage)}`} />
                      )}
                      {playerBotSide === 'b' && botMaterial.whiteAdvantage > 0 && (
                        <Chip size='small' label={`+${botMaterial.whiteAdvantage}`} />
                      )}
                    </div>
                  </div>

                  {botGameStatus && <Alert severity={botGameStatus.severity}>{botGameStatus.text}</Alert>}

                  {/* Large Focused Chessboard */}
                  <Box className='mx-auto w-full max-w-[660px] overflow-hidden rounded-2xl border border-divider shadow-lg'>
                    <Chessboard
                      options={{
                        id: 'nata-focus-bot-chessboard',
                        position: botFen,
                        boardOrientation: botBoardOrientation,
                        animationDurationInMs: 220,
                        allowDragging: !botThinking && !botChess.isGameOver() && botChess.turn() === playerBotSide,
                        canDragPiece: ({ piece }: PieceHandlerArgs) => {
                          if (botThinking || botChess.isGameOver() || botChess.turn() !== playerBotSide) {
                            return false
                          }
                          return piece.pieceType.toLowerCase().startsWith(playerBotSide)
                        },
                        onPieceDrop: handleBotPieceDrop,
                        onSquareClick: handleBotSquareClick,
                        squareStyles: botSquareStyles,
                        arrows: botHintArrow,
                        lightSquareStyle: { backgroundColor: '#EEF6F1' },
                        darkSquareStyle: { backgroundColor: '#4E9A7A' }
                      }}
                    />
                  </Box>

                  {/* Bottom Player Bar */}
                  <div className='flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-actionHover/50 px-4 py-2.5'>
                    <div className='flex items-center gap-3'>
                      <CustomAvatar variant='rounded' skin='filled' color='primary' size={38}>
                        <i className='tabler-user text-xl' />
                      </CustomAvatar>
                      <div>
                        <Typography variant='subtitle2' className='font-bold'>
                          {playerName} ({playerBotSide === 'w' ? 'Putih ♔' : 'Hitam ♚'})
                        </Typography>
                        <Typography variant='caption' color='text.secondary'>
                          {botChess.isGameOver()
                            ? 'Pertandingan selesai'
                            : botChess.turn() === playerBotSide
                              ? 'Giliran kamu — geser atau ketuk bidak'
                              : 'Menunggu langkah Bot...'}
                        </Typography>
                      </div>
                    </div>

                    <div className='flex items-center gap-2 text-lg'>
                      <span>
                        {(playerBotSide === 'w' ? botMaterial.capturedByWhite : botMaterial.capturedByBlack).join(' ')}
                      </span>
                      {playerBotSide === 'w' && botMaterial.whiteAdvantage > 0 && (
                        <Chip size='small' color='success' variant='tonal' label={`+${botMaterial.whiteAdvantage}`} />
                      )}
                      {playerBotSide === 'b' && botMaterial.whiteAdvantage < 0 && (
                        <Chip
                          size='small'
                          color='success'
                          variant='tonal'
                          label={`+${Math.abs(botMaterial.whiteAdvantage)}`}
                        />
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Grid>

            {/* Slim Focused Right Panel */}
            <Grid size={{ xs: 12, lg: 4 }}>
              <Card variant='outlined' className='rounded-3xl'>
                <CardContent className='p-5 flex flex-col gap-4'>
                  <div className='flex items-center justify-between gap-2'>
                    <Typography variant='h6' className='font-bold'>
                      Notasi Langkah ({botMovePairs.length})
                    </Typography>
                    {botPgn && (
                      <Button
                        size='small'
                        variant='text'
                        onClick={() => {
                          void navigator.clipboard?.writeText(botPgn)
                          notify.success('Notasi PGN disalin!')
                        }}
                      >
                        Salin PGN
                      </Button>
                    )}
                  </div>

                  <Box className='h-[460px] overflow-y-auto rounded-2xl border border-divider p-3'>
                    {botMovePairs.length === 0 ? (
                      <Typography variant='body2' color='text.secondary' className='block text-center py-12'>
                        Belum ada langkah. Mulai main dengan menggeser atau mengetuk bidak!
                      </Typography>
                    ) : (
                      <div className='grid grid-cols-1 gap-1'>
                        {botMovePairs.map(pair => (
                          <div
                            key={pair.no}
                            className='grid grid-cols-[40px_1fr_1fr] items-center rounded px-2.5 py-1.5 text-sm odd:bg-actionHover/40'
                          >
                            <span className='text-textSecondary font-semibold'>{pair.no}.</span>
                            <span className='font-mono font-semibold'>{pair.white}</span>
                            <span className='font-mono font-semibold text-textSecondary'>
                              {pair.black || ''}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        ) : (
          activeMatch && (
            <div className='flex flex-col gap-4'>
              {activeMatch.room.status === 'WAITING' && (
                <Alert
                  severity='info'
                  action={
                    <Button color='inherit' size='small' onClick={handleCopyInviteLink}>
                      Salin Link
                    </Button>
                  }
                >
                  Menunggu lawan bergabung di meja <strong>{activeMatch.room.roomCode}</strong>. Bagikan kode atau link
                  ke teman (Guest juga bisa langsung main!).
                </Alert>
              )}

              {activeMatch.room.drawOfferedBy &&
                activeMatch.room.drawOfferedBy !== activeMatch.viewer.side &&
                activeMatch.viewer.side !== 'spectator' &&
                activeMatch.room.status === 'PLAYING' && (
                  <Alert
                    severity='warning'
                    action={
                      <Button color='inherit' size='small' onClick={() => void handlePvpAction('accept_draw')}>
                        Terima Seri
                      </Button>
                    }
                  >
                    Lawan menawarkan hasil seri (Remis).
                  </Alert>
                )}

              {activeMatch.room.status === 'FINISHED' && (
                <Alert
                  severity='success'
                  action={
                    activeMatch.viewer.side !== 'spectator' ? (
                      <Button color='inherit' size='small' onClick={() => void handlePvpAction('rematch')}>
                        Main Lagi (Tukar Warna)
                      </Button>
                    ) : undefined
                  }
                >
                  {activeMatch.room.resultReason || 'Pertandingan selesai!'}
                </Alert>
              )}

              <Grid container spacing={5} alignItems='start'>
                {/* Big Wide Board Column */}
                <Grid size={{ xs: 12, lg: 8 }}>
                  <Card variant='outlined' className='rounded-3xl'>
                    <CardContent className='p-4 sm:p-6 flex flex-col gap-4'>
                      {/* Top Player */}
                      {(() => {
                        const topIsWhite = pvpOrientation === 'black'
                        const topName = topIsWhite
                          ? activeMatch.room.whiteName
                          : activeMatch.room.blackName
                        const topTurn = activeMatch.room.turn === (topIsWhite ? 'w' : 'b')
                        return (
                          <div className='flex items-center justify-between gap-2 rounded-2xl bg-actionHover/50 px-4 py-2.5'>
                            <div className='flex items-center gap-3'>
                              <CustomAvatar
                                variant='rounded'
                                skin={topTurn ? 'filled' : 'light'}
                                color={topTurn ? 'primary' : 'secondary'}
                                size={38}
                              >
                                <i className='tabler-chess text-xl' />
                              </CustomAvatar>
                              <div>
                                <Typography variant='subtitle2' className='font-bold'>
                                  {topName || 'Menunggu Lawan...'} ({topIsWhite ? 'Putih ♔' : 'Hitam ♚'})
                                </Typography>
                                <Typography variant='caption' color='text.secondary'>
                                  {topTurn && activeMatch.room.status === 'PLAYING'
                                    ? 'Sedang berpikir...'
                                    : 'Siap'}
                                </Typography>
                              </div>
                            </div>
                            {pvpMaterial && (
                              <span className='text-lg'>
                                {(topIsWhite ? pvpMaterial.capturedByWhite : pvpMaterial.capturedByBlack).join(' ')}
                              </span>
                            )}
                          </div>
                        )
                      })()}

                      <Box className='mx-auto w-full max-w-[660px] overflow-hidden rounded-2xl border border-divider shadow-lg'>
                        <Chessboard
                          options={{
                            id: `nata-focus-pvp-${activeMatch.room.id}`,
                            position: activeMatch.room.fen,
                            boardOrientation: pvpOrientation,
                            animationDurationInMs: 220,
                            allowDragging: activeMatch.viewer.canMove,
                            canDragPiece: ({ piece }: PieceHandlerArgs) => {
                              if (!activeMatch.viewer.canMove) return false
                              return piece.pieceType.toLowerCase().startsWith(activeMatch.viewer.side)
                            },
                            onPieceDrop: handlePvpPieceDrop,
                            onSquareClick: handlePvpSquareClick,
                            squareStyles: pvpSquareStyles,
                            lightSquareStyle: { backgroundColor: '#EEF6F1' },
                            darkSquareStyle: { backgroundColor: '#4E9A7A' }
                          }}
                        />
                      </Box>

                      {/* Bottom Player */}
                      {(() => {
                        const bottomIsWhite = pvpOrientation !== 'black'
                        const bottomName = bottomIsWhite
                          ? activeMatch.room.whiteName
                          : activeMatch.room.blackName
                        const bottomTurn = activeMatch.room.turn === (bottomIsWhite ? 'w' : 'b')
                        return (
                          <div className='flex items-center justify-between gap-2 rounded-2xl bg-actionHover/50 px-4 py-2.5'>
                            <div className='flex items-center gap-3'>
                              <CustomAvatar
                                variant='rounded'
                                skin={bottomTurn ? 'filled' : 'light'}
                                color={bottomTurn ? 'success' : 'secondary'}
                                size={38}
                              >
                                <i className='tabler-user text-xl' />
                              </CustomAvatar>
                              <div>
                                <Typography variant='subtitle2' className='font-bold'>
                                  {bottomName || 'Menunggu Lawan...'} ({bottomIsWhite ? 'Putih ♔' : 'Hitam ♚'})
                                </Typography>
                                <Typography variant='caption' color='text.secondary'>
                                  {activeMatch.viewer.side === 'spectator'
                                    ? 'Mode Penonton'
                                    : activeMatch.viewer.canMove
                                      ? 'Giliran kamu melangkah!'
                                      : 'Menunggu giliran lawan'}
                                </Typography>
                              </div>
                            </div>
                            {pvpMaterial && (
                              <span className='text-lg'>
                                {(bottomIsWhite ? pvpMaterial.capturedByWhite : pvpMaterial.capturedByBlack).join(' ')}
                              </span>
                            )}
                          </div>
                        )
                      })()}
                    </CardContent>
                  </Card>
                </Grid>

                {/* Slim Focused Chat & Move Panel */}
                <Grid size={{ xs: 12, lg: 4 }}>
                  <div className='flex flex-col gap-5'>
                    <Card variant='outlined' className='rounded-3xl'>
                      <CardContent className='p-5'>
                        <Typography variant='subtitle1' className='font-bold mb-2'>
                          Obrolan Meja
                        </Typography>
                        <Box className='h-[240px] overflow-y-auto rounded-xl border border-divider p-3 flex flex-col gap-2 bg-actionHover/20'>
                          {activeMatch.messages.map(m => (
                            <div
                              key={m.id}
                              className={`rounded-xl px-3 py-2 text-xs ${
                                m.senderSide === 'system'
                                  ? 'bg-info/10 text-info font-medium'
                                  : 'bg-backgroundPaper border border-divider'
                              }`}
                            >
                              {m.senderSide !== 'system' && (
                                <span className='font-bold mr-1.5 text-primary'>
                                  {m.senderName}:
                                </span>
                              )}
                              <span>{m.text}</span>
                            </div>
                          ))}
                          <div ref={matchEndChatRef} />
                        </Box>

                        <div className='flex items-center gap-2 mt-3'>
                          <TextField
                            fullWidth
                            size='small'
                            placeholder='Sapa lawanmu di sini...'
                            value={chatInput}
                            onChange={e => setChatInput(e.target.value)}
                            onKeyDown={e => {
                              if (e.key === 'Enter' && !sendingChat && chatInput.trim()) {
                                void handlePvpAction('chat', chatInput.trim())
                              }
                            }}
                          />
                          <IconButton
                            color='primary'
                            disabled={sendingChat || !chatInput.trim()}
                            onClick={() => void handlePvpAction('chat', chatInput.trim())}
                          >
                            <i className='tabler-send' />
                          </IconButton>
                        </div>
                      </CardContent>
                    </Card>

                    <Card variant='outlined' className='rounded-3xl'>
                      <CardContent className='p-5'>
                        <div className='flex items-center justify-between gap-2 mb-2'>
                          <Typography variant='subtitle1' className='font-bold'>
                            Notasi Langkah ({pvpMovePairs.length})
                          </Typography>
                          {activeMatch.room.pgn && (
                            <Button
                              size='small'
                              variant='text'
                              onClick={() => {
                                void navigator.clipboard?.writeText(activeMatch.room.pgn)
                                notify.success('Notasi PGN disalin!')
                              }}
                            >
                              Salin PGN
                            </Button>
                          )}
                        </div>
                        <Box className='max-h-[220px] overflow-y-auto rounded-xl border border-divider p-2.5'>
                          {pvpMovePairs.length === 0 ? (
                            <Typography variant='caption' color='text.secondary' className='block text-center py-4'>
                              Menunggu langkah pertama...
                            </Typography>
                          ) : (
                            pvpMovePairs.map(pair => (
                              <div
                                key={pair.no}
                                className='grid grid-cols-[36px_1fr_1fr] items-center rounded px-2 py-1 text-sm odd:bg-actionHover/40'
                              >
                                <span className='text-textSecondary font-semibold'>{pair.no}.</span>
                                <span className='font-mono font-semibold'>{pair.white}</span>
                                <span className='font-mono font-semibold text-textSecondary'>
                                  {pair.black || ''}
                                </span>
                              </div>
                            ))
                          )}
                        </Box>
                      </CardContent>
                    </Card>
                  </div>
                </Grid>
              </Grid>
            </div>
          )
        )}
      </div>

      {/* Konfirmasi Mengakhiri Sesi */}
      <Dialog open={confirmExitOpen} onClose={() => setConfirmExitOpen(false)} maxWidth='xs' fullWidth>
        <DialogTitle className='font-bold'>Akhiri Sesi Pertandingan?</DialogTitle>
        <DialogContent>
          <Typography variant='body2' color='text.secondary'>
            Mengganti mode atau tingkat kesulitan akan mengakhiri sesi pertandingan saat ini dan mengembalikan Anda ke
            pengaturan awal. Lanjutkan?
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmExitOpen(false)}>Batal</Button>
          <Button variant='contained' color='error' onClick={performExitSession}>
            Ya, Akhiri Sesi
          </Button>
        </DialogActions>
      </Dialog>

      {/* Promotion Modals */}
      <PromotionDialog
        open={Boolean(pendingBotPromo)}
        color={playerBotSide}
        onSelect={piece => {
          if (pendingBotPromo) {
            executeBotMove(pendingBotPromo.from, pendingBotPromo.to, piece)
            setPendingBotPromo(null)
          }
        }}
        onCancel={() => setPendingBotPromo(null)}
      />

      <PromotionDialog
        open={Boolean(pendingPvpPromo)}
        color={activeMatch?.viewer.side === 'b' ? 'b' : 'w'}
        onSelect={piece => {
          if (pendingPvpPromo) {
            void executePvpMove(pendingPvpPromo.from, pendingPvpPromo.to, piece)
            setPendingPvpPromo(null)
          }
        }}
        onCancel={() => setPendingPvpPromo(null)}
      />
    </Box>
  )
}

export default PublicChessArenaView
