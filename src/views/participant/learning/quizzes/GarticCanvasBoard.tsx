'use client'

import { useCallback, useEffect, useRef, useState, type PointerEvent } from 'react'

import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import Slider from '@mui/material/Slider'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'

import { useLivekitDataChannel } from '@/libs/livekit-data-room'
import { notify } from '@/libs/toast'

type MixedGarticEvent =
  | {
      type: 'stroke_segment'
      promptId: string
      x0: number
      y0: number
      x1: number
      y1: number
      color: string
      size: number
    }
  | { type: 'canvas_clear'; promptId: string }

type Props = {
  trainingId: string
  arenaId: string
  promptId: string
  language: 'ID' | 'EN'
  categoryHint?: string | null
  letterHint: string
  revealWord?: string
  canDraw: boolean
  activeDataUrl: string | null
  guessValue: string
  onGuessChange: (value: string) => void
  onCanvasSnapshotChange?: (dataUrl: string) => void
  onSyncComplete?: (data: {
    activeGarticDataUrl: string | null
    activeGarticUpdatedAt: string | null
  }) => void
}

const PALETTE = ['#1E293B', '#EA5455', '#28C76F', '#00CFE8', '#7367F0', '#FF9F43', '#EC4899', '#FFFFFF']

const GarticCanvasBoard = ({
  trainingId,
  arenaId,
  promptId,
  language,
  categoryHint,
  letterHint,
  revealWord,
  canDraw,
  activeDataUrl,
  guessValue,
  onGuessChange,
  onCanvasSnapshotChange,
  onSyncComplete
}: Props) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const drawingRef = useRef(false)
  const lastPointRef = useRef<{ x: number; y: number } | null>(null)
  const [brushColor, setBrushColor] = useState('#1E293B')
  const [brushSize, setBrushSize] = useState(5)
  const [syncing, setSyncing] = useState(false)

  const tokenUrl = `/api/participant/trainings/${encodeURIComponent(trainingId)}/learning/quizzes/${encodeURIComponent(arenaId)}/gartic/token`

  const { status: liveStatus, publish } = useLivekitDataChannel<MixedGarticEvent>({
    tokenUrl,
    enabled: Boolean(trainingId && arenaId && promptId),
    onMessage: msg => {
      if (canDraw || msg.promptId !== promptId) return
      const canvas = canvasRef.current
      const ctx = canvas?.getContext('2d')
      if (!canvas || !ctx) return

      if (msg.type === 'canvas_clear') {
        ctx.fillStyle = '#FFFFFF'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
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

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.fillStyle = '#FFFFFF'
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    if (activeDataUrl) {
      const img = new Image()
      img.onload = () => {
        ctx.fillStyle = '#FFFFFF'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
      }
      img.src = activeDataUrl
    }
  }, [activeDataUrl])

  const getCoords = (e: PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas) return { x: 0, y: 0 }
    const rect = canvas.getBoundingClientRect()
    const scaleX = canvas.width / rect.width
    const scaleY = canvas.height / rect.height
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY
    }
  }

  const handlePointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!canDraw) return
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

    void publish({
      type: 'stroke_segment',
      promptId,
      x0: x,
      y0: y,
      x1: x + 0.01,
      y1: y + 0.01,
      color: brushColor,
      size: brushSize
    })
  }

  const handlePointerMove = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!canDraw || !drawingRef.current) return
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

    void publish({
      type: 'stroke_segment',
      promptId,
      x0: prev.x,
      y0: prev.y,
      x1: x,
      y1: y,
      color: brushColor,
      size: brushSize
    })
  }

  const handlePointerUp = () => {
    if (!drawingRef.current) return
    drawingRef.current = false
    lastPointRef.current = null
    const canvas = canvasRef.current
    if (canvas && onCanvasSnapshotChange) {
      onCanvasSnapshotChange(canvas.toDataURL('image/png'))
    }
  }

  const handleClearCanvas = () => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    ctx.fillStyle = '#FFFFFF'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    void publish({ type: 'canvas_clear', promptId })
    if (onCanvasSnapshotChange) {
      onCanvasSnapshotChange(canvas.toDataURL('image/png'))
    }
  }

  const handleBroadcastCanvas = useCallback(async () => {
    const canvas = canvasRef.current
    if (!canvas) return
    const dataUrl = canvas.toDataURL('image/png')
    setSyncing(true)
    try {
      const res = await fetch(
        `/api/participant/trainings/${encodeURIComponent(trainingId)}/learning/quizzes/${encodeURIComponent(arenaId)}/gartic`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ promptId, dataUrl })
        }
      )
      const json = await res.json().catch(() => null)
      if (!res.ok || !json?.success) throw new Error(json?.message || 'Gagal sinkron gambar.')
      if (onCanvasSnapshotChange) onCanvasSnapshotChange(dataUrl)
      if (onSyncComplete && json.data) onSyncComplete(json.data)
      notify.success('Gambar konsep disiarkan ke arena!')
    } catch (err) {
      notify.error(err instanceof Error ? err.message : 'Gagal menyiarkan gambar.')
    } finally {
      setSyncing(false)
    }
  }, [arenaId, onCanvasSnapshotChange, onSyncComplete, promptId, trainingId])

  return (
    <Box className='flex flex-col gap-3 rounded-2xl border border-divider bg-actionHover/30 p-4'>
      <div className='flex flex-wrap items-center justify-between gap-2'>
        <div className='flex flex-wrap items-center gap-2'>
          <Chip size='small' color='error' label={`SKETSA KONSEP · ${language}`} sx={{ fontWeight: 700 }} />
          {liveStatus === 'connected' && (
            <Chip
              size='small'
              color='success'
              variant='tonal'
              icon={<i className='tabler-bolt text-sm' />}
              label='Live Realtime'
              sx={{ fontWeight: 700 }}
            />
          )}
          {categoryHint && (
            <Chip size='small' variant='tonal' color='info' label={`Topik: ${categoryHint}`} />
          )}
        </div>

        <Chip
          size='small'
          variant='outlined'
          color='primary'
          label={`Pola Huruf: ${letterHint.toLowerCase()}`}
          sx={{ fontWeight: 700, letterSpacing: '1px' }}
        />
      </div>

      {revealWord && (
        <Box className='rounded-xl border border-primary/30 bg-primary/5 px-3 py-2 flex items-center justify-between gap-2'>
          <Typography variant='caption' color='primary.main' className='font-semibold'>
            Kata Konsep untuk Digambar: <strong className='text-sm'>{revealWord.toLowerCase()}</strong>
          </Typography>
        </Box>
      )}

      {/* HTML5 Canvas */}
      <Box className='overflow-hidden rounded-xl border border-divider bg-white shadow-sm'>
        <canvas
          ref={canvasRef}
          width={680}
          height={340}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
          className='w-full h-auto block touch-none'
          style={{ cursor: canDraw ? 'crosshair' : 'default' }}
        />
      </Box>

      {canDraw && (
        <div className='flex flex-wrap items-center justify-between gap-3 rounded-xl border border-divider bg-backgroundPaper px-3 py-2.5'>
          <div className='flex flex-wrap items-center gap-1.5'>
            {PALETTE.map(color => (
              <button
                key={color}
                type='button'
                aria-label={`Warna ${color}`}
                onClick={() => setBrushColor(color)}
                className='h-6 w-6 rounded-full border transition-transform'
                style={{
                  backgroundColor: color,
                  borderColor: brushColor === color ? '#7367F0' : '#CBD5E1',
                  transform: brushColor === color ? 'scale(1.2)' : 'scale(1)'
                }}
              />
            ))}
          </div>

          <div className='flex items-center gap-2 min-w-[140px]'>
            <Typography variant='caption' color='text.secondary'>
              Ukuran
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

          <div className='flex items-center gap-1.5'>
            <Button size='small' variant='tonal' color='secondary' onClick={handleClearCanvas}>
              Bersihkan
            </Button>
            <Button
              size='small'
              variant='contained'
              color='error'
              disabled={syncing}
              startIcon={<i className='tabler-broadcast' />}
              onClick={() => void handleBroadcastCanvas()}
            >
              {syncing ? 'Menyiarkan...' : 'Siarkan Gambar'}
            </Button>
          </div>
        </div>
      )}

      {/* Kolom Tebakan Konsep */}
      <TextField
        fullWidth
        size='small'
        label={
          language === 'EN'
            ? 'Type your English concept guess'
            : 'Ketik tebakan konsep Anda (Bahasa Indonesia)'
        }
        placeholder={language === 'EN' ? 'Enter term...' : 'Contoh: Rantai Pasok'}
        value={guessValue}
        onChange={e => onGuessChange(e.target.value)}
      />
    </Box>
  )
}

export default GarticCanvasBoard
