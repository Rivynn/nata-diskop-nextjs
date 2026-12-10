import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'

import { NextResponse } from 'next/server'

import { getAuthenticatedUserId } from '@/libs/auth-session'

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024 // 10 MB

const ALLOWED_EXTENSIONS = new Set([
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.gif',
  '.pdf',
  '.doc',
  '.docx',
  '.xls',
  '.xlsx',
  '.ppt',
  '.pptx',
  '.txt',
  '.csv',
  '.zip'
])

const IMAGE_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif'])

export async function POST(request: Request) {
  try {
    const userId = await getAuthenticatedUserId()
    if (!userId) {
      return NextResponse.json({ success: false, message: 'Sesi tidak valid.' }, { status: 401 })
    }

    const formData = await request.formData()
    const file = formData.get('file')

    if (!(file instanceof File)) {
      return NextResponse.json({ success: false, message: 'File wajib dipilih.' }, { status: 400 })
    }

    if (file.size <= 0 || file.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json(
        { success: false, message: 'Ukuran file maksimal 10 MB.' },
        { status: 400 }
      )
    }

    const ext = path.extname(file.name).toLowerCase()
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      return NextResponse.json(
        { success: false, message: `Format file ${ext || 'ini'} tidak didukung.` },
        { status: 400 }
      )
    }

    const safeBaseName = path
      .basename(file.name, ext)
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .slice(0, 60)

    const fileName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${safeBaseName || 'file'}${ext}`
    const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'chat')
    await mkdir(uploadDir, { recursive: true })

    const buffer = Buffer.from(await file.arrayBuffer())
    await writeFile(path.join(uploadDir, fileName), buffer)

    const isImage = IMAGE_EXTENSIONS.has(ext) || file.type.startsWith('image/')

    return NextResponse.json(
      {
        success: true,
        data: {
          url: `/uploads/chat/${fileName}`,
          name: file.name,
          mime: file.type || 'application/octet-stream',
          size: file.size,
          messageType: isImage ? ('IMAGE' as const) : ('FILE' as const)
        }
      },
      { status: 201 }
    )
  } catch (error) {
    console.error('POST /api/chat/upload error:', error)
    return NextResponse.json(
      { success: false, message: 'Gagal mengunggah lampiran chat.' },
      { status: 500 }
    )
  }
}
