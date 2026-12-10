'use client'

import { useCallback, useEffect, useState } from 'react'

import type { TrainerTrainingScheduleData } from '@/services/trainer/training-schedule.service'

export const useTrainerTrainingSchedule = (trainingId: string) => {
  const [data, setData] = useState<TrainerTrainingScheduleData | null>(null)
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)

  const fetchSchedule = useCallback(async () => {
    if (!trainingId) return

    try {
      setLoading(true)
      setError(null)

      const res = await fetch(`/api/trainer/trainings/${trainingId}/schedule`, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store'
      })

      const json = await res.json()

      if (!res.ok || !json?.success) {
        throw new Error(json?.message || 'Gagal memuat jadwal dan materi kelas.')
      }

      setData(json.data ?? null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan saat memuat jadwal.')
    } finally {
      setLoading(false)
    }
  }, [trainingId])

  useEffect(() => {
    fetchSchedule()
  }, [fetchSchedule])

  return {
    data,
    loading,
    error,
    refetch: fetchSchedule
  }
}

export type { TrainerTrainingScheduleData }
