import crypto from 'node:crypto'

import { Chess } from 'chess.js'
import { AccessToken } from 'livekit-server-sdk'

import { PublicChessRoomStatus, type Prisma } from '@/generated/prisma/client'
import { prisma } from '@/libs/prisma'

export class PublicChessError extends Error {
  statusCode: number
  constructor(message: string, statusCode = 400) {
    super(message)
    this.statusCode = statusCode
  }
}

export type ChessChatMessageDTO = {
  id: string
  senderName: string
  senderSide: 'w' | 'b' | 'spectator' | 'system'
  isGuest: boolean
  text: string
  createdAt: string
}

export type PublicChessRoomSummaryDTO = {
  id: string
  roomCode: string
  title: string
  status: PublicChessRoomStatus
  moveCount: number
  whiteName: string | null
  whiteIsGuest: boolean
  blackName: string | null
  blackIsGuest: boolean
  updatedAt: string
}

export type PublicChessRoomStateDTO = {
  room: {
    id: string
    roomCode: string
    title: string
    status: PublicChessRoomStatus
    fen: string
    pgn: string
    turn: 'w' | 'b'
    moveCount: number
    lastMoveSan: string | null
    lastMoveFrom: string | null
    lastMoveTo: string | null
    inCheck: boolean
    whiteName: string | null
    whiteIsGuest: boolean
    blackName: string | null
    blackIsGuest: boolean
    drawOfferedBy: 'w' | 'b' | null
    winnerSide: 'w' | 'b' | 'draw' | null
    resultReason: string | null
  }
  viewer: {
    side: 'w' | 'b' | 'spectator'
    isHost: boolean
    canMove: boolean
  }
  messages: ChessChatMessageDTO[]
}

function generateRoomCode(): string {
  const num = crypto.randomInt(1000, 9999)
  return `CATUR-${num}`
}

function parseChatMessages(raw: unknown): ChessChatMessageDTO[] {
  if (!Array.isArray(raw)) return []
  return raw
    .filter((item): item is ChessChatMessageDTO => Boolean(item && typeof item === 'object'))
    .slice(-60)
}

function createSystemMessage(text: string): ChessChatMessageDTO {
  return {
    id: crypto.randomUUID(),
    senderName: 'Sistem',
    senderSide: 'system',
    isGuest: false,
    text,
    createdAt: new Date().toISOString()
  }
}

function sanitizePlayerName(name: string): string {
  const clean = name.trim().replace(/\s+/g, ' ').slice(0, 48)
  return clean || 'Pemain Tamu'
}

function sanitizeToken(token: string): string {
  const clean = token.trim().slice(0, 72)
  if (clean.length < 6) {
    throw new PublicChessError('Identitas sesi pemain tidak valid.', 400)
  }
  return clean
}

function mapRoomToStateDTO(
  row: {
    id: string
    roomCode: string
    title: string
    status: PublicChessRoomStatus
    fen: string
    pgn: string | null
    moveCount: number
    lastMoveSan: string | null
    lastMoveFrom: string | null
    lastMoveTo: string | null
    whiteToken: string | null
    whiteName: string | null
    whiteIsGuest: boolean
    blackToken: string | null
    blackName: string | null
    blackIsGuest: boolean
    hostToken: string
    drawOfferedBy: string | null
    winnerSide: string | null
    resultReason: string | null
    chatJson: unknown
  },
  playerToken: string
): PublicChessRoomStateDTO {
  let turn: 'w' | 'b' = 'w'
  let inCheck = false

  try {
    const chess = new Chess(row.fen)
    turn = chess.turn()
    inCheck = chess.inCheck()
  } catch {
    turn = 'w'
  }

  let side: 'w' | 'b' | 'spectator' = 'spectator'
  if (row.whiteToken && row.whiteToken === playerToken) side = 'w'
  else if (row.blackToken && row.blackToken === playerToken) side = 'b'

  return {
    room: {
      id: row.id,
      roomCode: row.roomCode,
      title: row.title,
      status: row.status,
      fen: row.fen,
      pgn: row.pgn || '',
      turn,
      moveCount: row.moveCount,
      lastMoveSan: row.lastMoveSan,
      lastMoveFrom: row.lastMoveFrom,
      lastMoveTo: row.lastMoveTo,
      inCheck,
      whiteName: row.whiteName,
      whiteIsGuest: row.whiteIsGuest,
      blackName: row.blackName,
      blackIsGuest: row.blackIsGuest,
      drawOfferedBy: row.drawOfferedBy === 'w' || row.drawOfferedBy === 'b' ? row.drawOfferedBy : null,
      winnerSide:
        row.winnerSide === 'w' || row.winnerSide === 'b' || row.winnerSide === 'draw'
          ? row.winnerSide
          : null,
      resultReason: row.resultReason
    },
    viewer: {
      side,
      isHost: row.hostToken === playerToken,
      canMove: row.status === PublicChessRoomStatus.PLAYING && side !== 'spectator' && side === turn
    },
    messages: parseChatMessages(row.chatJson)
  }
}

export const PublicChessService = {
  async listRooms(): Promise<PublicChessRoomSummaryDTO[]> {
    const cutoff = new Date(Date.now() - 1000 * 60 * 60 * 12)
    const rows = await prisma.publicChessRoom.findMany({
      where: {
        updatedAt: { gte: cutoff },
        OR: [
          { status: PublicChessRoomStatus.WAITING },
          { status: PublicChessRoomStatus.PLAYING }
        ]
      },
      orderBy: [{ status: 'asc' }, { updatedAt: 'desc' }],
      take: 25
    })

    return rows.map(r => ({
      id: r.id,
      roomCode: r.roomCode,
      title: r.title,
      status: r.status,
      moveCount: r.moveCount,
      whiteName: r.whiteName,
      whiteIsGuest: r.whiteIsGuest,
      blackName: r.blackName,
      blackIsGuest: r.blackIsGuest,
      updatedAt: r.updatedAt.toISOString()
    }))
  },

  async createRoom(input: {
    playerToken: string
    playerName: string
    isGuest: boolean
    title?: string
    preferredColor: 'w' | 'b' | 'random'
  }): Promise<PublicChessRoomStateDTO> {
    const token = sanitizeToken(input.playerToken)
    const name = sanitizePlayerName(input.playerName)
    const title = (input.title?.trim() || `Meja Catur ${name}`).slice(0, 100)

    const side: 'w' | 'b' =
      input.preferredColor === 'random'
        ? crypto.randomInt(0, 2) === 0
          ? 'w'
          : 'b'
        : input.preferredColor

    const chess = new Chess()
    let roomCode = generateRoomCode()
    for (let i = 0; i < 4; i++) {
      const exists = await prisma.publicChessRoom.findUnique({ where: { roomCode }, select: { id: true } })
      if (!exists) break
      roomCode = generateRoomCode()
    }

    const messages: ChessChatMessageDTO[] = [
      createSystemMessage(
        `${name} membuat meja catur (${roomCode}). Menunggu lawan bergabung untuk memulai!`
      )
    ]

    const room = await prisma.publicChessRoom.create({
      data: {
        roomCode,
        title,
        status: PublicChessRoomStatus.WAITING,
        fen: chess.fen(),
        pgn: '',
        hostToken: token,
        whiteToken: side === 'w' ? token : null,
        whiteName: side === 'w' ? name : null,
        whiteIsGuest: side === 'w' ? input.isGuest : true,
        blackToken: side === 'b' ? token : null,
        blackName: side === 'b' ? name : null,
        blackIsGuest: side === 'b' ? input.isGuest : true,
        chatJson: messages as unknown as Prisma.InputJsonValue
      }
    })

    return mapRoomToStateDTO(room, token)
  },

  async joinRoom(input: {
    roomIdOrCode: string
    playerToken: string
    playerName: string
    isGuest: boolean
  }): Promise<PublicChessRoomStateDTO> {
    const token = sanitizeToken(input.playerToken)
    const name = sanitizePlayerName(input.playerName)
    const clean = input.roomIdOrCode.trim()

    const room = await prisma.publicChessRoom.findFirst({
      where: {
        OR: [{ id: clean }, { roomCode: clean.toUpperCase() }]
      }
    })

    if (!room) {
      throw new PublicChessError('Meja catur tidak ditemukan atau kode salah.', 404)
    }

    // Jika pemain sudah tergabung di kursi putih atau hitam, langsung kembalikan state
    if (room.whiteToken === token || room.blackToken === token) {
      return mapRoomToStateDTO(room, token)
    }

    const messages = parseChatMessages(room.chatJson)

    // Assign ke kursi yang masih kosong
    if (!room.whiteToken || !room.blackToken) {
      const assignWhite = !room.whiteToken
      const nextMessages = [
        ...messages,
        createSystemMessage(
          `${name} bergabung sebagai ${assignWhite ? 'Putih ♔' : 'Hitam ♚'}. Pertandingan dimulai!`
        )
      ].slice(-60)

      const updated = await prisma.publicChessRoom.update({
        where: { id: room.id },
        data: {
          whiteToken: assignWhite ? token : room.whiteToken,
          whiteName: assignWhite ? name : room.whiteName,
          whiteIsGuest: assignWhite ? input.isGuest : room.whiteIsGuest,
          blackToken: !assignWhite ? token : room.blackToken,
          blackName: !assignWhite ? name : room.blackName,
          blackIsGuest: !assignWhite ? input.isGuest : room.blackIsGuest,
          status:
            room.status === PublicChessRoomStatus.WAITING
              ? PublicChessRoomStatus.PLAYING
              : room.status,
          chatJson: nextMessages as unknown as Prisma.InputJsonValue
        }
      })

      return mapRoomToStateDTO(updated, token)
    }

    // Jika kedua kursi sudah penuh, boleh masuk sebagai penonton
    return mapRoomToStateDTO(room, token)
  },

  async getRoomState(roomId: string, playerToken: string): Promise<PublicChessRoomStateDTO> {
    const room = await prisma.publicChessRoom.findUnique({ where: { id: roomId } })
    if (!room) throw new PublicChessError('Meja catur tidak ditemukan.', 404)
    return mapRoomToStateDTO(room, playerToken || 'spectator')
  },

  async makeMove(input: {
    roomId: string
    playerToken: string
    from: string
    to: string
    promotion?: string
  }): Promise<PublicChessRoomStateDTO> {
    const token = sanitizeToken(input.playerToken)
    const room = await prisma.publicChessRoom.findUnique({ where: { id: input.roomId } })
    if (!room) throw new PublicChessError('Meja catur tidak ditemukan.', 404)
    if (room.status !== PublicChessRoomStatus.PLAYING) {
      throw new PublicChessError('Pertandingan belum dimulai atau sudah berakhir.', 400)
    }

    const playerSide: 'w' | 'b' | null =
      room.whiteToken === token ? 'w' : room.blackToken === token ? 'b' : null
    if (!playerSide) {
      throw new PublicChessError('Anda hanya menonton di meja ini.', 403)
    }

    const chess = new Chess(room.fen)
    if (chess.turn() !== playerSide) {
      throw new PublicChessError('Belum giliran Anda melangkah.', 400)
    }

    const move = chess.move({
      from: input.from,
      to: input.to,
      promotion: input.promotion || 'q'
    })

    if (!move) {
      throw new PublicChessError('Langkah catur tidak sah.', 400)
    }

    let nextStatus: PublicChessRoomStatus = PublicChessRoomStatus.PLAYING
    let winnerSide: string | null = null
    let resultReason: string | null = null
    const messages = parseChatMessages(room.chatJson)

    if (chess.isCheckmate()) {
      nextStatus = PublicChessRoomStatus.FINISHED
      winnerSide = playerSide
      resultReason = `Skakmat oleh ${playerSide === 'w' ? room.whiteName || 'Putih' : room.blackName || 'Hitam'}`
      messages.push(createSystemMessage(`🏆 ${resultReason}!`))
    } else if (chess.isStalemate()) {
      nextStatus = PublicChessRoomStatus.FINISHED
      winnerSide = 'draw'
      resultReason = 'Seri (Stalemate / Pat)'
      messages.push(createSystemMessage(`🤝 ${resultReason}`))
    } else if (chess.isThreefoldRepetition()) {
      nextStatus = PublicChessRoomStatus.FINISHED
      winnerSide = 'draw'
      resultReason = 'Seri (Pengulangan Posisi 3x)'
      messages.push(createSystemMessage(`🤝 ${resultReason}`))
    } else if (chess.isInsufficientMaterial()) {
      nextStatus = PublicChessRoomStatus.FINISHED
      winnerSide = 'draw'
      resultReason = 'Seri (Material Tidak Cukup untuk Skakmat)'
      messages.push(createSystemMessage(`🤝 ${resultReason}`))
    } else if (chess.isDraw()) {
      nextStatus = PublicChessRoomStatus.FINISHED
      winnerSide = 'draw'
      resultReason = 'Pertandingan Berakhir Seri'
      messages.push(createSystemMessage(`🤝 ${resultReason}`))
    }

    const updated = await prisma.publicChessRoom.update({
      where: { id: room.id },
      data: {
        fen: chess.fen(),
        pgn: chess.pgn() || room.pgn || '',
        moveCount: room.moveCount + 1,
        lastMoveSan: move.san,
        lastMoveFrom: move.from,
        lastMoveTo: move.to,
        drawOfferedBy: null,
        status: nextStatus,
        winnerSide,
        resultReason,
        chatJson: messages.slice(-60) as unknown as Prisma.InputJsonValue
      }
    })

    return mapRoomToStateDTO(updated, token)
  },

  async performAction(input: {
    roomId: string
    playerToken: string
    playerName: string
    isGuest: boolean
    action: 'resign' | 'offer_draw' | 'accept_draw' | 'rematch' | 'chat'
    message?: string
  }): Promise<PublicChessRoomStateDTO> {
    const token = sanitizeToken(input.playerToken)
    const name = sanitizePlayerName(input.playerName)
    const room = await prisma.publicChessRoom.findUnique({ where: { id: input.roomId } })
    if (!room) throw new PublicChessError('Meja catur tidak ditemukan.', 404)

    const side: 'w' | 'b' | 'spectator' =
      room.whiteToken === token ? 'w' : room.blackToken === token ? 'b' : 'spectator'

    const messages = parseChatMessages(room.chatJson)

    if (input.action === 'chat') {
      const text = (input.message || '').trim().slice(0, 260)
      if (!text) throw new PublicChessError('Pesan tidak boleh kosong.', 400)
      messages.push({
        id: crypto.randomUUID(),
        senderName: name,
        senderSide: side,
        isGuest: input.isGuest,
        text,
        createdAt: new Date().toISOString()
      })
      const updated = await prisma.publicChessRoom.update({
        where: { id: room.id },
        data: { chatJson: messages.slice(-60) as unknown as Prisma.InputJsonValue }
      })
      return mapRoomToStateDTO(updated, token)
    }

    if (side === 'spectator') {
      throw new PublicChessError('Hanya pemain aktif yang dapat melakukan aksi ini.', 403)
    }

    if (input.action === 'resign' && room.status === PublicChessRoomStatus.PLAYING) {
      const winnerSide = side === 'w' ? 'b' : 'w'
      const reason = `${side === 'w' ? room.whiteName || 'Putih' : room.blackName || 'Hitam'} menyerah`
      messages.push(createSystemMessage(`🏳️ ${reason}.`))
      const updated = await prisma.publicChessRoom.update({
        where: { id: room.id },
        data: {
          status: PublicChessRoomStatus.FINISHED,
          winnerSide,
          resultReason: reason,
          drawOfferedBy: null,
          chatJson: messages.slice(-60) as unknown as Prisma.InputJsonValue
        }
      })
      return mapRoomToStateDTO(updated, token)
    }

    if (input.action === 'offer_draw' && room.status === PublicChessRoomStatus.PLAYING) {
      messages.push(
        createSystemMessage(`🤝 ${name} menawarkan hasil seri (Remis).`)
      )
      const updated = await prisma.publicChessRoom.update({
        where: { id: room.id },
        data: {
          drawOfferedBy: side,
          chatJson: messages.slice(-60) as unknown as Prisma.InputJsonValue
        }
      })
      return mapRoomToStateDTO(updated, token)
    }

    if (
      input.action === 'accept_draw' &&
      room.status === PublicChessRoomStatus.PLAYING &&
      room.drawOfferedBy &&
      room.drawOfferedBy !== side
    ) {
      const reason = 'Kesepakatan Seri (Remis)'
      messages.push(createSystemMessage(`🤝 ${reason} disetujui kedua pemain.`))
      const updated = await prisma.publicChessRoom.update({
        where: { id: room.id },
        data: {
          status: PublicChessRoomStatus.FINISHED,
          winnerSide: 'draw',
          resultReason: reason,
          drawOfferedBy: null,
          chatJson: messages.slice(-60) as unknown as Prisma.InputJsonValue
        }
      })
      return mapRoomToStateDTO(updated, token)
    }

    if (input.action === 'rematch' && room.status === PublicChessRoomStatus.FINISHED) {
      const chess = new Chess()
      messages.push(createSystemMessage(`🔄 ${name} memulai ulang permainan (Tukar warna)!`))
      const updated = await prisma.publicChessRoom.update({
        where: { id: room.id },
        data: {
          status:
            room.whiteToken && room.blackToken
              ? PublicChessRoomStatus.PLAYING
              : PublicChessRoomStatus.WAITING,
          fen: chess.fen(),
          pgn: '',
          moveCount: 0,
          lastMoveSan: null,
          lastMoveFrom: null,
          lastMoveTo: null,
          drawOfferedBy: null,
          winnerSide: null,
          resultReason: null,
          whiteToken: room.blackToken,
          whiteName: room.blackName,
          whiteIsGuest: room.blackIsGuest,
          blackToken: room.whiteToken,
          blackName: room.whiteName,
          blackIsGuest: room.whiteIsGuest,
          chatJson: messages.slice(-60) as unknown as Prisma.InputJsonValue
        }
      })
      return mapRoomToStateDTO(updated, token)
    }

    return mapRoomToStateDTO(room, token)
  },

  async issueLivekitToken(input: {
    roomName: string
    playerToken: string
    playerName: string
  }) {
    const wsUrl = (process.env.LIVEKIT_URL || '').trim()
    const apiKey = (process.env.LIVEKIT_API_KEY || '').trim()
    const apiSecret = (process.env.LIVEKIT_API_SECRET || '').trim()

    if (!wsUrl || !apiKey || !apiSecret) {
      throw new PublicChessError('Konfigurasi LiveKit belum tersedia.', 503)
    }

    const identity = sanitizeToken(input.playerToken)
    const name = sanitizePlayerName(input.playerName)

    const tokenBuilder = new AccessToken(apiKey, apiSecret, {
      identity,
      name,
      ttl: '4h'
    })

    tokenBuilder.addGrant({
      roomJoin: true,
      room: input.roomName,
      canPublish: false,
      canSubscribe: true,
      canPublishData: true,
      canPublishSources: []
    })

    const token = await tokenBuilder.toJwt()

    return {
      token,
      serverUrl: wsUrl,
      roomName: input.roomName,
      identity
    }
  }
}
