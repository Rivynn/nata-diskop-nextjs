import { prisma } from '@/libs/prisma'

export type PublicTrainingItem = {
  id: string
  title: string
  slug: string
  category: string
  date: string
  time: string
  location: string
  mode: string
  duration: string
  level: string
  trainer: string
  trainerRole: string
  organizer: string
  status: string
  quota: number
  registered: number
  certificate: boolean
  description: string
  image: string
}

function formatDateId(value: unknown): string {
  if (!value) return 'Jadwal Menyusul'
  const date = value instanceof Date ? value : new Date(String(value))

  if (Number.isNaN(date.getTime())) return String(value)

  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Makassar'
  }).format(date)
}

function normalizeMode(raw: unknown): string {
  const val = String(raw ?? '').trim().toLowerCase()

  if (val === 'online' || val === 'daring') return 'Online'
  if (val === 'hybrid') return 'Hybrid'

  return 'Offline'
}

function normalizeLevel(raw: unknown): string {
  const val = String(raw ?? '').trim().toLowerCase()

  if (val.includes('lanjut') || val === 'advanced') return 'Lanjutan'
  if (val.includes('menengah') || val === 'intermediate') return 'Menengah'

  return 'Pemula'
}

function normalizeStatus(raw: unknown): string {
  const val = String(raw ?? '').trim().toLowerCase()

  if (val.includes('tutup') || val === 'closed' || val === 'completed' || val === 'cancelled') {
    return 'Pendaftaran Ditutup'
  }

  if (val.includes('segera') || val === 'draft' || val === 'upcoming') {
    return 'Segera Dibuka'
  }

  return 'Pendaftaran Dibuka'
}

export class PublicTrainingService {
  static async listPublicTrainings(params?: {
    search?: string
    category?: string
    mode?: string
    level?: string
    status?: string
    certificateOnly?: boolean
  }): Promise<PublicTrainingItem[]> {
    const db = prisma as unknown as Record<string, any>
    const model = db.training ?? db.trainings ?? db.program ?? db.course

    if (!model || typeof model.findMany !== 'function') {
      return []
    }

    const rows = await model
      .findMany({
        where: { deletedAt: null },
        include: {
          category: true,
          trainer: true,
          _count: {
            select: { registrations: true }
          }
        },
        orderBy: { createdAt: 'desc' }
      })
      .catch(() =>
        model.findMany({
          orderBy: { createdAt: 'desc' }
        })
      )
      .catch(() => model.findMany())

    const items: PublicTrainingItem[] = (Array.isArray(rows) ? rows : []).map(
      (row: Record<string, any>, idx: number) => {
        const title = String(row.title ?? row.name ?? '').trim()
        const slug = String(
          row.slug ??
          title
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, '')
        )

        const categoryObj =
          row.category && typeof row.category === 'object' ? row.category : null
        const category = String(
          categoryObj?.name ?? row.categoryName ?? row.category ?? 'Umum'
        ).trim()

        const trainerObj =
          row.trainer && typeof row.trainer === 'object'
            ? row.trainer
            : row.instructor && typeof row.instructor === 'object'
              ? row.instructor
              : null

        const trainer = String(
          trainerObj?.fullName ??
          trainerObj?.name ??
          row.trainerName ??
          row.trainer ??
          'Instruktur DISKOP'
        ).trim()

        const trainerRole = String(
          trainerObj?.expertise ??
          trainerObj?.roleTitle ??
          trainerObj?.position ??
          row.trainerRole ??
          'Instruktur Pelatihan'
        ).trim()

        const quota = Math.max(Number(row.quota ?? row.maxParticipants ?? row.capacity ?? 0) || 0, 0)
        const registeredCount = Array.isArray(row.registrations)
          ? row.registrations.length
          : Array.isArray(row.enrollments)
            ? row.enrollments.length
            : Number(row._count?.registrations ?? row.registeredCount ?? row.registered ?? 0) || 0

        const durationHours = Number(row.durationHours ?? 0)
        const duration =
          typeof row.duration === 'string' && row.duration.trim()
            ? row.duration.trim()
            : durationHours > 0
              ? `${Math.max(1, Math.ceil(durationHours / 7))} Hari`
              : '1 Hari'

        return {
          id: String(row.id ?? idx + 1),
          title,
          slug,
          category,
          date: formatDateId(row.startDate ?? row.date ?? row.createdAt),
          time: String(row.timeSlot ?? row.time ?? '09.00–15.00 WITA').trim(),
          location: String(row.location ?? row.venue ?? 'Banjarbaru').trim(),
          mode: normalizeMode(row.mode ?? row.method ?? row.deliveryMode),
          duration,
          level: normalizeLevel(row.level),
          trainer,
          trainerRole,
          organizer: String(row.organizer ?? 'DISKOP Kota Banjarbaru').trim(),
          status: normalizeStatus(row.status),
          quota,
          registered: quota > 0 ? Math.min(Math.max(registeredCount, 0), quota) : Math.max(registeredCount, 0),
          certificate: Boolean(
            row.certificate ?? row.hasCertificate ?? row.isCertified ?? false
          ),
          description: String(row.description ?? row.summary ?? '').trim(),
          image: String(row.image ?? row.thumbnailUrl ?? row.bannerUrl ?? '').trim()
        }
      }
    )

    const q = (params?.search ?? '').trim().toLowerCase()

    return items.filter(item => {
      if (
        q &&
        !item.title.toLowerCase().includes(q) &&
        !item.category.toLowerCase().includes(q) &&
        !item.description.toLowerCase().includes(q) &&
        !item.trainer.toLowerCase().includes(q)
      ) {
        return false
      }

      if (params?.category && params.category !== 'all' && item.category !== params.category) {
        return false
      }

      if (params?.mode && params.mode !== 'all' && item.mode !== params.mode) {
        return false
      }

      if (params?.level && params.level !== 'all' && item.level !== params.level) {
        return false
      }

      if (params?.status && params.status !== 'all' && item.status !== params.status) {
        return false
      }

      if (params?.certificateOnly && !item.certificate) {
        return false
      }

      return true
    })
  }
}
