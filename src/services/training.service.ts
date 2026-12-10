import crypto from 'crypto'
import fs from 'node:fs/promises'
import path from 'node:path'

import type { PrismaClient } from '@/generated/prisma/client'
import {
  TrainingHistoryAction,
  TrainingInstructorRole,
  TrainingLevel,
  TrainingMethod,
  TrainingStatus
} from '@/generated/prisma/client'
import { ActivityLogService } from '@/services/activity-log.service'
import { NotificationService } from '@/services/notification.service'

export class TrainingServiceError extends Error {
  statusCode: number

  constructor(message: string, statusCode = 400) {
    super(message)
    this.name = 'TrainingServiceError'
    this.statusCode = statusCode
  }
}

export type TrainingInstructorInput = {
  id?: string
  trainerProfileId?: string
  role?: 'head' | 'instructor' | 'HEAD' | 'INSTRUCTOR'
  roleNote?: string | null
}

export type TrainingMaterialInput = {
  id?: string
  order?: number
  title: string
  description?: string | null
  startTime: string
  endTime: string
  durationMinutes?: number
  instructorName?: string | null
  instructorId?: string | null
}

export type TrainingSessionInput = {
  id?: string
  order?: number
  sessionNumber?: number
  title: string
  description?: string | null
  date?: string | Date | null
  sessionDate?: string | Date | null
  location?: string | null
  materials?: TrainingMaterialInput[]
}

export type TrainingUpsertPayload = {
  title: string
  slug?: string
  code?: string
  batchLabel?: string | null
  category?: string
  categoryId?: number | null
  vendorId?: number | null
  partnerId?: number | string | null
  isCollaborative?: boolean
  level?: string
  method?: string
  shortDescription: string
  description?: string | null
  targetAudience?: string | null
  targetEmployment?: string[]
  competencies?: string[]
  tags?: string[]
  benefits?: string[]
  requirements?: string[]
  curriculum?: Array<{
    title: string
    description?: string
    durationHours?: number
  }>
  startDate?: string | Date | null
  endDate?: string | Date | null
  registrationStart?: string | Date | null
  registrationEnd?: string | Date | null
  registrationOpen?: boolean
  waitingListEnabled?: boolean
  quota?: number
  minParticipants?: number
  coverUrl?: string | null
  bannerUrl?: string | null
  bannerDescription?: string | null
  promotionDescription?: string | null
  isPublished?: boolean
  isFeatured?: boolean
  status?: string
  assessmentEnabled?: boolean
  passingScore?: number
  gradeRanges?: unknown
  certificateEnabled?: boolean
  certificateNote?: string | null
  instructors?: TrainingInstructorInput[]
  sessions?: TrainingSessionInput[]
  actorId?: string | null
  actorName?: string | null
}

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

export type ListTrainingsParams = {
  search?: string
  category?: string
  status?: string
  featuredOnly?: boolean
  hideCompleted?: boolean
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

function parseDateOrNull(value?: string | Date | null): Date | null {
  if (!value) return null
  const date = value instanceof Date ? value : new Date(String(value))
  return Number.isNaN(date.getTime()) ? null : date
}

function mapLevel(value?: string): TrainingLevel {
  const upper = String(value || 'BEGINNER').toUpperCase()
  if (upper === 'INTERMEDIATE') return TrainingLevel.INTERMEDIATE
  if (upper === 'ADVANCED') return TrainingLevel.ADVANCED
  return TrainingLevel.BEGINNER
}

function mapMethod(value?: string): TrainingMethod {
  const upper = String(value || 'OFFLINE').toUpperCase()
  if (upper === 'ONLINE') return TrainingMethod.ONLINE
  if (upper === 'HYBRID') return TrainingMethod.HYBRID
  return TrainingMethod.OFFLINE
}

function mapStatus(value?: string): TrainingStatus {
  const upper = String(value || 'DRAFT').toUpperCase()
  if (upper === 'OPEN') return TrainingStatus.OPEN
  if (upper === 'ONGOING') return TrainingStatus.ONGOING
  if (upper === 'COMPLETED') return TrainingStatus.COMPLETED
  if (upper === 'CANCELLED') return TrainingStatus.CANCELLED
  return TrainingStatus.DRAFT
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

function mapDbMethodToFormat(
  method: TrainingMethod
): 'offline' | 'online' | 'hybrid' {
  if (method === TrainingMethod.ONLINE) return 'online'
  if (method === TrainingMethod.HYBRID) return 'hybrid'
  return 'offline'
}

function mapLevelLabel(level: TrainingLevel): string {
  if (level === TrainingLevel.INTERMEDIATE) return 'Menengah'
  if (level === TrainingLevel.ADVANCED) return 'Lanjutan'
  return 'Pemula'
}

function normalizeStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return value.map(item => String(item).trim()).filter(Boolean)
}

async function resolveCategoryId(
  prisma: PrismaClient,
  payload: Partial<TrainingUpsertPayload>
): Promise<number | null> {
  if (
    typeof payload.categoryId === 'number' &&
    !Number.isNaN(payload.categoryId)
  ) {
    return payload.categoryId
  }

  const categoryName = payload.category?.trim()
  if (!categoryName) return null

  const byName = await prisma.trainingCategory.findFirst({
    where: {
      name: categoryName,
      deletedAt: null
    },
    select: { id: true }
  })

  if (byName) return byName.id

  const slug = slugify(categoryName) || `kategori-${Date.now()}`
  const createdOrFound = await prisma.trainingCategory.upsert({
    where: { slug },
    update: { name: categoryName, isActive: true, deletedAt: null },
    create: {
      name: categoryName,
      slug,
      isActive: true
    },
    select: { id: true }
  })

  return createdOrFound.id
}

async function resolveVendorId(
  prisma: PrismaClient,
  payload: Partial<TrainingUpsertPayload>
): Promise<number | null> {
  const raw = payload.vendorId !== undefined ? payload.vendorId : payload.partnerId
  if (raw === null || raw === undefined || raw === '') return null
  const num = Number(raw)
  if (!Number.isInteger(num) || num <= 0) return null

  const exists = await prisma.vendor.findFirst({
    where: { id: num, deletedAt: null },
    select: { id: true }
  })

  return exists ? exists.id : null
}

const IMAGE_MIME_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp'
}

async function resolveTrainingMediaUrl(
  rawUrl?: string | null
): Promise<string | null | undefined> {
  if (rawUrl === undefined) return undefined
  if (!rawUrl) return null

  const trimmed = rawUrl.trim()
  if (!trimmed || trimmed.startsWith('blob:')) return null

  if (!trimmed.startsWith('data:image/')) {
    return trimmed.slice(0, 255)
  }

  const match = trimmed.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/)
  if (!match) return null

  const ext = IMAGE_MIME_EXT[match[1].toLowerCase()]
  if (!ext) {
    throw new TrainingServiceError('Format gambar cover/banner harus JPG, PNG, atau WebP.', 400)
  }

  const buffer = Buffer.from(match[2], 'base64')
  if (buffer.length > 5 * 1024 * 1024) {
    throw new TrainingServiceError('Ukuran gambar cover/banner maksimal 5 MB.', 400)
  }

  const absDir = path.join(process.cwd(), 'public', 'uploads', 'trainings')
  await fs.mkdir(absDir, { recursive: true })
  const fileName = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}${ext}`
  await fs.writeFile(path.join(absDir, fileName), buffer)

  return path.posix.join('/uploads', 'trainings', fileName)
}

async function resolveInstructorAssignments(
  prisma: PrismaClient,
  rawInstructors?: TrainingInstructorInput[]
): Promise<
  Array<{
    trainerProfileId: string
    role: TrainingInstructorRole
    isLead: boolean
    roleNote: string | null
  }>
> {
  if (!Array.isArray(rawInstructors) || rawInstructors.length === 0) {
    return []
  }

  const candidateIds = Array.from(
    new Set(
      rawInstructors
        .map(item => String(item.trainerProfileId || item.id || '').trim())
        .filter(Boolean)
    )
  )

  if (candidateIds.length === 0) return []

  const profiles = await prisma.trainerProfile.findMany({
    where: {
      OR: [{ id: { in: candidateIds } }, { userId: { in: candidateIds } }]
    },
    select: {
      id: true,
      userId: true
    }
  })

  const profileByKey = new Map<string, string>()
  for (const p of profiles) {
    profileByKey.set(p.id, p.id)
    profileByKey.set(p.userId, p.id)
  }

  const normalized: Array<{
    trainerProfileId: string
    role: TrainingInstructorRole
    isLead: boolean
    roleNote: string | null
  }> = []

  for (const item of rawInstructors) {
    const key = String(item.trainerProfileId || item.id || '').trim()
    const trainerProfileId = profileByKey.get(key)
    if (!trainerProfileId) continue
    if (normalized.some(n => n.trainerProfileId === trainerProfileId)) continue

    const isHead = String(item.role || '').toUpperCase() === 'HEAD'

    normalized.push({
      trainerProfileId,
      role: isHead
        ? TrainingInstructorRole.HEAD
        : TrainingInstructorRole.INSTRUCTOR,
      isLead: isHead,
      roleNote: item.roleNote ? String(item.roleNote).trim() : null
    })
  }

  if (normalized.length > 0 && !normalized.some(n => n.isLead)) {
    normalized[0].isLead = true
    normalized[0].role = TrainingInstructorRole.HEAD
  }

  return normalized
}

async function generateUniqueSlug(
  prisma: PrismaClient,
  baseTitle: string,
  preferredSlug?: string,
  excludeId?: string
): Promise<string> {
  const base = slugify(preferredSlug || baseTitle) || `pelatihan-${Date.now()}`
  let candidate = base
  let counter = 1

  while (true) {
    const existing = await prisma.training.findFirst({
      where: {
        slug: candidate,
        ...(excludeId ? { NOT: { id: excludeId } } : {})
      },
      select: { id: true }
    })

    if (!existing) return candidate
    counter += 1
    candidate = `${base}-${counter}`
  }
}

async function generateUniqueCode(
  prisma: PrismaClient,
  preferredCode?: string
): Promise<string> {
  if (preferredCode?.trim()) {
    return preferredCode.trim().toUpperCase()
  }

  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '')
  for (let i = 0; i < 5; i++) {
    const suffix = crypto.randomBytes(2).toString('hex').toUpperCase()
    const code = `TRN-${stamp}-${suffix}`
    const exists = await prisma.training.findUnique({
      where: { code },
      select: { id: true }
    })
    if (!exists) return code
  }

  return `TRN-${Date.now()}`
}

export async function listTrainingsService(
  prisma: PrismaClient,
  params?: ListTrainingsParams
): Promise<TrainingListItem[]> {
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
          position:
            tp.position ?? (inst.isLead ? 'Instruktur Utama' : 'Instruktur'),
          organization: tp.organizationName ?? tp.organization?.name ?? null,
          rating: Number.isFinite(numericRating) ? numericRating : null,
          reviewCount: tp.totalReviews ?? 0
        }
      })
      .filter((s): s is TrainingSpeakerItem => Boolean(s))

    const requirements = normalizeStringArray(t.requirements)
    const competencies = normalizeStringArray(t.competencies)
    const tags = normalizeStringArray(t.tags)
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
    if (
      params?.category &&
      params.category !== 'All' &&
      item.category !== params.category
    ) {
      return false
    }
    if (
      params?.status &&
      params.status !== 'All' &&
      item.status !== params.status
    ) {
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

export async function getTrainingByIdService(
  prisma: PrismaClient,
  id: string
) {
  const cleanId = id.trim()
  if (!cleanId) {
    throw new TrainingServiceError('ID pelatihan tidak valid.', 400)
  }

  const training = await prisma.training.findFirst({
    where: {
      id: cleanId,
      deletedAt: null
    },
    include: {
      category: true,
      vendor: true,
      instructors: {
        orderBy: [{ isLead: 'desc' }, { assignedAt: 'asc' }],
        include: {
          trainerProfile: {
            include: {
              user: {
                select: {
                  id: true,
                  fullName: true,
                  email: true
                }
              }
            }
          }
        }
      },
      sessions: {
        orderBy: [{ sessionNumber: 'asc' }, { sessionDate: 'asc' }],
        include: {
          materials: {
            orderBy: [{ order: 'asc' }, { startTime: 'asc' }]
          }
        }
      }
    }
  })

  if (!training) {
    throw new TrainingServiceError('Data pelatihan tidak ditemukan.', 404)
  }

  return training
}

export async function createTrainingService(
  prisma: PrismaClient,
  payload: TrainingUpsertPayload
) {
  const title = payload.title?.trim()
  if (!title) {
    throw new TrainingServiceError('Nama pelatihan wajib diisi.', 400)
  }

  const shortDescription = payload.shortDescription?.trim()
  if (!shortDescription) {
    throw new TrainingServiceError('Deskripsi singkat wajib diisi.', 400)
  }

  const startDate = parseDateOrNull(payload.startDate)
  const endDate = parseDateOrNull(payload.endDate)
  if (startDate && endDate && endDate < startDate) {
    throw new TrainingServiceError(
      'Tanggal selesai pelatihan tidak boleh sebelum tanggal mulai.',
      400
    )
  }

  const categoryId = await resolveCategoryId(prisma, payload)
  const vendorId = await resolveVendorId(prisma, payload)
  const [coverUrl, bannerUrl] = await Promise.all([
    resolveTrainingMediaUrl(payload.coverUrl),
    resolveTrainingMediaUrl(payload.bannerUrl)
  ])
  const instructorAssignments = await resolveInstructorAssignments(
    prisma,
    payload.instructors
  )
  const slug = await generateUniqueSlug(prisma, title, payload.slug)
  const code = await generateUniqueCode(prisma, payload.code)
  const initialStatus = payload.status
    ? mapStatus(payload.status)
    : payload.isPublished
      ? TrainingStatus.OPEN
      : TrainingStatus.DRAFT

  const created = await prisma.$transaction(async tx => {
    const training = await tx.training.create({
      data: {
        code,
        slug,
        title,
        batchLabel: payload.batchLabel?.trim() || null,
        shortDescription,
        description: payload.description?.trim() || shortDescription,
        categoryId,
        vendorId,
        isCollaborative:
          typeof payload.isCollaborative === 'boolean'
            ? payload.isCollaborative
            : Boolean(vendorId),
        level: mapLevel(payload.level),
        method: mapMethod(payload.method),
        targetAudience: payload.targetAudience?.trim() || null,
        targetEmployment: normalizeStringArray(payload.targetEmployment),
        competencies: normalizeStringArray(payload.competencies),
        tags: normalizeStringArray(payload.tags),
        benefits: normalizeStringArray(payload.benefits),
        requirements: normalizeStringArray(payload.requirements),
        curriculum: Array.isArray(payload.curriculum) ? payload.curriculum : [],
        status: initialStatus,
        startDate,
        endDate,
        registrationStart: parseDateOrNull(payload.registrationStart),
        registrationEnd: parseDateOrNull(payload.registrationEnd),
        registrationOpen:
          typeof payload.registrationOpen === 'boolean'
            ? payload.registrationOpen
            : true,
        waitingListEnabled: Boolean(payload.waitingListEnabled),
        quota:
          typeof payload.quota === 'number' && payload.quota > 0
            ? payload.quota
            : 30,
        minParticipants:
          typeof payload.minParticipants === 'number' &&
          payload.minParticipants > 0
            ? payload.minParticipants
            : 1,
        coverUrl: coverUrl ?? null,
        bannerUrl: bannerUrl ?? null,
        bannerDescription: payload.bannerDescription?.trim() || null,
        promotionDescription: payload.promotionDescription?.trim() || null,
        isPublished: Boolean(payload.isPublished),
        isFeatured: Boolean(payload.isFeatured),
        assessmentEnabled:
          typeof payload.assessmentEnabled === 'boolean'
            ? payload.assessmentEnabled
            : true,
        passingScore:
          typeof payload.passingScore === 'number' ? payload.passingScore : 75,
        gradeRanges: (payload.gradeRanges as any) ?? undefined,
        certificateEnabled:
          typeof payload.certificateEnabled === 'boolean'
            ? payload.certificateEnabled
            : true,
        certificateNote: payload.certificateNote?.trim() || null,
        createdById: payload.actorId ?? null,
        updatedById: payload.actorId ?? null
      }
    })

    if (instructorAssignments.length > 0) {
      await tx.trainingInstructor.createMany({
        data: instructorAssignments.map(item => ({
          trainingId: training.id,
          trainerProfileId: item.trainerProfileId,
          role: item.role,
          isLead: item.isLead,
          roleNote: item.roleNote,
          assignedById: payload.actorId ?? null
        }))
      })
    }

    if (Array.isArray(payload.sessions) && payload.sessions.length > 0) {
      for (let i = 0; i < payload.sessions.length; i++) {
        const s = payload.sessions[i]
        const sDate =
          parseDateOrNull(s.sessionDate ?? s.date) ?? startDate ?? new Date()

        const createdSession = await tx.trainingSession.create({
          data: {
            trainingId: training.id,
            sessionNumber: s.sessionNumber ?? s.order ?? i + 1,
            title: s.title.trim() || `Sesi ${i + 1}`,
            description: s.description?.trim() || null,
            sessionDate: sDate,
            location: s.location?.trim() || null
          }
        })

        if (Array.isArray(s.materials) && s.materials.length > 0) {
          await tx.trainingMaterial.createMany({
            data: s.materials.map((m, mIdx) => ({
              sessionId: createdSession.id,
              order: m.order ?? mIdx + 1,
              title: m.title.trim() || `Materi ${mIdx + 1}`,
              description: m.description?.trim() || null,
              instructorName: m.instructorName?.trim() || null,
              instructorId: m.instructorId?.trim() || null,
              startTime: m.startTime || '08:00',
              endTime: m.endTime || '09:00',
              durationMinutes:
                typeof m.durationMinutes === 'number' ? m.durationMinutes : 0
            }))
          })
        }
      }
    }

    await tx.trainingHistory.create({
      data: {
        trainingId: training.id,
        action: TrainingHistoryAction.CREATED,
        newValue: {
          title: training.title,
          slug: training.slug,
          code: training.code,
          status: training.status
        },
        description: `Program pelatihan "${training.title}" (${training.code}) dibuat.`,
        changedById: payload.actorId ?? null,
        changedByName: payload.actorName ?? 'Administrator'
      }
    })

    return training
  })

  void Promise.allSettled([
    ActivityLogService.record({
      userId: payload.actorId ?? null,
      actorName: payload.actorName ?? 'Administrator',
      activity: 'Membuat Program Pelatihan Baru',
      action: 'create',
      module: 'TRAINING',
      description: `Program pelatihan "${created.title}" (${created.code}) dibuat.`,
      targetType: 'Training',
      targetId: created.id,
      targetName: created.title
    }),
    NotificationService.notifyAdminsAndStaff({
      category: 'TRAINING',
      title: 'Pelatihan Baru Dibuat',
      subtitle: `${payload.actorName ?? 'Admin'} membuat program "${created.title}" (${created.code}).`,
      adminHref: `/admin/trainings/${created.id}`,
      staffHref: `/staff/trainings/${created.id}`,
      avatarIcon: 'tabler-school',
      avatarColor: 'primary',
      excludeUserIds: payload.actorId ? [payload.actorId] : undefined
    })
  ])

  return getTrainingByIdService(prisma, created.id)
}

export async function updateTrainingService(
  prisma: PrismaClient,
  id: string,
  payload: Partial<TrainingUpsertPayload>
) {
  const cleanId = id.trim()
  if (!cleanId) {
    throw new TrainingServiceError('ID pelatihan tidak valid.', 400)
  }

  const existing = await prisma.training.findFirst({
    where: {
      id: cleanId,
      deletedAt: null
    }
  })

  if (!existing) {
    throw new TrainingServiceError('Data pelatihan tidak ditemukan.', 404)
  }

  const nextTitle =
    payload.title !== undefined ? payload.title.trim() : existing.title
  if (!nextTitle) {
    throw new TrainingServiceError('Nama pelatihan wajib diisi.', 400)
  }

  const nextShortDesc =
    payload.shortDescription !== undefined
      ? payload.shortDescription.trim()
      : existing.shortDescription
  if (!nextShortDesc) {
    throw new TrainingServiceError('Deskripsi singkat wajib diisi.', 400)
  }

  const nextStartDate =
    payload.startDate !== undefined
      ? parseDateOrNull(payload.startDate)
      : existing.startDate
  const nextEndDate =
    payload.endDate !== undefined
      ? parseDateOrNull(payload.endDate)
      : existing.endDate

  if (nextStartDate && nextEndDate && nextEndDate < nextStartDate) {
    throw new TrainingServiceError(
      'Tanggal selesai pelatihan tidak boleh sebelum tanggal mulai.',
      400
    )
  }

  const nextSlug =
    payload.slug !== undefined || payload.title !== undefined
      ? await generateUniqueSlug(
        prisma,
        nextTitle,
        payload.slug ?? existing.slug,
        cleanId
      )
      : existing.slug

  const nextCategoryId =
    payload.categoryId !== undefined || payload.category !== undefined
      ? await resolveCategoryId(prisma, {
        ...payload,
        title: nextTitle,
        shortDescription: nextShortDesc
      })
      : existing.categoryId

  const nextVendorId =
    payload.vendorId !== undefined || payload.partnerId !== undefined
      ? await resolveVendorId(prisma, payload)
      : existing.vendorId

  const [resolvedCoverUrl, resolvedBannerUrl] = await Promise.all([
    resolveTrainingMediaUrl(payload.coverUrl),
    resolveTrainingMediaUrl(payload.bannerUrl)
  ])

  const nextPublished =
    typeof payload.isPublished === 'boolean' ? payload.isPublished : existing.isPublished

  const nextStatus =
    payload.status !== undefined
      ? mapStatus(payload.status)
      : nextPublished && existing.status === TrainingStatus.DRAFT
        ? TrainingStatus.OPEN
        : !nextPublished && existing.status === TrainingStatus.OPEN
          ? TrainingStatus.DRAFT
          : existing.status

  const shouldUpdateInstructors = Array.isArray(payload.instructors)
  const instructorAssignments = shouldUpdateInstructors
    ? await resolveInstructorAssignments(prisma, payload.instructors)
    : []

  const shouldUpdateSessions = Array.isArray(payload.sessions)

  const updated = await prisma.$transaction(async tx => {
    const training = await tx.training.update({
      where: { id: cleanId },
      data: {
        title: nextTitle,
        slug: nextSlug,
        batchLabel:
          payload.batchLabel !== undefined
            ? payload.batchLabel?.trim() || null
            : existing.batchLabel,
        shortDescription: nextShortDesc,
        description:
          payload.description !== undefined
            ? payload.description?.trim() || nextShortDesc
            : existing.description,
        categoryId: nextCategoryId,
        vendorId: nextVendorId,
        isCollaborative:
          typeof payload.isCollaborative === 'boolean'
            ? payload.isCollaborative
            : payload.vendorId !== undefined || payload.partnerId !== undefined
              ? Boolean(nextVendorId)
              : existing.isCollaborative,
        level:
          payload.level !== undefined ? mapLevel(payload.level) : existing.level,
        method:
          payload.method !== undefined
            ? mapMethod(payload.method)
            : existing.method,
        targetAudience:
          payload.targetAudience !== undefined
            ? payload.targetAudience?.trim() || null
            : existing.targetAudience,
        targetEmployment:
          payload.targetEmployment !== undefined
            ? normalizeStringArray(payload.targetEmployment)
            : (existing.targetEmployment ?? undefined),
        competencies:
          payload.competencies !== undefined
            ? normalizeStringArray(payload.competencies)
            : (existing.competencies ?? undefined),
        tags:
          payload.tags !== undefined
            ? normalizeStringArray(payload.tags)
            : (existing.tags ?? undefined),
        benefits:
          payload.benefits !== undefined
            ? normalizeStringArray(payload.benefits)
            : (existing.benefits ?? undefined),
        requirements:
          payload.requirements !== undefined
            ? normalizeStringArray(payload.requirements)
            : (existing.requirements ?? undefined),
        curriculum:
          payload.curriculum !== undefined
            ? payload.curriculum
            : (existing.curriculum ?? undefined),
        status: nextStatus,
        startDate: nextStartDate,
        endDate: nextEndDate,
        registrationStart:
          payload.registrationStart !== undefined
            ? parseDateOrNull(payload.registrationStart)
            : existing.registrationStart,
        registrationEnd:
          payload.registrationEnd !== undefined
            ? parseDateOrNull(payload.registrationEnd)
            : existing.registrationEnd,
        registrationOpen:
          typeof payload.registrationOpen === 'boolean'
            ? payload.registrationOpen
            : existing.registrationOpen,
        waitingListEnabled:
          typeof payload.waitingListEnabled === 'boolean'
            ? payload.waitingListEnabled
            : existing.waitingListEnabled,
        quota:
          typeof payload.quota === 'number' && payload.quota > 0
            ? payload.quota
            : existing.quota,
        minParticipants:
          typeof payload.minParticipants === 'number' &&
          payload.minParticipants > 0
            ? payload.minParticipants
            : existing.minParticipants,
        coverUrl:
          resolvedCoverUrl !== undefined ? resolvedCoverUrl : existing.coverUrl,
        bannerUrl:
          resolvedBannerUrl !== undefined ? resolvedBannerUrl : existing.bannerUrl,
        bannerDescription:
          payload.bannerDescription !== undefined
            ? payload.bannerDescription?.trim() || null
            : existing.bannerDescription,
        promotionDescription:
          payload.promotionDescription !== undefined
            ? payload.promotionDescription?.trim() || null
            : existing.promotionDescription,
        isPublished:
          typeof payload.isPublished === 'boolean'
            ? payload.isPublished
            : existing.isPublished,
        isFeatured:
          typeof payload.isFeatured === 'boolean'
            ? payload.isFeatured
            : existing.isFeatured,
        assessmentEnabled:
          typeof payload.assessmentEnabled === 'boolean'
            ? payload.assessmentEnabled
            : existing.assessmentEnabled,
        passingScore:
          typeof payload.passingScore === 'number'
            ? payload.passingScore
            : existing.passingScore,
        gradeRanges:
          payload.gradeRanges !== undefined
            ? (payload.gradeRanges as any)
            : (existing.gradeRanges ?? undefined),
        certificateEnabled:
          typeof payload.certificateEnabled === 'boolean'
            ? payload.certificateEnabled
            : existing.certificateEnabled,
        certificateNote:
          payload.certificateNote !== undefined
            ? payload.certificateNote?.trim() || null
            : existing.certificateNote,
        updatedById: payload.actorId ?? existing.updatedById
      }
    })

    if (shouldUpdateInstructors) {
      await tx.trainingInstructor.deleteMany({
        where: { trainingId: cleanId }
      })

      if (instructorAssignments.length > 0) {
        await tx.trainingInstructor.createMany({
          data: instructorAssignments.map(item => ({
            trainingId: cleanId,
            trainerProfileId: item.trainerProfileId,
            role: item.role,
            isLead: item.isLead,
            roleNote: item.roleNote,
            assignedById: payload.actorId ?? null
          }))
        })
      }
    }

    if (shouldUpdateSessions && payload.sessions) {
      const existingSessions = await tx.trainingSession.findMany({
        where: { trainingId: cleanId },
        select: { id: true }
      })
      const existingSessionIds = new Set(existingSessions.map(s => s.id))
      const incomingKeptIds = new Set(
        payload.sessions
          .map(s => (typeof s.id === 'string' ? s.id.trim() : ''))
          .filter(sid => sid && existingSessionIds.has(sid))
      )

      const idsToDelete = existingSessions
        .map(s => s.id)
        .filter(sid => !incomingKeptIds.has(sid))

      if (idsToDelete.length > 0) {
        await tx.trainingSession.deleteMany({
          where: { id: { in: idsToDelete }, trainingId: cleanId }
        })
      }

      for (let i = 0; i < payload.sessions.length; i++) {
        const s = payload.sessions[i]
        const sDate =
          parseDateOrNull(s.sessionDate ?? s.date) ??
          nextStartDate ??
          new Date()
        const sid = typeof s.id === 'string' ? s.id.trim() : ''

        let targetSessionId: string

        if (sid && existingSessionIds.has(sid)) {
          await tx.trainingSession.update({
            where: { id: sid },
            data: {
              sessionNumber: s.sessionNumber ?? s.order ?? i + 1,
              title: s.title.trim() || `Sesi ${i + 1}`,
              description: s.description?.trim() || null,
              sessionDate: sDate,
              location: s.location?.trim() || null
            }
          })
          await tx.trainingMaterial.deleteMany({ where: { sessionId: sid } })
          targetSessionId = sid
        } else {
          const createdSession = await tx.trainingSession.create({
            data: {
              trainingId: cleanId,
              sessionNumber: s.sessionNumber ?? s.order ?? i + 1,
              title: s.title.trim() || `Sesi ${i + 1}`,
              description: s.description?.trim() || null,
              sessionDate: sDate,
              location: s.location?.trim() || null
            }
          })
          targetSessionId = createdSession.id
        }

        if (Array.isArray(s.materials) && s.materials.length > 0) {
          await tx.trainingMaterial.createMany({
            data: s.materials.map((m, mIdx) => ({
              sessionId: targetSessionId,
              order: m.order ?? mIdx + 1,
              title: m.title.trim() || `Materi ${mIdx + 1}`,
              description: m.description?.trim() || null,
              instructorName: m.instructorName?.trim() || null,
              instructorId: m.instructorId?.trim() || null,
              startTime: m.startTime || '08:00',
              endTime: m.endTime || '09:00',
              durationMinutes:
                typeof m.durationMinutes === 'number' ? m.durationMinutes : 0
            }))
          })
        }
      }
    }

    await tx.trainingHistory.create({
      data: {
        trainingId: cleanId,
        action: TrainingHistoryAction.UPDATED,
        previousValue: {
          title: existing.title,
          status: existing.status,
          isPublished: existing.isPublished
        },
        newValue: {
          title: training.title,
          status: training.status,
          isPublished: training.isPublished
        },
        description: `Program pelatihan "${training.title}" (${training.code}) diperbarui.`,
        changedById: payload.actorId ?? null,
        changedByName: payload.actorName ?? 'Administrator'
      }
    })

    return training
  })

  return getTrainingByIdService(prisma, updated.id)
}

export async function deleteTrainingService(
  prisma: PrismaClient,
  id: string,
  actor?: { actorId?: string | null; actorName?: string | null }
) {
  const cleanId = id.trim()
  if (!cleanId) {
    throw new TrainingServiceError('ID pelatihan tidak valid.', 400)
  }

  const existing = await prisma.training.findFirst({
    where: {
      id: cleanId,
      deletedAt: null
    },
    select: {
      id: true,
      code: true,
      title: true,
      status: true
    }
  })

  if (!existing) {
    throw new TrainingServiceError('Data pelatihan tidak ditemukan.', 404)
  }

  const now = new Date()

  await prisma.$transaction(async tx => {
    await tx.training.update({
      where: { id: cleanId },
      data: {
        deletedAt: now,
        deletedById: actor?.actorId ?? null,
        updatedById: actor?.actorId ?? null
      }
    })

    await tx.trainingHistory.create({
      data: {
        trainingId: cleanId,
        action: TrainingHistoryAction.DELETED,
        previousValue: {
          title: existing.title,
          code: existing.code,
          status: existing.status
        },
        description: `Program pelatihan "${existing.title}" (${existing.code}) dihapus.`,
        changedById: actor?.actorId ?? null,
        changedByName: actor?.actorName ?? 'Administrator'
      }
    })
  })

  void ActivityLogService.record({
    userId: actor?.actorId ?? null,
    actorName: actor?.actorName ?? 'Administrator',
    activity: 'Menghapus Program Pelatihan',
    action: 'delete',
    module: 'TRAINING',
    description: `Program pelatihan "${existing.title}" (${existing.code}) dihapus.`,
    targetType: 'Training',
    targetId: cleanId,
    targetName: existing.title
  })

  return { id: cleanId, deletedAt: now.toISOString() }
}

export type TrainingQuickActionInput = {
  action?: 'toggle_featured' | 'toggle_publish' | 'update_flags'
  featured?: boolean
  isFeatured?: boolean
  isPublished?: boolean
  actorId?: string | null
  actorName?: string | null
}

export async function updateTrainingQuickActionService(
  prisma: PrismaClient,
  id: string,
  input: TrainingQuickActionInput
) {
  const cleanId = id?.trim()
  if (!cleanId) {
    throw new TrainingServiceError('ID pelatihan tidak valid.', 400)
  }

  const existing = await prisma.training.findFirst({
    where: {
      id: cleanId,
      deletedAt: null
    },
    select: {
      id: true,
      code: true,
      title: true,
      status: true,
      isFeatured: true,
      isPublished: true
    }
  })

  if (!existing) {
    throw new TrainingServiceError('Data pelatihan tidak ditemukan.', 404)
  }

  const rawFeatured =
    typeof input.isFeatured === 'boolean'
      ? input.isFeatured
      : typeof input.featured === 'boolean'
        ? input.featured
        : existing.isFeatured

  const nextPublished =
    typeof input.isPublished === 'boolean'
      ? input.isPublished
      : existing.isPublished

  const nextStatus =
    nextPublished && existing.status === TrainingStatus.DRAFT
      ? TrainingStatus.OPEN
      : !nextPublished && existing.status === TrainingStatus.OPEN
        ? TrainingStatus.DRAFT
        : existing.status

  const actorId = input.actorId?.trim() || null
  const actorName = input.actorName?.trim() || 'Administrator'

  await prisma.$transaction(async tx => {
    await tx.training.update({
      where: { id: cleanId },
      data: {
        isFeatured: rawFeatured,
        isPublished: nextPublished,
        status: nextStatus,
        updatedById: actorId
      }
    })

    const publishChanged = nextPublished !== existing.isPublished
    const historyAction = publishChanged
      ? nextPublished
        ? TrainingHistoryAction.PUBLISHED
        : TrainingHistoryAction.UNPUBLISHED
      : TrainingHistoryAction.UPDATED

    await tx.trainingHistory.create({
      data: {
        trainingId: cleanId,
        action: historyAction,
        previousValue: {
          isFeatured: existing.isFeatured,
          isPublished: existing.isPublished,
          status: existing.status
        },
        newValue: {
          isFeatured: rawFeatured,
          isPublished: nextPublished,
          status: nextStatus
        },
        description: `Pengaturan cepat program "${existing.title}" (${existing.code}) diperbarui oleh ${actorName}.`,
        changedById: actorId,
        changedByName: actorName
      }
    })
  })

  const publishChanged = nextPublished !== existing.isPublished
  const statusLabel = nextPublished ? 'Dipublikasikan' : 'Disimpan sebagai Draft'

  void Promise.allSettled([
    ActivityLogService.record({
      userId: actorId,
      actorName,
      activity: publishChanged
        ? nextPublished
          ? 'Mempublikasikan Pelatihan'
          : 'Membatalkan Publikasi Pelatihan'
        : 'Memperbarui Status Pelatihan',
      action: publishChanged ? (nextPublished ? 'publish' : 'unpublish') : 'update',
      module: 'TRAINING',
      description: `Program pelatihan "${existing.title}" (${existing.code}) ${publishChanged ? statusLabel.toLowerCase() : 'diperbarui'}.`,
      targetType: 'Training',
      targetId: cleanId,
      targetName: existing.title
    }),
    NotificationService.notifyAdminsAndStaff({
      category: 'TRAINING',
      title: publishChanged ? `Pelatihan ${statusLabel}` : 'Pembaruan Pelatihan',
      subtitle: `${actorName} memperbarui program "${existing.title}" (${existing.code}) — Status: ${statusLabel}.`,
      adminHref: `/admin/trainings/${cleanId}`,
      staffHref: `/staff/trainings/${cleanId}`,
      avatarIcon: nextPublished ? 'tabler-world' : 'tabler-world-off',
      avatarColor: nextPublished ? 'success' : 'warning',
      excludeUserIds: actorId ? [actorId] : undefined
    })
  ])

  return {
    id: cleanId,
    featured: rawFeatured,
    isFeatured: rawFeatured,
    isPublished: nextPublished,
    status: mapDbStatusToUiStatus(nextStatus, nextPublished)
  }
}
