'use client'

import { useCallback, useEffect, useState } from 'react'

import type { ParticipantTrainingItem } from '@/services/participant/participantTraining.service'

async function parseJsonSafe(res: Response) {
  const text = await res.text()
  if (!text) return null

  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

export const useParticipantTrainings = (initialData: ParticipantTrainingItem[] = []) => {
  const [trainings, setTrainings] = useState<ParticipantTrainingItem[]>(initialData)
  const [loading, setLoading] = useState<boolean>(initialData.length === 0)
  const [error, setError] = useState<string | null>(null)

  const fetchTrainings = useCallback(async (withLoading = true) => {
    try {
      if (withLoading) setLoading(true)
      setError(null)

      const res = await fetch('/api/participant/trainings', {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store'
      })

      const json = await parseJsonSafe(res)

      if (!res.ok || !json?.success) {
        throw new Error(json?.message || `Gagal memuat daftar pelatihan (${res.status}).`)
      }

      setTrainings(Array.isArray(json.data) ? json.data : [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan saat memuat pelatihan.')
    } finally {
      if (withLoading) setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true

    const run = async () => {
      if (!active) return
      await fetchTrainings(initialData.length === 0)
    }

    run()

    return () => {
      active = false
    }
  }, [fetchTrainings, initialData.length])

  return {
    trainings,
    loading,
    error,
    refetch: () => fetchTrainings(true)
  }
}
