'use client'

import { useCallback, useEffect, useState } from 'react'

import type {
  TrainerScheduleItem,
  TrainerScheduleMaterialItem
} from '@/services/trainer/trainer-schedules.service'

export interface TrainerSchedulesSummary {
  totalSessions: number
  ongoingSessions: number
  scheduledSessions: number
  completedSessions: number
}

export interface TrainerScheduleCourseOption {
  id: string
  code: string
  title: string
}

export const useTrainerSchedules = () => {
  const [schedules, setSchedules] = useState<TrainerScheduleItem[]>([])
  const [courses, setCourses] = useState<TrainerScheduleCourseOption[]>([])
  const [summary, setSummary] = useState<TrainerSchedulesSummary>({
    totalSessions: 0,
    ongoingSessions: 0,
    scheduledSessions: 0,
    completedSessions: 0
  })
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)

  const fetchSchedules = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)

      const res = await fetch('/api/trainer/schedules', {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store'
      })

      const json = await res.json()

      if (!res.ok || !json?.success) {
        throw new Error(json?.message || 'Gagal memuat jadwal mengajar instruktur.')
      }

      setSchedules(json.data?.schedules ?? [])
      setCourses(json.data?.courses ?? [])
      if (json.data?.summary) {
        setSummary(json.data.summary)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan saat memuat jadwal.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchSchedules()
  }, [fetchSchedules])

  return {
    schedules,
    courses,
    summary,
    loading,
    error,
    refetch: fetchSchedules
  }
}

export type { TrainerScheduleItem, TrainerScheduleMaterialItem }
