'use client'

import { useCallback, useEffect, useState } from 'react'

import type {
  ParticipantHistoryItem,
  ParticipantHistoryPayload
} from '@/services/participant/participantHistory.service'

const initialPayload: ParticipantHistoryPayload = {
  summary: {
    totalCompleted: 0,
    passedCount: 0,
    certificatesIssued: 0,
    averageScore: null
  },
  items: []
}

async function parseJsonSafe(res: Response) {
  const text = await res.text()
  if (!text) return null

  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

export const useParticipantHistory = () => {
  const [data, setData] = useState<ParticipantHistoryPayload>(initialPayload)
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)

  const fetchHistory = useCallback(async (withLoading = true) => {
    try {
      if (withLoading) setLoading(true)
      setError(null)

      const res = await fetch('/api/participant/history', {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store'
      })

      const json = await parseJsonSafe(res)

      if (!res.ok || !json?.success) {
        throw new Error(json?.message || `Gagal memuat riwayat pelatihan (${res.status}).`)
      }

      if (json.data) {
        setData({
          summary: json.data.summary ?? initialPayload.summary,
          items: Array.isArray(json.data.items) ? json.data.items : []
        })
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan saat memuat riwayat.')
    } finally {
      if (withLoading) setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true

    const run = async () => {
      if (!active) return
      await fetchHistory(true)
    }

    run()

    return () => {
      active = false
    }
  }, [fetchHistory])

  return {
    summary: data.summary,
    items: data.items as ParticipantHistoryItem[],
    loading,
    error,
    refetch: () => fetchHistory(true)
  }
}
