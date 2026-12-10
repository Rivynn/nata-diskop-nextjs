import { cookies, headers } from 'next/headers'
import { redirect } from 'next/navigation'

import { prisma } from '@/libs/prisma'

const ROLE_ROUTE_MAP: Record<string, string> = {
  ADMIN: '/admin',
  ADMINISTRATOR: '/admin',
  SUPER_ADMIN: '/admin',
  STAFF: '/staff',
  PEGAWAI: '/staff',
  TRAINER: '/trainer',
  PELATIH: '/trainer',
  PARTICIPANT: '/participant',
  PESERTA: '/participant',
  VENDOR: '/vendor',
  MITRA: '/vendor'
}

const resolveTargetPathByRole = (rawRole?: string | null, homePath?: string | null): string => {
  const normalized = String(rawRole ?? '')
    .trim()
    .toUpperCase()

  if (homePath && homePath.startsWith('/')) {
    if ((normalized === 'STAFF' || normalized === 'PEGAWAI') && homePath === '/admin') {
      return '/staff'
    }

    return homePath
  }

  return ROLE_ROUTE_MAP[normalized] || '/admin'
}

async function resolveAuthenticatedTargetPath(): Promise<string | null> {
  const cookieStore = await cookies()
  const headerStore = await headers()

  const cookieHeader = cookieStore.toString()
  const authHeader = headerStore.get('authorization')

  const sessionEndpoints = ['/api/auth/me', '/api/auth/session', '/api/session']
  const host = headerStore.get('x-forwarded-host') || headerStore.get('host')
  const protocol = headerStore.get('x-forwarded-proto') || 'http'
  const baseUrl = host ? `${protocol}://${host}` : process.env.NEXT_PUBLIC_APP_URL || ''

  if (baseUrl) {
    for (const endpoint of sessionEndpoints) {
      try {
        const res = await fetch(`${baseUrl}${endpoint}`, {
          method: 'GET',
          cache: 'no-store',
          headers: {
            Accept: 'application/json',
            ...(cookieHeader ? { cookie: cookieHeader } : {}),
            ...(authHeader ? { authorization: authHeader } : {})
          }
        })

        if (!res.ok) continue

        const json = await res.json().catch(() => null)
        const userObj =
          json?.user ??
          json?.data?.user ??
          (json?.data && typeof json.data === 'object' ? json.data : null)

        if (userObj && (userObj.id || userObj.email || userObj.role)) {
          const roleFromArray = Array.isArray(userObj.roles)
            ? userObj.roles[0]?.role?.name ?? userObj.roles[0]?.name ?? userObj.roles[0]
            : null

          const roleValue =
            typeof userObj.role === 'string'
              ? userObj.role
              : userObj.role?.name ?? roleFromArray

          return resolveTargetPathByRole(roleValue, userObj.homePath)
        }
      } catch {
        // Lanjut ke fallback berikutnya
      }
    }
  }

  // Fallback langsung ke DB jika ada userId di cookie umum (sesuaikan nama cookie jika perlu)
  const candidateUserId =
    cookieStore.get('userId')?.value ||
    cookieStore.get('user_id')?.value ||
    null

  if (candidateUserId) {
    const dbUser = await prisma.user.findUnique({
      where: { id: candidateUserId },
      select: {
        isActive: true,
        roles: {
          orderBy: { assignedAt: 'asc' },
          include: {
            role: {
              select: { name: true, homePath: true, isActive: true }
            }
          }
        }
      }
    })

    if (dbUser && dbUser.isActive) {
      const activeRole = dbUser.roles.find(r => r.role.isActive)?.role ?? dbUser.roles[0]?.role
      return resolveTargetPathByRole(activeRole?.name, activeRole?.homePath)
    }
  }

  return null
}

export default async function DashboardRedirectPage() {
  const targetPath = await resolveAuthenticatedTargetPath()

  if (!targetPath) {
    redirect('/auth/login?callbackUrl=/dashboard')
  }

  redirect(targetPath)
}
