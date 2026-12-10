import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { randomUUID } from 'node:crypto'

import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'

import { requireGeneralSettingsAdmin } from '@/services/general-settings.service'
import { SystemIntegrationError } from '@/services/system-integrations.service'

const MAX_LOGO_SIZE_BYTES = 800 * 1024 // 800 KB

const MIME_TO_EXT: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/svg+xml': 'svg'
}

export async function POST(req: NextRequest) {
  try {
    await requireGeneralSettingsAdmin()

    const formData = await req.formData().catch(() => null)
    const fileEntry = formData?.get('file')

    if (!fileEntry || !(fileEntry instanceof File)) {
      return NextResponse.json(
        { success: false, message: 'Pilih file logo terlebih dahulu.' },
        { status: 400 }
      )
    }

    const ext = MIME_TO_EXT[fileEntry.type]

    if (!ext) {
      return NextResponse.json(
        { success: false, message: 'Format logo harus PNG, JPG, JPEG, atau SVG.' },
        { status: 400 }
      )
    }

    if (fileEntry.size <= 0 || fileEntry.size > MAX_LOGO_SIZE_BYTES) {
      return NextResponse.json(
        { success: false, message: 'Ukuran logo maksimal 800KB.' },
        { status: 400 }
      )
    }

    const arrayBuffer = await fileEntry.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)
    const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'general-settings')

    await mkdir(uploadDir, { recursive: true })

    const fileName = `logo-${Date.now()}-${randomUUID().slice(0, 8)}.${ext}`
    const fullPath = path.join(uploadDir, fileName)

    await writeFile(fullPath, buffer)

    return NextResponse.json({
      success: true,
      message: 'Logo berhasil diunggah.',
      data: {
        url: `/uploads/general-settings/${fileName}`
      }
    })
  } catch (error) {
    if (error instanceof SystemIntegrationError) {
      return NextResponse.json({ success: false, message: error.message }, { status: error.statusCode })
    }

    console.error('POST /api/admin/settings/general/logo error:', error)

    return NextResponse.json(
      { success: false, message: 'Gagal mengunggah logo.' },
      { status: 500 }
    )
  }
}
