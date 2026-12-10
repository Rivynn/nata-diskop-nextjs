// @ts-ignore
import {
  AuditAction,
  EngagementStatus,
  TrainerDocumentType,
  UserStatus,
  type PrismaClient
} from '@/generated/prisma/client'

export class InstructorDetailError extends Error {
  statusCode: number

  constructor(message: string, statusCode = 400) {
    super(message)
    this.name = 'InstructorDetailError'
    this.statusCode = statusCode
  }
}

function mapDocKey(type: TrainerDocumentType) {
  switch (type) {
    case TrainerDocumentType.KTP:
      return 'ktp'
    case TrainerDocumentType.IJAZAH:
      return 'ijazah'
    case TrainerDocumentType.KOMPETENSI:
      return 'kompetensi'
    case TrainerDocumentType.PELATIHAN:
      return 'pelatihan'
    default:
      return 'additional'
  }
}

export async function getInstructorDetailService(prisma: PrismaClient, instructorId: string) {
  const cleanId = instructorId?.trim()
  if (!cleanId) {
    throw new InstructorDetailError('ID pelatih tidak valid.', 400)
  }

  const trainer = await prisma.trainerProfile.findFirst({
    where: {
      OR: [{ id: cleanId }, { userId: cleanId }, { trainerCode: cleanId }],
      user: { deletedAt: null }
    },
    include: {
      user: {
        include: {
          profile: true,
          roles: {
            include: {
              role: {
                select: { id: true, name: true, displayName: true, panel: true }
              }
            }
          }
        }
      },
      vendor: {
        select: {
          id: true,
          vendorCode: true,
          companyName: true,
          industrySector: true,
          city: true,
          status: true
        }
      },
      organization: {
        select: {
          id: true,
          name: true,
          type: true,
          city: true,
          isActive: true
        }
      },
      expertises: {
        include: {
          expertise: {
            select: {
              id: true,
              name: true,
              slug: true,
              color: true,
              description: true
            }
          }
        },
        orderBy: [{ isPrimary: 'desc' }, { assignedAt: 'asc' }]
      },
      documents: {
        orderBy: { createdAt: 'desc' }
      },
      ratings: {
        where: { isVisible: true },
        orderBy: { createdAt: 'desc' },
        take: 20,
        include: {
          reviewer: {
            select: {
              id: true,
              fullName: true,
              profile: { select: { avatarUrl: true } }
            }
          },
          training: {
            select: { id: true, title: true, code: true }
          }
        }
      },
      trainingAssignments: {
        orderBy: { assignedAt: 'desc' },
        take: 20,
        include: {
          training: {
            select: {
              id: true,
              code: true,
              title: true,
              status: true,
              method: true,
              startDate: true,
              endDate: true,
              quota: true
            }
          }
        }
      }
    }
  })

  if (!trainer) {
    throw new InstructorDetailError('Data pelatih tidak ditemukan.', 404)
  }

  const profile = trainer.user.profile
  const isActive = trainer.user.isActive && trainer.user.status === UserStatus.ACTIVE

  const orgDisplay = trainer.vendor
    ? {
      id: trainer.vendor.id,
      source: 'vendor' as const,
      code: trainer.vendor.vendorCode,
      name: trainer.vendor.companyName,
      type: trainer.vendor.industrySector,
      city: trainer.vendor.city
    }
    : trainer.organization
      ? {
        id: trainer.organization.id,
        source: 'organization' as const,
        code: null,
        name: trainer.organization.name,
        type: trainer.organization.type || 'Instansi / Organisasi',
        city: trainer.organization.city || '-'
      }
      : trainer.organizationName
        ? {
          id: trainer.organizationId ?? null,
          source: 'organization' as const,
          code: null,
          name: trainer.organizationName,
          type: 'Instansi / Organisasi',
          city: '-'
        }
        : null

  return {
    id: trainer.id,
    userId: trainer.userId,
    trainerCode: trainer.trainerCode,
    fullName: trainer.user.fullName,
    username: trainer.user.username || '',
    email: trainer.user.email || '',
    status: isActive ? ('active' as const) : ('inactive' as const),
    userStatus: trainer.user.status,
    isActive,
    isVerified: trainer.isVerified,
    avatarUrl: profile?.avatarUrl || '/images/avatars/default.png',
    lastLoginAt: trainer.user.lastLoginAt,
    createdAt: trainer.createdAt,

    profile: {
      nik: profile?.nik || '',
      phone: profile?.phone || '',
      birthPlace: profile?.birthPlace || '',
      birthDate: profile?.birthDate || null,
      gender: profile?.gender || '',
      nationality: profile?.nationality || 'Indonesia',
      maritalStatus: profile?.maritalStatus || '',
      religion: profile?.religion || '',
      address: profile?.address || '',
      postalCode: profile?.postalCode || '',
      province: {
        code: profile?.provinceCode || '',
        name: profile?.provinceName || ''
      },
      regency: {
        code: profile?.regencyCode || '',
        name: profile?.regencyName || ''
      },
      district: {
        code: profile?.districtCode || '',
        name: profile?.districtName || ''
      },
      village: {
        code: profile?.villageCode || '',
        name: profile?.villageName || ''
      }
    },

    professional: {
      education: trainer.education || '',
      institution: trainer.institution || '',
      major: trainer.major || '',
      graduationYear: trainer.graduationYear,
      position: trainer.position || '',
      experienceYears: trainer.experienceYears ?? 0,
      specialization: trainer.specialization || '',
      bio: trainer.bio || '',
      description: trainer.description || ''
    },

    engagement: {
      type: trainer.engagementType.toLowerCase() as 'permanent' | 'contract' | 'unattached',
      status: trainer.engagementStatus.toLowerCase() as 'active' | 'inactive' | 'ended',
      startDate: trainer.engagementStartDate,
      endDate: trainer.engagementEndDate,
      organization: orgDisplay
    },

    stats: {
      rating: Number(trainer.rating || 0),
      totalReviews: trainer.totalReviews,
      totalTrainings: trainer.totalTrainings,
      totalParticipants: trainer.totalParticipants,
      totalDocuments: trainer.documents.length
    },

    expertises: trainer.expertises.map(item => ({
      id: item.expertise.id,
      name: item.expertise.name,
      slug: item.expertise.slug,
      color: item.expertise.color,
      isPrimary: item.isPrimary,
      notes: item.notes || ''
    })),

    documents: trainer.documents.map(doc => ({
      id: doc.id,
      publicId: doc.publicId,
      key: mapDocKey(doc.documentType),
      documentType: doc.documentType,
      title: doc.title,
      description: doc.description || '',
      fileUrl: doc.fileUrl,
      fileName: doc.fileName,
      fileSize: doc.fileSize,
      mimeType: doc.mimeType,
      status: doc.status.toLowerCase() as 'new' | 'verified' | 'rejected',
      rejectionReason: doc.rejectionReason || '',
      verifiedAt: doc.verifiedAt,
      createdAt: doc.createdAt
    })),

    ratings: trainer.ratings.map(r => ({
      id: r.id,
      rating: r.rating,
      title: r.title || '',
      comment: r.comment || '',
      evaluatorSource: r.evaluatorSource,
      reviewerName: r.reviewer?.fullName || 'Anonim',
      reviewerAvatar: r.reviewer?.profile?.avatarUrl || null,
      trainingTitle: r.training?.title || null,
      createdAt: r.createdAt
    })),

    trainings: trainer.trainingAssignments.map(a => ({
      id: a.id,
      trainingId: a.training.id,
      code: a.training.code,
      title: a.training.title,
      status: a.training.status,
      method: a.training.method,
      startDate: a.training.startDate,
      endDate: a.training.endDate,
      quota: a.training.quota,
      role: a.role,
      isLead: a.isLead,
      assignedAt: a.assignedAt
    }))
  }
}

export async function updateInstructorStatusService(
  prisma: PrismaClient,
  instructorId: string,
  action: 'activate' | 'deactivate',
  currentUserId?: string | null
) {
  const cleanId = instructorId?.trim()
  if (!cleanId) {
    throw new InstructorDetailError('ID pelatih tidak valid.', 400)
  }

  const trainer = await prisma.trainerProfile.findFirst({
    where: {
      OR: [{ id: cleanId }, { userId: cleanId }, { trainerCode: cleanId }],
      user: { deletedAt: null }
    },
    include: { user: { select: { id: true, fullName: true, isActive: true, status: true } } }
  })

  if (!trainer) {
    throw new InstructorDetailError('Data pelatih tidak ditemukan.', 404)
  }

  const nextActive = action === 'activate'

  await prisma.$transaction(async tx => {
    await tx.user.update({
      where: { id: trainer.userId },
      data: {
        isActive: nextActive,
        status: nextActive ? UserStatus.ACTIVE : UserStatus.INACTIVE,
        updatedById: currentUserId || null
      }
    })

    await tx.trainerProfile.update({
      where: { id: trainer.id },
      data: {
        engagementStatus: nextActive ? EngagementStatus.ACTIVE : EngagementStatus.INACTIVE
      }
    })

    await tx.activityLog.create({
      data: {
        userId: currentUserId || null,
        action: nextActive ? 'ACTIVATE_INSTRUCTOR' : 'DEACTIVATE_INSTRUCTOR',
        auditAction: AuditAction.STATUS_CHANGE,
        module: 'INSTRUCTORS',
        description: `${nextActive ? 'Mengaktifkan' : 'Menonaktifkan'} pelatih: ${trainer.user.fullName}`,
        targetType: 'TrainerProfile',
        targetId: trainer.id,
        targetName: trainer.user.fullName
      }
    })
  })

  return {
    id: trainer.id,
    userId: trainer.userId,
    isActive: nextActive,
    status: nextActive ? ('active' as const) : ('inactive' as const)
  }
}

export async function deleteInstructorDetailService(
  prisma: PrismaClient,
  instructorId: string,
  currentUserId?: string | null
) {
  const cleanId = instructorId?.trim()
  if (!cleanId) {
    throw new InstructorDetailError('ID pelatih tidak valid.', 400)
  }

  const trainer = await prisma.trainerProfile.findFirst({
    where: {
      OR: [{ id: cleanId }, { userId: cleanId }, { trainerCode: cleanId }],
      user: { deletedAt: null }
    },
    include: { user: { select: { id: true, fullName: true } } }
  })

  if (!trainer) {
    throw new InstructorDetailError('Data pelatih tidak ditemukan.', 404)
  }

  const now = new Date()

  await prisma.$transaction(async tx => {
    await tx.user.update({
      where: { id: trainer.userId },
      data: {
        isActive: false,
        status: UserStatus.INACTIVE,
        deletedAt: now,
        deletedById: currentUserId || null,
        updatedById: currentUserId || null
      }
    })

    await tx.activityLog.create({
      data: {
        userId: currentUserId || null,
        action: 'DELETE_INSTRUCTOR',
        auditAction: AuditAction.DELETE,
        module: 'INSTRUCTORS',
        description: `Menghapus data pelatih: ${trainer.user.fullName}`,
        targetType: 'TrainerProfile',
        targetId: trainer.id,
        targetName: trainer.user.fullName
      }
    })
  })

  return {
    id: trainer.id,
    userId: trainer.userId
  }
}
