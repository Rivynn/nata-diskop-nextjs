import crypto from 'node:crypto'

import {
  AuditAction,
  ParticipantAttendanceStatus,
  RegistrationHistoryAction,
  RegistrationStatus,
  TrainingStatus
} from '@/generated/prisma/client'
import { prisma } from '@/libs/prisma'
import { NotificationService } from '@/services/notification.service'
import type { CatalogTrainingItem } from '@/views/participant/catalog/ParticipantCatalogGrid'

const FINISHED_REGISTRATION_STATUSES = new Set<RegistrationStatus>([
  RegistrationStatus.CANCELLED,
  RegistrationStatus.REJECTED
])

export function isEnrollmentStillActive(params: {
  trainingStatus: TrainingStatus
  attendanceStatus?: ParticipantAttendanceStatus | null
  registrationStatus?: RegistrationStatus | null
}): boolean {
  const { trainingStatus, attendanceStatus, registrationStatus } = params

  // Jika pelatihan sudah selesai atau dibatalkan, tidak mengunci pendaftaran baru
  if (
    trainingStatus === TrainingStatus.COMPLETED ||
    trainingStatus === TrainingStatus.CANCELLED
  ) {
    return false
  }

  // Jika kehadiran/kelulusan peserta pada pelatihan tersebut sudah COMPLETED atau CANCELLED
  if (
    attendanceStatus === ParticipantAttendanceStatus.COMPLETED ||
    attendanceStatus === ParticipantAttendanceStatus.CANCELLED
  ) {
    return false
  }

  // Jika pendaftaran ditolak atau dibatalkan, tidak mengunci pendaftaran baru
  if (registrationStatus && FINISHED_REGISTRATION_STATUSES.has(registrationStatus)) {
    return false
  }

  // Selain itu (misal: training OPEN/ONGOING, attendance REGISTERED/ATTENDED, atau registration PENDING/APPROVED/WAITLISTED)
  return true
}

export const ParticipantCatalogService = {
  async listForUser(userId: string) {
    const [trainings, participations, registrations] = await Promise.all([
      prisma.training.findMany({
        where: {
          deletedAt: null,
          isPublished: true,
          status: { not: TrainingStatus.DRAFT }
        },
        orderBy: [{ startDate: 'asc' }, { createdAt: 'desc' }],
        include: {
          category: {
            select: {
              id: true,
              name: true
            }
          },
          instructors: {
            orderBy: [{ isLead: 'desc' }, { assignedAt: 'asc' }],
            include: {
              trainerProfile: {
                include: {
                  user: {
                    select: {
                      id: true,
                      fullName: true,
                      deletedAt: true,
                      profile: {
                        select: {
                          avatarUrl: true
                        }
                      }
                    }
                  }
                }
              }
            }
          },
          _count: {
            select: {
              participants: true
            }
          }
        }
      }),
      prisma.trainingParticipant.findMany({
        where: { userId },
        select: {
          trainingId: true,
          attendanceStatus: true
        }
      }),
      prisma.trainingRegistration.findMany({
        where: { userId },
        select: {
          trainingId: true,
          registrationStatus: true
        }
      })
    ])

    const participationMap = new Map<string, ParticipantAttendanceStatus>()
    for (const p of participations) {
      participationMap.set(p.trainingId, p.attendanceStatus)
    }

    const registrationMap = new Map<string, RegistrationStatus>()
    for (const r of registrations) {
      registrationMap.set(r.trainingId, r.registrationStatus)
    }

    const items: CatalogTrainingItem[] = trainings.map(t => {
      const attendanceStatus = participationMap.get(t.id) ?? null
      const registrationStatus = registrationMap.get(t.id) ?? null
      const isEnrolled = Boolean(attendanceStatus || registrationStatus)

      const instructors = t.instructors
        .filter(rel => !rel.trainerProfile.user.deletedAt)
        .map(rel => ({
          id: rel.trainerProfile.id,
          fullName: rel.trainerProfile.user.fullName,
          specialization: rel.trainerProfile.specialization ?? null,
          avatarUrl: rel.trainerProfile.user.profile?.avatarUrl ?? null
        }))

      return {
        id: t.id,
        code: t.code,
        title: t.title,
        shortDescription: t.shortDescription,
        categoryName: t.category?.name ?? null,
        level: t.level,
        method: t.method,
        status: t.status,
        batchLabel: t.batchLabel,
        startDate: t.startDate ? t.startDate.toISOString() : null,
        endDate: t.endDate ? t.endDate.toISOString() : null,
        coverUrl: t.coverUrl,
        quota: t.quota,
        participantCount: t._count.participants,
        isEnrolled,
        enrollmentStatus: registrationStatus,
        attendanceStatus,
        instructors
      }
    })

    return {
      success: true as const,
      statusCode: 200,
      message: 'Katalog pelatihan berhasil dimuat.',
      data: items
    }
  },

  async enrollUser(userId: string, trainingId: string) {
    const cleanTrainingId = trainingId.trim()
    if (!cleanTrainingId) {
      return {
        success: false as const,
        statusCode: 400,
        message: 'ID pelatihan tidak valid.',
        data: undefined
      }
    }

    const [user, training] = await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, fullName: true, username: true, email: true }
      }),
      prisma.training.findFirst({
        where: {
          id: cleanTrainingId,
          deletedAt: null
        },
        include: {
          _count: {
            select: {
              participants: true
            }
          }
        }
      })
    ])

    if (!user) {
      return {
        success: false as const,
        statusCode: 404,
        message: 'Akun peserta tidak ditemukan.',
        data: undefined
      }
    }

    if (!training) {
      return {
        success: false as const,
        statusCode: 404,
        message: 'Pelatihan tidak ditemukan.',
        data: undefined
      }
    }

    if (!training.isPublished || !training.registrationOpen || training.status !== TrainingStatus.OPEN) {
      return {
        success: false as const,
        statusCode: 400,
        message: 'Pendaftaran untuk pelatihan ini sedang ditutup.',
        data: undefined
      }
    }

    const now = new Date()
    if (training.registrationStart && now < training.registrationStart) {
      return {
        success: false as const,
        statusCode: 400,
        message: 'Periode pendaftaran pelatihan ini belum dibuka.',
        data: undefined
      }
    }
    if (training.registrationEnd && now > training.registrationEnd) {
      return {
        success: false as const,
        statusCode: 400,
        message: 'Periode pendaftaran pelatihan ini sudah berakhir.',
        data: undefined
      }
    }

    // Cek apakah peserta sudah terdaftar di pelatihan ini
    const [existingParticipant, existingRegistration] = await Promise.all([
      prisma.trainingParticipant.findUnique({
        where: {
          trainingId_userId: {
            trainingId: cleanTrainingId,
            userId
          }
        }
      }),
      prisma.trainingRegistration.findUnique({
        where: {
          trainingId_userId: {
            trainingId: cleanTrainingId,
            userId
          }
        }
      })
    ])

    if (
      existingParticipant ||
      (existingRegistration && !FINISHED_REGISTRATION_STATUSES.has(existingRegistration.registrationStatus))
    ) {
      return {
        success: false as const,
        statusCode: 409,
        message: 'Kamu sudah terdaftar pada pelatihan ini.',
        data: undefined
      }
    }

    // Aturan utama: cek apakah peserta masih punya pelatihan yang belum selesai
    const [userParticipations, userRegistrations] = await Promise.all([
      prisma.trainingParticipant.findMany({
        where: { userId },
        include: {
          training: {
            select: {
              id: true,
              title: true,
              status: true
            }
          }
        }
      }),
      prisma.trainingRegistration.findMany({
        where: {
          userId,
          registrationStatus: {
            notIn: [RegistrationStatus.CANCELLED, RegistrationStatus.REJECTED]
          }
        },
        include: {
          training: {
            select: {
              id: true,
              title: true,
              status: true
            }
          }
        }
      })
    ])

    const regByTrainingId = new Map(userRegistrations.map(r => [r.trainingId, r]))
    const partByTrainingId = new Map(userParticipations.map(p => [p.trainingId, p]))

    let activeUnfinishedTitle: string | null = null

    for (const p of userParticipations) {
      const reg = regByTrainingId.get(p.trainingId)
      if (
        isEnrollmentStillActive({
          trainingStatus: p.training.status,
          attendanceStatus: p.attendanceStatus,
          registrationStatus: reg?.registrationStatus ?? null
        })
      ) {
        activeUnfinishedTitle = p.training.title
        break
      }
    }

    if (!activeUnfinishedTitle) {
      for (const r of userRegistrations) {
        const part = partByTrainingId.get(r.trainingId)
        if (
          isEnrollmentStillActive({
            trainingStatus: r.training.status,
            attendanceStatus: part?.attendanceStatus ?? null,
            registrationStatus: r.registrationStatus
          })
        ) {
          activeUnfinishedTitle = r.training.title
          break
        }
      }
    }

    if (activeUnfinishedTitle) {
      return {
        success: false as const,
        statusCode: 400,
        message: `Selesaikan terlebih dahulu pelatihan yang sedang berjalan (${activeUnfinishedTitle}) sebelum mendaftar pelatihan baru.`,
        data: undefined
      }
    }

    // Cek kuota peserta
    if (training.quota > 0 && training._count.participants >= training.quota) {
      return {
        success: false as const,
        statusCode: 400,
        message: 'Kuota peserta untuk pelatihan ini sudah penuh.',
        data: undefined
      }
    }

    const registrationCode = `REG-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${crypto
      .randomBytes(3)
      .toString('hex')
      .toUpperCase()}`

    const actorName = user.fullName || user.username || user.email || user.id

    const created = await prisma.$transaction(async tx => {
      const registration = await tx.trainingRegistration.upsert({
        where: {
          trainingId_userId: {
            trainingId: cleanTrainingId,
            userId
          }
        },
        create: {
          registrationCode,
          trainingId: cleanTrainingId,
          userId,
          registrationStatus: RegistrationStatus.PENDING
        },
        update: {
          registrationCode,
          registrationStatus: RegistrationStatus.PENDING,
          registeredAt: new Date(),
          reviewedAt: null,
          reviewedById: null,
          reviewedByName: null,
          rejectionReason: null
        }
      })

      await tx.trainingParticipant.upsert({
        where: {
          trainingId_userId: {
            trainingId: cleanTrainingId,
            userId
          }
        },
        create: {
          trainingId: cleanTrainingId,
          userId,
          attendanceStatus: ParticipantAttendanceStatus.REGISTERED
        },
        update: {
          attendanceStatus: ParticipantAttendanceStatus.REGISTERED
        }
      })

      await tx.registrationHistory.create({
        data: {
          registrationId: registration.id,
          action: RegistrationHistoryAction.SUBMITTED,
          previousStatus: existingRegistration?.registrationStatus ?? null,
          newStatus: RegistrationStatus.PENDING,
          description: `Peserta ${actorName} mengajukan pendaftaran pelatihan "${training.title}".`,
          changedById: userId,
          changedByName: actorName
        }
      })

      await tx.activityLog.create({
        data: {
          userId,
          actorName,
          activity: 'Pendaftaran Pelatihan',
          action: 'PARTICIPANT_TRAINING_ENROLLED',
          auditAction: AuditAction.CREATE,
          module: 'participant_catalog',
          description: `Peserta ${actorName} mendaftar pada pelatihan "${training.title}" (${training.code}).`,
          status: 'success',
          targetType: 'Training',
          targetId: training.id,
          targetName: training.title,
          metadata: {
            registrationId: registration.id,
            registrationCode: registration.registrationCode,
            trainingCode: training.code
          }
        }
      })

      return registration
    })

    void Promise.allSettled([
      NotificationService.create({
        scope: 'USER',
        userId,
        category: 'REGISTRATION',
        title: 'Pendaftaran Pelatihan Terkirim',
        subtitle: `Pendaftaran Anda pada "${training.title}" (${created.registrationCode}) sedang menunggu verifikasi petugas.`,
        href: '/participants/registrations',
        avatarIcon: 'tabler-send-2',
        avatarColor: 'info'
      }),
      NotificationService.notifyAdminsAndStaff({
        category: 'REGISTRATION',
        title: 'Pendaftaran Pelatihan Baru',
        subtitle: `${actorName} mendaftar pada pelatihan "${training.title}" (${created.registrationCode}).`,
        adminHref: '/admin/registrations',
        staffHref: '/staff/registrations',
        avatarIcon: 'tabler-user-plus',
        avatarColor: 'primary',
        excludeUserIds: [userId]
      })
    ])

    return {
      success: true as const,
      statusCode: 201,
      message: `Pendaftaran pelatihan "${training.title}" berhasil dikirim.`,
      data: {
        registrationId: created.id,
        registrationCode: created.registrationCode,
        enrollmentStatus: created.registrationStatus
      }
    }
  }
}
