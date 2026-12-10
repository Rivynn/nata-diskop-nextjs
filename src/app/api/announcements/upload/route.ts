import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'

import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'

import {
  getAuthenticatedSession,
  SessionAuthError
} from '@/libs/auth-session'

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024 // 5 MB
const IMAGE_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif'])

export async function POST(request: NextRequest) {
  try {
    const session = await getAuthenticatedSession(request)
    if (!session?.userId) {
      throw new SessionAuthError('Sesi tidak valid.', 401)
    }

    const formData = await request.formData()
    const file = formData.get('file')

    if (!(file instanceof File)) {
      return NextResponse.json(
        { success: false, message: 'File foto wajib dipilih.' },
        { status: 400 }
      )
    }

    if (file.size <= 0 || file.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json(
        { success: false, message: 'Ukuran foto maksimal 5 MB.' },
        { status: 400 }
      )
    }

    const ext = path.extname(file.name).toLowerCase()
    if (!IMAGE_EXTENSIONS.has(ext) && !file.type.startsWith('image/')) {
      return NextResponse.json(
        {
          success: false,
          message: 'Format file harus berupa gambar (PNG, JPG, WEBP, GIF).'
        },
        { status: 400 }
      )
    }

    const safeExt = IMAGE_EXTENSIONS.has(ext) ? ext : '.jpg'
    const safeBaseName = path
      .basename(file.name, ext)
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .slice(0, 50)

    const fileName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${safeBaseName || 'announcement'}${safeExt}`
    const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'announcements')
    await mkdir(uploadDir, { recursive: true })

    const buffer = Buffer.from(await file.arrayBuffer())
    await writeFile(path.join(uploadDir, fileName), buffer)

    return NextResponse.json(
      {
        success: true,
        data: {
          url: `/uploads/announcements/${fileName}`,
          name: file.name,
          size: file.size
        }
      },
      { status: 201 }
    )
  } catch (err) {
    if (err instanceof SessionAuthError) {
      return NextResponse.json(
        { success: false, message: err.message },
        { status: err.status }
      )
    }
    console.error('[POST /api/announcements/upload]', err)
    return NextResponse.json(
      { success: false, message: 'Gagal mengunggah foto pengumuman.' },
      { status: 500 }
    )
  }
}
