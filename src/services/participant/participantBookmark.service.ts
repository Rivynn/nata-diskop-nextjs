import crypto from 'node:crypto'

import { prisma } from '@/libs/prisma'

export type ParticipantBookmarkItemDTO = {
  id: string
  trainingId: string
  slug: string
  code: string
  title: string
  batchLabel: string | null
  categoryName: string | null
  method: string
  status: string
  startDate: string | null
  endDate: string | null
  quota: number
  participantCount: number
  coverUrl: string | null
  savedAt: string
}

type RawBookmarkRow = {
  id: string
  trainingId: string
  createdAt: Date
}

let tableEnsured = false

async function ensureBookmarkTable() {
  if (tableEnsured) return

  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS participant_bookmarks (
      id VARCHAR(64) NOT NULL PRIMARY KEY,
      user_id VARCHAR(64) NOT NULL,
      training_id VARCHAR(64) NOT NULL,
      created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      UNIQUE KEY uq_participant_bookmarks_user_training (user_id, training_id),
      KEY idx_participant_bookmarks_user_created (user_id, created_at)
    ) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
  `)

  tableEnsured = true
}

export const ParticipantBookmarkService = {
  async listByUserId(userId: string): Promise<ParticipantBookmarkItemDTO[]> {
    await ensureBookmarkTable()

    const rows = await prisma.$queryRaw<RawBookmarkRow[]>`
      SELECT id, training_id AS trainingId, created_at AS createdAt
      FROM participant_bookmarks
      WHERE user_id = ${userId}
      ORDER BY created_at DESC
    `

    if (!rows.length) return []

    const trainingIds = rows.map(r => r.trainingId)
    const trainings = await prisma.training.findMany({
      where: {
        id: { in: trainingIds },
        deletedAt: null
      },
      select: {
        id: true,
        slug: true,
        code: true,
        title: true,
        batchLabel: true,
        method: true,
        status: true,
        startDate: true,
        endDate: true,
        quota: true,
        coverUrl: true,
        bannerUrl: true,
        category: {
          select: { name: true }
        },
        _count: {
          select: {
            participants: true
          }
        }
      }
    })

    const trainingMap = new Map(trainings.map(t => [t.id, t]))

    const result: ParticipantBookmarkItemDTO[] = []
    for (const row of rows) {
      const training = trainingMap.get(row.trainingId)
      if (!training) continue

      const cover = (training.coverUrl || training.bannerUrl || '').trim() || null
      result.push({
        id: row.id,
        trainingId: training.id,
        slug: training.slug,
        code: training.code,
        title: training.title,
        batchLabel: training.batchLabel,
        categoryName: training.category?.name ?? null,
        method: training.method,
        status: training.status,
        startDate: training.startDate ? training.startDate.toISOString() : null,
        endDate: training.endDate ? training.endDate.toISOString() : null,
        quota: training.quota,
        participantCount: training._count.participants,
        coverUrl: cover,
        savedAt: new Date(row.createdAt).toISOString()
      })
    }

    return result
  },

  async addBookmark(userId: string, rawTrainingId: string) {
    const cleanTrainingId = rawTrainingId.trim()
    if (!cleanTrainingId) {
      return {
        success: false as const,
        statusCode: 400,
        message: 'ID pelatihan wajib diisi.'
      }
    }

    const training = await prisma.training.findFirst({
      where: {
        OR: [{ id: cleanTrainingId }, { slug: cleanTrainingId }],
        deletedAt: null
      },
      select: {
        id: true,
        slug: true,
        code: true,
        title: true,
        batchLabel: true,
        method: true,
        status: true,
        startDate: true,
        endDate: true,
        quota: true,
        coverUrl: true,
        bannerUrl: true,
        category: { select: { name: true } },
        _count: { select: { participants: true } }
      }
    })

    if (!training) {
      return {
        success: false as const,
        statusCode: 404,
        message: 'Pelatihan tidak ditemukan.'
      }
    }

    await ensureBookmarkTable()

    const existing = await prisma.$queryRaw<RawBookmarkRow[]>`
      SELECT id, training_id AS trainingId, created_at AS createdAt
      FROM participant_bookmarks
      WHERE user_id = ${userId} AND training_id = ${training.id}
      LIMIT 1
    `

    const id = existing[0]?.id || `bm-${crypto.randomUUID().slice(0, 12)}`
    const now = existing[0]?.createdAt ? new Date(existing[0].createdAt) : new Date()

    if (!existing[0]) {
      await prisma.$executeRaw`
        INSERT INTO participant_bookmarks (id, user_id, training_id, created_at)
        VALUES (${id}, ${userId}, ${training.id}, ${now})
        ON DUPLICATE KEY UPDATE created_at = VALUES(created_at)
      `
    }

    const cover = (training.coverUrl || training.bannerUrl || '').trim() || null

    return {
      success: true as const,
      statusCode: existing[0] ? 200 : 201,
      message: existing[0]
        ? 'Pelatihan sudah berada di daftar ditandai.'
        : 'Pelatihan berhasil ditambahkan ke daftar ditandai.',
      data: {
        id,
        trainingId: training.id,
        slug: training.slug,
        code: training.code,
        title: training.title,
        batchLabel: training.batchLabel,
        categoryName: training.category?.name ?? null,
        method: training.method,
        status: training.status,
        startDate: training.startDate ? training.startDate.toISOString() : null,
        endDate: training.endDate ? training.endDate.toISOString() : null,
        quota: training.quota,
        participantCount: training._count.participants,
        coverUrl: cover,
        savedAt: now.toISOString()
      } satisfies ParticipantBookmarkItemDTO
    }
  },

  async removeBookmark(userId: string, rawTrainingId: string) {
    const cleanId = rawTrainingId.trim()
    if (!cleanId) {
      return {
        success: false as const,
        statusCode: 400,
        message: 'ID pelatihan tidak valid.'
      }
    }

    await ensureBookmarkTable()

    const training = await prisma.training.findFirst({
      where: {
        OR: [{ id: cleanId }, { slug: cleanId }],
        deletedAt: null
      },
      select: { id: true }
    })

    const resolvedTrainingId = training?.id || cleanId

    await prisma.$executeRaw`
      DELETE FROM participant_bookmarks
      WHERE user_id = ${userId} AND (training_id = ${resolvedTrainingId} OR id = ${cleanId})
    `

    return {
      success: true as const,
      statusCode: 200,
      message: 'Pelatihan dihapus dari daftar ditandai.'
    }
  }
}
