import { existsSync, statSync } from 'fs'
import { readFile } from 'fs/promises'
import path from 'path'

import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const UPLOADS_ROOT = path.resolve(process.cwd(), 'public', 'uploads')

const MIME_TYPES: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.avif': 'image/avif',
  '.bmp': 'image/bmp',
  '.pdf': 'application/pdf',
  '.mp3': 'audio/mpeg',
  '.mpeg': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.m4a': 'audio/mp4',
  '.aac': 'audio/aac',
  '.mp4': 'video/mp4',
  '.webm': 'audio/webm',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.csv': 'text/csv; charset=utf-8',
  '.doc': 'application/msword',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.xls': 'application/vnd.ms-excel',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  '.ppt': 'application/vnd.ms-powerpoint',
  '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  '.zip': 'application/zip'
}

const resolveUploadPath = (segments: string[] | undefined) => {
  if (!segments || segments.length === 0) return null

  const cleanSegments = segments
    .map(segment => {
      try {
        return decodeURIComponent(segment)
      } catch {
        return segment
      }
    })
    .filter(Boolean)

  if (
    cleanSegments.length === 0 ||
    cleanSegments.some(segment => segment === '.' || segment === '..' || segment.includes('\\') || segment.includes('\0'))
  ) {
    return null
  }

  const targetPath = path.resolve(UPLOADS_ROOT, ...cleanSegments)
  const relative = path.relative(UPLOADS_ROOT, targetPath)

  if (!relative || relative.startsWith('..') || path.isAbsolute(relative)) {
    return null
  }

  return targetPath
}

const getContentType = (filePath: string) => {
  const ext = path.extname(filePath).toLowerCase()
  return MIME_TYPES[ext] || 'application/octet-stream'
}

const handleServeFile = async (
  _req: NextRequest,
  context: { params: Promise<{ path: string[] }> },
  headOnly = false
) => {
  const { path: pathSegments } = await context.params
  const targetPath = resolveUploadPath(pathSegments)

  if (!targetPath || !existsSync(targetPath)) {
    return NextResponse.json({ error: 'File tidak ditemukan.' }, { status: 404 })
  }

  const stats = statSync(targetPath)

  if (!stats.isFile()) {
    return NextResponse.json({ error: 'Path bukan file.' }, { status: 404 })
  }

  const ext = path.extname(targetPath).toLowerCase()
  const contentType = getContentType(targetPath)
  const headers: Record<string, string> = {
    'Content-Type': contentType,
    'Content-Length': String(stats.size),
    'Cache-Control': 'public, max-age=31536000, stale-while-revalidate=86400',
    'X-Content-Type-Options': 'nosniff'
  }

  // Cegah eksekusi skrip inline bila SVG diminta langsung
  if (ext === '.svg') {
    headers['Content-Security-Policy'] = "default-src 'none'; style-src 'unsafe-inline'; sandbox"
  }

  if (headOnly) {
    return new NextResponse(null, { status: 200, headers })
  }

  const buffer = await readFile(targetPath)
  return new NextResponse(new Uint8Array(buffer), { status: 200, headers })
}

export async function GET(req: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  return handleServeFile(req, context, false)
}

export async function HEAD(req: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  return handleServeFile(req, context, true)
}
