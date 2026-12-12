import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'

import { NextResponse } from 'next/server'

import { getAuthenticatedUserId } from '@/libs/auth-session'

const MAX_FILE_SIZE_BYTES = 20 * 1024 * 1024 // 20 MB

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
  '.zip',
  '.webm',
  '.ogg',
  '.mp3',
  '.wav',
  '.m4a',
  '.aac'
])

const IMAGE_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif'])
const AUDIO_EXTENSIONS = new Set(['.webm', '.ogg', '.mp3', '.wav', '.m4a', '.aac'])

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
        { success: false, message: 'Ukuran file maksimal 20 MB.' },
        { status: 400 }
      )
    }

    const rawExt = path.extname(file.name).toLowerCase()
    const inferredAudioExt =
      !rawExt && file.type.startsWith('audio/')
        ? file.type.includes('ogg')
          ? '.ogg'
          : file.type.includes('mp4') || file.type.includes('m4a')
            ? '.m4a'
            : file.type.includes('mpeg')
              ? '.mp3'
              : file.type.includes('wav')
                ? '.wav'
                : '.webm'
        : ''
    const ext = rawExt || inferredAudioExt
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
    const isAudio = AUDIO_EXTENSIONS.has(ext) || file.type.startsWith('audio/')
    const resolvedMime =
      file.type ||
      (isAudio ? `audio/${ext.replace('.', '') || 'webm'}` : 'application/octet-stream')

    return NextResponse.json(
      {
        success: true,
        data: {
          url: `/api/uploads/chat/${fileName}`,
          name: file.name || fileName,
          mime: resolvedMime,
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
