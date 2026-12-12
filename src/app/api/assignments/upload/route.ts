import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'

import { NextResponse } from 'next/server'

import { getAuthenticatedUserId } from '@/libs/auth-session'

const MAX_ASSIGNMENT_FILE_BYTES = 5 * 1024 * 1024 // 5 MB batas aman tugas

const ALLOWED_EXTENSIONS = new Set([
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.pdf',
  '.doc',
  '.docx',
  '.xls',
  '.xlsx',
  '.ppt',
  '.pptx',
  '.txt',
  '.csv'
])

const IMAGE_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp'])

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

    if (file.size <= 0 || file.size > MAX_ASSIGNMENT_FILE_BYTES) {
      return NextResponse.json(
        {
          success: false,
          message: 'Ukuran file maksimal 5 MB. Kompres gambar atau dokumen terlebih dahulu.'
        },
        { status: 400 }
      )
    }

    const ext = path.extname(file.name).toLowerCase()
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      return NextResponse.json(
        {
          success: false,
          message: `Format ${ext || 'file ini'} tidak didukung. Gunakan gambar (JPG/PNG/WEBP) atau PDF/Dokumen.`
        },
        { status: 400 }
      )
    }

    const safeBase = path
      .basename(file.name, ext)
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .slice(0, 60)

    const fileName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${safeBase || 'tugas'}${ext}`
    const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'assignments')
    await mkdir(uploadDir, { recursive: true })

    const buffer = Buffer.from(await file.arrayBuffer())
    await writeFile(path.join(uploadDir, fileName), buffer)

    const isImage = IMAGE_EXTENSIONS.has(ext) || file.type.startsWith('image/')

    return NextResponse.json(
      {
        success: true,
        data: {
          url: `/api/uploads/assignments/${fileName}`,
          name: file.name,
          mime: file.type || (isImage ? 'image/jpeg' : 'application/octet-stream'),
          size: file.size,
          isImage
        }
      },
      { status: 201 }
    )
  } catch (error) {
    console.error('POST /api/assignments/upload error:', error)
    return NextResponse.json(
      { success: false, message: 'Gagal mengunggah berkas tugas.' },
      { status: 500 }
    )
  }
}
