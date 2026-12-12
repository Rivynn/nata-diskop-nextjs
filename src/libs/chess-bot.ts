import { Chess, type Move, type PieceSymbol } from 'chess.js'

export type ChessBotDifficulty = 'EASY' | 'MEDIUM' | 'HARD' | 'EXPERT'

const PIECE_VALUE: Record<PieceSymbol, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000
}

// Piece-square tables from White's perspective (rank 8 at index 0, rank 1 at index 7)
const PAWN_PST = [
  [0, 0, 0, 0, 0, 0, 0, 0],
  [50, 50, 50, 50, 50, 50, 50, 50],
  [10, 10, 20, 30, 30, 20, 10, 10],
  [5, 5, 10, 25, 25, 10, 5, 5],
  [0, 0, 0, 20, 20, 0, 0, 0],
  [5, -5, -10, 0, 0, -10, -5, 5],
  [5, 10, 10, -20, -20, 10, 10, 5],
  [0, 0, 0, 0, 0, 0, 0, 0]
]

const KNIGHT_PST = [
  [-50, -40, -30, -30, -30, -30, -40, -50],
  [-40, -20, 0, 0, 0, 0, -20, -40],
  [-30, 0, 10, 15, 15, 10, 0, -30],
  [-30, 5, 15, 20, 20, 15, 5, -30],
  [-30, 0, 15, 20, 20, 15, 0, -30],
  [-30, 5, 10, 15, 15, 10, 5, -30],
  [-40, -20, 0, 5, 5, 0, -20, -40],
  [-50, -40, -30, -30, -30, -30, -40, -50]
]

const BISHOP_PST = [
  [-20, -10, -10, -10, -10, -10, -10, -20],
  [-10, 0, 0, 0, 0, 0, 0, -10],
  [-10, 0, 5, 10, 10, 5, 0, -10],
  [-10, 5, 5, 10, 10, 5, 5, -10],
  [-10, 0, 10, 10, 10, 10, 0, -10],
  [-10, 10, 10, 10, 10, 10, 10, -10],
  [-10, 5, 0, 0, 0, 0, 5, -10],
  [-20, -10, -10, -10, -10, -10, -10, -20]
]

const ROOK_PST = [
  [0, 0, 0, 0, 0, 0, 0, 0],
  [5, 10, 10, 10, 10, 10, 10, 5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [0, 0, 0, 5, 5, 0, 0, 0]
]

const QUEEN_PST = [
  [-20, -10, -10, -5, -5, -10, -10, -20],
  [-10, 0, 0, 0, 0, 0, 0, -10],
  [-10, 0, 5, 5, 5, 5, 0, -10],
  [-5, 0, 5, 5, 5, 5, 0, -5],
  [0, 0, 5, 5, 5, 5, 0, -5],
  [-10, 5, 5, 5, 5, 5, 0, -10],
  [-10, 0, 5, 0, 0, 0, 0, -10],
  [-20, -10, -10, -5, -5, -10, -10, -20]
]

const KING_MID_PST = [
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-20, -30, -30, -40, -40, -30, -30, -20],
  [-10, -20, -20, -20, -20, -20, -20, -10],
  [20, 20, 0, 0, 0, 0, 20, 20],
  [20, 30, 10, 0, 0, 10, 30, 20]
]

const PST_MAP: Record<PieceSymbol, number[][]> = {
  p: PAWN_PST,
  n: KNIGHT_PST,
  b: BISHOP_PST,
  r: ROOK_PST,
  q: QUEEN_PST,
  k: KING_MID_PST
}

function evaluateBoard(chess: Chess): number {
  if (chess.isCheckmate()) {
    return chess.turn() === 'w' ? -999999 : 999999
  }
  if (chess.isDraw() || chess.isStalemate() || chess.isThreefoldRepetition()) {
    return 0
  }

  const board = chess.board()
  let score = 0

  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const piece = board[row]?.[col]
      if (!piece) continue

      const pstRow = piece.color === 'w' ? row : 7 - row
      const positional = PST_MAP[piece.type][pstRow]?.[col] ?? 0
      const value = PIECE_VALUE[piece.type] + positional

      score += piece.color === 'w' ? value : -value
    }
  }

  return score
}

function scoreMoveOrdering(move: Move): number {
  let score = 0
  if (move.captured) {
    score += 10 * PIECE_VALUE[move.captured] - PIECE_VALUE[move.piece]
  }
  if (move.promotion) {
    score += PIECE_VALUE[move.promotion]
  }
  if (move.san.includes('+')) {
    score += 60
  }
  return score
}

function orderMoves(moves: Move[]): Move[] {
  return [...moves].sort((a, b) => scoreMoveOrdering(b) - scoreMoveOrdering(a))
}

function minimax(
  chess: Chess,
  depth: number,
  alpha: number,
  beta: number,
  maximizingWhite: boolean
): number {
  if (depth === 0 || chess.isGameOver()) {
    return evaluateBoard(chess)
  }

  const moves = orderMoves(chess.moves({ verbose: true }))

  if (maximizingWhite) {
    let best = -Infinity
    for (const move of moves) {
      chess.move(move)
      const val = minimax(chess, depth - 1, alpha, beta, false)
      chess.undo()
      if (val > best) best = val
      if (val > alpha) alpha = val
      if (beta <= alpha) break
    }
    return best
  }

  let best = Infinity
  for (const move of moves) {
    chess.move(move)
    const val = minimax(chess, depth - 1, alpha, beta, true)
    chess.undo()
    if (val < best) best = val
    if (val < beta) beta = val
    if (beta <= alpha) break
  }
  return best
}

export function pickBotMove(fen: string, difficulty: ChessBotDifficulty): Move | null {
  const chess = new Chess(fen)
  const legalMoves = orderMoves(chess.moves({ verbose: true }))
  if (legalMoves.length === 0) return null

  if (difficulty === 'EASY') {
    // 55% acak murni, 45% ambil salah satu langkah cukup aman
    if (Math.random() < 0.55 || legalMoves.length === 1) {
      return legalMoves[Math.floor(Math.random() * legalMoves.length)] ?? legalMoves[0]
    }
  }

  const maximizingWhite = chess.turn() === 'w'
  const pieceCount = chess
    .board()
    .flat()
    .filter(Boolean).length

  let depth = 2
  if (difficulty === 'EASY') depth = 1
  else if (difficulty === 'MEDIUM') depth = 2
  else if (difficulty === 'HARD') depth = 3
  else if (difficulty === 'EXPERT') depth = pieceCount <= 12 ? 4 : 3

  const scored: { move: Move; value: number }[] = []

  for (const move of legalMoves) {
    chess.move(move)
    const val = minimax(chess, depth - 1, -Infinity, Infinity, !maximizingWhite)
    chess.undo()
    scored.push({ move, value: val })
  }

  scored.sort((a, b) => (maximizingWhite ? b.value - a.value : a.value - b.value))

  if (difficulty === 'EASY') {
    const pool = scored.slice(0, Math.min(4, scored.length))
    return pool[Math.floor(Math.random() * pool.length)]?.move ?? scored[0].move
  }

  if (difficulty === 'MEDIUM') {
    const topVal = scored[0].value
    const nearBest = scored.filter(s => Math.abs(s.value - topVal) <= 35)
    return nearBest[Math.floor(Math.random() * nearBest.length)]?.move ?? scored[0].move
  }

  const topVal = scored[0].value
  const ties = scored.filter(s => s.value === topVal)
  return ties[Math.floor(Math.random() * ties.length)]?.move ?? scored[0].move
}

export function suggestBestMove(fen: string): Move | null {
  return pickBotMove(fen, 'HARD')
}
