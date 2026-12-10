import { TrainingLevel, TrainingMethod, TrainingStatus } from '@/generated/prisma/client'
import { prisma } from '@/libs/prisma'

export type TrainingListStatus =
  | 'draft'
  | 'published'
  | 'ongoing'
  | 'completed'
  | 'cancelled'

export type TrainingSpeakerItem = {
  id: string
  name: string
  avatar?: string | null
  position?: string | null
  organization?: string | null
  rating?: number | null
  reviewCount?: number | null
}

export type TrainingListItem = {
  id: string
  code: string
  title: string
  category: string
  level: string
  shortDescription: string
  cover?: string | null
  featured: boolean
  status: TrainingListStatus
  schedule: {
    startDate?: string | null
    endDate?: string | null
    format: 'offline' | 'online' | 'hybrid'
  }
  registration: {
    openAt?: string | null
    closeAt?: string | null
    quota: number
    registered: number
    isOpen: boolean
    waitingList: boolean
  }
  target: {
    requirements: string[]
  }
  certificate: {
    available: boolean
  }
  partner: {
    isCollaborative: boolean
    companyName?: string | null
  }
  speakers: TrainingSpeakerItem[]
  skills: string[]
}

function mapDbStatusToUiStatus(
  status: TrainingStatus,
  isPublished: boolean
): TrainingListStatus {
  if (status === TrainingStatus.CANCELLED) return 'cancelled'
  if (status === TrainingStatus.COMPLETED) return 'completed'
  if (status === TrainingStatus.ONGOING) return 'ongoing'
  if (status === TrainingStatus.DRAFT) return 'draft'
  return isPublished ? 'published' : 'draft'
}

function mapDbMethodToFormat(method: TrainingMethod): 'offline' | 'online' | 'hybrid' {
  if (method === TrainingMethod.ONLINE) return 'online'
  if (method === TrainingMethod.HYBRID) return 'hybrid'
  return 'offline'
}

function mapLevelLabel(level: TrainingLevel): string {
  if (level === TrainingLevel.INTERMEDIATE) return 'Menengah'
  if (level === TrainingLevel.ADVANCED) return 'Lanjutan'
  return 'Pemula'
}

function parseStringArray(raw: unknown): string[] {
  if (!Array.isArray(raw)) return []
  return raw
    .map(item => (typeof item === 'string' ? item.trim() : ''))
    .filter(Boolean)
}

export async function getTrainingList(params?: {
  search?: string
  category?: string
  status?: string
  registration?: string
  featuredOnly?: boolean
  hideCompleted?: boolean
}): Promise<TrainingListItem[]> {
  const trainings = await prisma.training.findMany({
    where: {
      deletedAt: null
    },
    orderBy: [{ isFeatured: 'desc' }, { startDate: 'desc' }, { createdAt: 'desc' }],
    include: {
      category: {
        select: { name: true }
      },
      vendor: {
        select: { companyName: true }
      },
      instructors: {
        orderBy: [{ isLead: 'desc' }, { assignedAt: 'asc' }],
        include: {
          trainerProfile: {
            select: {
              id: true,
              position: true,
              organizationName: true,
              rating: true,
              totalReviews: true,
              organization: {
                select: { name: true }
              },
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
      _count: {
        select: {
          participants: true
        }
      }
    }
  })

  const mapped: TrainingListItem[] = trainings.map(t => {
    const speakers: TrainingSpeakerItem[] = t.instructors
      .map(inst => {
        const tp = inst.trainerProfile
        if (!tp?.user?.fullName) return null
        const numericRating = tp.rating != null ? Number(tp.rating) : null
        return {
          id: tp.id,
          name: tp.user.fullName,
          avatar: tp.user.profile?.avatarUrl ?? null,
          position: tp.position ?? (inst.isLead ? 'Instruktur Utama' : 'Instruktur'),
          organization: tp.organizationName ?? tp.organization?.name ?? null,
          rating: Number.isFinite(numericRating) ? numericRating : null,
          reviewCount: tp.totalReviews ?? 0
        }
      })
      .filter((s): s is TrainingSpeakerItem => Boolean(s))

    const requirements = parseStringArray(t.requirements)
    const competencies = parseStringArray(t.competencies)
    const tags = parseStringArray(t.tags)
    const skills = competencies.length > 0 ? competencies : tags

    return {
      id: t.id,
      code: t.code,
      title: t.title,
      category: t.category?.name ?? 'Umum',
      level: mapLevelLabel(t.level),
      shortDescription: t.shortDescription,
      cover: t.coverUrl ?? null,
      featured: Boolean(t.isFeatured),
      status: mapDbStatusToUiStatus(t.status, t.isPublished),
      schedule: {
        startDate: t.startDate ? t.startDate.toISOString() : null,
        endDate: t.endDate ? t.endDate.toISOString() : null,
        format: mapDbMethodToFormat(t.method)
      },
      registration: {
        openAt: t.registrationStart ? t.registrationStart.toISOString() : null,
        closeAt: t.registrationEnd ? t.registrationEnd.toISOString() : null,
        quota: t.quota ?? 0,
        registered: t._count.participants ?? 0,
        isOpen: Boolean(t.registrationOpen),
        waitingList: Boolean(t.waitingListEnabled)
      },
      target: {
        requirements
      },
      certificate: {
        available: Boolean(t.certificateEnabled)
      },
      partner: {
        isCollaborative: Boolean(t.isCollaborative || t.vendorId),
        companyName: t.vendor?.companyName ?? null
      },
      speakers,
      skills
    }
  })

  const query = params?.search?.trim().toLowerCase() ?? ''

  return mapped.filter(item => {
    if (params?.hideCompleted && item.status === 'completed') return false
    if (params?.featuredOnly && !item.featured) return false
    if (params?.category && params.category !== 'All' && item.category !== params.category) {
      return false
    }
    if (params?.status && params.status !== 'All' && item.status !== params.status) {
      return false
    }

    if (query) {
      const hit =
        item.title.toLowerCase().includes(query) ||
        item.code.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query) ||
        item.shortDescription.toLowerCase().includes(query) ||
        item.speakers.some(s => s.name.toLowerCase().includes(query)) ||
        item.skills.some(sk => sk.toLowerCase().includes(query)) ||
        (item.partner.companyName ?? '').toLowerCase().includes(query)
      if (!hit) return false
    }

    return true
  })
}
