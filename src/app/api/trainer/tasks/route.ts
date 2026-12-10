// src/app/api/trainer/tasks/route.ts
import { NextResponse } from 'next/server'

import { getAuthenticatedUserId } from '@/libs/auth-session'
import { TrainerTasksService } from '@/services/trainer/trainer-tasks.service'

export async function GET() {
  try {
    const userId = await getAuthenticatedUserId()

    if (!userId) {
      return NextResponse.json({ success: false, message: 'Sesi tidak valid.' }, { status: 401 })
    }

    const result = await TrainerTasksService.getTasksByUserId(userId)

    if (!result.success) {
      return NextResponse.json(
        { success: false, message: result.message },
        { status: result.statusCode }
      )
    }

    return NextResponse.json(
      {
        success: true,
        currentUserId: userId,
        data: result.data
      },
      {
        headers: { 'Cache-Control': 'no-store, max-age=0' }
      }
    )
  } catch (error) {
    console.error('GET /api/trainer/tasks error:', error)

    return NextResponse.json(
      { success: false, message: 'Gagal memuat antrean tugas instruktur.' },
      { status: 500 }
    )
  }
}
