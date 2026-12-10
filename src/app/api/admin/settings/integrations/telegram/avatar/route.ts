import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { randomUUID } from 'node:crypto'

import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'

import { requireAdminUserId, SystemIntegrationError } from '@/services/system-integrations.service'

const MAX_FILE_SIZE_BYTES = 2 * 1024 * 1024 // 2 MB

const MIME_TO_EXT: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif'
}

export async function POST(req: NextRequest) {
  try {
    await requireAdminUserId()

    const formData = await req.formData().catch(() => null)
    const fileEntry = formData?.get('file')

    if (!fileEntry || !(fileEntry instanceof File)) {
      return NextResponse.json(
        { success: false, message: 'Pilih file gambar terlebih dahulu.' },
        { status: 400 }
      )
    }

    const ext = MIME_TO_EXT[fileEntry.type]

    if (!ext) {
      return NextResponse.json(
        { success: false, message: 'Format gambar harus PNG, JPG, WEBP, atau GIF.' },
        { status: 400 }
      )
    }

    if (fileEntry.size <= 0 || fileEntry.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json(
        { success: false, message: 'Ukuran gambar maksimal 2 MB.' },
        { status: 400 }
      )
    }

    const arrayBuffer = await fileEntry.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)

    const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'telegram-bot')

    await mkdir(uploadDir, { recursive: true })

    const fileName = `bot-avatar-${Date.now()}-${randomUUID().slice(0, 8)}.${ext}`
    const fullPath = path.join(uploadDir, fileName)

    await writeFile(fullPath, buffer)

    const url = `/uploads/telegram-bot/${fileName}`

    return NextResponse.json({
      success: true,
      message: 'Gambar avatar berhasil diunggah.',
      data: { url }
    })
  } catch (error) {
    if (error instanceof SystemIntegrationError) {
      return NextResponse.json({ success: false, message: error.message }, { status: error.statusCode })
    }

    console.error('POST /api/admin/settings/integrations/telegram/avatar error:', error)

    return NextResponse.json(
      { success: false, message: 'Gagal mengunggah gambar avatar.' },
      { status: 500 }
    )
  }
}
