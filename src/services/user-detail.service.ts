import { prisma } from '@/libs/prisma'
import { ActivityLogService, type ActivityRequestContext } from '@/services/activity-log.service'

export type UserDetailViewerRole = 'admin' | 'staff'

export type UnifiedUserDocument = {
  id: string
  source: 'MEDIA_PROFIL' | 'DOKUMEN_PEGAWAI' | 'DOKUMEN_PELATIH' | 'DOKUMEN_PESERTA' | 'DOKUMEN_PENDAFTARAN' | 'TANDA_TANGAN'
  sourceLabel: string
  category: string
  title: string
  fileName: string
  fileUrl: string
  fileSize: number
  mimeType: string
  status: string
  notes: string | null
  verifiedByName: string | null
  verifiedAt: string | null
  createdAt: string
}

export type UserDetailPayload = {
  viewerRole: UserDetailViewerRole
  user: {
    id: string
    publicId: string
    fullName: string
    username: string | null
    email: string | null
    nip: string | null
    status: string
    statusReason: string | null
    isPrimaryAdmin: boolean
    isActive: boolean
    hasPassword: boolean
    hasGoogleLinked: boolean
    lastLoginAt: string | null
    passwordChangedAt: string | null
    createdAt: string
    updatedAt: string
    createdByName: string | null
    updatedByName: string | null
    primaryRoleSlug: string
    primaryRoleLabel: string
  }
  profile: {
    nik: string | null
    phone: string | null
    birthPlace: string | null
    birthDate: string | null
    gender: string | null
    nationality: string | null
    maritalStatus: string | null
    religion: string | null
    provinceCode: string | null
    provinceName: string | null
    regencyCode: string | null
    regencyName: string | null
    districtCode: string | null
    districtName: string | null
    villageCode: string | null
    villageName: string | null
    address: string | null
    postalCode: string | null
    avatarUrl: string | null
  } | null
  roles: {
    id: string
    name: string
    displayName: string
    panel: string
    description: string | null
    isActive: boolean
    assignedAt: string
    assignedByName: string | null
    expiresAt: string | null
    permissions: {
      id: string
      code: string
      name: string
      module: string
      action: string
    }[]
  }[]
  employee: {
    id: string
    employeeCode: string | null
    nip: string | null
    department: string | null
    workUnit: string | null
    position: string | null
    rank: string | null
    grade: string | null
    education: string | null
    institution: string | null
    employeeType: string
    employmentStatus: string
    isActive: boolean
    hireDate: string | null
    endDate: string | null
    notes: string | null
  } | null
  trainerProfile: {
    id: string
    trainerCode: string | null
    education: string | null
    institution: string | null
    major: string | null
    graduationYear: number | null
    position: string | null
    experienceYears: number | null
    specialization: string | null
    description: string | null
    bio: string | null
    isVerified: boolean
    engagementType: string
    engagementStatus: string
    organizationName: string | null
    vendor: {
      id: number
      companyName: string
      vendorCode: string
    } | null
    rating: number
    totalReviews: number
    totalTrainings: number
    totalParticipants: number
    expertises: {
      id: string
      name: string
      level: string | null
      isPrimary: boolean
    }[]
  } | null
  participantProfile: {
    id: string
    participantCode: string | null
    institution: string | null
    education: string | null
    major: string | null
    graduationYear: string | null
    occupation: string | null
    companyName: string | null
    position: string | null
    businessName: string | null
    businessField: string | null
    interest: string | null
    purpose: string | null
    motivation: string | null
    batchLabel: string | null
    verificationStatus: string
    verificationNotes: string | null
    verifiedAt: string | null
    notes: string | null
  } | null
  vendorProfile: {
    id: string
    position: string | null
    isPrimaryPic: boolean
    vendor: {
      id: number
      publicId: string
      vendorCode: string
      companyName: string
      industrySector: string
      city: string
      address: string | null
      contactPerson: string
      contactEmail: string
      contactPhone: string
      status: string
    } | null
  } | null
  faceBiometric: {
    enrolled: boolean
    isActive: boolean
    sampleCount: number
    enrollmentCount: number
    modelVersion: string
    registeredAt: string | null
    lastMatchedAt: string | null
  }
  integrations: {
    gmailEnabled: boolean
    browserEnabled: boolean
    telegramConnected: boolean
    telegramEnabled: boolean
    telegramUsername: string | null
    whatsappConnected: boolean
    whatsappEnabled: boolean
    whatsappPhone: string | null
    discordConnected: boolean
    discordEnabled: boolean
    discordChannel: string | null
  } | null
  documents: UnifiedUserDocument[]
  trainingParticipations: {
    id: string
    trainingId: string
    trainingCode: string
    trainingTitle: string
    batchLabel: string | null
    trainingStatus: string
    status: string
    attendancePct: number
    joinedAt: string
    completedAt: string | null
    score: number | null
    passed: boolean | null
    certificateNumber: string | null
    certificateStatus: string | null
  }[]
  trainingRegistrations: {
    id: string
    registrationCode: string | null
    trainingId: string
    trainingCode: string
    trainingTitle: string
    status: string
    registeredAt: string
    reviewedAt: string | null
  }[]
  trainerAssignments: {
    id: string
    trainingId: string
    trainingCode: string
    trainingTitle: string
    batchLabel: string | null
    trainingStatus: string
    startDate: string | null
    endDate: string | null
    role: string
    isLead: boolean
    roleNote: string | null
    assignedAt: string
  }[]
  sessions: {
    id: string
    device: string
    operatingSystem: string
    browser: string
    ipAddress: string | null
    location: string | null
    status: string
    lastActivityAt: string
    loggedInAt: string
  }[]
  loginHistories: {
    id: string
    identifierAttempted: string
    provider: string
    status: string
    failureReason: string | null
    ipAddress: string | null
    loggedInAt: string
  }[]
  activityLogs: {
    id: string
    activity: string | null
    action: string
    module: string
    description: string
    status: string
    ipAddress: string | null
    targetName: string | null
    createdAt: string
  }[]
  stats: {
    rolesCount: number
    documentsCount: number
    participationsCount: number
    registrationsCount: number
    trainerTrainingsCount: number
    activeSessionsCount: number
  }
}

const ROLE_SLUG_MAP: Record<string, { slug: string; label: string; priority: number }> = {
  SUPER_ADMIN: { slug: 'admin', label: 'Administrator Utama', priority: 1 },
  ADMIN: { slug: 'admin', label: 'Administrator', priority: 1 },
  ADMINISTRATOR: { slug: 'admin', label: 'Administrator', priority: 1 },
  STAFF: { slug: 'pegawai', label: 'Pegawai', priority: 2 },
  PEGAWAI: { slug: 'pegawai', label: 'Pegawai', priority: 2 },
  EMPLOYEE: { slug: 'pegawai', label: 'Pegawai', priority: 2 },
  TRAINER: { slug: 'pelatih', label: 'Pelatih', priority: 3 },
  PELATIH: { slug: 'pelatih', label: 'Pelatih', priority: 3 },
  INSTRUCTOR: { slug: 'pelatih', label: 'Pelatih', priority: 3 },
  PARTICIPANT: { slug: 'peserta', label: 'Peserta', priority: 4 },
  PESERTA: { slug: 'peserta', label: 'Peserta', priority: 4 },
  USER: { slug: 'peserta', label: 'Peserta', priority: 4 },
  VENDOR: { slug: 'mitra', label: 'Mitra', priority: 5 },
  MITRA: { slug: 'mitra', label: 'Mitra', priority: 5 }
}

const resolveRoleMeta = (roleName?: string | null, panel?: string | null) => {
  const cleanName = (roleName || '').trim().toUpperCase()
  const cleanPanel = (panel || '').trim().toUpperCase()

  if (ROLE_SLUG_MAP[cleanName]) return ROLE_SLUG_MAP[cleanName]
  if (ROLE_SLUG_MAP[cleanPanel]) return ROLE_SLUG_MAP[cleanPanel]

  return { slug: 'peserta', label: roleName || 'Pengguna', priority: 99 }
}

export class UserDetailService {
  /**
   * Pastikan hanya role ADMIN / SUPER_ADMIN atau STAFF / PEGAWAI yang boleh melihat detail semua pengguna.
   */
  static async resolveViewerRole(viewerUserId: string): Promise<UserDetailViewerRole | null> {
    const userRoles = await prisma.userRole.findMany({
      where: { userId: viewerUserId },
      include: {
        role: {
          select: {
            name: true,
            panel: true,
            isActive: true
          }
        }
      }
    })

    const activeRoles = userRoles.filter(ur => ur.role.isActive)

    const isAdmin = activeRoles.some(ur => {
      const name = ur.role.name.toUpperCase()
      const panel = ur.role.panel.toUpperCase()
      return panel === 'ADMIN' || name === 'ADMIN' || name === 'SUPER_ADMIN' || name === 'ADMINISTRATOR'
    })

    if (isAdmin) return 'admin'

    const isStaff = activeRoles.some(ur => {
      const name = ur.role.name.toUpperCase()
      const panel = ur.role.panel.toUpperCase()
      return (
        panel === 'STAFF' ||
        panel === 'PEGAWAI' ||
        name === 'STAFF' ||
        name === 'PEGAWAI' ||
        name === 'EMPLOYEE'
      )
    })

    if (isStaff) return 'staff'

    return null
  }

  static async getUserDetail(
    targetIdentifier: string,
    viewerUserId: string
  ): Promise<{ ok: true; data: UserDetailPayload } | { ok: false; status: number; message: string }> {
    const viewerRole = await this.resolveViewerRole(viewerUserId)

    if (!viewerRole) {
      return {
        ok: false,
        status: 403,
        message: 'Akses ditolak. Profil pengguna lengkap hanya dapat diakses oleh Administrator atau Pegawai.'
      }
    }

    const cleanId = targetIdentifier.trim()
    if (!cleanId) {
      return { ok: false, status: 400, message: 'ID pengguna tidak valid.' }
    }

    const target = await prisma.user.findFirst({
      where: {
        deletedAt: null,
        OR: [
          { id: cleanId },
          { publicId: cleanId },
          { username: cleanId },
          { employee: { is: { id: cleanId } } },
          { trainerProfile: { is: { id: cleanId } } },
          { participantProfile: { is: { id: cleanId } } }
        ]
      },
      include: {
        createdBy: { select: { fullName: true } },
        updatedBy: { select: { fullName: true } },
        profile: true,
        roles: {
          orderBy: { assignedAt: 'desc' },
          include: {
            assignedBy: { select: { fullName: true } },
            role: {
              include: {
                permissions: {
                  include: {
                    permission: {
                      select: {
                        id: true,
                        action: true,
                        subject: true,
                        description: true
                      }
                    }
                  }
                }
              }
            }
          }
        },
        employee: {
          include: {
            documents: {
              orderBy: { createdAt: 'desc' },
              include: { verifiedBy: { select: { fullName: true } } }
            }
          }
        },
        trainerProfile: {
          include: {
            vendor: {
              select: {
                id: true,
                companyName: true,
                vendorCode: true
              }
            },
            expertises: {
              include: {
                expertise: { select: { name: true } }
              }
            },
            documents: {
              orderBy: { createdAt: 'desc' },
              include: { verifiedBy: { select: { fullName: true } } }
            },
            trainingAssignments: {
              orderBy: { assignedAt: 'desc' },
              include: {
                training: {
                  select: {
                    id: true,
                    code: true,
                    title: true,
                    batchLabel: true,
                    status: true,
                    startDate: true,
                    endDate: true,
                    deletedAt: true
                  }
                }
              }
            }
          }
        },
        participantProfile: {
          include: {
            documents: {
              orderBy: { createdAt: 'desc' },
              include: { verifiedBy: { select: { fullName: true } } }
            }
          }
        },
        vendorProfile: {
          include: {
            vendor: {
              select: {
                id: true,
                publicId: true,
                vendorCode: true,
                companyName: true,
                industrySector: true,
                city: true,
                address: true,
                contactPerson: true,
                contactEmail: true,
                contactPhone: true,
                status: true
              }
            }
          }
        },
        faceBiometric: {
          select: {
            isActive: true,
            sampleCount: true,
            enrollmentCount: true,
            modelVersion: true,
            registeredAt: true,
            lastMatchedAt: true
          }
        },
        integrations: true,
        profileMedia: {
          orderBy: { createdAt: 'desc' }
        },
        signatures: {
          orderBy: { createdAt: 'desc' },
          take: 10
        },
        trainingParticipations: {
          orderBy: { joinedAt: 'desc' },
          include: {
            training: {
              select: {
                id: true,
                code: true,
                title: true,
                batchLabel: true,
                status: true,
                deletedAt: true,
                _count: { select: { sessions: true } }
              }
            },
            sessionAttendances: {
              select: { status: true }
            },
            assessments: {
              orderBy: { updatedAt: 'desc' },
              take: 1
            },
            certificates: {
              orderBy: { issuedAt: 'desc' },
              take: 1
            }
          }
        },
        trainingRegistrations: {
          orderBy: { registeredAt: 'desc' },
          include: {
            training: {
              select: {
                id: true,
                code: true,
                title: true,
                deletedAt: true
              }
            },
            documents: {
              orderBy: { uploadedAt: 'desc' },
              include: { reviewedBy: { select: { fullName: true } } }
            }
          }
        },
        sessions: {
          orderBy: { lastActivityAt: 'desc' },
          take: 10
        },
        loginHistories: {
          orderBy: { loggedInAt: 'desc' },
          take: 12
        },
        activityLogs: {
          orderBy: { createdAt: 'desc' },
          take: 20
        }
      }
    })

    if (!target) {
      return { ok: false, status: 404, message: 'Data pengguna tidak ditemukan.' }
    }

    const sortedRoles = [...target.roles].sort((a, b) => {
      const aMeta = resolveRoleMeta(a.role.name, a.role.panel)
      const bMeta = resolveRoleMeta(b.role.name, b.role.panel)
      return aMeta.priority - bMeta.priority
    })

    const primaryRoleEntry = sortedRoles.find(r => r.role.isActive) || sortedRoles[0]
    const primaryRoleMeta = resolveRoleMeta(primaryRoleEntry?.role.name, primaryRoleEntry?.role.panel)

    const documents: UnifiedUserDocument[] = []

    for (const media of target.profileMedia) {
      documents.push({
        id: `media-${media.id}`,
        source: 'MEDIA_PROFIL',
        sourceLabel: 'Media Profil',
        category: media.category,
        title: media.title,
        fileName: media.fileName,
        fileUrl: media.fileUrl,
        fileSize: media.fileSize,
        mimeType: media.mimeType,
        status: media.verified ? 'VERIFIED' : 'UPLOADED',
        notes: media.description,
        verifiedByName: null,
        verifiedAt: null,
        createdAt: media.createdAt.toISOString()
      })
    }

    if (target.employee?.documents) {
      for (const doc of target.employee.documents) {
        documents.push({
          id: `empdoc-${doc.id}`,
          source: 'DOKUMEN_PEGAWAI',
          sourceLabel: 'Dokumen Pegawai',
          category: doc.documentType,
          title: doc.title,
          fileName: doc.fileName,
          fileUrl: doc.fileUrl,
          fileSize: doc.fileSize,
          mimeType: doc.mimeType,
          status: doc.status,
          notes: doc.rejectionReason || doc.description,
          verifiedByName: doc.verifiedBy?.fullName || null,
          verifiedAt: doc.verifiedAt?.toISOString() || null,
          createdAt: doc.createdAt.toISOString()
        })
      }
    }

    if (target.trainerProfile?.documents) {
      for (const doc of target.trainerProfile.documents) {
        documents.push({
          id: `trdoc-${doc.id}`,
          source: 'DOKUMEN_PELATIH',
          sourceLabel: 'Dokumen Pelatih',
          category: doc.documentType,
          title: doc.title,
          fileName: doc.fileName,
          fileUrl: doc.fileUrl,
          fileSize: doc.fileSize,
          mimeType: doc.mimeType,
          status: doc.status,
          notes: doc.rejectionReason || doc.description,
          verifiedByName: doc.verifiedBy?.fullName || null,
          verifiedAt: doc.verifiedAt?.toISOString() || null,
          createdAt: doc.createdAt.toISOString()
        })
      }
    }

    if (target.participantProfile?.documents) {
      for (const doc of target.participantProfile.documents) {
        documents.push({
          id: `partdoc-${doc.id}`,
          source: 'DOKUMEN_PESERTA',
          sourceLabel: 'Dokumen Peserta',
          category: doc.docKey,
          title: doc.title,
          fileName: doc.fileName,
          fileUrl: doc.fileUrl,
          fileSize: doc.fileSize,
          mimeType: doc.mimeType,
          status: doc.verificationStatus,
          notes: doc.verificationNotes,
          verifiedByName: doc.verifiedBy?.fullName || null,
          verifiedAt: doc.verifiedAt?.toISOString() || null,
          createdAt: doc.createdAt.toISOString()
        })
      }
    }

    for (const reg of target.trainingRegistrations) {
      for (const doc of reg.documents) {
        documents.push({
          id: `regdoc-${doc.id}`,
          source: 'DOKUMEN_PENDAFTARAN',
          sourceLabel: `Pendaftaran ${reg.training.code}`,
          category: doc.documentType,
          title: `${doc.documentName} (${reg.training.title})`,
          fileName: doc.fileName || doc.documentName,
          fileUrl: doc.fileUrl,
          fileSize: 0,
          mimeType: doc.fileUrl.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'image/jpeg',
          status: doc.verificationStatus,
          notes: doc.verificationNotes,
          verifiedByName: doc.reviewedBy?.fullName || null,
          verifiedAt: doc.reviewedAt?.toISOString() || null,
          createdAt: doc.uploadedAt.toISOString()
        })
      }
    }

    for (const sig of target.signatures) {
      documents.push({
        id: `sig-${sig.id}`,
        source: 'TANDA_TANGAN',
        sourceLabel: 'Tanda Tangan Digital',
        category: `Versi ${sig.version}`,
        title: `Tanda Tangan Digital v${sig.version}`,
        fileName: `signature-v${sig.version}.png`,
        fileUrl: sig.imageUrl,
        fileSize: 0,
        mimeType: 'image/png',
        status: sig.isActive ? 'ACTIVE' : 'REVOKED',
        notes: sig.revokedAt ? 'Dinonaktifkan' : 'Tanda tangan aktif',
        verifiedByName: null,
        verifiedAt: null,
        createdAt: sig.createdAt.toISOString()
      })
    }

    documents.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())

    const participations = target.trainingParticipations
      .filter(p => !p.training.deletedAt)
      .map(p => {
        const totalSessions = p.training._count.sessions
        const presentSessions = p.sessionAttendances.filter(
          sa => sa.status === 'PRESENT' || sa.status === 'LATE'
        ).length
        const attendancePct = totalSessions > 0 ? Math.round((presentSessions / totalSessions) * 100) : 0

        return {
          id: p.id,
          trainingId: p.training.id,
          trainingCode: p.training.code,
          trainingTitle: p.training.title,
          batchLabel: p.training.batchLabel,
          trainingStatus: p.training.status,
          status: p.attendanceStatus,
          attendancePct,
          joinedAt: p.joinedAt.toISOString(),
          completedAt: p.updatedAt.toISOString(),
          score:
            p.assessments[0]?.finalScore !== undefined && p.assessments[0]?.finalScore !== null
              ? Number(p.assessments[0].finalScore)
              : null,
          passed: p.assessments[0]?.isPassed ?? null,
          certificateNumber: p.certificates[0]?.certificateNumber || null,
          certificateStatus: p.certificates[0]?.status || null
        }
      })

    const registrations = target.trainingRegistrations
      .filter(r => !r.training.deletedAt)
      .map(r => ({
        id: r.id,
        registrationCode: r.registrationCode,
        trainingId: r.training.id,
        trainingCode: r.training.code,
        trainingTitle: r.training.title,
        status: r.registrationStatus,
        registeredAt: r.registeredAt.toISOString(),
        reviewedAt: r.reviewedAt?.toISOString() || null
      }))

    const trainerAssignments = (target.trainerProfile?.trainingAssignments || [])
      .filter(a => !a.training.deletedAt)
      .map(a => ({
        id: a.id,
        trainingId: a.training.id,
        trainingCode: a.training.code,
        trainingTitle: a.training.title,
        batchLabel: a.training.batchLabel,
        trainingStatus: a.training.status,
        startDate: a.training.startDate?.toISOString() || null,
        endDate: a.training.endDate?.toISOString() || null,
        role: a.role,
        isLead: a.isLead,
        roleNote: a.roleNote,
        assignedAt: a.assignedAt.toISOString()
      }))

    const activeSessionsCount = target.sessions.filter(s => s.status === 'ACTIVE').length

    return {
      ok: true,
      data: {
        viewerRole,
        user: {
          id: target.id,
          publicId: target.publicId,
          fullName: target.fullName,
          username: target.username,
          email: target.email,
          nip: target.nip,
          status: target.status,
          statusReason: target.statusReason,
          isPrimaryAdmin: target.isPrimaryAdmin,
          isActive: target.isActive,
          hasPassword: Boolean(target.passwordHash),
          hasGoogleLinked: Boolean(target.googleId),
          lastLoginAt: target.lastLoginAt?.toISOString() || null,
          passwordChangedAt: target.passwordChangedAt?.toISOString() || null,
          createdAt: target.createdAt.toISOString(),
          updatedAt: target.updatedAt.toISOString(),
          createdByName: target.createdBy?.fullName || null,
          updatedByName: target.updatedBy?.fullName || null,
          primaryRoleSlug: primaryRoleMeta.slug,
          primaryRoleLabel: primaryRoleEntry?.role.displayName || primaryRoleMeta.label
        },
        profile: target.profile
          ? {
              nik: target.profile.nik,
              phone: target.profile.phone,
              birthPlace: target.profile.birthPlace,
              birthDate: target.profile.birthDate?.toISOString() || null,
              gender: target.profile.gender,
              nationality: target.profile.nationality,
              maritalStatus: target.profile.maritalStatus,
              religion: target.profile.religion,
              provinceCode: target.profile.provinceCode,
              provinceName: target.profile.provinceName,
              regencyCode: target.profile.regencyCode,
              regencyName: target.profile.regencyName,
              districtCode: target.profile.districtCode,
              districtName: target.profile.districtName,
              villageCode: target.profile.villageCode,
              villageName: target.profile.villageName,
              address: target.profile.address,
              postalCode: target.profile.postalCode,
              avatarUrl: target.profile.avatarUrl
            }
          : null,
        roles: sortedRoles.map(ur => ({
          id: ur.role.id,
          name: ur.role.name,
          displayName: ur.role.displayName,
          panel: ur.role.panel,
          description: ur.role.description,
          isActive: ur.role.isActive,
          assignedAt: ur.assignedAt.toISOString(),
          assignedByName: ur.assignedBy?.fullName || null,
          expiresAt: null,
          permissions: ur.role.permissions.map(rp => ({
            id: rp.permission.id,
            code: `${rp.permission.subject}:${rp.permission.action}`,
            name: rp.permission.description || `${rp.permission.action} ${rp.permission.subject}`,
            module: rp.permission.subject,
            action: rp.permission.action
          }))
        })),
        employee: target.employee
          ? {
              id: target.employee.id,
              employeeCode: target.employee.employeeCode,
              nip: target.employee.nip,
              department: target.employee.department,
              workUnit: target.employee.workUnit,
              position: target.employee.position,
              rank: target.employee.rank,
              grade: target.employee.grade,
              education: target.employee.education,
              institution: target.employee.institution,
              employeeType: target.employee.employeeType,
              employmentStatus: target.employee.employmentStatus,
              isActive: target.employee.isActive,
              hireDate: target.employee.hireDate?.toISOString() || null,
              endDate: target.employee.endDate?.toISOString() || null,
              notes: target.employee.notes
            }
          : null,
        trainerProfile: target.trainerProfile
          ? {
              id: target.trainerProfile.id,
              trainerCode: target.trainerProfile.trainerCode,
              education: target.trainerProfile.education,
              institution: target.trainerProfile.institution,
              major: target.trainerProfile.major,
              graduationYear: target.trainerProfile.graduationYear,
              position: target.trainerProfile.position,
              experienceYears: target.trainerProfile.experienceYears,
              specialization: target.trainerProfile.specialization,
              description: target.trainerProfile.description,
              bio: target.trainerProfile.bio,
              isVerified: target.trainerProfile.isVerified,
              engagementType: target.trainerProfile.engagementType,
              engagementStatus: target.trainerProfile.engagementStatus,
              organizationName: target.trainerProfile.organizationName,
              vendor: target.trainerProfile.vendor
                ? {
                    id: target.trainerProfile.vendor.id,
                    companyName: target.trainerProfile.vendor.companyName,
                    vendorCode: target.trainerProfile.vendor.vendorCode
                  }
                : null,
              rating: Number(target.trainerProfile.rating || 0),
              totalReviews: target.trainerProfile.totalReviews,
              totalTrainings: target.trainerProfile.totalTrainings,
              totalParticipants: target.trainerProfile.totalParticipants,
              expertises: target.trainerProfile.expertises.map(ex => ({
                id: `${ex.trainerProfileId}-${ex.expertiseId}`,
                name: ex.expertise.name,
                level: ex.notes,
                isPrimary: ex.isPrimary
              }))
            }
          : null,
        participantProfile: target.participantProfile
          ? {
              id: target.participantProfile.id,
              participantCode: target.participantProfile.participantCode,
              institution: target.participantProfile.institution,
              education: target.participantProfile.education,
              major: target.participantProfile.major,
              graduationYear: target.participantProfile.graduationYear,
              occupation: target.participantProfile.occupation,
              companyName: target.participantProfile.companyName,
              position: target.participantProfile.position,
              businessName: target.participantProfile.businessName,
              businessField: target.participantProfile.businessField,
              interest: target.participantProfile.interest,
              purpose: target.participantProfile.purpose,
              motivation: target.participantProfile.motivation,
              batchLabel: target.participantProfile.batchLabel,
              verificationStatus: target.participantProfile.verificationStatus,
              verificationNotes: target.participantProfile.verificationNotes,
              verifiedAt: target.participantProfile.verifiedAt?.toISOString() || null,
              notes: target.participantProfile.notes
            }
          : null,
        vendorProfile: target.vendorProfile
          ? {
              id: target.vendorProfile.id,
              position: target.vendorProfile.position,
              isPrimaryPic: target.vendorProfile.isPrimaryPic,
              vendor: target.vendorProfile.vendor
                ? {
                    id: target.vendorProfile.vendor.id,
                    publicId: target.vendorProfile.vendor.publicId,
                    vendorCode: target.vendorProfile.vendor.vendorCode,
                    companyName: target.vendorProfile.vendor.companyName,
                    industrySector: target.vendorProfile.vendor.industrySector,
                    city: target.vendorProfile.vendor.city,
                    address: target.vendorProfile.vendor.address,
                    contactPerson: target.vendorProfile.vendor.contactPerson,
                    contactEmail: target.vendorProfile.vendor.contactEmail,
                    contactPhone: target.vendorProfile.vendor.contactPhone,
                    status: target.vendorProfile.vendor.status
                  }
                : null
            }
          : null,
        faceBiometric: {
          enrolled: Boolean(target.faceBiometric?.isActive),
          isActive: Boolean(target.faceBiometric?.isActive),
          sampleCount: target.faceBiometric?.sampleCount || 0,
          enrollmentCount: target.faceBiometric?.enrollmentCount || 0,
          modelVersion: target.faceBiometric?.modelVersion || 'faceapi-128d-v1',
          registeredAt: target.faceBiometric?.registeredAt?.toISOString() || null,
          lastMatchedAt: target.faceBiometric?.lastMatchedAt?.toISOString() || null
        },
        integrations: target.integrations[0]
          ? {
              gmailEnabled: target.integrations[0].gmailEnabled,
              browserEnabled: target.integrations[0].browserEnabled,
              telegramConnected: target.integrations[0].telegramConnected,
              telegramEnabled: target.integrations[0].telegramEnabled,
              telegramUsername: target.integrations[0].telegramUsername,
              whatsappConnected: target.integrations[0].whatsappConnected,
              whatsappEnabled: target.integrations[0].whatsappEnabled,
              whatsappPhone: target.integrations[0].whatsappPhone,
              discordConnected: target.integrations[0].discordConnected,
              discordEnabled: target.integrations[0].discordEnabled,
              discordChannel: target.integrations[0].discordChannel
            }
          : null,
        documents,
        trainingParticipations: participations,
        trainingRegistrations: registrations,
        trainerAssignments,
        sessions: target.sessions.map(s => ({
          id: s.id,
          device: s.device,
          operatingSystem: s.operatingSystem,
          browser: s.browser,
          ipAddress: s.ipAddress,
          location: s.location,
          status: s.status,
          lastActivityAt: s.lastActivityAt.toISOString(),
          loggedInAt: s.loggedInAt.toISOString()
        })),
        loginHistories: target.loginHistories.map(l => ({
          id: l.id,
          identifierAttempted: l.identifierAttempted,
          provider: l.provider,
          status: l.status,
          failureReason: l.failureReason,
          ipAddress: l.ipAddress,
          loggedInAt: l.loggedInAt.toISOString()
        })),
        activityLogs: target.activityLogs.map(a => ({
          id: a.id,
          activity: a.activity,
          action: a.action,
          module: a.module,
          description: a.description,
          status: a.status,
          ipAddress: a.ipAddress,
          targetName: a.targetName,
          createdAt: a.createdAt.toISOString()
        })),
        stats: {
          rolesCount: sortedRoles.length,
          documentsCount: documents.length,
          participationsCount: participations.length,
          registrationsCount: registrations.length,
          trainerTrainingsCount: trainerAssignments.length,
          activeSessionsCount
        }
      }
    }
  }

  static async toggleUserActiveStatus(
    targetUserId: string,
    actorUserId: string,
    isActive: boolean,
    reason?: string | null,
    meta: ActivityRequestContext = {}
  ) {
    const viewerRole = await this.resolveViewerRole(actorUserId)

    if (viewerRole !== 'admin') {
      return {
        ok: false as const,
        status: 403,
        message: 'Hanya Administrator yang dapat mengubah status akun pengguna.'
      }
    }

    if (targetUserId === actorUserId && !isActive) {
      return {
        ok: false as const,
        status: 400,
        message: 'Tidak dapat menonaktifkan akun Anda sendiri.'
      }
    }

    const existing = await prisma.user.findFirst({
      where: { id: targetUserId, deletedAt: null },
      select: { id: true, fullName: true, isActive: true, isPrimaryAdmin: true, status: true }
    })

    if (!existing) {
      return { ok: false as const, status: 404, message: 'Pengguna tidak ditemukan.' }
    }

    if (existing.isPrimaryAdmin && !isActive) {
      return {
        ok: false as const,
        status: 403,
        message: 'Administrator Utama tidak dapat dinonaktifkan.'
      }
    }

    const nextStatus = isActive ? 'ACTIVE' : 'SUSPENDED'

    await prisma.$transaction(async tx => {
      await tx.user.update({
        where: { id: existing.id },
        data: {
          isActive,
          status: nextStatus,
          statusReason: isActive ? null : reason?.trim() || 'Dinonaktifkan melalui halaman profil pengguna',
          updatedById: actorUserId
        }
      })

      await ActivityLogService.record(
        {
          userId: actorUserId,
          activity: isActive ? 'Mengaktifkan Akun Pengguna' : 'Menonaktifkan Akun Pengguna',
          action: isActive ? 'activate' : 'deactivate',
          module: 'USERS',
          description: isActive
            ? `Mengaktifkan kembali akun ${existing.fullName}`
            : `Menonaktifkan akun ${existing.fullName}${reason?.trim() ? `: ${reason.trim()}` : ''}`,
          status: 'success',
          target: {
            type: 'user',
            id: existing.id,
            name: existing.fullName
          },
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent
        },
        { tx, swallowError: false }
      )
    })

    return { ok: true as const }
  }
}
