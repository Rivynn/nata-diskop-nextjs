import { prisma } from '@/libs/prisma'

export type CreateExpertiseInput = {
  name: string
  slug?: string
  color?: string
  description?: string | null
  notes?: string | null
  instructorIds?: string[]
  actorId?: string | null
}

export type UpdateExpertiseInput = {
  name?: string
  slug?: string
  color?: string
  description?: string | null
  notes?: string | null
  isActive?: boolean
  instructorIds?: string[]
  actorId?: string | null
}

export class ExpertiseServiceError extends Error {
  statusCode: number

  constructor(message: string, statusCode = 400) {
    super(message)
    this.name = 'ExpertiseServiceError'
    this.statusCode = statusCode
  }
}

export const generateExpertiseSlug = (value: string) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')

const getTrainingCountMapByExpertiseIds = async (expertiseIds: number[]) => {
  const counts = new Map<number, number>()
  if (expertiseIds.length === 0) return counts

  const assignments = await prisma.trainingInstructor.findMany({
    where: {
      training: {
        deletedAt: null
      },
      trainerProfile: {
        user: {
          deletedAt: null
        },
        expertises: {
          some: {
            expertiseId: { in: expertiseIds }
          }
        }
      }
    },
    select: {
      trainingId: true,
      trainerProfile: {
        select: {
          expertises: {
            where: {
              expertiseId: { in: expertiseIds }
            },
            select: {
              expertiseId: true
            }
          }
        }
      }
    }
  })

  const uniqueTrainingsByExpertise = new Map<number, Set<string>>()

  for (const row of assignments) {
    for (const rel of row.trainerProfile.expertises) {
      if (!uniqueTrainingsByExpertise.has(rel.expertiseId)) {
        uniqueTrainingsByExpertise.set(rel.expertiseId, new Set<string>())
      }
      uniqueTrainingsByExpertise.get(rel.expertiseId)!.add(row.trainingId)
    }
  }

  for (const expId of expertiseIds) {
    counts.set(expId, uniqueTrainingsByExpertise.get(expId)?.size ?? 0)
  }

  return counts
}

const formatExpertiseRecord = (
  exp: {
    id: number
    publicId: string
    name: string
    slug: string
    color: string
    description: string | null
    notes: string | null
    isActive: boolean
    createdAt: Date
    updatedAt: Date
    trainers: {
      trainerProfile: {
        id: string
        user: {
          fullName: string
          deletedAt: Date | null
          profile: { avatarUrl: string | null } | null
        }
      }
    }[]
  },
  totalTrainings = 0
) => {
  const mappedInstructors = exp.trainers
    .filter(rel => rel.trainerProfile?.user && !rel.trainerProfile.user.deletedAt)
    .map(rel => ({
      id: rel.trainerProfile.id,
      name: rel.trainerProfile.user.fullName,
      avatar: rel.trainerProfile.user.profile?.avatarUrl ?? '/images/avatars/1.png'
    }))

  return {
    id: exp.id,
    publicId: exp.publicId,
    name: exp.name,
    slug: exp.slug,
    color: exp.color,
    description: exp.description,
    notes: exp.notes,
    isActive: exp.isActive,
    totalInstructors: mappedInstructors.length,
    totalTrainings,
    instructors: mappedInstructors,
    createdAt: exp.createdAt.toISOString(),
    updatedAt: exp.updatedAt.toISOString()
  }
}

export const expertiseService = {
  async listWithInstructors() {
    const [expertises, trainers] = await Promise.all([
      prisma.expertise.findMany({
        where: { deletedAt: null },
        orderBy: { name: 'asc' },
        include: {
          trainers: {
            include: {
              trainerProfile: {
                include: {
                  user: {
                    include: { profile: true }
                  }
                }
              }
            }
          }
        }
      }),
      prisma.trainerProfile.findMany({
        where: {
          user: { deletedAt: null }
        },
        include: {
          user: {
            include: { profile: true }
          }
        }
      })
    ])

    const trainingCountMap = await getTrainingCountMapByExpertiseIds(
      expertises.map(exp => exp.id)
    )

    return {
      expertises: expertises.map(exp =>
        formatExpertiseRecord(exp, trainingCountMap.get(exp.id) ?? 0)
      ),
      instructors: trainers.map(tp => ({
        id: tp.id,
        name: tp.user.fullName,
        avatar: tp.user.profile?.avatarUrl ?? '/images/avatars/1.png'
      }))
    }
  },

  async create(input: CreateExpertiseInput) {
    const name = input.name.trim()
    const slug = generateExpertiseSlug(input.slug?.trim() || name)
    const instructorIds = Array.from(
      new Set((input.instructorIds ?? []).map(id => String(id).trim()).filter(Boolean))
    )

    if (!name || name.length < 3) {
      throw new ExpertiseServiceError('Nama keahlian minimal 3 karakter.', 400)
    }

    if (!slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      throw new ExpertiseServiceError('Slug keahlian tidak valid.', 400)
    }

    const duplicate = await prisma.expertise.findFirst({
      where: {
        deletedAt: null,
        OR: [{ name }, { slug }]
      }
    })

    if (duplicate) {
      const isNameDup = duplicate.name.toLowerCase() === name.toLowerCase()
      throw new ExpertiseServiceError(
        isNameDup ? 'Nama keahlian sudah digunakan.' : 'Slug keahlian sudah digunakan.',
        409
      )
    }

    const created = await prisma.$transaction(async tx => {
      const exp = await tx.expertise.create({
        data: {
          name,
          slug,
          color: input.color?.trim() || 'primary',
          description: input.description?.trim() || null,
          notes: input.notes?.trim() || null,
          isActive: true,
          createdById: input.actorId ?? null,
          updatedById: input.actorId ?? null
        }
      })

      if (instructorIds.length > 0) {
        await tx.trainerExpertise.createMany({
          data: instructorIds.map((trainerProfileId, index) => ({
            expertiseId: exp.id,
            trainerProfileId,
            isPrimary: index === 0,
            assignedById: input.actorId ?? null
          })),
          skipDuplicates: true
        })
      }

      return tx.expertise.findUniqueOrThrow({
        where: { id: exp.id },
        include: {
          trainers: {
            include: {
              trainerProfile: {
                include: {
                  user: {
                    include: { profile: true }
                  }
                }
              }
            }
          }
        }
      })
    })

    const trainingCountMap = await getTrainingCountMapByExpertiseIds([created.id])

    return formatExpertiseRecord(created, trainingCountMap.get(created.id) ?? 0)
  },

  async update(id: number, input: UpdateExpertiseInput) {
    if (!Number.isInteger(id) || id <= 0) {
      throw new ExpertiseServiceError('ID keahlian tidak valid.', 400)
    }

    const existing = await prisma.expertise.findFirst({
      where: { id, deletedAt: null }
    })

    if (!existing) {
      throw new ExpertiseServiceError('Data keahlian tidak ditemukan.', 404)
    }

    const nextName = input.name !== undefined ? input.name.trim() : existing.name
    const nextSlug =
      input.slug !== undefined || input.name !== undefined
        ? generateExpertiseSlug(input.slug?.trim() || nextName)
        : existing.slug

    if (!nextName || nextName.length < 3) {
      throw new ExpertiseServiceError('Nama keahlian minimal 3 karakter.', 400)
    }

    if (!nextSlug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(nextSlug)) {
      throw new ExpertiseServiceError('Slug keahlian tidak valid.', 400)
    }

    const duplicate = await prisma.expertise.findFirst({
      where: {
        id: { not: id },
        deletedAt: null,
        OR: [{ name: nextName }, { slug: nextSlug }]
      }
    })

    if (duplicate) {
      const isNameDup = duplicate.name.toLowerCase() === nextName.toLowerCase()
      throw new ExpertiseServiceError(
        isNameDup ? 'Nama keahlian sudah digunakan.' : 'Slug keahlian sudah digunakan.',
        409
      )
    }

    const instructorIds =
      input.instructorIds !== undefined
        ? Array.from(
          new Set(input.instructorIds.map(item => String(item).trim()).filter(Boolean))
        )
        : undefined

    const updated = await prisma.$transaction(async tx => {
      await tx.expertise.update({
        where: { id },
        data: {
          name: nextName,
          slug: nextSlug,
          ...(input.color !== undefined ? { color: input.color.trim() || 'primary' } : {}),
          ...(input.description !== undefined
            ? { description: input.description?.trim() || null }
            : {}),
          ...(input.notes !== undefined ? { notes: input.notes?.trim() || null } : {}),
          ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
          updatedById: input.actorId ?? null
        }
      })

      if (instructorIds !== undefined) {
        await tx.trainerExpertise.deleteMany({
          where: { expertiseId: id }
        })

        if (instructorIds.length > 0) {
          await tx.trainerExpertise.createMany({
            data: instructorIds.map((trainerProfileId, index) => ({
              expertiseId: id,
              trainerProfileId,
              isPrimary: index === 0,
              assignedById: input.actorId ?? null
            })),
            skipDuplicates: true
          })
        }
      }

      return tx.expertise.findUniqueOrThrow({
        where: { id },
        include: {
          trainers: {
            include: {
              trainerProfile: {
                include: {
                  user: {
                    include: { profile: true }
                  }
                }
              }
            }
          }
        }
      })
    })

    const trainingCountMap = await getTrainingCountMapByExpertiseIds([updated.id])

    return formatExpertiseRecord(updated, trainingCountMap.get(updated.id) ?? 0)
  },

  async remove(id: number, actorId?: string | null) {
    if (!Number.isInteger(id) || id <= 0) {
      throw new ExpertiseServiceError('ID keahlian tidak valid.', 400)
    }

    const existing = await prisma.expertise.findFirst({
      where: { id, deletedAt: null },
      include: {
        _count: {
          select: { trainers: true }
        }
      }
    })

    if (!existing) {
      throw new ExpertiseServiceError('Data keahlian tidak ditemukan.', 404)
    }

    if (existing._count.trainers > 0) {
      throw new ExpertiseServiceError(
        `Keahlian "${existing.name}" masih digunakan oleh ${existing._count.trainers} pelatih.`,
        409
      )
    }

    await prisma.expertise.update({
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
