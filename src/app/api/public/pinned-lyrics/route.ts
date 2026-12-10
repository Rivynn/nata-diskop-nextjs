import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'

import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'

import { getAuthenticatedSession } from '@/libs/auth-session'
import {
  DEFAULT_PINNED_LYRIC_CUES,
  type LyricCueItem
} from '@/views/front-pages/landing-page/pinnedLyricsConfig'

const CONFIG_PATH = path.join(
  process.cwd(),
  'public',
  'sound',
  'lyrics-config.json'
)

function sanitizeCues(raw: unknown): LyricCueItem[] {
  if (!Array.isArray(raw)) return DEFAULT_PINNED_LYRIC_CUES

  const cleaned = raw
    .map(item => {
      if (!item || typeof item !== 'object') return null
      const obj = item as Record<string, unknown>
      const start = Number(obj.start)
      const end = Number(obj.end)
      const text = typeof obj.text === 'string' ? obj.text.trim() : ''
      if (!text || !Number.isFinite(start) || !Number.isFinite(end)) return null
      return {
        start: Math.max(0, Number(start.toFixed(2))),
        end: Math.max(Number((start + 0.3).toFixed(2)), Number(end.toFixed(2))),
        text
      }
    })
    .filter((i): i is LyricCueItem => Boolean(i))
    .sort((a, b) => a.start - b.start)

  return cleaned.length > 0 ? cleaned : DEFAULT_PINNED_LYRIC_CUES
}

export async function GET() {
  try {
    const raw = await readFile(CONFIG_PATH, 'utf-8')
    const parsed = JSON.parse(raw)
    const cues = sanitizeCues(parsed?.cues ?? parsed)
    return NextResponse.json({ success: true, data: cues }, { status: 200 })
  } catch {
    return NextResponse.json(
      { success: true, data: DEFAULT_PINNED_LYRIC_CUES },
      { status: 200 }
    )
  }
}

export async function PUT(request: NextRequest) {
  try {
    const session = await getAuthenticatedSession(request)
    const roles = (session?.roles ?? []).map(r => r.toUpperCase())
    const isAdminOrStaff = roles.some(r =>
      ['ADMIN', 'SUPER_ADMIN', 'SUPERADMIN', 'STAFF', 'PEGAWAI'].includes(r)
    )

    if (process.env.NODE_ENV === 'production' && !isAdminOrStaff) {
      return NextResponse.json(
        {
          success: false,
          message: 'Hanya Admin atau Pegawai yang dapat menyimpan timing lirik.'
        },
        { status: 403 }
      )
    }

    const body = await request.json().catch(() => null)
    const cues = sanitizeCues(body?.cues ?? body)

    await mkdir(path.dirname(CONFIG_PATH), { recursive: true })
    await writeFile(
      CONFIG_PATH,
      JSON.stringify({ updatedAt: new Date().toISOString(), cues }, null, 2),
      'utf-8'
    )

    return NextResponse.json(
      {
        success: true,
        message: 'Timing lirik berhasil disimpan.',
        data: cues
      },
      { status: 200 }
    )
  } catch (err) {
    console.error('[PUT /api/public/pinned-lyrics]', err)
    return NextResponse.json(
      { success: false, message: 'Gagal menyimpan konfigurasi timing lirik.' },
      { status: 500 }
    )
  }
}
