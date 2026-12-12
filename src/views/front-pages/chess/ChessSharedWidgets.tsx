'use client'

import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import Typography from '@mui/material/Typography'

import { Chess, type PieceSymbol } from 'chess.js'

import type { ThemeColor } from '@core/types'
import type { ChessBotDifficulty } from '@/libs/chess-bot'

export const DIFFICULTY_META: Record<
  ChessBotDifficulty,
  { label: string; subtitle: string; color: ThemeColor; icon: string }
> = {
  EASY: {
    label: 'Pemula',
    subtitle: 'Santai & cocok untuk latihan dasar',
    color: 'success',
    icon: 'tabler-mood-smile'
  },
  MEDIUM: {
    label: 'Menengah',
    subtitle: 'Taktik standar & pertahanan seimbang',
    color: 'info',
    icon: 'tabler-brain'
  },
  HARD: {
    label: 'Mahir',
    subtitle: 'Kalkulasi tajam & posisi kuat',
    color: 'warning',
    icon: 'tabler-flame'
  },
  EXPERT: {
    label: 'Master',
    subtitle: 'Analisis mendalam & hukuman blunder',
    color: 'error',
    icon: 'tabler-crown'
  }
}

const PIECE_POINTS: Record<PieceSymbol, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
  k: 0
}

const PIECE_UNICODE: Record<'w' | 'b', Record<PieceSymbol, string>> = {
  w: { p: '♙', n: '♘', b: '♗', r: '♖', q: '♕', k: '♔' },
  b: { p: '♟', n: '♞', b: '♝', r: '♜', q: '♛', k: '♚' }
}

const START_COUNTS: Record<Exclude<PieceSymbol, 'k'>, number> = {
  q: 1,
  r: 2,
  b: 2,
  n: 2,
  p: 8
}

export function computeMaterialStatus(fen: string) {
  const chess = new Chess(fen)
  const board = chess.board()
  const onBoard: Record<'w' | 'b', Record<PieceSymbol, number>> = {
    w: { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 },
    b: { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 }
  }

  for (const row of board) {
    for (const sq of row) {
      if (sq) {
        onBoard[sq.color][sq.type] += 1
      }
    }
  }

  let whiteScore = 0
  let blackScore = 0
  const capturedByWhite: string[] = []
  const capturedByBlack: string[] = []

  const order: Exclude<PieceSymbol, 'k'>[] = ['q', 'r', 'b', 'n', 'p']
  for (const type of order) {
    whiteScore += onBoard.w[type] * PIECE_POINTS[type]
    blackScore += onBoard.b[type] * PIECE_POINTS[type]

    const missingBlack = Math.max(0, START_COUNTS[type] - onBoard.b[type])
    for (let i = 0; i < missingBlack; i++) capturedByWhite.push(PIECE_UNICODE.b[type])

    const missingWhite = Math.max(0, START_COUNTS[type] - onBoard.w[type])
    for (let i = 0; i < missingWhite; i++) capturedByBlack.push(PIECE_UNICODE.w[type])
  }

  return {
    whiteAdvantage: whiteScore - blackScore,
    capturedByWhite,
    capturedByBlack
  }
}

export function parsePgnMovePairs(pgn: string): { no: number; white: string; black?: string }[] {
  if (!pgn.trim()) return []
  try {
    const temp = new Chess()
    temp.loadPgn(pgn)
    const hist = temp.history()
    const pairs: { no: number; white: string; black?: string }[] = []
    for (let i = 0; i < hist.length; i += 2) {
      pairs.push({
        no: i / 2 + 1,
        white: hist[i] ?? '',
        black: hist[i + 1]
      })
    }
    return pairs
  } catch {
    return []
  }
}

type PromotionDialogProps = {
  open: boolean
  color: 'w' | 'b'
  onSelect: (piece: 'q' | 'r' | 'b' | 'n') => void
  onCancel: () => void
}

export const PromotionDialog = ({ open, color, onSelect, onCancel }: PromotionDialogProps) => {
  const choices: { piece: 'q' | 'r' | 'b' | 'n'; label: string }[] = [
    { piece: 'q', label: 'Ratu' },
    { piece: 'r', label: 'Benteng' },
    { piece: 'b', label: 'Gajah' },
    { piece: 'n', label: 'Kuda' }
  ]

  return (
    <Dialog open={open} onClose={onCancel} maxWidth='xs' fullWidth>
      <DialogTitle className='text-center font-bold'>Pilih Bidak Promosi</DialogTitle>
      <DialogContent className='pb-5'>
        <Box className='grid grid-cols-4 gap-2.5 pt-1'>
          {choices.map(c => (
            <Button
              key={c.piece}
              variant='tonal'
              color='primary'
              onClick={() => onSelect(c.piece)}
              className='flex flex-col py-3 gap-1'
            >
              <span className='text-3xl leading-none'>{PIECE_UNICODE[color][c.piece]}</span>
              <Typography variant='caption' className='font-semibold'>
                {c.label}
              </Typography>
            </Button>
          ))}
        </Box>
      </DialogContent>
    </Dialog>
  )
}
