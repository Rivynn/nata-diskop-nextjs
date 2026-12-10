import { NextResponse } from 'next/server'

import { prisma } from '@/libs/prisma'
import themeConfig from '@configs/themeConfig'

export async function GET() {
  try {
    const setting = await prisma.systemGeneralSetting.findUnique({
      where: { key: 'DEFAULT' },
      select: {
        applicationName: true,
        institutionName: true,
        logoUrl: true,
        updatedAt: true
      }
    })

    const rawLogo = setting?.logoUrl?.trim() || null
    const stamp = setting?.updatedAt ? setting.updatedAt.getTime() : Date.now()
    const logoUrl = rawLogo
      ? rawLogo.startsWith('data:') || rawLogo.startsWith('http')
        ? rawLogo
        : `${rawLogo}${rawLogo.includes('?') ? '&' : '?'}v=${stamp}`
      : null

    return NextResponse.json(
      {
        success: true,
        data: {
          applicationName: setting?.applicationName?.trim() || themeConfig.templateName,
          institutionName: setting?.institutionName?.trim() || 'DISKOP Banjarbaru',
          logoUrl
        }
      },
      {
        headers: {
          'Cache-Control': 'no-store, max-age=0'
        }
      }
    )
  } catch (error) {
    console.error('GET /api/system/general-settings error:', error)

    return NextResponse.json(
      {
        success: true,
        data: {
          applicationName: themeConfig.templateName,
          institutionName: 'DISKOP Banjarbaru',
          logoUrl: null
        }
      },
      { status: 200 }
    )
  }
}
