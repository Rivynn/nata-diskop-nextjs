import { prisma } from '@/libs/prisma'

export type CreateTrainingCategoryInput = {
  name: string
  slug?: string
  description?: string | null
  status?: 'active' | 'inactive'
  isActive?: boolean
  actorId?: string | null
}

export type UpdateTrainingCategoryInput = {
  name?: string
  slug?: string
  description?: string | null
  status?: 'active' | 'inactive'
  isActive?: boolean
  actorId?: string | null
}

export class TrainingCategoryServiceError extends Error {
  statusCode: number

  constructor(message: string, statusCode = 400) {
    super(message)
    this.name = 'TrainingCategoryServiceError'
    this.statusCode = statusCode
  }
}

export const generateTrainingCategorySlug = (value: string) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')

const formatCategoryRecord = (cat: {
  id: number
  publicId: string
  name: string
  slug: string
  description: string | null
  isActive: boolean
  createdAt: Date
  updatedAt: Date
  trainings?: {
    id: string
    _count?: {
      participants: number
    }
  }[]
}) => {
  const trainings = cat.trainings ?? []
  const totalTrainings = trainings.length

  const totalParticipants = trainings.reduce(
    (sum, tr) => sum + (tr._count?.participants ?? 0),
    0
  )

  return {
    id: cat.id,
    publicId: cat.publicId,
    name: cat.name,
    slug: cat.slug,
    description: cat.description ?? '',
    totalTrainings,
    totalParticipants,
    status: cat.isActive ? ('active' as const) : ('inactive' as const),
    createdAt: cat.createdAt.toISOString(),
    updatedAt: cat.updatedAt.toISOString()
  }
}

export const trainingCategoryService = {
  async list() {
    const categories = await prisma.trainingCategory.findMany({
      where: { deletedAt: null },
      orderBy: { name: 'asc' },
      include: {
        trainings: {
          where: { deletedAt: null },
          select: {
            id: true,
            _count: {
              select: {
                participants: true
              }
            }
          }
        }
      }
    })

    return categories.map(formatCategoryRecord)
  },

  async create(input: CreateTrainingCategoryInput) {
    const name = input.name.trim()
    const slug = generateTrainingCategorySlug(input.slug?.trim() || name)

    if (!name || name.length < 3) {
      throw new TrainingCategoryServiceError('Nama kategori minimal 3 karakter.', 400)
    }

    if (!slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      throw new TrainingCategoryServiceError('Slug kategori tidak valid.', 400)
    }

    const duplicate = await prisma.trainingCategory.findFirst({
      where: {
        deletedAt: null,
        OR: [{ name }, { slug }]
      }
    })

    if (duplicate) {
      const isNameDup = duplicate.name.toLowerCase() === name.toLowerCase()
      throw new TrainingCategoryServiceError(
        isNameDup ? 'Nama kategori sudah digunakan.' : 'Slug kategori sudah digunakan.',
        409
      )
    }

    const isActive =
      input.status !== undefined
        ? input.status !== 'inactive'
        : input.isActive !== undefined
          ? input.isActive
          : true

    const created = await prisma.trainingCategory.create({
      data: {
        name: name.slice(0, 100),
        slug: slug.slice(0, 100),
        description: input.description?.trim() ? input.description.trim().slice(0, 500) : null,
        isActive,
        createdById: input.actorId ?? null,
        updatedById: input.actorId ?? null
      }
    })

    return formatCategoryRecord(created)
  },

  async update(id: number, input: UpdateTrainingCategoryInput) {
    if (!Number.isInteger(id) || id <= 0) {
      throw new TrainingCategoryServiceError('ID kategori tidak valid.', 400)
    }

    const existing = await prisma.trainingCategory.findFirst({
      where: { id, deletedAt: null }
    })

    if (!existing) {
      throw new TrainingCategoryServiceError('Data kategori tidak ditemukan.', 404)
    }

    const nextName = input.name !== undefined ? input.name.trim() : existing.name
    const nextSlug =
      input.slug !== undefined || input.name !== undefined
        ? generateTrainingCategorySlug(input.slug?.trim() || nextName)
        : existing.slug

    if (!nextName || nextName.length < 3) {
      throw new TrainingCategoryServiceError('Nama kategori minimal 3 karakter.', 400)
    }

    if (!nextSlug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(nextSlug)) {
      throw new TrainingCategoryServiceError('Slug kategori tidak valid.', 400)
    }

    const duplicate = await prisma.trainingCategory.findFirst({
      where: {
        id: { not: id },
        deletedAt: null,
        OR: [{ name: nextName }, { slug: nextSlug }]
      }
    })

    if (duplicate) {
      const isNameDup = duplicate.name.toLowerCase() === nextName.toLowerCase()
      throw new TrainingCategoryServiceError(
        isNameDup ? 'Nama kategori sudah digunakan.' : 'Slug kategori sudah digunakan.',
        409
      )
    }

    const nextIsActive =
      input.status !== undefined
        ? input.status !== 'inactive'
        : input.isActive !== undefined
          ? input.isActive
          : existing.isActive

    const updated = await prisma.trainingCategory.update({
      where: { id },
      data: {
        name: nextName.slice(0, 100),
        slug: nextSlug.slice(0, 100),
        ...(input.description !== undefined
          ? {
            description: input.description?.trim()
              ? input.description.trim().slice(0, 500)
              : null
          }
          : {}),
        isActive: nextIsActive,
        updatedById: input.actorId ?? null
      },
      include: {
        trainings: {
          where: { deletedAt: null },
          select: {
            id: true,
            _count: {
              select: {
                participants: true
              }
            }
          }
        }
      }
    })

    return formatCategoryRecord(updated)
  },

  async remove(id: number, actorId?: string | null) {
    if (!Number.isInteger(id) || id <= 0) {
      throw new TrainingCategoryServiceError('ID kategori tidak valid.', 400)
    }

    const existing = await prisma.trainingCategory.findFirst({
      where: { id, deletedAt: null },
      include: {
        _count: {
          select: {
            trainings: {
              where: { deletedAt: null }
            }
          }
        }
      }
    })

    if (!existing) {
      throw new TrainingCategoryServiceError('Data kategori tidak ditemukan.', 404)
    }

    if ((existing._count?.trainings ?? 0) > 0) {
      throw new TrainingCategoryServiceError(
        `Kategori "${existing.name}" masih digunakan oleh ${existing._count.trainings} pelatihan.`,
        409
      )
    }

    await prisma.trainingCategory.update({
      where: { id },
      data: {
        isActive: false,
        deletedAt: new Date(),
        deletedById: actorId ?? null
      }
    })

    return { name: existing.name }
  }
}
