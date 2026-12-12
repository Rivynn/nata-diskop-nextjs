import { prisma } from '@/libs/prisma'
import { NotificationService } from '@/services/notification.service'

export type ChatRoomKind = 'DIRECT' | 'TRAINING_GROUP'

export type ChatMemberInfo = {
  userId: string
  fullName: string
  email: string | null
  avatarUrl: string | null
  roleLabel: string
  memberRole: 'OWNER' | 'MODERATOR' | 'MEMBER'
  contextLabel: string | null
  canSendMessage: boolean
}

export type ChatContactItem = {
  userId: string
  fullName: string
  email: string | null
  avatarUrl: string | null
  roleKey: string
  roleLabel: string
  subtitle: string
  directRoomId: string | null
}

export type ChatReplyPreview = {
  id: string
  senderName: string
  body: string | null
  type: 'TEXT' | 'IMAGE' | 'FILE' | 'SYSTEM'
  attachmentName: string | null
}

export type ChatMessageItem = {
  id: string
  roomId: string
  senderId: string | null
  senderName: string
  senderAvatarUrl: string | null
  senderRoleLabel: string
  type: 'TEXT' | 'IMAGE' | 'FILE' | 'SYSTEM'
  body: string | null
  attachmentUrl: string | null
  attachmentName: string | null
  attachmentMime: string | null
  attachmentSize: number | null
  replyTo: ChatReplyPreview | null
  createdAt: string
  editedAt: string | null
  isOwn: boolean
  isDelivered: boolean
  isRead: boolean
}

export type ChatRoomSummary = {
  id: string
  publicId: string
  type: ChatRoomKind
  title: string
  avatarUrl: string | null
  trainingId: string | null
  trainingCode: string | null
  trainingTitle: string | null
  trainingStatus: string | null
  peerUser: {
    userId: string
    fullName: string
    email: string | null
    avatarUrl: string | null
    roleLabel: string
    subtitle: string
  } | null
  memberCount: number
  memberPreviews: Array<{
    userId: string
    fullName: string
    avatarUrl: string | null
  }>
  lastMessageAt: string | null
  lastMessagePreview: string | null
  lastMessageSenderName: string | null
  unreadCount: number
  isMuted: boolean
  isReadOnly: boolean
  canSendMessage: boolean
}

export type ChatWorkspacePayload = {
  currentUser: {
    id: string
    fullName: string
    email: string | null
    avatarUrl: string | null
    roleKey: string
    roleLabel: string
    about: string
  }
  rooms: ChatRoomSummary[]
  trainings: Array<{
    id: string
    code: string
    title: string
    status: string
    roomId: string | null
  }>
  totalUnreadCount: number
}

export class ChatServiceError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number = 400
  ) {
    super(message)
    this.name = 'ChatServiceError'
  }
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

const resolvePrimaryRole = (
  roles: Array<{ role: { name: string; displayName: string; isActive: boolean } }>
): { roleKey: string; roleLabel: string } => {
  const active = roles.map(r => r.role).filter(r => r.isActive)
  const names = active.map(r => r.name.toUpperCase())

  const priority = ['ADMIN', 'SUPER_ADMIN', 'STAFF', 'PEGAWAI', 'TRAINER', 'VENDOR', 'PARTICIPANT']
  for (const key of priority) {
    if (names.includes(key)) {
      return {
        roleKey: key,
        roleLabel:
          ROLE_LABEL_MAP[key] || active.find(r => r.name.toUpperCase() === key)?.displayName || key
      }
    }
  }

  const first = active[0]
  const raw = first?.name?.toUpperCase() || 'PARTICIPANT'
  return {
    roleKey: raw,
    roleLabel: ROLE_LABEL_MAP[raw] || first?.displayName || 'Pengguna'
  }
}

const buildPreviewText = (input: {
  type: 'TEXT' | 'IMAGE' | 'FILE' | 'SYSTEM'
  body?: string | null
  attachmentName?: string | null
  attachmentMime?: string | null
}) => {
  const cleanBody = input.body?.trim()
  if (input.type === 'IMAGE') {
    return cleanBody ? `📷 ${cleanBody}` : `📷 ${input.attachmentName || 'Foto'}`
  }
  if (input.type === 'FILE') {
    const isAudio =
      Boolean(input.attachmentMime?.startsWith('audio/')) ||
      /^voice-note-/i.test(input.attachmentName || '')
    if (isAudio) {
      return cleanBody ? `🎤 Pesan suara · ${cleanBody}` : '🎤 Pesan suara'
    }
    return cleanBody ? `📎 ${cleanBody}` : `📎 ${input.attachmentName || 'Lampiran'}`
  }
  return (cleanBody || '').slice(0, 240)
}

export class ChatService {
  static async syncTrainingRoomMembers(trainingId: string) {
    const training = await prisma.training.findFirst({
      where: { id: trainingId, deletedAt: null },
      select: {
        id: true,
        code: true,
        title: true,
        coverUrl: true,
        instructors: {
          select: {
            trainerProfile: { select: { userId: true } }
          }
        },
        participants: {
          select: { userId: true }
        },
        registrations: {
          where: { registrationStatus: 'APPROVED' },
          select: { userId: true }
        }
      }
    })

    if (!training) return null

    const room = await prisma.chatRoom.upsert({
      where: { trainingId: training.id },
      update: {
        title: training.title,
        avatarUrl: training.coverUrl ?? undefined,
        deletedAt: null
      },
      create: {
        type: 'TRAINING_GROUP',
        trainingId: training.id,
        title: training.title,
        avatarUrl: training.coverUrl ?? null,
        allowMemberDirect: true,
        isReadOnly: false
      }
    })

    const staffAdmins = await prisma.user.findMany({
      where: {
        deletedAt: null,
        isActive: true,
        roles: {
          some: {
            role: {
              isActive: true,
              name: { in: ['ADMIN', 'SUPER_ADMIN', 'STAFF', 'PEGAWAI'] }
            }
          }
        }
      },
      select: {
        id: true,
        roles: {
          include: {
            role: { select: { name: true, isActive: true } }
          }
        }
      }
    })

    const desiredMembers = new Map<
      string,
      { role: 'OWNER' | 'MODERATOR' | 'MEMBER'; contextLabel: string }
    >()

    for (const p of training.participants) {
      desiredMembers.set(p.userId, { role: 'MEMBER', contextLabel: 'PESERTA' })
    }
    for (const r of training.registrations) {
      if (!desiredMembers.has(r.userId)) {
        desiredMembers.set(r.userId, { role: 'MEMBER', contextLabel: 'PESERTA' })
      }
    }
    for (const inst of training.instructors) {
      desiredMembers.set(inst.trainerProfile.userId, {
        role: 'MODERATOR',
        contextLabel: 'PELATIH'
      })
    }
    for (const u of staffAdmins) {
      const names = u.roles.filter(r => r.role.isActive).map(r => r.role.name.toUpperCase())
      const isAdmin = names.includes('ADMIN') || names.includes('SUPER_ADMIN')
      desiredMembers.set(u.id, {
        role: isAdmin ? 'OWNER' : 'MODERATOR',
        contextLabel: isAdmin ? 'ADMIN' : 'PEGAWAI'
      })
    }

    const existing = await prisma.chatRoomMember.findMany({
      where: { roomId: room.id },
      select: { id: true, userId: true, leftAt: true }
    })
    const existingByUser = new Map(existing.map(m => [m.userId, m]))

    const creates: Array<{
      roomId: string
      userId: string
      role: 'OWNER' | 'MODERATOR' | 'MEMBER'
      contextLabel: string
    }> = []
    const restoreIds: string[] = []

    for (const [uid, meta] of desiredMembers.entries()) {
      const current = existingByUser.get(uid)
      if (!current) {
        creates.push({
          roomId: room.id,
          userId: uid,
          role: meta.role,
          contextLabel: meta.contextLabel
        })
      } else if (current.leftAt !== null) {
        restoreIds.push(current.id)
      }
    }

    if (creates.length > 0) {
      await prisma.chatRoomMember.createMany({
        data: creates,
        skipDuplicates: true
      })
    }

    if (restoreIds.length > 0) {
      await prisma.chatRoomMember.updateMany({
        where: { id: { in: restoreIds } },
        data: { leftAt: null }
      })
    }

    return room
  }

  static async getRelevantTrainingsForUser(userId: string) {
    const user = await prisma.user.findFirst({
      where: { id: userId, deletedAt: null, isActive: true },
      select: {
        id: true,
        roles: {
          include: {
            role: { select: { name: true, isActive: true } }
          }
        }
      }
    })

    if (!user) {
      throw new ChatServiceError('Pengguna tidak ditemukan atau tidak aktif.', 404)
    }

    const activeRoleNames = user.roles
      .filter(r => r.role.isActive)
      .map(r => r.role.name.toUpperCase())

    const isAdminOrStaff = activeRoleNames.some(r =>
      ['ADMIN', 'SUPER_ADMIN', 'STAFF', 'PEGAWAI'].includes(r)
    )

    return prisma.training.findMany({
      where: isAdminOrStaff
        ? {
            deletedAt: null,
            status: { not: 'CANCELLED' }
          }
        : {
            deletedAt: null,
            status: { not: 'CANCELLED' },
            OR: [
              { instructors: { some: { trainerProfile: { userId } } } },
              { participants: { some: { userId } } },
              { registrations: { some: { userId, registrationStatus: 'APPROVED' } } }
            ]
          },
      select: {
        id: true,
        code: true,
        title: true,
        status: true,
        coverUrl: true
      },
      orderBy: { createdAt: 'desc' },
      take: 25
    })
  }

  static async syncUserTrainingGroups(userId: string) {
    const trainings = await this.getRelevantTrainingsForUser(userId)

    // Sinkronkan hanya pelatihan yang belum memiliki room atau anggota belum terdaftar
    const existingRooms = await prisma.chatRoom.findMany({
      where: {
        trainingId: { in: trainings.map(t => t.id) },
        deletedAt: null
      },
      select: {
        id: true,
        trainingId: true,
        members: {
          where: { userId, leftAt: null },
          select: { id: true }
        }
      }
    })

    const existingMap = new Map(existingRooms.map(r => [r.trainingId, r]))
    const toSync = trainings.filter(t => {
      const room = existingMap.get(t.id)
      return !room || room.members.length === 0
    })

    for (const training of toSync) {
      await this.syncTrainingRoomMembers(training.id)
    }

    return trainings
  }

  static async getWorkspaceData(
    userId: string,
    options?: { sync?: boolean }
  ): Promise<ChatWorkspacePayload> {
    const relevantTrainings = options?.sync
      ? await this.syncUserTrainingGroups(userId)
      : await this.getRelevantTrainingsForUser(userId)

    const [currentUserRecord, memberships] = await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          fullName: true,
          email: true,
          profile: {
            select: { avatarUrl: true }
          },
          employee: {
            select: { position: true }
          },
          roles: {
            include: {
              role: { select: { name: true, displayName: true, isActive: true } }
            }
          }
        }
      }),
      prisma.chatRoomMember.findMany({
        where: {
          userId,
          leftAt: null,
          room: { deletedAt: null }
        },
        include: {
          room: {
            include: {
              training: {
                select: {
                  id: true,
                  code: true,
                  title: true,
                  status: true,
                  coverUrl: true
                }
              },
              _count: {
                select: {
                  members: { where: { leftAt: null } }
                }
              },
              members: {
                where: { leftAt: null },
                take: 6,
                include: {
                  user: {
                    select: {
                      id: true,
                      fullName: true,
                      email: true,
                      profile: { select: { avatarUrl: true } },
                      employee: { select: { position: true } },
                      trainerProfile: { select: { specialization: true } },
                      roles: {
                        include: {
                          role: {
                            select: { name: true, displayName: true, isActive: true }
                          }
                        }
                      }
                    }
                  }
                }
              },
              messages: {
                where: { deletedAt: null },
                orderBy: { createdAt: 'desc' },
                take: 1,
                include: {
                  sender: {
                    select: { id: true, fullName: true }
                  }
                }
              }
            }
          }
        }
      })
    ])

    if (!currentUserRecord) {
      throw new ChatServiceError('Pengguna tidak ditemukan.', 404)
    }

    const currentRole = resolvePrimaryRole(currentUserRecord.roles)

    const unreadPairs = await Promise.all(
      memberships.map(async m => {
        const count = await prisma.chatMessage.count({
          where: {
            roomId: m.roomId,
            deletedAt: null,
            senderId: { not: userId },
            ...(m.lastReadAt ? { createdAt: { gt: m.lastReadAt } } : {})
          }
        })
        return [m.roomId, count] as const
      })
    )
    const unreadMap = new Map(unreadPairs)

    const rooms: ChatRoomSummary[] = memberships
      .map(m => {
        const room = m.room
        const peerMember =
          room.type === 'DIRECT'
            ? room.members.find(member => member.userId !== userId) ?? null
            : null

        const peerRoleInfo = peerMember
          ? resolvePrimaryRole(peerMember.user.roles)
          : null

        const peerSubtitle = peerMember
          ? peerMember.user.employee?.position ||
            peerMember.user.trainerProfile?.specialization ||
            peerRoleInfo?.roleLabel ||
            'Pengguna'
          : ''

        const latestMsg = room.messages[0] ?? null
        const title =
          room.type === 'TRAINING_GROUP'
            ? room.title || room.training?.title || 'Grup Pelatihan'
            : peerMember?.user.fullName || room.title || 'Percakapan Pribadi'

        const canSend =
          m.canSendMessage &&
          (!room.isReadOnly || m.role === 'OWNER' || m.role === 'MODERATOR')

        return {
          id: room.id,
          publicId: room.publicId,
          type: room.type,
          title,
          avatarUrl:
            room.type === 'TRAINING_GROUP'
              ? room.avatarUrl ?? room.training?.coverUrl ?? null
              : peerMember?.user.profile?.avatarUrl ?? null,
          trainingId: room.trainingId ?? null,
          trainingCode: room.training?.code ?? null,
          trainingTitle: room.training?.title ?? null,
          trainingStatus: room.training?.status ?? null,
          peerUser: peerMember
            ? {
                userId: peerMember.userId,
                fullName: peerMember.user.fullName,
                email: peerMember.user.email ?? null,
                avatarUrl: peerMember.user.profile?.avatarUrl ?? null,
                roleLabel: peerRoleInfo?.roleLabel ?? 'Pengguna',
                subtitle: peerSubtitle
              }
            : null,
          memberCount: room._count.members,
          memberPreviews: room.members.slice(0, 4).map(member => ({
            userId: member.userId,
            fullName: member.user.fullName,
            avatarUrl: member.user.profile?.avatarUrl ?? null
          })),
          lastMessageAt:
            room.lastMessageAt?.toISOString() ??
            latestMsg?.createdAt.toISOString() ??
            null,
          lastMessagePreview:
            room.lastMessagePreview ??
            (latestMsg
              ? buildPreviewText({
                  type: latestMsg.type,
                  body: latestMsg.body,
                  attachmentName: latestMsg.attachmentName,
                  attachmentMime: latestMsg.attachmentMime
                })
              : null),
          lastMessageSenderName: latestMsg?.sender?.fullName ?? null,
          unreadCount: unreadMap.get(room.id) ?? 0,
          isMuted: m.isMuted,
          isReadOnly: room.isReadOnly,
          canSendMessage: canSend
        }
      })
      .sort((a, b) => {
        const timeA = a.lastMessageAt ? new Date(a.lastMessageAt).getTime() : 0
        const timeB = b.lastMessageAt ? new Date(b.lastMessageAt).getTime() : 0
        if (timeA !== timeB) return timeB - timeA
        return a.title.localeCompare(b.title, 'id')
      })

    const roomByTrainingId = new Map<string, string>()
    for (const r of rooms) {
      if (r.type === 'TRAINING_GROUP' && r.trainingId) {
        roomByTrainingId.set(r.trainingId, r.id)
      }
    }

    const totalUnreadCount = rooms.reduce((sum, r) => sum + r.unreadCount, 0)

    return {
      currentUser: {
        id: currentUserRecord.id,
        fullName: currentUserRecord.fullName,
        email: currentUserRecord.email ?? null,
        avatarUrl: currentUserRecord.profile?.avatarUrl ?? null,
        roleKey: currentRole.roleKey,
        roleLabel: currentRole.roleLabel,
        about: currentUserRecord.employee?.position || currentRole.roleLabel
      },
      rooms,
      trainings: relevantTrainings.map(t => ({
        id: t.id,
        code: t.code,
        title: t.title,
        status: t.status,
        roomId: roomByTrainingId.get(t.id) ?? null
      })),
      totalUnreadCount
    }
  }

  static async listContacts(
    currentUserId: string,
    query = ''
  ): Promise<ChatContactItem[]> {
    const cleanQuery = query.trim()

    const [users, directRooms] = await Promise.all([
      prisma.user.findMany({
        where: {
          deletedAt: null,
          isActive: true,
          id: { not: currentUserId },
          ...(cleanQuery
            ? {
                OR: [
                  { fullName: { contains: cleanQuery } },
                  { email: { contains: cleanQuery } }
                ]
              }
            : {})
        },
        orderBy: { fullName: 'asc' },
        take: 40,
        select: {
          id: true,
          fullName: true,
          email: true,
          profile: { select: { avatarUrl: true } },
          employee: { select: { position: true } },
          trainerProfile: { select: { specialization: true } },
          participantProfile: { select: { institution: true } },
          roles: {
            include: {
              role: { select: { name: true, displayName: true, isActive: true } }
            }
          }
        }
      }),
      prisma.chatRoom.findMany({
        where: {
          type: 'DIRECT',
          deletedAt: null,
          members: {
            some: { userId: currentUserId, leftAt: null }
          }
        },
        select: {
          id: true,
          members: {
            where: { userId: { not: currentUserId }, leftAt: null },
            select: { userId: true }
          }
        }
      })
    ])

    const directRoomMap = new Map<string, string>()
    for (const room of directRooms) {
      const peer = room.members[0]
      if (peer) directRoomMap.set(peer.userId, room.id)
    }

    return users.map(u => {
      const roleInfo = resolvePrimaryRole(u.roles)
      const subtitle =
        u.employee?.position ||
        u.trainerProfile?.specialization ||
        u.participantProfile?.institution ||
        roleInfo.roleLabel

      return {
        userId: u.id,
        fullName: u.fullName,
        email: u.email ?? null,
        avatarUrl: u.profile?.avatarUrl ?? null,
        roleKey: roleInfo.roleKey,
        roleLabel: roleInfo.roleLabel,
        subtitle,
        directRoomId: directRoomMap.get(u.id) ?? null
      }
    })
  }

  static async getRoomMembers(userId: string, roomId: string): Promise<ChatMemberInfo[]> {
    const membership = await prisma.chatRoomMember.findUnique({
      where: { roomId_userId: { roomId, userId } },
      select: { leftAt: true }
    })

    if (!membership || membership.leftAt !== null) {
      throw new ChatServiceError('Anda tidak memiliki akses ke ruang percakapan ini.', 403)
    }

    const members = await prisma.chatRoomMember.findMany({
      where: { roomId, leftAt: null },
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            email: true,
            profile: { select: { avatarUrl: true } },
            roles: {
              include: {
                role: { select: { name: true, displayName: true, isActive: true } }
              }
            }
          }
        }
      },
      orderBy: [{ role: 'asc' }, { joinedAt: 'asc' }]
    })

    return members.map(member => {
      const roleInfo = resolvePrimaryRole(member.user.roles)
      return {
        userId: member.userId,
        fullName: member.user.fullName,
        email: member.user.email ?? null,
        avatarUrl: member.user.profile?.avatarUrl ?? null,
        roleLabel: roleInfo.roleLabel,
        memberRole: member.role,
        contextLabel: member.contextLabel ?? null,
        canSendMessage: member.canSendMessage
      }
    })
  }

  static async openOrCreateDirectRoom(currentUserId: string, targetUserId: string) {
    const cleanTargetId = targetUserId.trim()
    if (!cleanTargetId || cleanTargetId === currentUserId) {
      throw new ChatServiceError('Pengguna tujuan tidak valid.', 400)
    }

    const targetUser = await prisma.user.findFirst({
      where: { id: cleanTargetId, deletedAt: null, isActive: true },
      select: {
        id: true,
        roles: {
          include: {
            role: { select: { name: true, displayName: true, isActive: true } }
          }
        }
      }
    })

    if (!targetUser) {
      throw new ChatServiceError('Pengguna tujuan tidak ditemukan.', 404)
    }

    const currentUser = await prisma.user.findUnique({
      where: { id: currentUserId },
      select: {
        id: true,
        roles: {
          include: {
            role: { select: { name: true, displayName: true, isActive: true } }
          }
        }
      }
    })

    const directPairKey = [currentUserId, cleanTargetId].sort().join(':')
    const currentRoleLabel = currentUser
      ? resolvePrimaryRole(currentUser.roles).roleLabel
      : 'Pengguna'
    const targetRoleLabel = resolvePrimaryRole(targetUser.roles).roleLabel

    const room = await prisma.chatRoom.upsert({
      where: { directPairKey },
      update: { deletedAt: null },
      create: {
        type: 'DIRECT',
        directPairKey,
        createdById: currentUserId,
        allowMemberDirect: true
      }
    })

    await prisma.chatRoomMember.upsert({
      where: { roomId_userId: { roomId: room.id, userId: currentUserId } },
      update: { leftAt: null },
      create: {
        roomId: room.id,
        userId: currentUserId,
        role: 'MEMBER',
        contextLabel: currentRoleLabel.toUpperCase()
      }
    })

    await prisma.chatRoomMember.upsert({
      where: { roomId_userId: { roomId: room.id, userId: cleanTargetId } },
      update: { leftAt: null },
      create: {
        roomId: room.id,
        userId: cleanTargetId,
        role: 'MEMBER',
        contextLabel: targetRoleLabel.toUpperCase()
      }
    })

    return { roomId: room.id }
  }

  static async openOrCreateTrainingGroupRoom(currentUserId: string, trainingId: string) {
    const cleanTrainingId = trainingId.trim()
    if (!cleanTrainingId) {
      throw new ChatServiceError('ID pelatihan wajib diisi.', 400)
    }

    const user = await prisma.user.findUnique({
      where: { id: currentUserId },
      select: {
        roles: {
          include: { role: { select: { name: true, isActive: true } } }
        }
      }
    })

    const roleNames =
      user?.roles.filter(r => r.role.isActive).map(r => r.role.name.toUpperCase()) ?? []
    const isAdminOrStaff = roleNames.some(r =>
      ['ADMIN', 'SUPER_ADMIN', 'STAFF', 'PEGAWAI'].includes(r)
    )

    if (!isAdminOrStaff) {
      const hasAccess = await prisma.training.findFirst({
        where: {
          id: cleanTrainingId,
          deletedAt: null,
          OR: [
            { instructors: { some: { trainerProfile: { userId: currentUserId } } } },
            { participants: { some: { userId: currentUserId } } },
            {
              registrations: {
                some: { userId: currentUserId, registrationStatus: 'APPROVED' }
              }
            }
          ]
        },
        select: { id: true }
      })

      if (!hasAccess) {
        throw new ChatServiceError('Anda tidak terdaftar pada pelatihan ini.', 403)
      }
    }

    const room = await this.syncTrainingRoomMembers(cleanTrainingId)
    if (!room) {
      throw new ChatServiceError('Pelatihan tidak ditemukan.', 404)
    }

    return { roomId: room.id }
  }

  static async getRoomMessages(
    userId: string,
    roomId: string,
    options?: { limit?: number; beforeId?: string | null }
  ): Promise<{ messages: ChatMessageItem[]; hasMore: boolean }> {
    const membership = await prisma.chatRoomMember.findUnique({
      where: { roomId_userId: { roomId, userId } },
      include: {
        room: {
          select: { id: true, deletedAt: true }
        }
      }
    })

    if (!membership || membership.leftAt !== null || membership.room.deletedAt !== null) {
      throw new ChatServiceError('Anda tidak memiliki akses ke ruang percakapan ini.', 403)
    }

    const limit = Math.min(Math.max(options?.limit ?? 60, 10), 120)

    let beforeCreatedAt: Date | null = null
    if (options?.beforeId) {
      const anchor = await prisma.chatMessage.findFirst({
        where: { id: options.beforeId, roomId },
        select: { createdAt: true }
      })
      beforeCreatedAt = anchor?.createdAt ?? null
    }

    const rawDesc = await prisma.chatMessage.findMany({
      where: {
        roomId,
        deletedAt: null,
        ...(beforeCreatedAt ? { createdAt: { lt: beforeCreatedAt } } : {})
      },
      orderBy: { createdAt: 'desc' },
      take: limit + 1,
      include: {
        sender: {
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
        },
        replyTo: {
          select: {
            id: true,
            body: true,
            type: true,
            attachmentName: true,
            deletedAt: true,
            sender: { select: { fullName: true } }
          }
        },
        receipts: {
          select: {
            userId: true,
            deliveredAt: true,
            readAt: true
          }
        }
      }
    })

    const hasMore = rawDesc.length > limit
    const messages = (hasMore ? rawDesc.slice(0, limit) : rawDesc).reverse()

    if (!options?.beforeId) {
      const now = new Date()
      const latestMessage = messages[messages.length - 1] ?? null
      const unreadOtherIds = messages
        .filter(msg => msg.senderId !== userId)
        .map(msg => msg.id)

      await prisma.chatRoomMember.update({
        where: { id: membership.id },
        data: {
          lastReadAt: now,
          ...(latestMessage ? { lastReadMsgId: latestMessage.id } : {})
        }
      })

      if (unreadOtherIds.length > 0) {
        await prisma.chatMessageReceipt.updateMany({
          where: {
            messageId: { in: unreadOtherIds },
            userId,
            readAt: null
          },
          data: {
            deliveredAt: now,
            readAt: now
          }
        })
      }
    }

    return {
      hasMore,
      messages: messages.map(msg => {
        const senderRole = msg.sender ? resolvePrimaryRole(msg.sender.roles).roleLabel : 'Sistem'
        const otherReceipts = msg.receipts.filter(r => r.userId !== msg.senderId)
        const isRead = otherReceipts.some(r => r.readAt !== null)
        const isDelivered = isRead || otherReceipts.some(r => r.deliveredAt !== null)

        return {
          id: msg.id,
          roomId: msg.roomId,
          senderId: msg.senderId ?? null,
          senderName: msg.sender?.fullName ?? 'Sistem',
          senderAvatarUrl: msg.sender?.profile?.avatarUrl ?? null,
          senderRoleLabel: senderRole,
          type: msg.type,
          body: msg.body,
          attachmentUrl: msg.attachmentUrl ?? null,
          attachmentName: msg.attachmentName ?? null,
          attachmentMime: msg.attachmentMime ?? null,
          attachmentSize: msg.attachmentSize ?? null,
          replyTo:
            msg.replyTo && msg.replyTo.deletedAt === null
              ? {
                  id: msg.replyTo.id,
                  senderName: msg.replyTo.sender?.fullName ?? 'Sistem',
                  body: msg.replyTo.body,
                  type: msg.replyTo.type,
                  attachmentName: msg.replyTo.attachmentName
                }
              : null,
          createdAt: msg.createdAt.toISOString(),
          editedAt: msg.editedAt ? msg.editedAt.toISOString() : null,
          isOwn: msg.senderId === userId,
          isDelivered,
          isRead
        }
      })
    }
  }

  static async sendMessage(
    userId: string,
    roomId: string,
    input: {
      body?: string | null
      type?: 'TEXT' | 'IMAGE' | 'FILE'
      attachmentUrl?: string | null
      attachmentName?: string | null
      attachmentMime?: string | null
      attachmentSize?: number | null
      replyToId?: string | null
    }
  ): Promise<ChatMessageItem> {
    const membership = await prisma.chatRoomMember.findUnique({
      where: { roomId_userId: { roomId, userId } },
      include: {
        room: {
          select: {
            id: true,
            type: true,
            title: true,
            isReadOnly: true,
            deletedAt: true,
            members: {
              where: { leftAt: null },
              select: { userId: true }
            }
          }
        }
      }
    })

    if (!membership || membership.leftAt !== null || membership.room.deletedAt !== null) {
      throw new ChatServiceError('Anda tidak tergabung dalam ruang chat ini.', 403)
    }

    const canSend =
      membership.canSendMessage &&
      (!membership.room.isReadOnly ||
        membership.role === 'OWNER' ||
        membership.role === 'MODERATOR')

    if (!canSend) {
      throw new ChatServiceError('Anda tidak memiliki izin mengirim pesan di grup ini.', 403)
    }

    const cleanBody = input.body?.trim() || null
    const cleanAttachmentUrl = input.attachmentUrl?.trim() || null
    const messageType: 'TEXT' | 'IMAGE' | 'FILE' =
      input.type === 'IMAGE' || input.type === 'FILE' ? input.type : 'TEXT'

    if (!cleanBody && !cleanAttachmentUrl) {
      throw new ChatServiceError('Isi pesan atau lampiran tidak boleh kosong.', 400)
    }

    let validReplyToId: string | null = null
    if (input.replyToId?.trim()) {
      const targetReply = await prisma.chatMessage.findFirst({
        where: {
          id: input.replyToId.trim(),
          roomId,
          deletedAt: null
        },
        select: { id: true }
      })
      if (targetReply) {
        validReplyToId = targetReply.id
      }
    }

    const now = new Date()
    const preview = buildPreviewText({
      type: messageType,
      body: cleanBody,
      attachmentName: input.attachmentName,
      attachmentMime: input.attachmentMime
    })

    const created = await prisma.$transaction(async tx => {
      const message = await tx.chatMessage.create({
        data: {
          roomId,
          senderId: userId,
          type: messageType,
          body: cleanBody,
          attachmentUrl: cleanAttachmentUrl,
          attachmentName: input.attachmentName ?? null,
          attachmentMime: input.attachmentMime ?? null,
          attachmentSize: input.attachmentSize ?? null,
          replyToId: validReplyToId
        },
        include: {
          sender: {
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
          },
          replyTo: {
            select: {
              id: true,
              body: true,
              type: true,
              attachmentName: true,
              deletedAt: true,
              sender: { select: { fullName: true } }
            }
          }
        }
      })

      await tx.chatRoom.update({
        where: { id: roomId },
        data: {
          lastMessageAt: now,
          lastMessagePreview: preview
        }
      })

      await tx.chatRoomMember.update({
        where: { id: membership.id },
        data: {
          lastReadAt: now,
          lastReadMsgId: message.id
        }
      })

      const otherUserIds = membership.room.members
        .map(m => m.userId)
        .filter(id => id !== userId)

      if (otherUserIds.length > 0) {
        await tx.chatMessageReceipt.createMany({
          data: otherUserIds.map(uid => ({
            messageId: message.id,
            userId: uid,
            deliveredAt: now
          })),
          skipDuplicates: true
        })
      }

      return message
    })

    const senderRole = created.sender
      ? resolvePrimaryRole(created.sender.roles).roleLabel
      : 'Pengguna'
    const senderName = created.sender?.fullName ?? 'Pengguna'

    const recipientUserIds = membership.room.members
      .map(m => m.userId)
      .filter(id => id !== userId)

    if (recipientUserIds.length > 0) {
      const chatTitle =
        membership.room.type === 'TRAINING_GROUP'
          ? `Pesan di ${membership.room.title || 'Grup Pelatihan'}`
          : `Pesan Baru dari ${senderName}`
      const chatSubtitle =
        membership.room.type === 'TRAINING_GROUP' ? `${senderName}: ${preview}` : preview

      void NotificationService.create({
        scope: 'USERS',
        userIds: recipientUserIds,
        category: 'CHAT',
        title: chatTitle,
        subtitle: chatSubtitle,
        href: `/participant/chat?roomId=${created.roomId}`,
        hrefByPanel: {
          admin: `/admin/chat?roomId=${created.roomId}`,
          staff: `/staff/chat?roomId=${created.roomId}`,
          trainer: `/trainer/chat?roomId=${created.roomId}`,
          participant: `/participant/chat?roomId=${created.roomId}`,
          vendor: `/vendor/chat?roomId=${created.roomId}`
        },
        avatarIcon: 'tabler-message-circle',
        avatarColor: 'info'
      })
    }

    return {
      id: created.id,
      roomId: created.roomId,
      senderId: created.senderId ?? null,
      senderName,
      senderAvatarUrl: created.sender?.profile?.avatarUrl ?? null,
      senderRoleLabel: senderRole,
      type: created.type,
      body: created.body,
      attachmentUrl: created.attachmentUrl ?? null,
      attachmentName: created.attachmentName ?? null,
      attachmentMime: created.attachmentMime ?? null,
      attachmentSize: created.attachmentSize ?? null,
      replyTo:
        created.replyTo && created.replyTo.deletedAt === null
          ? {
              id: created.replyTo.id,
              senderName: created.replyTo.sender?.fullName ?? 'Sistem',
              body: created.replyTo.body,
              type: created.replyTo.type,
              attachmentName: created.replyTo.attachmentName
            }
          : null,
      createdAt: created.createdAt.toISOString(),
      editedAt: null,
      isOwn: true,
      isDelivered: membership.room.members.length > 1,
      isRead: false
    }
  }

  static async markRoomAsRead(userId: string, roomId: string) {
    const membership = await prisma.chatRoomMember.findUnique({
      where: { roomId_userId: { roomId, userId } }
    })

    if (!membership || membership.leftAt !== null) {
      throw new ChatServiceError('Akses ruang percakapan ditolak.', 403)
    }

    const latest = await prisma.chatMessage.findFirst({
      where: { roomId, deletedAt: null },
      orderBy: { createdAt: 'desc' },
      select: { id: true }
    })

    const now = new Date()

    await prisma.chatRoomMember.update({
      where: { id: membership.id },
      data: {
        lastReadAt: now,
        ...(latest ? { lastReadMsgId: latest.id } : {})
      }
    })

    await prisma.chatMessageReceipt.updateMany({
      where: {
        userId,
        readAt: null,
        message: {
          roomId,
          senderId: { not: userId },
          deletedAt: null
        }
      },
      data: {
        deliveredAt: now,
        readAt: now
      }
    })

    return { ok: true }
  }

  static async deleteMessage(userId: string, roomId: string, messageId: string) {
    const membership = await prisma.chatRoomMember.findUnique({
      where: { roomId_userId: { roomId, userId } }
    })

    if (!membership || membership.leftAt !== null) {
      throw new ChatServiceError('Akses ruang percakapan ditolak.', 403)
    }

    const message = await prisma.chatMessage.findFirst({
      where: { id: messageId, roomId, deletedAt: null },
      select: { id: true, senderId: true }
    })

    if (!message) {
      throw new ChatServiceError('Pesan tidak ditemukan.', 404)
    }

    const canDelete =
      message.senderId === userId ||
      membership.role === 'OWNER' ||
      membership.role === 'MODERATOR'

    if (!canDelete) {
      throw new ChatServiceError('Anda tidak dapat menghapus pesan ini.', 403)
    }

    const now = new Date()
    await prisma.chatMessage.update({
      where: { id: message.id },
      data: { deletedAt: now }
    })

    const latestRemaining = await prisma.chatMessage.findFirst({
      where: { roomId, deletedAt: null },
      orderBy: { createdAt: 'desc' },
      select: {
        type: true,
        body: true,
        attachmentName: true,
        attachmentMime: true,
        createdAt: true
      }
    })

    await prisma.chatRoom.update({
      where: { id: roomId },
      data: {
        lastMessageAt: latestRemaining?.createdAt ?? null,
        lastMessagePreview: latestRemaining
          ? buildPreviewText({
              type: latestRemaining.type,
              body: latestRemaining.body,
              attachmentName: latestRemaining.attachmentName,
              attachmentMime: latestRemaining.attachmentMime
            })
          : null
      }
    })

    return { deleted: true }
  }

  static async getUnreadCount(userId: string): Promise<number> {
    const memberships = await prisma.chatRoomMember.findMany({
      where: {
        userId,
        leftAt: null,
        room: { deletedAt: null }
      },
      select: {
        roomId: true,
        lastReadAt: true
      }
    })

    if (memberships.length === 0) return 0

    const counts = await Promise.all(
      memberships.map(m =>
        prisma.chatMessage.count({
          where: {
            roomId: m.roomId,
            deletedAt: null,
            senderId: { not: userId },
            ...(m.lastReadAt ? { createdAt: { gt: m.lastReadAt } } : {})
          }
        })
      )
    )

    return counts.reduce((sum, n) => sum + n, 0)
  }
}
