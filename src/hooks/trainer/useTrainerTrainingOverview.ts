'use client'

import { useCallback, useEffect, useState } from 'react'

import type { TrainerTrainingOverviewData } from '@/services/trainer/training-overview.service'

export const useTrainerTrainingOverview = (trainingId: string) => {
  const [data, setData] = useState<TrainerTrainingOverviewData | null>(null)
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)

  const fetchOverview = useCallback(async () => {
    if (!trainingId) return

    try {
      setLoading(true)
      setError(null)

      const res = await fetch(`/api/trainer/trainings/${trainingId}`, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store'
      })

      const json = await res.json()

      if (!res.ok || !json?.success) {
        throw new Error(json?.message || 'Gagal memuat ringkasan kelas pelatihan.')
      }

      setData(json.data ?? null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan saat memuat data kelas.')
    } finally {
      setLoading(false)
    }
  }, [trainingId])

  useEffect(() => {
    fetchOverview()
  }, [fetchOverview])

  return {
    data,
    loading,
    error,
    refetch: fetchOverview
  }
}

export type { TrainerTrainingOverviewData }
