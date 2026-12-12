import { AccessToken, RoomServiceClient } from 'livekit-server-sdk'

import { prisma } from '@/libs/prisma'
import { NotificationService } from '@/services/notification.service'
import { ChatServiceError } from '@/services/chat/chat.service'

export type CallMediaMode = 'AUDIO' | 'VIDEO'

export type ActiveCallSummary = {
  chatRoomId: string
  chatRoomType: 'DIRECT' | 'TRAINING_GROUP'
  chatRoomTitle: string
  livekitRoomName: string
  active: boolean
  mode: CallMediaMode
  callerId: string | null
  callerName: string | null
  callerAvatarUrl: string | null
  startedAt: string | null
  participantCount: number
  isJoinedByMe: boolean
}

export type JoinCallPayload = {
  token: string
  serverUrl: string
  roomName: string
  chatRoomId: string
  chatRoomType: 'DIRECT' | 'TRAINING_GROUP'
  chatRoomTitle: string
  mode: CallMediaMode
  callerId: string | null
  callerName: string | null
  alreadyActive: boolean
  participantCount: number
}

const ROLE_LABEL_MAP: Record<string, string> = {
  ADMIN: 'Administrator',
  SUPER_ADMIN: 'Administrator',
  ADMINISTRATOR: 'Administrator',
  STAFF: 'Pegawai',
  PEGAWAI: 'Pegawai',
  TRAINER: 'Pelatih',
  PELATIH: 'Pelatih',
  PARTICIPANT: 'Peserta',
  PESERTA: 'Peserta',
  VENDOR: 'Mitra',
  MITRA: 'Mitra'
}

function getLivekitConfig() {
  const wsUrl = process.env.LIVEKIT_URL?.trim()
  const apiKey = process.env.LIVEKIT_API_KEY?.trim()
  const apiSecret = process.env.LIVEKIT_API_SECRET?.trim()

  if (!wsUrl || !apiKey || !apiSecret) {
    throw new ChatServiceError(
      'Konfigurasi LiveKit (LIVEKIT_URL, LIVEKIT_API_KEY, LIVEKIT_API_SECRET) belum lengkap di .env.',
      503
    )
  }

  const httpHost = wsUrl.replace(/^wss:\/\//i, 'https://').replace(/^ws:\/\//i, 'http://')

  return {
    wsUrl,
    httpHost,
    apiKey,
    apiSecret
  }
}

export function buildLivekitRoomName(room: {
  id: string
  publicId?: string | null
  type: 'DIRECT' | 'TRAINING_GROUP'
}) {
  const suffix = (room.publicId || room.id).replace(/[^a-zA-Z0-9_-]/g, '')
  return `diskop-${room.type === 'TRAINING_GROUP' ? 'group' : 'direct'}-${suffix}`
}

function parseRoomMetadata(raw?: string | null): {
  mode?: CallMediaMode
  callerId?: string | null
  callerName?: string | null
  callerAvatarUrl?: string | null
  startedAt?: string | null
} {
  if (!raw) return {}
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>
    return {
      mode: parsed.mode === 'AUDIO' ? 'AUDIO' : 'VIDEO',
      callerId: typeof parsed.callerId === 'string' ? parsed.callerId : null,
      callerName: typeof parsed.callerName === 'string' ? parsed.callerName : null,
      callerAvatarUrl: typeof parsed.callerAvatarUrl === 'string' ? parsed.callerAvatarUrl : null,
      startedAt: typeof parsed.startedAt === 'string' ? parsed.startedAt : null
    }
  } catch {
    return {}
  }
}

function resolveRoleLabel(
  roles: Array<{ role: { name: string; displayName: string; isActive: boolean } }>
): string {
  const active = roles.map(r => r.role).filter(r => r.isActive)
  const names = active.map(r => r.name.toUpperCase())
  const priority = ['ADMIN', 'SUPER_ADMIN', 'STAFF', 'PEGAWAI', 'TRAINER', 'VENDOR', 'PARTICIPANT']
  for (const key of priority) {
    if (names.includes(key)) {
      return ROLE_LABEL_MAP[key] || active.find(r => r.name.toUpperCase() === key)?.displayName || key
    }
  }
  return active[0]?.displayName || 'Pengguna'
}

export class LivekitCallService {
  private static async verifyMembershipAndContext(userId: string, roomId: string) {
    const [membership, currentUser] = await Promise.all([
      prisma.chatRoomMember.findUnique({
        where: { roomId_userId: { roomId, userId } },
        include: {
          room: {
            include: {
              training: {
                select: { title: true, code: true }
              },
              members: {
                where: { leftAt: null },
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
          }
        }
      }),
      prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          fullName: true,
          profile: { select: { avatarUrl: true } },
          roles: {
            include: {
              role: { select: { name: true, displayName: true, isActive: true } }
            }
          }
        }
      })
    ])

    if (!membership || membership.leftAt !== null || membership.room.deletedAt !== null) {
      throw new ChatServiceError('Anda tidak memiliki akses ke ruang percakapan ini.', 403)
    }

    if (!currentUser) {
      throw new ChatServiceError('Pengguna tidak ditemukan.', 404)
    }

    const room = membership.room
    const peerMember =
      room.type === 'DIRECT' ? room.members.find(m => m.userId !== userId) ?? null : null

    const chatRoomTitle =
      room.type === 'TRAINING_GROUP'
        ? room.title || room.training?.title || 'Grup Pelatihan'
        : peerMember?.user.fullName || room.title || 'Panggilan Pribadi'

    return {
      room,
      currentUser,
      roleLabel: resolveRoleLabel(currentUser.roles),
      chatRoomTitle,
      livekitRoomName: buildLivekitRoomName(room)
    }
  }

  static async startOrJoinCall(
    userId: string,
    roomId: string,
    mode: CallMediaMode = 'VIDEO'
  ): Promise<JoinCallPayload> {
    const config = getLivekitConfig()
    const ctx = await this.verifyMembershipAndContext(userId, roomId)

    const roomService = new RoomServiceClient(config.httpHost, config.apiKey, config.apiSecret)

    const [existingRooms, existingParticipants] = await Promise.all([
      roomService.listRooms([ctx.livekitRoomName]).catch(() => []),
      roomService.listParticipants(ctx.livekitRoomName).catch(() => [])
    ])

    const existingRoom = existingRooms[0] ?? null
    const existingMeta = parseRoomMetadata(existingRoom?.metadata)
    const alreadyActive = existingParticipants.length > 0

    const avatarUrl = ctx.currentUser.profile?.avatarUrl ?? null

    if (!alreadyActive) {
      const nextMeta = JSON.stringify({
        roomId: ctx.room.id,
        chatRoomType: ctx.room.type,
        mode,
        callerId: ctx.currentUser.id,
        callerName: ctx.currentUser.fullName,
        callerAvatarUrl: avatarUrl,
        startedAt: new Date().toISOString()
      })

      try {
        if (existingRoom) {
          await roomService.updateRoomMetadata(ctx.livekitRoomName, nextMeta)
        } else {
          await roomService.createRoom({
            name: ctx.livekitRoomName,
            emptyTimeout: 300,
            departureTimeout: 25,
            maxParticipants: ctx.room.type === 'DIRECT' ? 4 : 50,
            metadata: nextMeta
          })
        }
      } catch (err) {
        console.warn('[LIVEKIT_ROOM_PREP_WARN]:', err)
      }

      const callLabel = mode === 'VIDEO' ? '📹 Memulai video call' : '📞 Memulai panggilan suara'
      const now = new Date()

      await prisma.$transaction(async tx => {
        await tx.chatMessage.create({
          data: {
            roomId: ctx.room.id,
            senderId: ctx.currentUser.id,
            type: 'SYSTEM',
            body: `${ctx.currentUser.fullName} · ${callLabel}`
          }
        })

        await tx.chatRoom.update({
          where: { id: ctx.room.id },
          data: {
            lastMessageAt: now,
            lastMessagePreview: callLabel
          }
        })
      }).catch(err => console.warn('[CALL_SYSTEM_LOG_WARN]:', err))

      const recipientIds = ctx.room.members.map(m => m.userId).filter(id => id !== userId)
      if (recipientIds.length > 0) {
        const joinQuery = `roomId=${ctx.room.id}&joinCall=${mode.toLowerCase()}`
        void NotificationService.create({
          scope: 'USERS',
          userIds: recipientIds,
          category: 'CHAT',
          title:
            ctx.room.type === 'TRAINING_GROUP'
              ? `${mode === 'VIDEO' ? 'Video Call' : 'Telepon'} Grup · ${ctx.chatRoomTitle}`
              : `${mode === 'VIDEO' ? 'Video Call' : 'Panggilan'} Masuk dari ${ctx.currentUser.fullName}`,
          subtitle: `${ctx.currentUser.fullName} mengundang Anda bergabung ke panggilan.`,
          href: `/participant/chat?${joinQuery}`,
          hrefByPanel: {
            admin: `/admin/chat?${joinQuery}`,
            staff: `/staff/chat?${joinQuery}`,
            trainer: `/trainer/chat?${joinQuery}`,
            participant: `/participant/chat?${joinQuery}`,
            vendor: `/vendor/chat?${joinQuery}`
          },
          avatarIcon: mode === 'VIDEO' ? 'tabler-video' : 'tabler-phone-call',
          avatarColor: 'success'
        }).catch(() => undefined)
      }
    }

    const tokenBuilder = new AccessToken(config.apiKey, config.apiSecret, {
      identity: ctx.currentUser.id,
      name: ctx.currentUser.fullName,
      ttl: '2h',
      metadata: JSON.stringify({
        userId: ctx.currentUser.id,
        fullName: ctx.currentUser.fullName,
        avatarUrl,
        roleLabel: ctx.roleLabel
      })
    })

    tokenBuilder.addGrant({
      roomJoin: true,
      room: ctx.livekitRoomName,
      canPublish: true,
      canSubscribe: true,
      canPublishData: true
    })

    const jwt = await tokenBuilder.toJwt()

    return {
      token: jwt,
      serverUrl: config.wsUrl,
      roomName: ctx.livekitRoomName,
      chatRoomId: ctx.room.id,
      chatRoomType: ctx.room.type,
      chatRoomTitle: ctx.chatRoomTitle,
      mode: alreadyActive ? existingMeta.mode || mode : mode,
      callerId: alreadyActive ? existingMeta.callerId ?? ctx.currentUser.id : ctx.currentUser.id,
      callerName: alreadyActive ? existingMeta.callerName ?? ctx.currentUser.fullName : ctx.currentUser.fullName,
      alreadyActive,
      participantCount: existingParticipants.length
    }
  }

  static async getRoomCallStatus(userId: string, roomId: string): Promise<ActiveCallSummary> {
    const config = getLivekitConfig()
    const ctx = await this.verifyMembershipAndContext(userId, roomId)
    const roomService = new RoomServiceClient(config.httpHost, config.apiKey, config.apiSecret)

    const [rooms, participants] = await Promise.all([
      roomService.listRooms([ctx.livekitRoomName]).catch(() => []),
      roomService.listParticipants(ctx.livekitRoomName).catch(() => [])
    ])

    const meta = parseRoomMetadata(rooms[0]?.metadata)
    const isJoinedByMe = participants.some(p => p.identity === userId)

    return {
      chatRoomId: ctx.room.id,
      chatRoomType: ctx.room.type,
      chatRoomTitle: ctx.chatRoomTitle,
      livekitRoomName: ctx.livekitRoomName,
      active: participants.length > 0,
      mode: meta.mode || 'VIDEO',
      callerId: meta.callerId ?? null,
      callerName: meta.callerName ?? null,
      callerAvatarUrl: meta.callerAvatarUrl ?? null,
      startedAt: meta.startedAt ?? null,
      participantCount: participants.length,
      isJoinedByMe
    }
  }

  static async endOrLeaveCall(userId: string, roomId: string) {
    const config = getLivekitConfig()
    const ctx = await this.verifyMembershipAndContext(userId, roomId)
    const roomService = new RoomServiceClient(config.httpHost, config.apiKey, config.apiSecret)

    const participants = await roomService.listParticipants(ctx.livekitRoomName).catch(() => [])
    const remainingOthers = participants.filter(p => p.identity !== userId)

    if (remainingOthers.length === 0) {
      await roomService.deleteRoom(ctx.livekitRoomName).catch(() => undefined)
      await prisma.chatMessage
        .create({
          data: {
            roomId: ctx.room.id,
            senderId: ctx.currentUser.id,
            type: 'SYSTEM',
            body: '📞 Panggilan telah berakhir'
          }
        })
        .catch(() => undefined)
    }

    return { endedForAll: remainingOthers.length === 0 }
  }

  static async listIncomingActiveCalls(userId: string): Promise<ActiveCallSummary[]> {
    const config = getLivekitConfig()

    const memberships = await prisma.chatRoomMember.findMany({
      where: {
        userId,
        leftAt: null,
        room: { deletedAt: null }
      },
      take: 40,
      include: {
        room: {
          include: {
            training: { select: { title: true } },
            members: {
              where: { leftAt: null },
              take: 4,
              include: {
                user: {
                  select: { id: true, fullName: true }
                }
              }
            }
          }
        }
      }
    })

    if (memberships.length === 0) return []

    const roomMap = new Map<
      string,
      {
        chatRoomId: string
        chatRoomType: 'DIRECT' | 'TRAINING_GROUP'
        chatRoomTitle: string
      }
    >()

    for (const m of memberships) {
      const lkName = buildLivekitRoomName(m.room)
      const peer =
        m.room.type === 'DIRECT'
          ? m.room.members.find(mem => mem.userId !== userId) ?? null
          : null

      const title =
        m.room.type === 'TRAINING_GROUP'
          ? m.room.title || m.room.training?.title || 'Grup Pelatihan'
          : peer?.user.fullName || m.room.title || 'Percakapan Pribadi'

      roomMap.set(lkName, {
        chatRoomId: m.room.id,
        chatRoomType: m.room.type,
        chatRoomTitle: title
      })
    }

    const roomService = new RoomServiceClient(config.httpHost, config.apiKey, config.apiSecret)
    const activeLkRooms = await roomService
      .listRooms(Array.from(roomMap.keys()))
      .catch(() => [])

    const withParticipants = activeLkRooms.filter(r => r.numParticipants > 0)
    if (withParticipants.length === 0) return []

    const results = await Promise.all(
      withParticipants.map(async lkRoom => {
        const mapped = roomMap.get(lkRoom.name)
        if (!mapped) return null

        const participants = await roomService.listParticipants(lkRoom.name).catch(() => [])
        if (participants.length === 0) return null

        const isJoinedByMe = participants.some(p => p.identity === userId)
        if (isJoinedByMe) return null

        const meta = parseRoomMetadata(lkRoom.metadata)
        const firstRemote = participants[0]

        const summary: ActiveCallSummary = {
          chatRoomId: mapped.chatRoomId,
          chatRoomType: mapped.chatRoomType,
          chatRoomTitle: mapped.chatRoomTitle,
          livekitRoomName: lkRoom.name,
          active: true,
          mode: meta.mode || 'VIDEO',
          callerId: meta.callerId ?? firstRemote?.identity ?? null,
          callerName: meta.callerName ?? (firstRemote?.name || mapped.chatRoomTitle),
          callerAvatarUrl: meta.callerAvatarUrl ?? null,
          startedAt: meta.startedAt ?? null,
          participantCount: participants.length,
          isJoinedByMe: false
        }

        return summary
      })
    )

    return results.filter((item): item is ActiveCallSummary => item !== null)
  }
}
