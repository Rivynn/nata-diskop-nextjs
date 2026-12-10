import { prisma } from '@/libs/prisma'

export type NavbarSearchRoleMode = 'admin' | 'staff' | 'trainer' | 'participant' | 'vendor'

export type NavbarSearchTrainingResult = {
  id: string
  code: string
  title: string
  batchLabel: string | null
  categoryName: string | null
  status: string
  href: string
}

export type NavbarSearchUserResult = {
  id: string
  fullName: string
  roleLabel: string
  subtitle: string
  avatarUrl: string | null
  href: string
  isParticipant: boolean
}

export type NavbarSearchPayload = {
  mode: NavbarSearchRoleMode
  canSearchParticipants: boolean
  canSearchAllUsers: boolean
  trainings: {
    items: NavbarSearchTrainingResult[]
    hasMore: boolean
    nextOffset: number
  }
  participants: {
    items: NavbarSearchUserResult[]
    hasMore: boolean
    nextOffset: number
  }
  users: {
    items: NavbarSearchUserResult[]
    hasMore: boolean
    nextOffset: number
  }
}

function resolveMode(roleNames: string[], panelHint?: string | null): NavbarSearchRoleMode {
  const upper = new Set(roleNames.map(r => r.trim().toUpperCase()))

  const hint = (panelHint || '').trim().toLowerCase()
  if (hint === 'admin' && (upper.has('ADMIN') || upper.has('SUPER_ADMIN') || upper.has('SUPERADMIN'))) {
    return 'admin'
  }
  if (hint === 'staff' && (upper.has('STAFF') || upper.has('PEGAWAI') || upper.has('ADMIN'))) {
    return 'staff'
  }
  if (hint === 'trainer' && (upper.has('TRAINER') || upper.has('PELATIH'))) {
    return 'trainer'
  }
  if (hint === 'participant' && (upper.has('PARTICIPANT') || upper.has('PESERTA'))) {
    return 'participant'
  }

  if (upper.has('ADMIN') || upper.has('SUPER_ADMIN') || upper.has('SUPERADMIN')) return 'admin'
  if (upper.has('STAFF') || upper.has('PEGAWAI') || upper.has('EMPLOYEE')) return 'staff'
  if (upper.has('TRAINER') || upper.has('PELATIH') || upper.has('INSTRUCTOR')) return 'trainer'
  if (upper.has('VENDOR')) return 'vendor'
  return 'participant'
}

function resolveUserPrimaryRoleLabel(roles: { role: { name: string } }[], fallback: {
  hasParticipant: boolean
  hasTrainer: boolean
  hasEmployee: boolean
}): string {
  const names = roles.map(r => r.role.name.trim().toUpperCase())
  if (names.includes('ADMIN') || names.includes('SUPER_ADMIN') || names.includes('SUPERADMIN')) {
    return 'Admin'
  }
  if (names.includes('STAFF') || names.includes('PEGAWAI')) return 'Pegawai'
  if (names.includes('TRAINER') || names.includes('PELATIH') || fallback.hasTrainer) return 'Pelatih'
  if (names.includes('PARTICIPANT') || names.includes('PESERTA') || fallback.hasParticipant) {
    return 'Peserta'
  }
  if (names.includes('VENDOR')) return 'Mitra'
  if (fallback.hasEmployee) return 'Pegawai'
  return names[0] || 'Pengguna'
}

export const NavbarSearchService = {
  async search(params: {
    viewerUserId: string
    query: string
    panelHint?: string | null
    limit?: number
    trainingOffset?: number
    participantOffset?: number
    userOffset?: number
    includeTrainings?: boolean
    includeParticipants?: boolean
    includeUsers?: boolean
  }): Promise<NavbarSearchPayload> {
    const cleanQuery = params.query.trim()
    const limit = Math.min(Math.max(Number(params.limit) || 5, 1), 10)
    const trainingOffset = Math.max(Number(params.trainingOffset) || 0, 0)
    const participantOffset = Math.max(Number(params.participantOffset) || 0, 0)
    const userOffset = Math.max(Number(params.userOffset) || 0, 0)

    const viewer = await prisma.user.findUnique({
      where: { id: params.viewerUserId },
      select: {
        id: true,
        roles: {
          where: { role: { isActive: true } },
          select: { role: { select: { name: true } } }
        }
      }
    })

    const roleNames = (viewer?.roles ?? []).map(r => r.role.name)
    const mode = resolveMode(roleNames, params.panelHint)

    const canSearchParticipants = mode === 'admin' || mode === 'staff' || mode === 'trainer'
    const canSearchAllUsers = mode === 'admin' || mode === 'staff'

    // 1. Cari Pelatihan (berkala sesuai limit & offset)
    let trainingItems: NavbarSearchTrainingResult[] = []
    let hasMoreTrainings = false

    if (params.includeTrainings !== false) {
      const trainingWhere = {
        deletedAt: null,
        ...(mode === 'participant' ? { isPublished: true } : {}),
        ...(mode === 'trainer'
          ? {
              instructors: {
                some: { trainerProfile: { userId: params.viewerUserId } }
              }
            }
          : {}),
        ...(cleanQuery
          ? {
              OR: [
                { title: { contains: cleanQuery } },
                { code: { contains: cleanQuery } },
                { batchLabel: { contains: cleanQuery } },
                { category: { is: { name: { contains: cleanQuery } } } }
              ]
            }
          : {})
      }

      const rows = await prisma.training.findMany({
        where: trainingWhere,
        orderBy: [{ updatedAt: 'desc' }],
        skip: trainingOffset,
        take: limit + 1,
        select: {
          id: true,
          code: true,
          title: true,
          batchLabel: true,
          status: true,
          category: { select: { name: true } },
          ...(mode === 'participant'
            ? {
                participants: {
                  where: { userId: params.viewerUserId },
                  select: { id: true },
                  take: 1
                }
              }
            : {})
        }
      })

      hasMoreTrainings = rows.length > limit
      const sliced = rows.slice(0, limit)

      trainingItems = sliced.map(t => {
        let href = `/admin/trainings/${t.id}`
        if (mode === 'staff') href = `/staff/trainings/${t.id}`
        else if (mode === 'trainer') href = `/trainer/trainings/${t.id}`
        else if (mode === 'vendor') href = '/vendor'
        else if (mode === 'participant') {
          const enrolled =
            'participants' in t && Array.isArray(t.participants) && t.participants.length > 0
          href = enrolled
            ? `/participant/trainings/${t.id}`
            : `/participant/catalog?q=${encodeURIComponent(t.code)}`
        }

        return {
          id: t.id,
          code: t.code,
          title: t.title,
          batchLabel: t.batchLabel,
          categoryName: t.category?.name ?? null,
          status: t.status,
          href
        }
      })
    }

    // 2. Cari Profil Peserta (Admin & Pegawai akses penuh; Pelatih hanya peserta di kelasnya & TANPA data sensitif)
    let participantItems: NavbarSearchUserResult[] = []
    let hasMoreParticipants = false

    if (canSearchParticipants && params.includeParticipants !== false) {
      const participantWhere = {
        deletedAt: null,
        ...(mode === 'trainer'
          ? {
              trainingParticipations: {
                some: {
                  training: {
                    deletedAt: null,
                    instructors: {
                      some: { trainerProfile: { userId: params.viewerUserId } }
                    }
                  }
                }
              }
            }
          : {
              OR: [
                { participantProfile: { isNot: null } },
                {
                  roles: {
                    some: {
                      role: {
                        name: { in: ['PARTICIPANT', 'PESERTA'] }
                      }
                    }
                  }
                }
              ]
            }),
        ...(cleanQuery
          ? mode === 'trainer'
            ? {
                OR: [
                  { fullName: { contains: cleanQuery } },
                  { participantProfile: { is: { participantCode: { contains: cleanQuery } } } }
                ]
              }
            : {
                OR: [
                  { fullName: { contains: cleanQuery } },
                  { email: { contains: cleanQuery } },
                  { username: { contains: cleanQuery } },
                  { profile: { is: { phone: { contains: cleanQuery } } } },
                  { participantProfile: { is: { participantCode: { contains: cleanQuery } } } }
                ]
              }
          : {})
      }

      const rows = await prisma.user.findMany({
        where: participantWhere,
        orderBy: { updatedAt: 'desc' },
        skip: participantOffset,
        take: limit + 1,
        select: {
          id: true,
          fullName: true,
          email: mode === 'trainer' ? false : true,
          profile: {
            select: {
              avatarUrl: true,
              phone: mode === 'trainer' ? false : true
            }
          },
          participantProfile: {
            select: {
              participantCode: true,
              institution: true,
              businessName: true
            }
          }
        }
      })

      hasMoreParticipants = rows.length > limit
      const sliced = rows.slice(0, limit)

      participantItems = sliced.map(u => {
        const href =
          mode === 'staff'
            ? `/staff/participants/${u.id}`
            : mode === 'trainer'
              ? `/trainer/participants/${u.id}`
              : `/admin/participants/${u.id}`

        const code = u.participantProfile?.participantCode
        const org = u.participantProfile?.businessName || u.participantProfile?.institution

        const subtitleParts =
          mode === 'trainer'
            ? [code, org].filter(Boolean)
            : [code, u.email, org].filter(Boolean)

        return {
          id: u.id,
          fullName: u.fullName,
          roleLabel: 'Peserta',
          subtitle: subtitleParts.join(' • ') || 'Profil Peserta',
          avatarUrl: u.profile?.avatarUrl ?? null,
          href,
          isParticipant: true
        }
      })
    }

    // 3. Cari Seluruh Pengguna (Khusus Admin & Pegawai — peserta/pelatih tidak boleh mengakses direktori user global)
    let userItems: NavbarSearchUserResult[] = []
    let hasMoreUsers = false

    if (canSearchAllUsers && params.includeUsers !== false) {
      const userWhere = {
        deletedAt: null,
        ...(cleanQuery
          ? {
              OR: [
                { fullName: { contains: cleanQuery } },
                { email: { contains: cleanQuery } },
                { username: { contains: cleanQuery } },
                { profile: { is: { phone: { contains: cleanQuery } } } },
                { participantProfile: { is: { participantCode: { contains: cleanQuery } } } },
                { trainerProfile: { is: { trainerCode: { contains: cleanQuery } } } },
                { employee: { is: { employeeCode: { contains: cleanQuery } } } }
              ]
            }
          : {})
      }

      const rows = await prisma.user.findMany({
        where: userWhere,
        orderBy: { updatedAt: 'desc' },
        skip: userOffset,
        take: limit + 1,
        select: {
          id: true,
          fullName: true,
          email: true,
          username: true,
          profile: {
            select: { avatarUrl: true, phone: true }
          },
          roles: {
            where: { role: { isActive: true } },
            select: { role: { select: { name: true } } }
          },
          participantProfile: {
            select: { id: true, participantCode: true }
          },
          trainerProfile: {
            select: { id: true, trainerCode: true }
          },
          employee: {
            select: { id: true, employeeCode: true }
          }
        }
      })

      hasMoreUsers = rows.length > limit
      const sliced = rows.slice(0, limit)

      userItems = sliced.map(u => {
        const isParticipant = Boolean(
          u.participantProfile ||
            u.roles.some(r => ['PARTICIPANT', 'PESERTA'].includes(r.role.name.toUpperCase()))
        )

        const roleLabel = resolveUserPrimaryRoleLabel(u.roles, {
          hasParticipant: Boolean(u.participantProfile),
          hasTrainer: Boolean(u.trainerProfile),
          hasEmployee: Boolean(u.employee)
        })

        let href = '/admin/users'
        if (mode === 'admin') {
          if (isParticipant) {
            href = `/admin/participants/${u.id}`
          } else if (u.trainerProfile?.id) {
            href = `/admin/instructors/${u.trainerProfile.id}`
          } else if (u.employee?.id) {
            href = `/admin/employees/${u.employee.id}`
          } else {
            href = `/admin/users?search=${encodeURIComponent(u.email || u.fullName)}`
          }
        } else {
          href = isParticipant ? `/staff/participants/${u.id}` : '/staff/chat'
        }

        const code =
          u.participantProfile?.participantCode ||
          u.trainerProfile?.trainerCode ||
          u.employee?.employeeCode

        return {
          id: u.id,
          fullName: u.fullName,
          roleLabel,
          subtitle: [code, u.email || u.username].filter(Boolean).join(' • ') || roleLabel,
          avatarUrl: u.profile?.avatarUrl ?? null,
          href,
          isParticipant
        }
      })
    }

    return {
      mode,
      canSearchParticipants,
      canSearchAllUsers,
      trainings: {
        items: trainingItems,
        hasMore: hasMoreTrainings,
        nextOffset: trainingOffset + trainingItems.length
      },
      participants: {
        items: participantItems,
        hasMore: hasMoreParticipants,
        nextOffset: participantOffset + participantItems.length
      },
      users: {
        items: userItems,
        hasMore: hasMoreUsers,
        nextOffset: userOffset + userItems.length
      }
    }
  }
}
