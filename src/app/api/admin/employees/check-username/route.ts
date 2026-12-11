import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

import { prisma } from '@/libs/prisma'
import { getAuthenticatedUserId } from '@/libs/auth-session'

const RESERVED_USERNAMES = new Set([
  'admin',
  'administrator',
  'superadmin',
  'root',
  'system',
  'diskop',
  'staff',
  'pegawai',
  'employee',
  'pelatih',
  'trainer',
  'instruktur',
  'peserta'
])

export async function GET(request: NextRequest) {
  try {
    await getAuthenticatedUserId(request)
    const { searchParams } = new URL(request.url)
    const rawUsername = searchParams.get('username') || ''
    const excludeId = searchParams.get('excludeUserId')?.trim() || undefined

    const clean = rawUsername.trim().toLowerCase()

    if (!clean) {
      return NextResponse.json({ available: false, message: 'Username wajib diisi.' })
    }

    if (clean.length < 4 || clean.length > 20) {
      return NextResponse.json({
        available: false,
        message: 'Username harus terdiri dari 4–20 karakter.'
      })
    }

    if (!/^[a-z0-9._]+$/.test(clean)) {
      return NextResponse.json({
        available: false,
        message: 'Username hanya boleh berisi huruf kecil, angka, titik, dan underscore.'
      })
    }

    if (RESERVED_USERNAMES.has(clean)) {
      return NextResponse.json({
        available: false,
        message: 'Username ini dicadangkan oleh sistem. Silakan pilih username lain.'
      })
    }

    const existing = await prisma.user.findFirst({
      where: {
        username: clean,
        ...(excludeId
          ? {
              NOT: {
                OR: [{ id: excludeId }, { employee: { is: { id: excludeId } } }]
              }
            }
          : {})
      },
      select: { id: true }
    })

    if (existing) {
      return NextResponse.json({
        available: false,
        message: 'Username sudah digunakan oleh akun lain.'
      })
    }

    return NextResponse.json({
      available: true,
      message: 'Username tersedia.'
    })
  } catch (error) {
    console.error('[GET /api/admin/employees/check-username]', error)

    return NextResponse.json(
      { available: false, message: 'Gagal memeriksa ketersediaan username.' },
      { status: 500 }
    )
  }
}
