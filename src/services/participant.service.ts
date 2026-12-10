import crypto from 'node:crypto'

import bcrypt from 'bcryptjs'

import {
  PanelType,
  ParticipantVerificationStatus,
  UserStatus,
  type PrismaClient
} from '@/generated/prisma/client'
import type {
  ParticipantListItemType,
  ParticipantVerificationLabel
} from '@/types/apps/participantTypes'
import { ActivityLogService } from '@/services/activity-log.service'
import { NotificationService } from '@/services/notification.service'

export class ParticipantServiceError extends Error {
  statusCode: number

  constructor(message: string, statusCode = 400) {
    super(message)
    this.name = 'ParticipantServiceError'
    this.statusCode = statusCode
  }
}

export function normalizeVerificationStatus(
  raw?: string | null,
  fallbackUserStatus?: UserStatus | string | null
): ParticipantVerificationLabel {
  const upper = String(raw || '')
    .trim()
    .toUpperCase()

  if (upper === 'VERIFIED' || upper === 'TERVERIFIKASI') return 'VERIFIED'
  if (upper === 'REJECTED' || upper === 'DITOLAK') return 'REJECTED'
  if (upper === 'PENDING' || upper === 'BELUM DIVERIFIKASI') return 'PENDING'

  if (String(fallbackUserStatus || '').toUpperCase() === 'ACTIVE') {
    return 'VERIFIED'
  }

  return 'PENDING'
}

function toDbVerificationStatus(
  status: ParticipantVerificationLabel
): ParticipantVerificationStatus {
  if (status === 'VERIFIED') return ParticipantVerificationStatus.VERIFIED
  if (status === 'REJECTED') return ParticipantVerificationStatus.REJECTED
  return ParticipantVerificationStatus.PENDING
}

function mapUserAccountStatus(
  raw?: UserStatus | string | null
): 'ACTIVE' | 'PENDING' | 'INACTIVE' | 'SUSPENDED' {
  const upper = String(raw || '')
    .trim()
    .toUpperCase()
  if (upper === 'ACTIVE') return 'ACTIVE'
  if (upper === 'INACTIVE') return 'INACTIVE'
  if (upper === 'SUSPENDED') return 'SUSPENDED'
  return 'PENDING'
}

export async function listAllParticipantsService(
  prisma: PrismaClient
): Promise<ParticipantListItemType[]> {
  const users = await prisma.user.findMany({
    where: {
      deletedAt: null,
      OR: [
        { participantProfile: { isNot: null } },
        {
          roles: {
            some: {
              role: {
                is: {
                  name: {
                    in: ['PARTICIPANT', 'PESERTA', 'participant', 'peserta']
                  }
                }
              }
            }
          }
        }
      ]
    },
    orderBy: { createdAt: 'desc' },
    include: {
      profile: true,
      participantProfile: true
    }
  })

  return users.map(user => {
    const pp = user.participantProfile
    const prof = user.profile

    const verificationStatus = normalizeVerificationStatus(
      pp?.verificationStatus,
      user.status
    )

    return {
      id: user.id,
      publicId: user.publicId,
      participantCode: pp?.participantCode ?? null,
      fullName: user.fullName,
      username: user.username ?? null,
      email: user.email ?? null,
      phone: prof?.phone ?? null,
      nik: prof?.nik ?? null,
      avatarUrl: prof?.avatarUrl ?? null,
      institution: pp?.institution ?? null,
      education: pp?.education ?? null,
      major: pp?.major ?? null,
      graduationYear: pp?.graduationYear ?? null,
      occupation: pp?.occupation ?? null,
      businessName: pp?.businessName ?? null,
      businessField: pp?.businessField ?? null,
      interest: pp?.interest ?? null,
      purpose: pp?.purpose ?? null,
      motivation: pp?.motivation ?? null,
      batchLabel: pp?.batchLabel ?? null,
      notes: pp?.notes ?? null,
      verificationStatus,
      verificationNotes: pp?.verificationNotes ?? null,
      verifiedAt: pp?.verifiedAt ? pp.verifiedAt.toISOString() : null,
      userStatus: mapUserAccountStatus(user.status),
      isActive: Boolean(user.isActive),
      createdAt: user.createdAt.toISOString(),
      updatedAt: user.updatedAt.toISOString()
    }
  })
}

export async function verifyParticipantService(
  prisma: PrismaClient,
  idOrPublicId: string,
  payload: {
    verificationStatus: string
    verificationNotes?: string | null
    activateAccount?: boolean
  },
  actorUserId?: string | null
) {
  const cleanId = idOrPublicId.trim()
  if (!cleanId) {
    throw new ParticipantServiceError('ID peserta tidak valid.', 400)
  }

  const user = await prisma.user.findFirst({
    where: {
      deletedAt: null,
      OR: [{ id: cleanId }, { publicId: cleanId }]
    },
    include: {
      participantProfile: true
    }
  })

  if (!user) {
    throw new ParticipantServiceError('Akun peserta tidak ditemukan.', 404)
  }

  const nextStatus = normalizeVerificationStatus(payload.verificationStatus)
  const dbStatus = toDbVerificationStatus(nextStatus)
  const now = new Date()

  const shouldActivate =
    typeof payload.activateAccount === 'boolean'
      ? payload.activateAccount
      : nextStatus === 'VERIFIED'

  await prisma.$transaction(async tx => {
    await tx.participantProfile.upsert({
      where: { userId: user.id },
      create: {
        userId: user.id,
        verificationStatus: dbStatus,
        verificationNotes: payload.verificationNotes?.trim() || null,
        verifiedAt: nextStatus === 'VERIFIED' ? now : null
      },
      update: {
        verificationStatus: dbStatus,
        ...(payload.verificationNotes !== undefined
          ? { verificationNotes: payload.verificationNotes?.trim() || null }
          : {}),
        verifiedAt: nextStatus === 'VERIFIED' ? now : null
      }
    })

    if (nextStatus === 'VERIFIED' && shouldActivate) {
      await tx.user.update({
        where: { id: user.id },
        data: {
          isActive: true,
          status: UserStatus.ACTIVE,
          updatedById: actorUserId || null
        }
      })
    } else if (actorUserId) {
      await tx.user.update({
        where: { id: user.id },
        data: { updatedById: actorUserId }
      })
    }
  })

  const notifTitle =
    nextStatus === 'VERIFIED'
      ? 'Akun Peserta Terverifikasi'
      : nextStatus === 'REJECTED'
        ? 'Verifikasi Akun Ditolak'
        : 'Status Verifikasi Diperbarui'

  void Promise.allSettled([
    ActivityLogService.record({
      userId: actorUserId || null,
      activity: notifTitle,
      action:
        nextStatus === 'VERIFIED'
          ? 'verify'
          : nextStatus === 'REJECTED'
            ? 'reject'
            : 'update',
      module: 'PARTICIPANT',
      description: `Status verifikasi akun peserta ${user.fullName} diubah menjadi ${nextStatus}.`,
      reason: payload.verificationNotes?.trim() || null,
      targetType: 'User',
      targetId: user.id,
      targetName: user.fullName,
      metadata: {
        verificationStatus: nextStatus,
        activatedAccount: nextStatus === 'VERIFIED' && shouldActivate
      }
    }),
    NotificationService.create({
      scope: 'USER',
      userId: user.id,
      category: 'VERIFICATION',
      title: notifTitle,
      subtitle:
        nextStatus === 'VERIFIED'
          ? 'Selamat! Akun peserta Anda telah diverifikasi dan aktif untuk mengikuti pelatihan.'
          : payload.verificationNotes?.trim() ||
            'Status verifikasi akun Anda telah diperbarui oleh petugas.',
      href: '/participants/profile',
      avatarIcon:
        nextStatus === 'VERIFIED'
          ? 'tabler-shield-check'
          : nextStatus === 'REJECTED'
            ? 'tabler-shield-x'
            : 'tabler-shield-cog',
      avatarColor:
        nextStatus === 'VERIFIED'
          ? 'success'
          : nextStatus === 'REJECTED'
            ? 'error'
            : 'warning'
    })
  ])

  return {
    id: user.id,
    verificationStatus: nextStatus,
    verifiedAt: nextStatus === 'VERIFIED' ? now.toISOString() : null
  }
}

export async function deleteParticipantService(
  prisma: PrismaClient,
  idOrPublicId: string,
  actorUserId?: string | null
) {
  const cleanId = idOrPublicId.trim()
  if (!cleanId) {
    throw new ParticipantServiceError('ID peserta tidak valid.', 400)
  }

  const user = await prisma.user.findFirst({
    where: {
      deletedAt: null,
      OR: [{ id: cleanId }, { publicId: cleanId }]
    }
  })

  if (!user) {
    throw new ParticipantServiceError('Akun peserta tidak ditemukan.', 404)
  }

  await prisma.user.update({
    where: { id: user.id },
    data: {
      isActive: false,
      status: UserStatus.INACTIVE,
      deletedAt: new Date(),
      deletedById: actorUserId || null,
      updatedById: actorUserId || null
    }
  })

  void ActivityLogService.record({
    userId: actorUserId || null,
    activity: 'Menghapus Akun Peserta',
    action: 'delete',
    module: 'PARTICIPANT',
    description: `Akun peserta ${user.fullName} dinonaktifkan / dihapus.`,
    targetType: 'User',
    targetId: user.id,
    targetName: user.fullName
  })

  return { id: user.id }
}

export type ParticipantUpsertInput = {
  fullName?: string
  username?: string
  email?: string | null
  password?: string
  phone?: string | null
  nik?: string | null
  address?: string | null
  education?: string | null
  institution?: string | null
  major?: string | null
  graduationYear?: string | null
  occupation?: string | null
  businessName?: string | null
  businessField?: string | null
  verificationStatus?: string | null
  notes?: string | null
}

function generateParticipantCode(): string {
  const year = new Date().getFullYear()
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase()
  return `PST-${year}-${rand}`
}

export async function createParticipantService(
  prisma: PrismaClient,
  input: ParticipantUpsertInput,
  actorUserId?: string | null
): Promise<ParticipantListItemType> {
  const fullName = String(input.fullName || '').trim()
  const username = String(input.username || '')
    .trim()
    .toLowerCase()
  const email = input.email ? String(input.email).trim().toLowerCase() : null
  const password = String(input.password || '')
  const nik = input.nik ? String(input.nik).replace(/\D/g, '') : null
  const phone = input.phone ? String(input.phone).trim() : null

  if (!fullName || fullName.length < 3) {
    throw new ParticipantServiceError('Nama lengkap peserta minimal 3 karakter.', 400)
  }

  if (!username || username.length < 4 || !/^[a-z0-9._]+$/.test(username)) {
    throw new ParticipantServiceError(
      'Username minimal 4 karakter dan hanya berisi huruf kecil, angka, titik, atau underscore.',
      400
    )
  }

  if (!password || password.length < 8) {
    throw new ParticipantServiceError('Kata sandi minimal 8 karakter.', 400)
  }

  if (nik && nik.length !== 16) {
    throw new ParticipantServiceError('NIK harus terdiri dari 16 digit angka.', 400)
  }

  const existingUser = await prisma.user.findFirst({
    where: {
      deletedAt: null,
      OR: [{ username }, ...(email ? [{ email }] : [])]
    },
    select: { id: true, username: true, email: true }
  })

  if (existingUser) {
    throw new ParticipantServiceError(
      existingUser.username === username
        ? 'Username sudah digunakan akun lain.'
        : 'Email sudah digunakan akun lain.',
      409
    )
  }

  if (nik) {
    const existingNik = await prisma.profile.findFirst({
      where: { nik },
      select: { id: true }
    })
    if (existingNik) {
      throw new ParticipantServiceError('NIK sudah terdaftar pada akun lain.', 409)
    }
  }

  const verificationLabel = normalizeVerificationStatus(input.verificationStatus || 'VERIFIED')
  const dbVerStatus = toDbVerificationStatus(verificationLabel)
  const passwordHash = await bcrypt.hash(password, 10)
  const isVerified = verificationLabel === 'VERIFIED'
  const participantCode = generateParticipantCode()

  const created = await prisma.$transaction(async tx => {
    const participantRole = await tx.role.upsert({
      where: { name: 'PARTICIPANT' },
      update: { isActive: true },
      create: {
        name: 'PARTICIPANT',
        displayName: 'Peserta Pelatihan',
        panel: PanelType.PARTICIPANT,
        homePath: '/participant',
        isSystem: true,
        isActive: true
      }
    })

    return tx.user.create({
      data: {
        publicId: crypto.randomUUID(),
        fullName,
        username,
        email,
        passwordHash,
        passwordChangedAt: new Date(),
        status: isVerified ? UserStatus.ACTIVE : UserStatus.PENDING,
        isActive: isVerified,
        createdById: actorUserId || null,
        updatedById: actorUserId || null,
        roles: {
          create: {
            roleId: participantRole.id,
            assignedById: actorUserId || null
          }
        },
        profile: {
          create: {
            nik,
            phone,
            address: input.address?.trim() || null
          }
        },
        participantProfile: {
          create: {
            participantCode,
            education: input.education?.trim() || null,
            institution: input.institution?.trim() || null,
            major: input.major?.trim() || null,
            graduationYear: input.graduationYear?.trim() || null,
            occupation: input.occupation?.trim() || null,
            businessName: input.businessName?.trim() || null,
            businessField: input.businessField?.trim() || null,
            notes: input.notes?.trim() || null,
            verificationStatus: dbVerStatus,
            verifiedAt: isVerified ? new Date() : null
          }
        }
      },
      include: {
        profile: true,
        participantProfile: true
      }
    })
  })

  void ActivityLogService.record({
    userId: actorUserId || null,
    activity: 'Menambahkan Peserta Baru',
    action: 'create',
    module: 'PARTICIPANT',
    description: `Admin menambahkan peserta baru: ${created.fullName} (${participantCode}).`,
    targetType: 'User',
    targetId: created.id,
    targetName: created.fullName
  })

  const pp = created.participantProfile
  const prof = created.profile

  return {
    id: created.id,
    publicId: created.publicId,
    participantCode: pp?.participantCode ?? null,
    fullName: created.fullName,
    username: created.username ?? null,
    email: created.email ?? null,
    phone: prof?.phone ?? null,
    nik: prof?.nik ?? null,
    avatarUrl: prof?.avatarUrl ?? null,
    institution: pp?.institution ?? null,
    education: pp?.education ?? null,
    major: pp?.major ?? null,
    graduationYear: pp?.graduationYear ?? null,
    occupation: pp?.occupation ?? null,
    businessName: pp?.businessName ?? null,
    businessField: pp?.businessField ?? null,
    interest: pp?.interest ?? null,
    purpose: pp?.purpose ?? null,
    motivation: pp?.motivation ?? null,
    batchLabel: pp?.batchLabel ?? null,
    notes: pp?.notes ?? null,
    verificationStatus: verificationLabel,
    verificationNotes: pp?.verificationNotes ?? null,
    verifiedAt: pp?.verifiedAt ? pp.verifiedAt.toISOString() : null,
    userStatus: mapUserAccountStatus(created.status),
    isActive: Boolean(created.isActive),
    createdAt: created.createdAt.toISOString(),
    updatedAt: created.updatedAt.toISOString()
  }
}

export async function updateParticipantService(
  prisma: PrismaClient,
  idOrPublicId: string,
  input: ParticipantUpsertInput,
  actorUserId?: string | null
): Promise<ParticipantListItemType> {
  const cleanId = idOrPublicId.trim()
  if (!cleanId) {
    throw new ParticipantServiceError('ID peserta tidak valid.', 400)
  }

  const existing = await prisma.user.findFirst({
    where: {
      deletedAt: null,
      OR: [{ id: cleanId }, { publicId: cleanId }]
    },
    include: {
      profile: true,
      participantProfile: true
    }
  })

  if (!existing) {
    throw new ParticipantServiceError('Akun peserta tidak ditemukan.', 404)
  }

  const fullName =
    input.fullName !== undefined ? String(input.fullName).trim() : existing.fullName
  if (!fullName || fullName.length < 3) {
    throw new ParticipantServiceError('Nama lengkap peserta minimal 3 karakter.', 400)
  }

  const username =
    input.username !== undefined
      ? String(input.username).trim().toLowerCase()
      : existing.username
  const email =
    input.email !== undefined
      ? input.email
        ? String(input.email).trim().toLowerCase()
        : null
      : existing.email
  const nik =
    input.nik !== undefined
      ? input.nik
        ? String(input.nik).replace(/\D/g, '') || null
        : null
      : (existing.profile?.nik ?? null)
  const phone =
    input.phone !== undefined
      ? input.phone
        ? String(input.phone).trim()
        : null
      : (existing.profile?.phone ?? null)

  if (nik && nik.length !== 16) {
    throw new ParticipantServiceError('NIK harus terdiri dari 16 digit angka.', 400)
  }

  const newPassword = input.password ? String(input.password) : ''
  if (newPassword && newPassword.length < 8) {
    throw new ParticipantServiceError('Kata sandi baru minimal 8 karakter.', 400)
  }

  if (username || email) {
    const conflict = await prisma.user.findFirst({
      where: {
        id: { not: existing.id },
        deletedAt: null,
        OR: [...(username ? [{ username }] : []), ...(email ? [{ email }] : [])]
      },
      select: { id: true }
    })

    if (conflict) {
      throw new ParticipantServiceError('Username atau email sudah digunakan akun lain.', 409)
    }
  }

  if (nik) {
    const nikConflict = await prisma.profile.findFirst({
      where: {
        nik,
        userId: { not: existing.id }
      },
      select: { id: true }
    })

    if (nikConflict) {
      throw new ParticipantServiceError('NIK sudah terdaftar pada akun lain.', 409)
    }
  }

  const passwordHash = newPassword ? await bcrypt.hash(newPassword, 10) : undefined
  const nextVerLabel =
    input.verificationStatus !== undefined
      ? normalizeVerificationStatus(input.verificationStatus)
      : normalizeVerificationStatus(existing.participantProfile?.verificationStatus, existing.status)
  const dbVerStatus = toDbVerificationStatus(nextVerLabel)
  const isVerified = nextVerLabel === 'VERIFIED'

  const updated = await prisma.$transaction(async tx => {
    await tx.user.update({
      where: { id: existing.id },
      data: {
        fullName,
        ...(username ? { username } : {}),
        email,
        ...(passwordHash ? { passwordHash, passwordChangedAt: new Date() } : {}),
        ...(input.verificationStatus !== undefined
          ? {
            isActive: isVerified,
            status: isVerified ? UserStatus.ACTIVE : existing.status
          }
          : {}),
        updatedById: actorUserId || null
      }
    })

    await tx.profile.upsert({
      where: { userId: existing.id },
      create: {
        userId: existing.id,
        nik,
        phone,
        address: input.address?.trim() || null
      },
      update: {
        nik,
        phone,
        ...(input.address !== undefined ? { address: input.address?.trim() || null } : {})
      }
    })

    await tx.participantProfile.upsert({
      where: { userId: existing.id },
      create: {
        userId: existing.id,
        participantCode: generateParticipantCode(),
        education: input.education?.trim() || null,
        institution: input.institution?.trim() || null,
        major: input.major?.trim() || null,
        graduationYear: input.graduationYear?.trim() || null,
        occupation: input.occupation?.trim() || null,
        businessName: input.businessName?.trim() || null,
        businessField: input.businessField?.trim() || null,
        notes: input.notes?.trim() || null,
        verificationStatus: dbVerStatus,
        verifiedAt: isVerified ? new Date() : null
      },
      update: {
        ...(input.education !== undefined ? { education: input.education?.trim() || null } : {}),
        ...(input.institution !== undefined ? { institution: input.institution?.trim() || null } : {}),
        ...(input.major !== undefined ? { major: input.major?.trim() || null } : {}),
        ...(input.graduationYear !== undefined ? { graduationYear: input.graduationYear?.trim() || null } : {}),
        ...(input.occupation !== undefined ? { occupation: input.occupation?.trim() || null } : {}),
        ...(input.businessName !== undefined ? { businessName: input.businessName?.trim() || null } : {}),
        ...(input.businessField !== undefined ? { businessField: input.businessField?.trim() || null } : {}),
        ...(input.notes !== undefined ? { notes: input.notes?.trim() || null } : {}),
        ...(input.verificationStatus !== undefined
          ? {
            verificationStatus: dbVerStatus,
            verifiedAt: isVerified ? new Date() : null
          }
          : {})
      }
    })

    return tx.user.findUniqueOrThrow({
      where: { id: existing.id },
      include: { profile: true, participantProfile: true }
    })
  })

  void ActivityLogService.record({
    userId: actorUserId || null,
    activity: 'Memperbarui Data Peserta',
    action: 'update',
    module: 'PARTICIPANT',
    description: `Admin memperbarui data peserta: ${updated.fullName}.`,
    targetType: 'User',
    targetId: updated.id,
    targetName: updated.fullName
  })

  const pp = updated.participantProfile
  const prof = updated.profile

  return {
    id: updated.id,
    publicId: updated.publicId,
    participantCode: pp?.participantCode ?? null,
    fullName: updated.fullName,
    username: updated.username ?? null,
    email: updated.email ?? null,
    phone: prof?.phone ?? null,
    nik: prof?.nik ?? null,
    avatarUrl: prof?.avatarUrl ?? null,
    institution: pp?.institution ?? null,
    education: pp?.education ?? null,
    major: pp?.major ?? null,
    graduationYear: pp?.graduationYear ?? null,
    occupation: pp?.occupation ?? null,
    businessName: pp?.businessName ?? null,
    businessField: pp?.businessField ?? null,
    interest: pp?.interest ?? null,
    purpose: pp?.purpose ?? null,
    motivation: pp?.motivation ?? null,
    batchLabel: pp?.batchLabel ?? null,
    notes: pp?.notes ?? null,
    verificationStatus: normalizeVerificationStatus(pp?.verificationStatus, updated.status),
    verificationNotes: pp?.verificationNotes ?? null,
    verifiedAt: pp?.verifiedAt ? pp.verifiedAt.toISOString() : null,
    userStatus: mapUserAccountStatus(updated.status),
    isActive: Boolean(updated.isActive),
    createdAt: updated.createdAt.toISOString(),
    updatedAt: updated.updatedAt.toISOString()
  }
}
