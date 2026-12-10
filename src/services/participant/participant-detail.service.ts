import type {
  DocumentVerificationStatus,
  AssessmentStatus,
  CertificateStatus,
  ParticipantAttendanceStatus,
  RegistrationStatus,
  TrainingStatus
} from '@/generated/prisma/client'
import { prisma } from '@/libs/prisma'
import { ActivityLogService } from '@/services/activity-log.service'
import { NotificationService } from '@/services/notification.service'

export type ParticipantViewerMode = 'admin' | 'staff' | 'trainer'

export type CompletenessChecklistItem = {
  key: string
  label: string
  filled: boolean
  sensitive?: boolean
}

export type CompletenessCategory = {
  key: string
  label: string
  completed: number
  total: number
  items: CompletenessChecklistItem[]
}

export type ParticipantDetailDocument = {
  id: string
  source: 'profile' | 'registration'
  key: string
  title: string
  fileName: string
  fileUrl: string
  fileSize: number | null
  mimeType: string | null
  verificationStatus: DocumentVerificationStatus
  verificationNotes: string | null
  uploadedAt: string
  verifiedAt: string | null
  verifiedByName: string | null
  trainingTitle?: string | null
  canVerify: boolean
}

export type ParticipantDetailTrainingItem = {
  id: string
  trainingId: string
  trainingCode: string
  trainingTitle: string
  trainingCategory: string | null
  trainingMethod: string
  trainingLocation: string | null
  batchLabel: string | null
  trainingStatus: TrainingStatus
  startDate: string | null
  endDate: string | null
  attendanceStatus: ParticipantAttendanceStatus
  joinedAt: string
  finalScore: number | null
  gradeLabel: string | null
  isPassed: boolean | null
  assessmentStatus: AssessmentStatus | null
  certificateNumber: string | null
  certificateStatus: CertificateStatus | null
  certificateIssuedAt: string | null
  isTrainerAssignedTraining: boolean
}

export type ParticipantDetailRegistrationItem = {
  id: string
  registrationCode: string
  trainingId: string
  trainingCode: string
  trainingTitle: string
  status: RegistrationStatus
  registeredAt: string
  documentsCount: number
}

export type ParticipantDetailPayload = {
  viewer: {
    mode: ParticipantViewerMode
    canViewSensitive: boolean
    canVerify: boolean
  }
  user: {
    id: string
    publicId: string
    fullName: string
    email: string | null
    username: string | null
    status: string
    isActive: boolean
    createdAt: string
    lastLoginAt: string | null
  }
  baseProfile: {
    avatarUrl: string | null
    nik: string | null
    phone: string | null
    birthPlace: string | null
    birthDate: string | null
    gender: string | null
    nationality: string | null
    maritalStatus: string | null
    religion: string | null
    provinceName: string | null
    regencyName: string | null
    districtName: string | null
    villageName: string | null
    address: string | null
    postalCode: string | null
  }
  participantProfile: {
    id: string | null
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
    verificationStatus: 'PENDING' | 'VERIFIED' | 'REJECTED'
    verificationNotes: string | null
    verifiedAt: string | null
    notes: string | null
  }
  completeness: {
    percentage: number
    completedCount: number
    totalCount: number
    isComplete: boolean
    categories: CompletenessCategory[]
  }
  documents: ParticipantDetailDocument[]
  hiddenSensitiveDocCount: number
  trainings: ParticipantDetailTrainingItem[]
  registrations: ParticipantDetailRegistrationItem[]
}

const SENSITIVE_DOC_REGEX = /\b(ktp|nik|identitas|kartu\s*keluarga|kk|npwp|sim|paspor)\b/i

const toStr = (v?: string | null) => {
  const trimmed = (v ?? '').trim()
  return trimmed.length > 0 ? trimmed : null
}

function resolveViewerMode(roleNames: string[]): ParticipantViewerMode | null {
  const upper = new Set(roleNames.map(r => r.trim().toUpperCase()))
  if (upper.has('ADMIN') || upper.has('SUPER_ADMIN') || upper.has('SUPERADMIN')) {
    return 'admin'
  }
  if (upper.has('STAFF') || upper.has('PEGAWAI')) {
    return 'staff'
  }
  if (upper.has('TRAINER') || upper.has('PELATIH') || upper.has('INSTRUCTOR')) {
    return 'trainer'
  }
  return null
}

function isSensitiveRegistrationDoc(docType: string, docName: string): boolean {
  return SENSITIVE_DOC_REGEX.test(docType) || SENSITIVE_DOC_REGEX.test(docName)
}

export const ParticipantDetailService = {
  async getParticipantDetail(viewerUserId: string, participantIdOrPublicId: string) {
    const cleanTarget = participantIdOrPublicId.trim()
    if (!cleanTarget) {
      return {
        success: false as const,
        statusCode: 400,
        message: 'ID peserta tidak valid.'
      }
    }

    const viewer = await prisma.user.findUnique({
      where: { id: viewerUserId },
      select: {
        id: true,
        fullName: true,
        roles: {
          where: { role: { isActive: true } },
          select: { role: { select: { name: true } } }
        }
      }
    })

    if (!viewer) {
      return {
        success: false as const,
        statusCode: 401,
        message: 'Sesi pengguna tidak valid.'
      }
    }

    const viewerMode = resolveViewerMode(viewer.roles.map(r => r.role.name))
    if (!viewerMode) {
      return {
        success: false as const,
        statusCode: 403,
        message: 'Anda tidak memiliki izin untuk melihat detail peserta.'
      }
    }

    const canViewSensitive = viewerMode === 'admin' || viewerMode === 'staff'
    const canVerify = viewerMode === 'admin' || viewerMode === 'staff'

    const target = await prisma.user.findFirst({
      where: {
        deletedAt: null,
        OR: [
          { id: cleanTarget },
          { publicId: cleanTarget },
          { participantProfile: { is: { id: cleanTarget } } }
        ]
      },
      include: {
        profile: true,
        participantProfile: {
          include: {
            documents: {
              orderBy: { createdAt: 'desc' },
              include: {
                verifiedBy: { select: { fullName: true } }
              }
            }
          }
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
                method: true,
                status: true,
                startDate: true,
                endDate: true,
                deletedAt: true,
                category: {
                  select: { name: true }
                },
                sessions: {
                  orderBy: { sessionNumber: 'asc' },
                  take: 1,
                  select: { location: true }
                },
                instructors: {
                  select: {
                    trainerProfile: {
                      select: { userId: true }
                    }
                  }
                }
              }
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
                deletedAt: true,
                instructors: {
                  select: {
                    trainerProfile: {
                      select: { userId: true }
                    }
                  }
                }
              }
            },
            documents: {
              orderBy: { uploadedAt: 'desc' },
              include: {
                reviewedBy: { select: { fullName: true } }
              }
            }
          }
        }
      }
    })

    if (!target) {
      return {
        success: false as const,
        statusCode: 404,
        message: 'Data peserta tidak ditemukan.'
      }
    }

    // Jika pelatih, pastikan peserta ini terdaftar di salah satu pelatihan yang diampu pelatih
    const isTrainerAssignedToParticipant =
      target.trainingParticipations.some(
        tp =>
          !tp.training.deletedAt &&
          tp.training.instructors.some(i => i.trainerProfile.userId === viewerUserId)
      ) ||
      target.trainingRegistrations.some(
        tr =>
          !tr.training.deletedAt &&
          tr.training.instructors.some(i => i.trainerProfile.userId === viewerUserId)
      )

    if (viewerMode === 'trainer' && !isTrainerAssignedToParticipant) {
      return {
        success: false as const,
        statusCode: 403,
        message: 'Anda hanya dapat melihat detail peserta pada pelatihan yang Anda ampu.'
      }
    }

    const p = target.profile
    const pp = target.participantProfile
    const profileDocs = pp?.documents ?? []
    const regDocs = target.trainingRegistrations.flatMap(reg =>
      reg.documents.map(doc => ({ doc, trainingTitle: reg.training.title }))
    )

    // Hitung kelengkapan profil SEBELUM penyensoran data sensitif agar indikator tetap akurat
    const hasKtpDoc =
      profileDocs.some(d => d.docKey === 'ktp') ||
      regDocs.some(({ doc }) => /\bktp\b/i.test(doc.documentType) || /\bktp\b/i.test(doc.documentName))
    const hasSupportingDoc =
      profileDocs.some(d => d.docKey !== 'ktp') ||
      regDocs.some(
        ({ doc }) => !/\bktp\b/i.test(doc.documentType) && !/\bktp\b/i.test(doc.documentName)
      )

    const rawCategories: {
      key: string
      label: string
      items: CompletenessChecklistItem[]
    }[] = [
      {
        key: 'personal',
        label: 'Identitas Pribadi',
        items: [
          { key: 'fullName', label: 'Nama Lengkap', filled: Boolean(toStr(target.fullName)) },
          { key: 'phone', label: 'No. HP / WhatsApp', filled: Boolean(toStr(p?.phone)) },
          {
            key: 'nik',
            label: 'NIK (16 Digit)',
            filled: Boolean(p?.nik && /^\d{16}$/.test(p.nik.trim())),
            sensitive: true
          },
          {
            key: 'birthInfo',
            label: 'Tempat & Tanggal Lahir',
            filled: Boolean(toStr(p?.birthPlace) && p?.birthDate),
            sensitive: true
          },
          { key: 'gender', label: 'Jenis Kelamin', filled: Boolean(toStr(p?.gender)) }
        ]
      },
      {
        key: 'domicile',
        label: 'Wilayah & Domisili',
        items: [
          {
            key: 'region',
            label: 'Wilayah Administratif (Provinsi - Kelurahan)',
            filled: Boolean(
              toStr(p?.provinceName) &&
                toStr(p?.regencyName) &&
                toStr(p?.districtName) &&
                toStr(p?.villageName)
            )
          },
          {
            key: 'address',
            label: 'Alamat Lengkap',
            filled: Boolean(toStr(p?.address)),
            sensitive: true
          }
        ]
      },
      {
        key: 'career',
        label: 'Pendidikan, Pekerjaan & Usaha',
        items: [
          { key: 'education', label: 'Pendidikan Terakhir', filled: Boolean(toStr(pp?.education)) },
          { key: 'institution', label: 'Instansi / Lembaga', filled: Boolean(toStr(pp?.institution)) },
          {
            key: 'workOrBusiness',
            label: 'Pekerjaan atau Nama Usaha',
            filled: Boolean(toStr(pp?.occupation) || toStr(pp?.businessName))
          }
        ]
      },
      {
        key: 'intent',
        label: 'Minat & Tujuan Pelatihan',
        items: [
          { key: 'interest', label: 'Minat Pelatihan', filled: Boolean(toStr(pp?.interest)) },
          { key: 'purpose', label: 'Tujuan Mengikuti', filled: Boolean(toStr(pp?.purpose)) },
          { key: 'motivation', label: 'Motivasi Mengikuti', filled: Boolean(toStr(pp?.motivation)) }
        ]
      },
      {
        key: 'documents',
        label: 'Kelengkapan Dokumen',
        items: [
          { key: 'ktp', label: 'Foto / Scan KTP', filled: hasKtpDoc, sensitive: true },
          { key: 'supporting', label: 'Ijazah / Sertifikat / Dokumen Pendukung', filled: hasSupportingDoc }
        ]
      }
    ]

    const categories: CompletenessCategory[] = rawCategories.map(cat => {
      const completed = cat.items.filter(i => i.filled).length
      return {
        key: cat.key,
        label: cat.label,
        completed,
        total: cat.items.length,
        items: cat.items
      }
    })

    const completedCount = categories.reduce((acc, c) => acc + c.completed, 0)
    const totalCount = categories.reduce((acc, c) => acc + c.total, 0)
    const percentage = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0

    // Susun dokumen & terapkan penyensoran ketat untuk pelatih
    let hiddenSensitiveDocCount = 0

    const mappedProfileDocs: ParticipantDetailDocument[] = []
    for (const doc of profileDocs) {
      const isSensitive = doc.docKey === 'ktp' || SENSITIVE_DOC_REGEX.test(doc.title)
      if (!canViewSensitive && isSensitive) {
        hiddenSensitiveDocCount += 1
        continue
      }
      mappedProfileDocs.push({
        id: doc.id,
        source: 'profile',
        key: doc.docKey,
        title: doc.title,
        fileName: doc.fileName,
        fileUrl: doc.fileUrl,
        fileSize: doc.fileSize,
        mimeType: doc.mimeType,
        verificationStatus: doc.verificationStatus,
        verificationNotes: doc.verificationNotes ?? null,
        uploadedAt: doc.createdAt.toISOString(),
        verifiedAt: doc.verifiedAt ? doc.verifiedAt.toISOString() : null,
        verifiedByName: doc.verifiedBy?.fullName ?? null,
        trainingTitle: null,
        canVerify
      })
    }

    const mappedRegDocs: ParticipantDetailDocument[] = []
    for (const { doc, trainingTitle } of regDocs) {
      if (!canViewSensitive && isSensitiveRegistrationDoc(doc.documentType, doc.documentName)) {
        hiddenSensitiveDocCount += 1
        continue
      }
      mappedRegDocs.push({
        id: doc.id,
        source: 'registration',
        key: doc.documentType,
        title: doc.documentName,
        fileName: doc.fileName,
        fileUrl: doc.fileUrl,
        fileSize: null,
        mimeType: null,
        verificationStatus: doc.verificationStatus,
        verificationNotes: doc.verificationNotes ?? null,
        uploadedAt: doc.uploadedAt.toISOString(),
        verifiedAt: doc.reviewedAt ? doc.reviewedAt.toISOString() : null,
        verifiedByName: doc.reviewedBy?.fullName ?? null,
        trainingTitle,
        canVerify: false
      })
    }

    const trainings: ParticipantDetailTrainingItem[] = target.trainingParticipations
      .filter(tp => !tp.training.deletedAt)
      .map(tp => {
        const assessment = tp.assessments[0] ?? null
        const cert = tp.certificates[0] ?? null
        const isAssigned = tp.training.instructors.some(
          i => i.trainerProfile.userId === viewerUserId
        )

        return {
          id: tp.id,
          trainingId: tp.training.id,
          trainingCode: tp.training.code,
          trainingTitle: tp.training.title,
          trainingCategory: tp.training.category?.name ?? null,
          trainingMethod: tp.training.method,
          trainingLocation: tp.training.sessions[0]?.location ?? null,
          batchLabel: tp.training.batchLabel,
          trainingStatus: tp.training.status,
          startDate: tp.training.startDate ? tp.training.startDate.toISOString() : null,
          endDate: tp.training.endDate ? tp.training.endDate.toISOString() : null,
          attendanceStatus: tp.attendanceStatus,
          joinedAt: tp.joinedAt.toISOString(),
          finalScore: assessment?.finalScore !== null && assessment?.finalScore !== undefined ? Number(assessment.finalScore) : null,
          gradeLabel: assessment?.gradeLabel ?? null,
          isPassed: assessment?.isPassed ?? null,
          assessmentStatus: assessment?.status ?? null,
          certificateNumber: cert?.certificateNumber ?? null,
          certificateStatus: cert?.status ?? null,
          certificateIssuedAt: cert?.issuedAt ? cert.issuedAt.toISOString() : null,
          isTrainerAssignedTraining: isAssigned
        }
      })

    const registrations: ParticipantDetailRegistrationItem[] = target.trainingRegistrations
      .filter(tr => !tr.training.deletedAt)
      .map(tr => ({
        id: tr.id,
        registrationCode: tr.registrationCode,
        trainingId: tr.training.id,
        trainingCode: tr.training.code,
        trainingTitle: tr.training.title,
        status: tr.registrationStatus,
        registeredAt: tr.registeredAt.toISOString(),
        documentsCount: canViewSensitive
          ? tr.documents.length
          : tr.documents.filter(d => !isSensitiveRegistrationDoc(d.documentType, d.documentName)).length
      }))

    const payload: ParticipantDetailPayload = {
      viewer: {
        mode: viewerMode,
        canViewSensitive,
        canVerify
      },
      user: {
        id: target.id,
        publicId: target.publicId,
        fullName: target.fullName,
        email: target.email,
        username: target.username,
        status: target.status,
        isActive: target.isActive,
        createdAt: target.createdAt.toISOString(),
        lastLoginAt: target.lastLoginAt ? target.lastLoginAt.toISOString() : null
      },
      baseProfile: {
        avatarUrl: toStr(p?.avatarUrl),
        nik: canViewSensitive ? toStr(p?.nik) : null,
        phone: toStr(p?.phone),
        birthPlace: canViewSensitive ? toStr(p?.birthPlace) : null,
        birthDate: canViewSensitive && p?.birthDate ? p.birthDate.toISOString() : null,
        gender: toStr(p?.gender),
        nationality: toStr(p?.nationality),
        maritalStatus: canViewSensitive ? toStr(p?.maritalStatus) : null,
        religion: canViewSensitive ? toStr(p?.religion) : null,
        provinceName: toStr(p?.provinceName),
        regencyName: toStr(p?.regencyName),
        districtName: canViewSensitive ? toStr(p?.districtName) : null,
        villageName: canViewSensitive ? toStr(p?.villageName) : null,
        address: canViewSensitive ? toStr(p?.address) : null,
        postalCode: canViewSensitive ? toStr(p?.postalCode) : null
      },
      participantProfile: {
        id: pp?.id ?? null,
        participantCode: pp?.participantCode ?? null,
        institution: toStr(pp?.institution),
        education: toStr(pp?.education),
        major: toStr(pp?.major),
        graduationYear: toStr(pp?.graduationYear),
        occupation: toStr(pp?.occupation),
        companyName: toStr(pp?.companyName),
        position: toStr(pp?.position),
        businessName: toStr(pp?.businessName),
        businessField: toStr(pp?.businessField),
        interest: toStr(pp?.interest),
        purpose: toStr(pp?.purpose),
        motivation: toStr(pp?.motivation),
        batchLabel: pp?.batchLabel ?? null,
        verificationStatus: pp?.verificationStatus ?? 'PENDING',
        verificationNotes: pp?.verificationNotes ?? null,
        verifiedAt: pp?.verifiedAt ? pp.verifiedAt.toISOString() : null,
        notes: toStr(pp?.notes)
      },
      completeness: {
        percentage,
        completedCount,
        totalCount,
        isComplete: completedCount === totalCount,
        categories
      },
      documents: [...mappedProfileDocs, ...mappedRegDocs],
      hiddenSensitiveDocCount,
      trainings,
      registrations
    }

    return {
      success: true as const,
      statusCode: 200,
      data: payload
    }
  },

  async verifyProfileDocument(
    viewerUserId: string,
    participantIdOrPublicId: string,
    documentId: string,
    input: {
      verificationStatus: DocumentVerificationStatus
      verificationNotes?: string | null
    }
  ) {
    const viewer = await prisma.user.findUnique({
      where: { id: viewerUserId },
      select: {
        id: true,
        fullName: true,
        roles: {
          where: { role: { isActive: true } },
          select: { role: { select: { name: true } } }
        }
      }
    })

    if (!viewer) {
      return { success: false as const, statusCode: 401, message: 'Sesi pengguna tidak valid.' }
    }

    const mode = resolveViewerMode(viewer.roles.map(r => r.role.name))
    if (mode !== 'admin' && mode !== 'staff') {
      return {
        success: false as const,
        statusCode: 403,
        message: 'Hanya Admin atau Pegawai yang dapat memverifikasi dokumen peserta.'
      }
    }

    const target = await prisma.user.findFirst({
      where: {
        deletedAt: null,
        OR: [
          { id: participantIdOrPublicId },
          { publicId: participantIdOrPublicId },
          { participantProfile: { is: { id: participantIdOrPublicId } } }
        ]
      },
      select: {
        id: true,
        fullName: true,
        participantProfile: { select: { id: true } }
      }
    })

    if (!target?.participantProfile) {
      return {
        success: false as const,
        statusCode: 404,
        message: 'Profil peserta tidak ditemukan.'
      }
    }

    const doc = await prisma.participantDocument.findFirst({
      where: {
        id: documentId,
        participantProfileId: target.participantProfile.id
      }
    })

    if (!doc) {
      return {
        success: false as const,
        statusCode: 404,
        message: 'Dokumen peserta tidak ditemukan.'
      }
    }

    const updated = await prisma.participantDocument.update({
      where: { id: doc.id },
      data: {
        verificationStatus: input.verificationStatus,
        verificationNotes: toStr(input.verificationNotes),
        verifiedById: viewerUserId,
        verifiedAt: new Date()
      }
    })

    const isApproved = input.verificationStatus === 'APPROVED'
    const isRejected = input.verificationStatus === 'REJECTED'

    void Promise.allSettled([
      ActivityLogService.record({
        userId: viewerUserId,
        actorName: viewer.fullName,
        activity: isApproved ? 'Menyetujui Dokumen Peserta' : isRejected ? 'Menolak Dokumen Peserta' : 'Memperbarui Status Dokumen Peserta',
        action: isApproved ? 'approve' : isRejected ? 'reject' : 'update',
        module: 'PARTICIPANT_DOCUMENTS',
        description: `Dokumen "${doc.title}" milik ${target.fullName} ditandai ${input.verificationStatus}.`,
        reason: toStr(input.verificationNotes),
        targetType: 'ParticipantDocument',
        targetId: doc.id,
        targetName: doc.title,
        metadata: {
          participantUserId: target.id,
          verificationStatus: input.verificationStatus
        }
      }),
      NotificationService.create({
        scope: 'USER',
        userId: target.id,
        category: 'VERIFICATION',
        title: isApproved
          ? 'Dokumen Profil Disetujui'
          : isRejected
            ? 'Dokumen Profil Ditolak'
            : 'Status Dokumen Diperbarui',
        subtitle: toStr(input.verificationNotes)
          ? `Dokumen "${doc.title}": ${toStr(input.verificationNotes)}`
          : `Dokumen "${doc.title}" telah ditinjau oleh petugas (${input.verificationStatus}).`,
        href: '/participants/profile',
        avatarIcon: isApproved ? 'tabler-file-check' : isRejected ? 'tabler-file-x' : 'tabler-file-info',
        avatarColor: isApproved ? 'success' : isRejected ? 'error' : 'info'
      })
    ])

    return {
      success: true as const,
      statusCode: 200,
      message: 'Status verifikasi dokumen berhasil diperbarui.',
      data: {
        id: updated.id,
        verificationStatus: updated.verificationStatus,
        verificationNotes: updated.verificationNotes
      }
    }
  }
}
