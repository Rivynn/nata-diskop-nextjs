import { NextResponse } from 'next/server'

import { AnnouncementScope } from '@/generated/prisma/client'
import { prisma } from '@/libs/prisma'

export type PublicAnnouncementItem = {
  id: string
  scope: 'GLOBAL' | 'CLASS'
  category: 'INFO' | 'SCHEDULE_CHANGE' | 'CANCELLATION' | 'URGENT' | 'SYSTEM'
  title: string
  content: string
  imageUrl: string | null
  isPinned: boolean
  scheduledAt: string | null
  expiresAt: string | null
  publishedAt: string
  authorName: string
  authorRole: string
  training: {
    id: string
    code: string
    slug: string
    title: string
    batchLabel: string | null
  } | null
}

function isMissingTableError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false
  const code = (err as { code?: unknown }).code
  return code === 'P2021' || code === 'P2022'
}

export async function GET() {
  try {
    const now = new Date()

    const rows = await prisma.announcement.findMany({
      where: {
        deletedAt: null,
        AND: [
          {
            OR: [{ expiresAt: null }, { expiresAt: { gt: now } }]
          },
          {
            OR: [
              { scope: AnnouncementScope.GLOBAL },
              {
                scope: AnnouncementScope.CLASS,
                training: {
                  is: {
                    deletedAt: null,
                    isPublished: true
                  }
                }
              }
            ]
          }
        ]
      },
      orderBy: [{ isPinned: 'desc' }, { publishedAt: 'desc' }],
      take: 10,
      include: {
        author: {
          select: { fullName: true }
        },
        training: {
          select: {
            id: true,
            code: true,
            slug: true,
            title: true,
            batchLabel: true
          }
        }
      }
    })

    const data: PublicAnnouncementItem[] = rows.map(r => ({
      id: r.id,
      scope: r.scope as 'GLOBAL' | 'CLASS',
      category: r.category as PublicAnnouncementItem['category'],
      title: r.title,
      content: r.content,
      imageUrl: r.imageUrl ?? null,
      isPinned: r.isPinned,
      scheduledAt: r.scheduledAt ? r.scheduledAt.toISOString() : null,
      expiresAt: r.expiresAt ? r.expiresAt.toISOString() : null,
      publishedAt: r.publishedAt.toISOString(),
      authorName: r.author?.fullName ?? 'Tim DISKOP Banjarbaru',
      authorRole: r.authorRole || 'Administrator',
      training: r.training
        ? {
            id: r.training.id,
            code: r.training.code,
            slug: r.training.slug,
            title: r.training.title,
            batchLabel: r.training.batchLabel
          }
        : null
    }))

    return NextResponse.json({ success: true, data }, { status: 200 })
  } catch (err) {
    if (isMissingTableError(err)) {
      return NextResponse.json({ success: true, data: [] }, { status: 200 })
    }
    console.error('[GET /api/public/announcements]', err)
    return NextResponse.json({ success: true, data: [] }, { status: 200 })
  }
}
