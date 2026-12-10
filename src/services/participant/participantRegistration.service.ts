import { prisma } from '@/libs/prisma'

export type RegistrationDocItem = {
  id: string
  documentType: string
  documentName: string
  fileName: string
  fileUrl: string
  verificationStatus: 'PENDING' | 'APPROVED' | 'REJECTED'
  verificationNotes: string | null
  uploadedAt: string
  reviewedAt: string | null
}

export type RegistrationHistoryItem = {
  id: string
  action: string
  previousStatus: string | null
  newStatus: string | null
  description: string
  notes: string | null
  changedByName: string
  changedAt: string
}

export type RegistrationInstructorItem = {
  id: string
  fullName: string
  trainerCode: string | null
  specialization: string | null
  avatarUrl: string | null
  isLead: boolean
}

export type ParticipantRegistrationItem = {
  id: string
  registrationCode: string
  trainingId: string
  trainingCode: string
  trainingTitle: string
  shortDescription: string | null
  coverUrl: string | null
  batchLabel: string | null
  trainingStatus: string
  method: string
  level: string
  startDate: string | null
  endDate: string | null
  registrationStatus: 'PENDING' | 'APPROVED' | 'REJECTED' | 'WAITLISTED' | 'CANCELLED'
  registeredAt: string
  reviewedAt: string | null
  reviewedByName: string | null
  rejectionReason: string | null
  adminNotes: string | null
  instructors: RegistrationInstructorItem[]
  documents: RegistrationDocItem[]
  history: RegistrationHistoryItem[]
}

export type ParticipantRegistrationsPayload = {
  summary: {
    total: number
    pending: number
    approved: number
    rejectedOrCancelled: number
  }
  registrations: ParticipantRegistrationItem[]
}

export type ServiceResult<T> =
  | { success: true; statusCode: number; message?: string; data: T }
  | { success: false; statusCode: number; message: string }

export const ParticipantRegistrationService = {
  async getByUserId(userId: string): Promise<ServiceResult<ParticipantRegistrationsPayload>> {
    const cleanUserId = typeof userId === 'string' ? userId.trim() : ''

    if (!cleanUserId) {
      return { success: false, statusCode: 401, message: 'Sesi tidak valid.' }
    }

    const rows = await prisma.trainingRegistration.findMany({
      where: {
        userId: cleanUserId,
        training: {
          deletedAt: null
        }
      },
      orderBy: { registeredAt: 'desc' },
      select: {
        id: true,
        registrationCode: true,
        trainingId: true,
        registrationStatus: true,
        registeredAt: true,
        reviewedAt: true,
        reviewedByName: true,
        rejectionReason: true,
        adminNotes: true,
        training: {
          select: {
            code: true,
            title: true,
            shortDescription: true,
            coverUrl: true,
            batchLabel: true,
            status: true,
            method: true,
            level: true,
            startDate: true,
            endDate: true,
            instructors: {
              orderBy: [{ isLead: 'desc' }, { assignedAt: 'asc' }],
              select: {
                id: true,
                isLead: true,
                trainerProfile: {
                  select: {
                    trainerCode: true,
                    specialization: true,
                    user: {
                      select: {
                        fullName: true,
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
            }
          }
        },
        documents: {
          orderBy: { uploadedAt: 'desc' },
          select: {
            id: true,
            documentType: true,
            documentName: true,
            fileName: true,
            fileUrl: true,
            verificationStatus: true,
            verificationNotes: true,
            uploadedAt: true,
            reviewedAt: true
          }
        },
        history: {
          orderBy: { changedAt: 'desc' },
          select: {
            id: true,
            action: true,
            previousStatus: true,
            newStatus: true,
            description: true,
            notes: true,
            changedByName: true,
            changedAt: true
          }
        }
      }
    })

    const registrations: ParticipantRegistrationItem[] = rows.map(r => ({
      id: r.id,
      registrationCode: r.registrationCode,
      trainingId: r.trainingId,
      trainingCode: r.training.code,
      trainingTitle: r.training.title,
      shortDescription: r.training.shortDescription,
      coverUrl: r.training.coverUrl,
      batchLabel: r.training.batchLabel,
      trainingStatus: r.training.status,
      method: r.training.method,
      level: r.training.level,
      startDate: r.training.startDate ? r.training.startDate.toISOString() : null,
      endDate: r.training.endDate ? r.training.endDate.toISOString() : null,
      registrationStatus: r.registrationStatus,
      registeredAt: r.registeredAt.toISOString(),
      reviewedAt: r.reviewedAt ? r.reviewedAt.toISOString() : null,
      reviewedByName: r.reviewedByName,
      rejectionReason: r.rejectionReason,
      adminNotes: r.adminNotes,
      instructors: r.training.instructors.map(inst => ({
        id: inst.id,
        fullName: inst.trainerProfile.user.fullName,
        trainerCode: inst.trainerProfile.trainerCode,
        specialization: inst.trainerProfile.specialization,
        avatarUrl: inst.trainerProfile.user.profile?.avatarUrl ?? null,
        isLead: inst.isLead
      })),
      documents: r.documents.map(d => ({
        id: d.id,
        documentType: d.documentType,
        documentName: d.documentName,
        fileName: d.fileName,
        fileUrl: d.fileUrl,
        verificationStatus: d.verificationStatus,
        verificationNotes: d.verificationNotes,
        uploadedAt: d.uploadedAt.toISOString(),
        reviewedAt: d.reviewedAt ? d.reviewedAt.toISOString() : null
      })),
      history: r.history.map(h => ({
        id: h.id,
        action: h.action,
        previousStatus: h.previousStatus,
        newStatus: h.newStatus,
        description: h.description,
        notes: h.notes,
        changedByName: h.changedByName,
        changedAt: h.changedAt.toISOString()
      }))
    }))

    const summary = {
      total: registrations.length,
      pending: registrations.filter(item =>
        ['PENDING', 'WAITLISTED'].includes(item.registrationStatus)
      ).length,
      approved: registrations.filter(item => item.registrationStatus === 'APPROVED').length,
      rejectedOrCancelled: registrations.filter(item =>
        ['REJECTED', 'CANCELLED'].includes(item.registrationStatus)
      ).length
    }

    return {
      success: true,
      statusCode: 200,
      data: {
        summary,
        registrations
      }
    }
  },

  async cancelByUserId(
    userId: string,
    registrationId: string
  ): Promise<ServiceResult<{ id: string; status: 'CANCELLED' }>> {
    const cleanUserId = typeof userId === 'string' ? userId.trim() : ''
    const cleanRegId = typeof registrationId === 'string' ? registrationId.trim() : ''

    if (!cleanUserId) {
      return { success: false, statusCode: 401, message: 'Sesi tidak valid.' }
    }

    if (!cleanRegId) {
      return { success: false, statusCode: 400, message: 'ID pendaftaran tidak valid.' }
    }

    const reg = await prisma.trainingRegistration.findFirst({
      where: {
        id: cleanRegId,
        userId: cleanUserId
      },
      select: {
        id: true,
        registrationCode: true,
        registrationStatus: true,
        user: {
          select: { fullName: true }
        }
      }
    })

    if (!reg) {
      return { success: false, statusCode: 404, message: 'Data pendaftaran tidak ditemukan.' }
    }

    if (!['PENDING', 'WAITLISTED'].includes(reg.registrationStatus)) {
      return {
        success: false,
        statusCode: 400,
        message: 'Hanya pendaftaran yang masih menunggu ACC atau daftar tunggu yang bisa dibatalkan.'
      }
    }

    const prevStatus = reg.registrationStatus

    await prisma.$transaction(async tx => {
      await tx.trainingRegistration.update({
        where: { id: reg.id },
        data: {
          registrationStatus: 'CANCELLED'
        }
      })

      await tx.registrationHistory.create({
        data: {
          registrationId: reg.id,
          action: 'CANCELLED',
          previousStatus: prevStatus,
          newStatus: 'CANCELLED',
          description: `Pendaftaran ${reg.registrationCode} dibatalkan oleh peserta.`,
          changedById: cleanUserId,
          changedByName: reg.user.fullName || 'Peserta'
        }
      })
    })

    return {
      success: true,
      statusCode: 200,
      message: 'Pendaftaran berhasil dibatalkan.',
      data: { id: reg.id, status: 'CANCELLED' }
    }
  }
}
