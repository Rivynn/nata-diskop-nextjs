import {
  RegistrationHistoryAction as DbHistoryAction,
  RegistrationStatus as DbRegistrationStatus,
  DocumentVerificationStatus as DbDocStatus,
  type PrismaClient
} from '@/generated/prisma/client'
import type {
  DocumentVerificationStatus,
  RegistrationHistoryAction,
  RegistrationHistoryType,
  RegistrationStatus,
  TrainingRegistrationTableType
} from '@/types/apps/registrationTypes'
import { ActivityLogService } from '@/services/activity-log.service'
import { NotificationService } from '@/services/notification.service'

export class RegistrationServiceError extends Error {
  statusCode: number

  constructor(message: string, statusCode = 400) {
    super(message)
    this.name = 'RegistrationServiceError'
    this.statusCode = statusCode
  }
}

export function toUiRegistrationStatus(
  status?: DbRegistrationStatus | string | null
): RegistrationStatus {
  const upper = String(status || 'PENDING').toUpperCase()
  if (upper === 'APPROVED') return 'approved'
  if (upper === 'REJECTED') return 'rejected'
  if (upper === 'WAITLISTED') return 'waitlisted'
  if (upper === 'CANCELLED') return 'cancelled'
  return 'pending'
}

export function toDbRegistrationStatus(
  status?: string | null
): DbRegistrationStatus {
  const lower = String(status || 'pending').toLowerCase()
  if (lower === 'approved') return DbRegistrationStatus.APPROVED
  if (lower === 'rejected') return DbRegistrationStatus.REJECTED
  if (lower === 'waitlisted') return DbRegistrationStatus.WAITLISTED
  if (lower === 'cancelled') return DbRegistrationStatus.CANCELLED
  return DbRegistrationStatus.PENDING
}

function toUiDocStatus(
  status?: DbDocStatus | string | null
): DocumentVerificationStatus {
  const upper = String(status || 'PENDING').toUpperCase()
  if (upper === 'APPROVED') return 'approved'
  if (upper === 'REJECTED') return 'rejected'
  return 'pending'
}

function toUiHistoryAction(
  action?: DbHistoryAction | string | null
): RegistrationHistoryAction {
  const map: Record<string, RegistrationHistoryAction> = {
    SUBMITTED: 'submitted',
    APPROVED: 'approved',
    REJECTED: 'rejected',
    CANCELLED: 'cancelled',
    WAITLISTED: 'waitlisted',
    DOCUMENT_APPROVED: 'document_approved',
    DOCUMENT_REJECTED: 'document_rejected',
    NOTE_ADDED: 'note_added',
    STATUS_CHANGED: 'status_changed'
  }
  return map[String(action || '').toUpperCase()] ?? 'status_changed'
}

function toDbHistoryAction(action: string): DbHistoryAction {
  const upper = action.toUpperCase()
  if (upper in DbHistoryAction) {
    return DbHistoryAction[upper as keyof typeof DbHistoryAction]
  }
  return DbHistoryAction.STATUS_CHANGED
}

export async function listTrainingRegistrationsService(
  prisma: PrismaClient
): Promise<TrainingRegistrationTableType[]> {
  const rows = await prisma.trainingRegistration.findMany({
    where: {
      training: {
        deletedAt: null
      },
      user: {
        deletedAt: null
      }
    },
    orderBy: { registeredAt: 'desc' },
    include: {
      training: {
        select: {
          id: true,
          code: true,
          title: true,
          batchLabel: true
        }
      },
      user: {
        select: {
          id: true,
          publicId: true,
          fullName: true,
          email: true,
          profile: {
            select: {
              phone: true,
              nik: true,
              avatarUrl: true
            }
          },
          participantProfile: {
            select: {
              participantCode: true
            }
          }
        }
      },
      documents: {
        orderBy: { uploadedAt: 'desc' }
      },
      history: {
        orderBy: { changedAt: 'asc' }
      }
    }
  })

  return rows.map(reg => ({
    id: reg.id,
    registrationCode: reg.registrationCode,
    trainingId: reg.trainingId,
    trainingCode: reg.training?.code ?? null,
    trainingName: reg.training?.title ?? '-',
    trainingBatch: reg.training?.batchLabel ?? null,
    participant: {
      id: reg.user.id,
      publicId: reg.user.publicId,
      participantCode: reg.user.participantProfile?.participantCode ?? null,
      fullName: reg.user.fullName,
      email: reg.user.email ?? null,
      phone: reg.user.profile?.phone ?? null,
      nik: reg.user.profile?.nik ?? null,
      avatar: reg.user.profile?.avatarUrl ?? null
    },
    registrationStatus: toUiRegistrationStatus(reg.registrationStatus),
    registeredAt: reg.registeredAt.toISOString(),
    reviewedAt: reg.reviewedAt ? reg.reviewedAt.toISOString() : null,
    reviewedById: reg.reviewedById ?? null,
    reviewedByName: reg.reviewedByName ?? null,
    rejectionReason: reg.rejectionReason ?? null,
    adminNotes: reg.adminNotes ?? null,
    documents: (reg.documents ?? []).map(doc => ({
      id: doc.id,
      registrationId: doc.registrationId,
      documentType: doc.documentType,
      documentName: doc.documentName,
      fileName: doc.fileName,
      fileUrl: doc.fileUrl,
      verificationStatus: toUiDocStatus(doc.verificationStatus),
      verificationNotes: doc.verificationNotes ?? null,
      uploadedAt: doc.uploadedAt.toISOString(),
      reviewedAt: doc.reviewedAt ? doc.reviewedAt.toISOString() : null,
      reviewedById: doc.reviewedById ?? null
    })),
    history: (reg.history ?? []).map(
      (h): RegistrationHistoryType => ({
        id: h.id,
        registrationId: h.registrationId,
        action: toUiHistoryAction(h.action),
        previousStatus: h.previousStatus
          ? toUiRegistrationStatus(h.previousStatus)
          : null,
        newStatus: h.newStatus ? toUiRegistrationStatus(h.newStatus) : null,
        description: h.description,
        notes: h.notes ?? null,
        changedById: h.changedById ?? null,
        changedByName: h.changedByName,
        changedAt: h.changedAt.toISOString()
      })
    ),
    createdAt: reg.createdAt.toISOString(),
    updatedAt: reg.updatedAt.toISOString()
  }))
}

export async function updateTrainingRegistrationDecisionService(
  prisma: PrismaClient,
  registrationId: string,
  payload: {
    action: string
    description: string
    newStatus?: string
    notes?: string
    rejectionReason?: string
    actorId?: string | null
    actorName?: string | null
  }
) {
  const reg = await prisma.trainingRegistration.findUnique({
    where: { id: registrationId },
    include: {
      user: { select: { id: true, fullName: true } },
      training: { select: { id: true, title: true, code: true } }
    }
  })

  if (!reg) {
    throw new RegistrationServiceError(
      'Data pendaftaran pelatihan tidak ditemukan.',
      404
    )
  }

  const now = new Date()
  const actorName = payload.actorName?.trim() || 'Administrator'
  const dbAction = toDbHistoryAction(payload.action)
  const prevDbStatus = reg.registrationStatus
  const nextDbStatus = payload.newStatus
    ? toDbRegistrationStatus(payload.newStatus)
    : prevDbStatus

  const result = await prisma.$transaction(async tx => {
    const updatedReg = await tx.trainingRegistration.update({
      where: { id: registrationId },
      data: {
        ...(payload.newStatus ? { registrationStatus: nextDbStatus } : {}),
        ...(payload.newStatus
          ? {
            reviewedAt: now,
            reviewedById: payload.actorId ?? null,
            reviewedByName: actorName
          }
          : {}),
        ...(payload.rejectionReason !== undefined
          ? { rejectionReason: payload.rejectionReason }
          : {}),
        ...(dbAction === DbHistoryAction.NOTE_ADDED && payload.notes !== undefined
          ? { adminNotes: payload.notes }
          : {})
      }
    })

    // Jika disetujui (APPROVED), pastikan peserta juga tercatat di TrainingParticipant
    if (
      payload.newStatus &&
      nextDbStatus === DbRegistrationStatus.APPROVED
    ) {
      await tx.trainingParticipant.upsert({
        where: {
          trainingId_userId: {
            trainingId: reg.trainingId,
            userId: reg.userId
          }
        },
        create: {
          trainingId: reg.trainingId,
          userId: reg.userId
        },
        update: {}
      })
    }

    const createdHistory = await tx.registrationHistory.create({
      data: {
        registrationId,
        action: dbAction,
        previousStatus: payload.newStatus ? prevDbStatus : null,
        newStatus: payload.newStatus ? nextDbStatus : null,
        description: payload.description,
        notes: payload.notes ?? null,
        changedById: payload.actorId ?? null,
        changedByName: actorName,
        changedAt: now
      }
    })

    return { updatedReg, createdHistory }
  })

  const statusAction =
    payload.newStatus && nextDbStatus === DbRegistrationStatus.APPROVED
      ? 'approve'
      : payload.newStatus && nextDbStatus === DbRegistrationStatus.REJECTED
        ? 'reject'
        : 'update'

  const notifTitle =
    payload.newStatus && nextDbStatus === DbRegistrationStatus.APPROVED
      ? 'Pendaftaran Pelatihan Disetujui'
      : payload.newStatus && nextDbStatus === DbRegistrationStatus.REJECTED
        ? 'Pendaftaran Pelatihan Ditolak'
        : payload.newStatus && nextDbStatus === DbRegistrationStatus.WAITLISTED
          ? 'Masuk Daftar Tunggu Pelatihan'
          : 'Pembaruan Pendaftaran Pelatihan'

  const notifColor =
    payload.newStatus && nextDbStatus === DbRegistrationStatus.APPROVED
      ? 'success'
      : payload.newStatus && nextDbStatus === DbRegistrationStatus.REJECTED
        ? 'error'
        : payload.newStatus && nextDbStatus === DbRegistrationStatus.WAITLISTED
          ? 'warning'
          : 'info'

  void Promise.allSettled([
    ActivityLogService.record({
      userId: payload.actorId ?? null,
      actorName,
      activity: notifTitle,
      action: statusAction,
      module: 'TRAINING_REGISTRATION',
      description: payload.description,
      reason: payload.rejectionReason ?? payload.notes ?? null,
      targetType: 'TrainingRegistration',
      targetId: reg.id,
      targetName: `${reg.user.fullName} — ${reg.training.title}`,
      metadata: {
        trainingId: reg.trainingId,
        trainingCode: reg.training.code,
        participantUserId: reg.userId,
        previousStatus: prevDbStatus,
        newStatus: nextDbStatus
      }
    }),
    NotificationService.create({
      scope: 'USER',
      userId: reg.userId,
      category: 'REGISTRATION',
      title: notifTitle,
      subtitle: `${reg.training.title} (${reg.registrationCode}): ${payload.rejectionReason?.trim() || payload.notes?.trim() || payload.description}`,
      href:
        nextDbStatus === DbRegistrationStatus.APPROVED
          ? `/participants/trainings/${reg.trainingId}`
          : '/participants/registrations',
      avatarIcon:
        nextDbStatus === DbRegistrationStatus.APPROVED
          ? 'tabler-circle-check'
          : nextDbStatus === DbRegistrationStatus.REJECTED
            ? 'tabler-circle-x'
            : 'tabler-clipboard-check',
      avatarColor: notifColor
    })
  ])

  return {
    id: result.updatedReg.id,
    registrationStatus: toUiRegistrationStatus(
      result.updatedReg.registrationStatus
    ),
    reviewedAt: result.updatedReg.reviewedAt
      ? result.updatedReg.reviewedAt.toISOString()
      : null,
    reviewedById: result.updatedReg.reviewedById ?? null,
    reviewedByName: result.updatedReg.reviewedByName ?? null,
    rejectionReason: result.updatedReg.rejectionReason ?? null,
    adminNotes: result.updatedReg.adminNotes ?? null,
    updatedAt: result.updatedReg.updatedAt.toISOString(),
    historyItem: {
      id: result.createdHistory.id,
      registrationId: result.createdHistory.registrationId,
      action: toUiHistoryAction(result.createdHistory.action),
      previousStatus: result.createdHistory.previousStatus
        ? toUiRegistrationStatus(result.createdHistory.previousStatus)
        : null,
      newStatus: result.createdHistory.newStatus
        ? toUiRegistrationStatus(result.createdHistory.newStatus)
        : null,
      description: result.createdHistory.description,
      notes: result.createdHistory.notes ?? null,
      changedById: result.createdHistory.changedById ?? null,
      changedByName: result.createdHistory.changedByName,
      changedAt: result.createdHistory.changedAt.toISOString()
    }
  }
}
