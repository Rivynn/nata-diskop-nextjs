import { notFound } from 'next/navigation'
import type { Metadata } from 'next'

import {
  ParticipantAttendanceStatus,
  TrainingLevel,
  TrainingMethod,
  TrainingStatus
} from '@/generated/prisma/client'
import { prisma } from '@/libs/prisma'
import PublicTrainingDetailView, {
  type PublicTrainingDetailDTO
} from '@/views/trainings/detail/PublicTrainingDetailView'

type PageProps = {
  params: Promise<{ slug: string }>
}

export const dynamic = 'force-dynamic'

function parseStringArray(raw: unknown): string[] {
  if (!Array.isArray(raw)) return []
  return raw.map(item => String(item ?? '').trim()).filter(Boolean)
}

function mapLevelLabel(level: TrainingLevel): string {
  if (level === TrainingLevel.INTERMEDIATE) return 'Menengah'
  if (level === TrainingLevel.ADVANCED) return 'Lanjutan'
  return 'Pemula'
}

function mapMethodLabel(method: TrainingMethod): string {
  if (method === TrainingMethod.ONLINE) return 'Online'
  if (method === TrainingMethod.HYBRID) return 'Hybrid'
  return 'Offline'
}

async function loadPublicTraining(rawSlug: string) {
  const decoded = decodeURIComponent(rawSlug).trim()
  if (!decoded) return null

  return prisma.training.findFirst({
    where: {
      deletedAt: null,
      OR: [
        { slug: decoded },
        { id: decoded },
        { publicId: decoded },
        { code: decoded }
      ]
    },
    include: {
      category: {
        select: { name: true }
      },
      vendor: {
        select: { companyName: true, city: true, address: true }
      },
      instructors: {
        orderBy: [{ isLead: 'desc' }, { createdAt: 'asc' }],
        include: {
          trainerProfile: {
            include: {
              user: {
                select: {
                  fullName: true,
                  profile: {
                    select: { avatarUrl: true }
                  }
                }
              }
            }
          }
        }
      },
      sessions: {
        orderBy: { sessionNumber: 'asc' },
        include: {
          materials: {
            orderBy: { order: 'asc' }
          }
        }
      },
      _count: {
        select: {
          participants: {
            where: {
              attendanceStatus: { not: ParticipantAttendanceStatus.CANCELLED }
            }
          }
        }
      }
    }
  })
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params
  const training = await loadPublicTraining(slug)

  if (!training || (!training.isPublished && !training.isFeatured)) {
    return {
      title: 'Pelatihan Tidak Ditemukan | DISKOP Kota Banjarbaru'
    }
  }

  return {
    title: `${training.title} | Pelatihan DISKOP Banjarbaru`,
    description: training.shortDescription
  }
}

const PublicTrainingDetailPage = async ({ params }: PageProps) => {
  const { slug } = await params
  const training = await loadPublicTraining(slug)

  if (!training || (!training.isPublished && !training.isFeatured)) {
    notFound()
  }

  const now = new Date()
  const registeredCount = training._count.participants
  const isFull = training.quota > 0 && registeredCount >= training.quota
  const notStartedWindow = Boolean(
    training.registrationStart && new Date(training.registrationStart) > now
  )
  const endedWindow = Boolean(
    training.registrationEnd && new Date(training.registrationEnd) < now
  )

  const isComingSoon =
    training.status === TrainingStatus.DRAFT ||
    (!training.registrationOpen &&
      training.status === TrainingStatus.PUBLISHED &&
      notStartedWindow) ||
    (training.status === TrainingStatus.PUBLISHED && notStartedWindow)

  const canRegister =
    training.isPublished &&
    training.status === TrainingStatus.PUBLISHED &&
    training.registrationOpen &&
    !notStartedWindow &&
    !endedWindow &&
    (!isFull || training.waitingListEnabled)

  let statusBadge: PublicTrainingDetailDTO['statusBadge'] = {
    label: 'Pendaftaran Dibuka',
    color: 'success'
  }
  let disabledReason: string | null = null

  if (training.status === TrainingStatus.CANCELLED) {
    statusBadge = { label: 'Dibatalkan', color: 'error' }
    disabledReason = 'Program pelatihan ini telah dibatalkan.'
  } else if (training.status === TrainingStatus.COMPLETED) {
    statusBadge = { label: 'Selesai', color: 'secondary' }
    disabledReason = 'Program pelatihan telah selesai dilaksanakan.'
  } else if (training.status === TrainingStatus.ONGOING) {
    statusBadge = { label: 'Sedang Berlangsung', color: 'info' }
    disabledReason = 'Kelas sudah berlangsung dan pendaftaran telah ditutup.'
  } else if (isComingSoon) {
    statusBadge = { label: 'Segera Dibuka', color: 'warning' }
    disabledReason = training.registrationStart
      ? 'Pendaftaran akan dibuka sesuai jadwal yang tertera.'
      : 'Program ini akan segera dibuka oleh penyelenggara.'
  } else if (endedWindow) {
    statusBadge = { label: 'Pendaftaran Berakhir', color: 'secondary' }
    disabledReason = 'Batas waktu pendaftaran program ini telah berakhir.'
  } else if (!training.registrationOpen) {
    statusBadge = { label: 'Pendaftaran Ditutup', color: 'secondary' }
    disabledReason = 'Pendaftaran untuk program ini sedang ditutup.'
  } else if (isFull && !training.waitingListEnabled) {
    statusBadge = { label: 'Kuota Penuh', color: 'error' }
    disabledReason = 'Kuota peserta telah terpenuhi.'
  } else if (isFull && training.waitingListEnabled) {
    statusBadge = { label: 'Daftar Tunggu', color: 'warning' }
  }

  const firstSessionWithLoc = training.sessions.find(s => Boolean(s.location))
  const locationSummary =
    firstSessionWithLoc?.location ||
    (training.method === TrainingMethod.ONLINE
      ? 'Daring (Online)'
      : training.vendor?.companyName || 'Balai Pelatihan DISKOP Banjarbaru')

  const dto: PublicTrainingDetailDTO = {
    id: training.id,
    code: training.code,
    slug: training.slug,
    title: training.title,
    batchLabel: training.batchLabel,
    shortDescription: training.shortDescription,
    description: training.description,
    categoryName: training.category?.name ?? null,
    vendorName: training.vendor?.companyName ?? null,
    vendorCity: training.vendor?.city ?? null,
    levelLabel: mapLevelLabel(training.level),
    methodLabel: mapMethodLabel(training.method),
    statusBadge,
    isComingSoon,
    isFull,
    canRegister,
    disabledReason,
    startDate: training.startDate ? training.startDate.toISOString() : null,
    endDate: training.endDate ? training.endDate.toISOString() : null,
    registrationStart: training.registrationStart
      ? training.registrationStart.toISOString()
      : null,
    registrationEnd: training.registrationEnd
      ? training.registrationEnd.toISOString()
      : null,
    waitingListEnabled: training.waitingListEnabled,
    quota: training.quota,
    registeredCount,
    certificateEnabled: training.certificateEnabled,
    coverUrl: training.coverUrl ?? training.bannerUrl ?? null,
    targetAudience: training.targetAudience ?? null,
    locationSummary,
    competencies: parseStringArray(training.competencies),
    benefits: parseStringArray(training.benefits),
    requirements: parseStringArray(training.requirements),
    instructors: training.instructors
      .filter(i => Boolean(i.trainerProfile?.user?.fullName))
      .map(i => ({
        id: i.trainerProfile.id,
        fullName: i.trainerProfile.user.fullName,
        isLead: Boolean(i.isLead),
        position: i.trainerProfile.position ?? i.roleNote ?? null,
        specialization: i.trainerProfile.specialization ?? null,
        organizationName: i.trainerProfile.organizationName ?? null,
        avatarUrl: i.trainerProfile.user.profile?.avatarUrl ?? null
      })),
    sessions: training.sessions.map(s => ({
      id: s.id,
      sessionNumber: s.sessionNumber,
      title: s.title,
      description: s.description,
      sessionDate: s.sessionDate.toISOString(),
      location: s.location,
      materials: s.materials.map(m => ({
        id: m.id,
        type: String(m.type),
        title: m.title,
        startTime: m.startTime,
        endTime: m.endTime,
        durationMinutes: m.durationMinutes
      }))
    }))
  }

  return <PublicTrainingDetailView training={dto} />
}

export default PublicTrainingDetailPage
