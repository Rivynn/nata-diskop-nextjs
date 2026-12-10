import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import { apiResponse } from '@/libs/response'
import { prisma } from '@/libs/prisma'
import { formatActivityTime, parseUserAgent } from '@/utils/devices'
import type { RecentDeviceItem } from '@/types/devices'

const SESSION_COOKIE_NAMES = ['session_token', 'diskop_session', 'sid']

function mapDeviceType(raw?: string | null): 'desktop' | 'mobile' | 'tablet' {
  const d = (raw || '').toLowerCase()
  if (d === 'mobile' || d === 'tablet') return d
  return 'desktop'
}

export async function GET() {
  try {
    const userId = await getAuthenticatedUserId()

    if (!userId) {
      return NextResponse.json({ success: false, message: 'Sesi tidak valid.' }, { status: 401 })
    }

    const cookieStore = await cookies()
    const currentSessionToken =
      SESSION_COOKIE_NAMES.map(name => cookieStore.get(name)?.value).find(Boolean) ?? null

    const sessions = await prisma.userSession.findMany({
      where: {
        userId,
        status: { in: ['ACTIVE', 'IDLE'] }
      },
      orderBy: { lastActivityAt: 'desc' },
      take: 15,
      select: {
        id: true,
        sessionToken: true,
        device: true,
        operatingSystem: true,
        browser: true,
        ipAddress: true,
        location: true,
        userAgent: true,
        lastActivityAt: true
      }
    })

    const seen = new Set<string>()
    const items: RecentDeviceItem[] = []
    let markedCurrent = false

    for (const s of sessions) {
      const parsedFromUa = parseUserAgent(s.userAgent)
      const browserName = s.browser?.trim() || parsedFromUa.browserName
      const osName = s.operatingSystem?.trim() || parsedFromUa.osName
      const deviceType = mapDeviceType(s.device || parsedFromUa.deviceType)
      const deviceName = osName || parsedFromUa.deviceName
      const location =
        s.location?.trim() ||
        (s.ipAddress ? `IP ${s.ipAddress}` : 'Banjarbaru, Kalimantan Selatan')

      const dedupKey = `${browserName}|${deviceName}|${location}`
      if (seen.has(dedupKey)) continue
      seen.add(dedupKey)

      let isCurrent = false
      if (currentSessionToken) {
        isCurrent = s.sessionToken === currentSessionToken
      } else if (!markedCurrent) {
        isCurrent = true
        markedCurrent = true
      }

      items.push({
        id: s.id,
        browserName,
        osName,
        deviceType,
        deviceName,
        location,
        activity: formatActivityTime(s.lastActivityAt),
        isCurrent
      })

      if (items.length >= 5) break
    }

    // Fallback ke ActivityLog jika user belum memiliki record di UserSession
    if (items.length === 0) {
      const logs = await prisma.activityLog.findMany({
        where: {
          userId,
          action: {
            in: [
              'login',
              'logout',
              'update',
              'change_password',
              'AUTH_LOGIN_SUCCESS',
              'AUTH_GOOGLE_LOGIN_SUCCESS',
              'LOGIN_SUCCESS',
              'USER_LOGIN',
              'PROFILE_UPDATED'
            ]
          }
        },
        orderBy: { createdAt: 'desc' },
        take: 20,
        select: {
          id: true,
          userAgent: true,
          ipAddress: true,
          metadata: true,
          createdAt: true
        }
      })

      for (const log of logs) {
        const parsed = parseUserAgent(log.userAgent)
        const metaObj =
          log.metadata && typeof log.metadata === 'object' && !Array.isArray(log.metadata)
            ? (log.metadata as Record<string, unknown>)
            : null

        const location =
          (typeof metaObj?.location === 'string' && metaObj.location.trim()) ||
          (log.ipAddress ? `IP ${log.ipAddress}` : 'Banjarbaru, Kalimantan Selatan')

        const dedupKey = `${parsed.browserName}|${parsed.deviceName}|${location}`
        if (seen.has(dedupKey)) continue
        seen.add(dedupKey)

        items.push({
          id: log.id,
          browserName: parsed.browserName,
          osName: parsed.osName,
          deviceType: parsed.deviceType,
          deviceName: parsed.deviceName,
          location,
          activity: formatActivityTime(log.createdAt),
          isCurrent: items.length === 0
        })

        if (items.length >= 5) break
      }
    }

    return apiResponse.success(items, 'Daftar perangkat terbaru berhasil dimuat.')
  } catch (error) {
    console.error('GET /api/account/devices error:', error)

    return NextResponse.json({ success: false, message: 'Gagal memuat perangkat terbaru.' }, { status: 500 })
  }
}
