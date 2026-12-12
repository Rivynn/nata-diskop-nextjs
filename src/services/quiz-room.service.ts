import { AccessToken } from 'livekit-server-sdk'

import {
  ParticipantAttendanceStatus,
  QuizArenaStatus,
  QuizQuestionType,
  QuizRoomMessageKind,
  QuizRoomStatus,
  RegistrationStatus,
  type Prisma
} from '@/generated/prisma/client'
import { prisma } from '@/libs/prisma'
import {
  QuizArenaServiceError,
  type GarticConceptPayload
} from '@/services/quiz-arena.service'

export type SketchRoomSummaryDTO = {
  id: string
  quizArenaId: string
  roomCode: string
  name: string
  status: QuizRoomStatus
  isSoloDemo: boolean
  hostUserId: string
  hostName: string
  playerCount: number
  maxPlayers: number
  currentRound: number
  totalRounds: number
  drawDurationSec: number
  createdAt: string
}

export type SketchRoomPlayerDTO = {
  id: string
  userId: string
  fullName: string
  avatarUrl: string | null
  score: number
  xpEarned: number
  streak: number
  maxStreak: number
  guessedCurrentRound: boolean
  isHost: boolean
  isDrawer: boolean
}

export type SketchRoomMessageDTO = {
  id: string
  kind: QuizRoomMessageKind
  content: string
  roundNo: number
  createdAt: string
  user: {
    id: string
    fullName: string
    avatarUrl: string | null
  } | null
}

export type SketchRoomPromptMeta = {
  templateId: string
  language: 'ID' | 'EN'
  targetWord: string
  acceptedVariants: string[]
  categoryHint: string | null
  prompt: string
}

export type SketchRoomStateDTO = {
  room: {
    id: string
    quizArenaId: string
    arenaTitle: string
    roomCode: string
    name: string
    status: QuizRoomStatus
    isSoloDemo: boolean
    hostUserId: string
    maxPlayers: number
    totalRounds: number
    currentRound: number
    drawDurationSec: number
    currentDrawerUserId: string | null
    currentDrawerName: string | null
    canvasDataUrl: string | null
    canvasUpdatedAt: string | null
    roundEndsAt: string | null
    secondsLeft: number
  }
  viewer: {
    userId: string
    isHost: boolean
    isDrawer: boolean
    canDraw: boolean
    canGuess: boolean
    hasJoined: boolean
    hasGuessedCurrentRound: boolean
  }
  currentTurn: {
    language: 'ID' | 'EN'
    categoryHint: string | null
    prompt: string | null
    letterHint: string
    secretWord: string | null
  } | null
  players: SketchRoomPlayerDTO[]
  messages: SketchRoomMessageDTO[]
}

function normalizeMatch(raw: string): string {
  return raw
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[.,!?;:"'()[\]{}]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function buildLowercaseLetterHint(word: string): string {
  return word
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .map(part =>
      part
        .split('')
        .map((ch, idx) => (idx === 0 ? ch : '_'))
        .join(' ')
    )
    .join('   ')
}

function levenshteinDistance(a: string, b: string): number {
  const m = a.length
  const n = b.length
  if (m === 0) return n
  if (n === 0) return m

  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0))
  for (let i = 0; i <= m; i++) dp[i][0] = i
  for (let j = 0; j <= n; j++) dp[0][j] = j

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost)
    }
  }

  return dp[m][n]
}

function generateRoomCode(): string {
  const num = Math.floor(1000 + Math.random() * 9000)
  return `SKT-${num}`
}

async function resolveRoomTrainingAccess(userId: string, trainingKey: string, arenaId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId, deletedAt: null },
    select: {
      id: true,
      fullName: true,
      isPrimaryAdmin: true,
      roles: {
        where: { role: { isActive: true } },
        select: { role: { select: { name: true } } }
      }
    }
  })

  if (!user) throw new QuizArenaServiceError('Sesi pengguna tidak valid.', 401)

  const roleNames = new Set(user.roles.map(r => r.role.name.trim().toUpperCase()))
  const canManage =
    Boolean(user.isPrimaryAdmin) ||
    roleNames.has('ADMIN') ||
    roleNames.has('SUPER_ADMIN') ||
    roleNames.has('SUPERADMIN') ||
    roleNames.has('STAFF') ||
    roleNames.has('PEGAWAI') ||
    roleNames.has('EMPLOYEE')
  const isTrainer =
    roleNames.has('TRAINER') || roleNames.has('PELATIH') || roleNames.has('INSTRUCTOR')

  const training = await prisma.training.findFirst({
    where: {
      deletedAt: null,
      OR: [{ id: trainingKey }, { slug: trainingKey }, { code: trainingKey }]
    },
    select: {
      id: true,
      instructors: { select: { trainerProfile: { select: { userId: true } } } }
    }
  })

  if (!training) throw new QuizArenaServiceError('Pelatihan tidak ditemukan.', 404)

  const isAssignedTrainer =
    isTrainer && training.instructors.some(i => i.trainerProfile.userId === userId)

  if (!canManage && !isAssignedTrainer) {
    const [participant, registration] = await Promise.all([
      prisma.trainingParticipant.findUnique({
        where: { trainingId_userId: { trainingId: training.id, userId } },
        select: { id: true, attendanceStatus: true }
      }),
      prisma.trainingRegistration.findUnique({
        where: { trainingId_userId: { trainingId: training.id, userId } },
        select: { registrationStatus: true }
      })
    ])

    const blocked =
      !participant ||
      participant.attendanceStatus === ParticipantAttendanceStatus.CANCELLED ||
      registration?.registrationStatus === RegistrationStatus.REJECTED ||
      registration?.registrationStatus === RegistrationStatus.CANCELLED

    if (blocked) {
      throw new QuizArenaServiceError('Kamu tidak terdaftar pada pelatihan ini.', 403)
    }
  }

  const arena = await prisma.quizArena.findFirst({
    where: { id: arenaId, trainingId: training.id, deletedAt: null },
    select: { id: true, title: true, status: true, trainingId: true, language: true }
  })

  if (!arena) throw new QuizArenaServiceError('Arena tidak ditemukan.', 404)

  return { user, canManage, training, arena }
}

async function buildPromptPoolForArena(arenaId: string, trainingId: string): Promise<SketchRoomPromptMeta[]> {
  const arenaItems = await prisma.quizItem.findMany({
    where: {
      quizArenaId: arenaId,
      questionTemplate: { type: QuizQuestionType.GARTIC_CONCEPT, deletedAt: null }
    },
    orderBy: { orderIndex: 'asc' },
    include: { questionTemplate: true }
  })

  const extraPool =
    arenaItems.length >= 6
      ? []
      : await prisma.quizQuestionTemplate.findMany({
          where: {
            deletedAt: null,
            type: QuizQuestionType.GARTIC_CONCEPT,
            OR: [{ trainingId }, { scope: 'GLOBAL' }]
          },
          take: 24
        })

  const seenIds = new Set<string>()
  const pool: SketchRoomPromptMeta[] = []

  for (const item of arenaItems) {
    const t = item.questionTemplate
    if (seenIds.has(t.id)) continue
    seenIds.add(t.id)
    const gc = (t.optionsJson as GarticConceptPayload | null) ?? { targetWord: '' }
    if (!gc.targetWord?.trim()) continue
    pool.push({
      templateId: t.id,
      language: t.language,
      targetWord: gc.targetWord.trim(),
      acceptedVariants: Array.isArray(gc.acceptedVariants) ? gc.acceptedVariants : [],
      categoryHint: gc.categoryHint ?? null,
      prompt: t.prompt
    })
  }

  for (const t of extraPool) {
    if (seenIds.has(t.id)) continue
    seenIds.add(t.id)
    const gc = (t.optionsJson as GarticConceptPayload | null) ?? { targetWord: '' }
    if (!gc.targetWord?.trim()) continue
    pool.push({
      templateId: t.id,
      language: t.language,
      targetWord: gc.targetWord.trim(),
      acceptedVariants: Array.isArray(gc.acceptedVariants) ? gc.acceptedVariants : [],
      categoryHint: gc.categoryHint ?? null,
      prompt: t.prompt
    })
  }

  // Fallback minimal jika bank benar-benar kosong
  if (pool.length === 0) {
    pool.push({
      templateId: 'fallback-1',
      language: 'ID',
      targetWord: 'koperasi digital',
      acceptedVariants: ['koperasi', 'digitalisasi koperasi'],
      categoryHint: 'UMKM & Koperasi',
      prompt: 'Gambar konsep koperasi berbasis aplikasi digital!'
    })
  }

  // Acak urutan soal agar tiap room segar
  return [...pool].sort(() => Math.random() - 0.5)
}

async function advanceRoomRoundIfNeeded(roomId: string) {
  const room = await prisma.quizArenaRoom.findUnique({
    where: { id: roomId },
    include: {
      players: {
        orderBy: { joinedAt: 'asc' },
        include: { user: { select: { id: true, fullName: true } } }
      }
    }
  })

  if (!room || room.status !== QuizRoomStatus.PLAYING) return

  const queue = Array.isArray(room.promptQueueJson)
    ? (room.promptQueueJson as SketchRoomPromptMeta[])
    : []
  const currentMeta = queue[Math.max(0, room.currentRound - 1)] ?? null

  const now = Date.now()
  const timerExpired = room.roundEndsAt ? now >= room.roundEndsAt.getTime() : false
  const nonDrawers = room.players.filter(p => p.userId !== room.currentDrawerUserId)
  const allGuessersSolved =
    nonDrawers.length > 0 && nonDrawers.every(p => p.guessedRound === room.currentRound)
  const soloSolved =
    room.isSoloDemo &&
    room.players.length === 1 &&
    room.players[0]?.guessedRound === room.currentRound

  if (!timerExpired && !allGuessersSolved && !soloSolved) return

  const revealText = currentMeta
    ? `⏰ Ronde ${room.currentRound} berakhir! Istilah konsepnya adalah: "${currentMeta.targetWord.toLowerCase()}".`
    : `⏰ Ronde ${room.currentRound} selesai.`

  await prisma.quizArenaRoomMessage.create({
    data: {
      roomId: room.id,
      userId: null,
      kind: QuizRoomMessageKind.SYSTEM,
      content: revealText,
      roundNo: room.currentRound
    }
  })

  if (room.currentRound >= room.totalRounds) {
    await prisma.quizArenaRoom.update({
      where: { id: room.id },
      data: {
        status: QuizRoomStatus.FINISHED,
        roundEndsAt: null,
        currentDrawerUserId: null
      }
    })

    await prisma.quizArenaRoomMessage.create({
      data: {
        roomId: room.id,
        userId: null,
        kind: QuizRoomMessageKind.SYSTEM,
        content: '🏆 Permainan selesai! Lihat Podium Akhir & perolehan XP di papan peringkat.',
        roundNo: room.currentRound
      }
    })
    return
  }

  const nextRound = room.currentRound + 1
  const nextDrawer =
    room.players.length > 0
      ? room.players[(nextRound - 1) % room.players.length]
      : null
  const nextMeta = queue[(nextRound - 1) % Math.max(1, queue.length)] ?? null
  const nextEndsAt = new Date(Date.now() + room.drawDurationSec * 1000)

  await prisma.quizArenaRoom.update({
    where: { id: room.id },
    data: {
      currentRound: nextRound,
      currentDrawerUserId: nextDrawer?.userId ?? room.hostUserId,
      currentPromptItemId: nextMeta?.templateId ?? null,
      canvasDataUrl: null,
      canvasUpdatedAt: new Date(),
      roundEndsAt: nextEndsAt
    }
  })

  await prisma.quizArenaRoomMessage.create({
    data: {
      roomId: room.id,
      userId: null,
      kind: QuizRoomMessageKind.SYSTEM,
      content: `🎨 Ronde ${nextRound}/${room.totalRounds} dimulai! Giliran ${nextDrawer?.user.fullName ?? 'Pemain'} menggambar.`,
      roundNo: nextRound
    }
  })
}

async function mapRoomToStateDTO(
  roomId: string,
  viewerUserId: string,
  arenaTitle: string
): Promise<SketchRoomStateDTO> {
  const room = await prisma.quizArenaRoom.findUnique({
    where: { id: roomId },
    include: {
      currentDrawerUser: { select: { id: true, fullName: true } },
      players: {
        orderBy: [{ score: 'desc' }, { joinedAt: 'asc' }],
        include: {
          user: {
            select: {
              id: true,
              fullName: true,
              profile: { select: { avatarUrl: true } }
            }
          }
        }
      },
      messages: {
        orderBy: { createdAt: 'asc' },
        take: 100,
        include: {
          user: {
            select: {
              id: true,
              fullName: true,
              profile: { select: { avatarUrl: true } }
            }
          }
        }
      }
    }
  })

  if (!room) throw new QuizArenaServiceError('Room tidak ditemukan.', 404)

  const queue = Array.isArray(room.promptQueueJson)
    ? (room.promptQueueJson as SketchRoomPromptMeta[])
    : []
  const currentMeta =
    room.status === QuizRoomStatus.PLAYING && room.currentRound > 0
      ? (queue[(room.currentRound - 1) % Math.max(1, queue.length)] ?? null)
      : null

  const viewerPlayer = room.players.find(p => p.userId === viewerUserId) ?? null
  const isHost = room.hostUserId === viewerUserId
  const isDrawer =
    room.status === QuizRoomStatus.PLAYING && room.currentDrawerUserId === viewerUserId
  const canDraw = isDrawer
  const hasGuessed = Boolean(
    viewerPlayer && room.currentRound > 0 && viewerPlayer.guessedRound === room.currentRound
  )
  const canGuess =
    room.status === QuizRoomStatus.PLAYING &&
    Boolean(viewerPlayer) &&
    !hasGuessed &&
    (!isDrawer || room.isSoloDemo)

  const secondsLeft =
    room.status === QuizRoomStatus.PLAYING && room.roundEndsAt
      ? Math.max(0, Math.ceil((room.roundEndsAt.getTime() - Date.now()) / 1000))
      : 0

  return {
    room: {
      id: room.id,
      quizArenaId: room.quizArenaId,
      arenaTitle,
      roomCode: room.roomCode,
      name: room.name,
      status: room.status,
      isSoloDemo: room.isSoloDemo,
      hostUserId: room.hostUserId,
      maxPlayers: room.maxPlayers,
      totalRounds: room.totalRounds,
      currentRound: room.currentRound,
      drawDurationSec: room.drawDurationSec,
      currentDrawerUserId: room.currentDrawerUserId,
      currentDrawerName: room.currentDrawerUser?.fullName ?? null,
      canvasDataUrl: room.canvasDataUrl,
      canvasUpdatedAt: room.canvasUpdatedAt ? room.canvasUpdatedAt.toISOString() : null,
      roundEndsAt: room.roundEndsAt ? room.roundEndsAt.toISOString() : null,
      secondsLeft
    },
    viewer: {
      userId: viewerUserId,
      isHost,
      isDrawer,
      canDraw,
      canGuess,
      hasJoined: Boolean(viewerPlayer),
      hasGuessedCurrentRound: hasGuessed
    },
    currentTurn: currentMeta
      ? {
          language: currentMeta.language,
          categoryHint: currentMeta.categoryHint,
          prompt: isDrawer || room.isSoloDemo ? currentMeta.prompt : null,
          letterHint: buildLowercaseLetterHint(currentMeta.targetWord),
          secretWord: isDrawer || hasGuessed ? currentMeta.targetWord.toLowerCase() : null
        }
      : null,
    players: room.players.map(p => ({
      id: p.id,
      userId: p.userId,
      fullName: p.user.fullName,
      avatarUrl: p.user.profile?.avatarUrl ?? null,
      score: p.score,
      xpEarned: p.xpEarned,
      streak: p.streak,
      maxStreak: p.maxStreak,
      guessedCurrentRound: room.currentRound > 0 && p.guessedRound === room.currentRound,
      isHost: p.userId === room.hostUserId,
      isDrawer: room.status === QuizRoomStatus.PLAYING && p.userId === room.currentDrawerUserId
    })),
    messages: room.messages.map(m => ({
      id: m.id,
      kind: m.kind,
      content: m.content,
      roundNo: m.roundNo,
      createdAt: m.createdAt.toISOString(),
      user: m.user
        ? {
            id: m.user.id,
            fullName: m.user.fullName,
            avatarUrl: m.user.profile?.avatarUrl ?? null
          }
        : null
    }))
  }
}

export const QuizRoomService = {
  async listRooms(
    userId: string,
    trainingId: string,
    arenaId: string
  ): Promise<SketchRoomSummaryDTO[]> {
    const { arena } = await resolveRoomTrainingAccess(userId, trainingId, arenaId)

    const rooms = await prisma.quizArenaRoom.findMany({
      where: { quizArenaId: arena.id },
      orderBy: [{ status: 'asc' }, { updatedAt: 'desc' }],
      take: 25,
      include: {
        hostUser: { select: { fullName: true } },
        _count: { select: { players: true } }
      }
    })

    return rooms.map(r => ({
      id: r.id,
      quizArenaId: r.quizArenaId,
      roomCode: r.roomCode,
      name: r.name,
      status: r.status,
      isSoloDemo: r.isSoloDemo,
      hostUserId: r.hostUserId,
      hostName: r.hostUser.fullName,
      playerCount: r._count.players,
      maxPlayers: r.maxPlayers,
      currentRound: r.currentRound,
      totalRounds: r.totalRounds,
      drawDurationSec: r.drawDurationSec,
      createdAt: r.createdAt.toISOString()
    }))
  },

  async createRoom(
    userId: string,
    trainingId: string,
    arenaId: string,
    input: {
      name: string
      isSoloDemo: boolean
      maxPlayers: number
      totalRounds: number
      drawDurationSec: number
    }
  ): Promise<SketchRoomStateDTO> {
    const { user, canManage, arena } = await resolveRoomTrainingAccess(userId, trainingId, arenaId)

    if (arena.status === QuizArenaStatus.LOCKED && !canManage) {
      throw new QuizArenaServiceError('Arena sedang dikunci oleh Pegawai atau Admin.', 403)
    }

    const promptQueue = await buildPromptPoolForArena(arena.id, arena.trainingId)
    const roomCode = generateRoomCode()

    const room = await prisma.quizArenaRoom.create({
      data: {
        quizArenaId: arena.id,
        roomCode,
        name: input.name.trim(),
        hostUserId: user.id,
        status: QuizRoomStatus.WAITING,
        isSoloDemo: input.isSoloDemo,
        maxPlayers: input.isSoloDemo ? 1 : input.maxPlayers,
        totalRounds: Math.min(input.totalRounds, Math.max(1, promptQueue.length)),
        drawDurationSec: input.drawDurationSec,
        promptQueueJson: promptQueue as unknown as Prisma.InputJsonValue,
        players: {
          create: {
            userId: user.id
          }
        },
        messages: {
          create: {
            userId: null,
            kind: QuizRoomMessageKind.SYSTEM,
            content: input.isSoloDemo
              ? `🎮 Room Mode Demo Sendiri "${input.name.trim()}" siap! Tekan Mulai Permainan kapan saja.`
              : `👋 Room "${input.name.trim()}" (${roomCode}) dibuat oleh ${user.fullName}. Menunggu peserta lain bergabung...`
          }
        }
      }
    })

    return mapRoomToStateDTO(room.id, user.id, arena.title)
  },

  async joinRoom(
    userId: string,
    trainingId: string,
    arenaId: string,
    roomIdOrCode: string
  ): Promise<SketchRoomStateDTO> {
    const { user, arena } = await resolveRoomTrainingAccess(userId, trainingId, arenaId)
    const clean = roomIdOrCode.trim()

    const room = await prisma.quizArenaRoom.findFirst({
      where: {
        quizArenaId: arena.id,
        OR: [{ id: clean }, { roomCode: clean.toUpperCase() }]
      },
      include: {
        players: { select: { userId: true } }
      }
    })

    if (!room) throw new QuizArenaServiceError('Room tidak ditemukan atau kode salah.', 404)

    const alreadyJoined = room.players.some(p => p.userId === user.id)
    if (!alreadyJoined) {
      if (room.players.length >= room.maxPlayers) {
        throw new QuizArenaServiceError('Room sudah penuh.', 400)
      }

      await prisma.quizArenaRoomPlayer.create({
        data: { roomId: room.id, userId: user.id }
      })

      await prisma.quizArenaRoomMessage.create({
        data: {
          roomId: room.id,
          userId: null,
          kind: QuizRoomMessageKind.SYSTEM,
          content: `👋 ${user.fullName} bergabung ke room!`,
          roundNo: room.currentRound
        }
      })
    }

    await advanceRoomRoundIfNeeded(room.id)
    return mapRoomToStateDTO(room.id, user.id, arena.title)
  },

  async startRoom(
    userId: string,
    trainingId: string,
    arenaId: string,
    roomId: string,
    allowSoloOverride?: boolean
  ): Promise<SketchRoomStateDTO> {
    const { canManage, arena } = await resolveRoomTrainingAccess(userId, trainingId, arenaId)

    const room = await prisma.quizArenaRoom.findFirst({
      where: { id: roomId, quizArenaId: arena.id },
      include: {
        players: {
          orderBy: { joinedAt: 'asc' },
          include: { user: { select: { id: true, fullName: true } } }
        }
      }
    })

    if (!room) throw new QuizArenaServiceError('Room tidak ditemukan.', 404)
    if (room.hostUserId !== userId && !canManage) {
      throw new QuizArenaServiceError('Hanya pemilik room yang dapat memulai permainan.', 403)
    }

    const soloEnabled = Boolean(allowSoloOverride) || room.isSoloDemo
    if (!soloEnabled && room.players.length < 2) {
      throw new QuizArenaServiceError(
        'Minimal 2 peserta di dalam room untuk mulai mabar, atau aktifkan Mode Demo Sendiri.',
        400
      )
    }

    const queue = Array.isArray(room.promptQueueJson)
      ? (room.promptQueueJson as SketchRoomPromptMeta[])
      : await buildPromptPoolForArena(arena.id, arena.trainingId)

    const firstDrawer = room.players[0]
    const firstPrompt = queue[0] ?? null
    const roundEndsAt = new Date(Date.now() + room.drawDurationSec * 1000)

    await prisma.quizArenaRoom.update({
      where: { id: room.id },
      data: {
        status: QuizRoomStatus.PLAYING,
        isSoloDemo: soloEnabled,
        currentRound: 1,
        currentDrawerUserId: firstDrawer?.userId ?? userId,
        currentPromptItemId: firstPrompt?.templateId ?? null,
        canvasDataUrl: null,
        canvasUpdatedAt: new Date(),
        roundEndsAt
      }
    })

    await prisma.quizArenaRoomMessage.create({
      data: {
        roomId: room.id,
        userId: null,
        kind: QuizRoomMessageKind.SYSTEM,
        content: `🚀 Permainan dimulai! Ronde 1/${room.totalRounds} — Giliran ${firstDrawer?.user.fullName ?? 'Pemain'} menggambar.`,
        roundNo: 1
      }
    })

    return mapRoomToStateDTO(room.id, userId, arena.title)
  },

  async syncRoomState(
    userId: string,
    trainingId: string,
    arenaId: string,
    roomId: string
  ): Promise<SketchRoomStateDTO> {
    const { arena } = await resolveRoomTrainingAccess(userId, trainingId, arenaId)
    await advanceRoomRoundIfNeeded(roomId)
    return mapRoomToStateDTO(roomId, userId, arena.title)
  },

  async updateRoomCanvas(
    userId: string,
    trainingId: string,
    arenaId: string,
    roomId: string,
    dataUrl: string | null
  ): Promise<SketchRoomStateDTO> {
    const { arena } = await resolveRoomTrainingAccess(userId, trainingId, arenaId)

    const room = await prisma.quizArenaRoom.findFirst({
      where: { id: roomId, quizArenaId: arena.id },
      select: { id: true, status: true, currentDrawerUserId: true }
    })

    if (!room) throw new QuizArenaServiceError('Room tidak ditemukan.', 404)
    if (room.status !== QuizRoomStatus.PLAYING) {
      throw new QuizArenaServiceError('Permainan belum dimulai atau sudah selesai.', 400)
    }
    if (room.currentDrawerUserId !== userId) {
      throw new QuizArenaServiceError(
        'Hanya pemain yang mendapat giliran menggambar yang boleh mencoret kanvas!',
        403
      )
    }

    await prisma.quizArenaRoom.update({
      where: { id: room.id },
      data: {
        canvasDataUrl: dataUrl,
        canvasUpdatedAt: new Date()
      }
    })

    return mapRoomToStateDTO(room.id, userId, arena.title)
  },

  async sendRoomMessage(
    userId: string,
    trainingId: string,
    arenaId: string,
    roomId: string,
    rawContent: string
  ): Promise<SketchRoomStateDTO> {
    const { user, arena } = await resolveRoomTrainingAccess(userId, trainingId, arenaId)
    await advanceRoomRoundIfNeeded(roomId)

    const room = await prisma.quizArenaRoom.findFirst({
      where: { id: roomId, quizArenaId: arena.id },
      include: { players: true }
    })

    if (!room) throw new QuizArenaServiceError('Room tidak ditemukan.', 404)

    const content = rawContent.trim()
    const player = room.players.find(p => p.userId === user.id)
    if (!player) {
      throw new QuizArenaServiceError('Bergabunglah ke room terlebih dahulu untuk mengirim pesan.', 403)
    }

    const queue = Array.isArray(room.promptQueueJson)
      ? (room.promptQueueJson as SketchRoomPromptMeta[])
      : []
    const currentMeta =
      room.status === QuizRoomStatus.PLAYING && room.currentRound > 0
        ? (queue[(room.currentRound - 1) % Math.max(1, queue.length)] ?? null)
        : null

    const canCheckGuess =
      room.status === QuizRoomStatus.PLAYING &&
      Boolean(currentMeta) &&
      player.guessedRound !== room.currentRound &&
      (room.currentDrawerUserId !== user.id || room.isSoloDemo)

    if (canCheckGuess && currentMeta) {
      const normalizedGuess = normalizeMatch(content)
      const candidates = [currentMeta.targetWord, ...currentMeta.acceptedVariants]
        .map(normalizeMatch)
        .filter(Boolean)

      if (candidates.includes(normalizedGuess)) {
        const secsLeft = room.roundEndsAt
          ? Math.max(0, Math.ceil((room.roundEndsAt.getTime() - Date.now()) / 1000))
          : 0
        const speedBonus = Math.round((secsLeft / Math.max(1, room.drawDurationSec)) * 40)
        const nextStreak = player.streak + 1
        const streakBonus = nextStreak >= 2 ? Math.min(40, (nextStreak - 1) * 15) : 0
        const pointsEarned = 100 + speedBonus + streakBonus
        const xpEarned = pointsEarned

        await prisma.quizArenaRoomPlayer.update({
          where: { id: player.id },
          data: {
            score: player.score + pointsEarned,
            xpEarned: player.xpEarned + xpEarned,
            streak: nextStreak,
            maxStreak: Math.max(player.maxStreak, nextStreak),
            guessedRound: room.currentRound
          }
        })

        // Bonus XP untuk penggambar jika orang lain menebak benar
        if (room.currentDrawerUserId && room.currentDrawerUserId !== user.id) {
          await prisma.quizArenaRoomPlayer.updateMany({
            where: { roomId: room.id, userId: room.currentDrawerUserId },
            data: {
              score: { increment: 25 },
              xpEarned: { increment: 25 }
            }
          })
        }

        await prisma.quizArenaRoomMessage.create({
          data: {
            roomId: room.id,
            userId: null,
            kind: QuizRoomMessageKind.CORRECT_GUESS,
            content: `🎉 ${user.fullName} menebak konsep dengan tepat! (+${pointsEarned} pts · Streak 🔥${nextStreak})`,
            roundNo: room.currentRound
          }
        })

        await advanceRoomRoundIfNeeded(room.id)
        return mapRoomToStateDTO(room.id, user.id, arena.title)
      }

      // Cek hampir benar (Levenshtein <= 2 pada kata panjang >= 4)
      const isClose = candidates.some(
        c => c.length >= 4 && levenshteinDistance(normalizedGuess, c) <= 2
      )
      if (isClose) {
        await prisma.quizArenaRoomMessage.create({
          data: {
            roomId: room.id,
            userId: user.id,
            kind: QuizRoomMessageKind.CLOSE_HINT,
            content: `${user.fullName} hampir benar! ("${content}")`,
            roundNo: room.currentRound
          }
        })
        return mapRoomToStateDTO(room.id, user.id, arena.title)
      }
    }

    // Pesan chat ruangan biasa (tidak dibocorkan kata kunci apabila penggambar mengetik kata persis)
    let safeContent = content
    if (currentMeta && room.currentDrawerUserId === user.id && !room.isSoloDemo) {
      const targetNorm = normalizeMatch(currentMeta.targetWord)
      if (targetNorm && normalizeMatch(content).includes(targetNorm)) {
        safeContent = '[Disensor sistem karena mengandung kata konsep ronde ini]'
      }
    }

    await prisma.quizArenaRoomMessage.create({
      data: {
        roomId: room.id,
        userId: user.id,
        kind: QuizRoomMessageKind.CHAT,
        content: safeContent,
        roundNo: room.currentRound
      }
    })

    return mapRoomToStateDTO(room.id, user.id, arena.title)
  },

  async issueArenaLobbyLivekitToken(userId: string, trainingId: string, arenaId: string) {
    const { user, arena } = await resolveRoomTrainingAccess(userId, trainingId, arenaId)
    return issueDataOnlyToken(user.id, user.fullName, `diskop-sketch-lobby-${arena.id}`)
  },

  async issueRoomLivekitToken(userId: string, trainingId: string, arenaId: string, roomId: string) {
    const { user, canManage, arena } = await resolveRoomTrainingAccess(userId, trainingId, arenaId)
    const room = await prisma.quizArenaRoom.findFirst({
      where: { id: roomId, quizArenaId: arena.id },
      include: { players: { select: { userId: true } } }
    })
    if (!room) throw new QuizArenaServiceError('Room tidak ditemukan.', 404)

    const isPlayer = room.players.some(p => p.userId === user.id)
    if (!isPlayer && !canManage) {
      throw new QuizArenaServiceError('Bergabunglah ke room terlebih dahulu untuk terhubung realtime.', 403)
    }

    return issueDataOnlyToken(user.id, user.fullName, `diskop-sketch-room-${room.id}`)
  },

  async issueMixedSketchLivekitToken(userId: string, trainingId: string, arenaId: string) {
    const { user, arena } = await resolveRoomTrainingAccess(userId, trainingId, arenaId)
    return issueDataOnlyToken(user.id, user.fullName, `diskop-sketch-mixed-${arena.id}`)
  }
}

async function issueDataOnlyToken(userId: string, fullName: string, roomName: string) {
  const wsUrl = (process.env.LIVEKIT_URL || '').trim()
  const apiKey = (process.env.LIVEKIT_API_KEY || '').trim()
  const apiSecret = (process.env.LIVEKIT_API_SECRET || '').trim()

  if (!wsUrl || !apiKey || !apiSecret) {
    throw new QuizArenaServiceError('Konfigurasi LiveKit belum lengkap pada server.', 503)
  }

  const tokenBuilder = new AccessToken(apiKey, apiSecret, {
    identity: userId,
    name: fullName,
    ttl: '4h'
  })

  tokenBuilder.addGrant({
    roomJoin: true,
    room: roomName,
    canPublish: false,
    canSubscribe: true,
    canPublishData: true,
    canPublishSources: []
  })

  const token = await tokenBuilder.toJwt()

  return {
    token,
    serverUrl: wsUrl,
    roomName,
    identity: userId
  }
}
