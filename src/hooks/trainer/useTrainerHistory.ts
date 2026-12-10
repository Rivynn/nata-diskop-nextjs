'use client'

import { useCallback, useEffect, useState } from 'react'

import type { TrainerTeachingHistoryRow } from '@/services/trainer/trainer-history.service'

export interface TrainerHistoryCourseOption {
  id: string
  code: string
  title: string
  status: string
  role: 'HEAD' | 'INSTRUCTOR'
  isLead: boolean
}

export interface TrainerHistorySummary {
  totalClassesTaught: number
  completedClasses: number
  totalSessionsTaught: number
  completedSessions: number
}

export const useTrainerHistory = () => {
  const [records, setRecords] = useState<TrainerTeachingHistoryRow[]>([])
  const [courses, setCourses] = useState<TrainerHistoryCourseOption[]>([])
  const [summary, setSummary] = useState<TrainerHistorySummary>({
    totalClassesTaught: 0,
    completedClasses: 0,
    totalSessionsTaught: 0,
    completedSessions: 0
  })
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)

  const fetchHistory = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)

      const res = await fetch('/api/trainer/history', {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store'
      })

      const json = await res.json()

      if (!res.ok || !json?.success) {
        throw new Error(json?.message || 'Gagal memuat riwayat mengajar instruktur.')
      }

      setRecords(json.data?.records ?? [])
      setCourses(json.data?.courses ?? [])
      if (json.data?.summary) {
        setSummary(json.data.summary)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan saat memuat riwayat mengajar.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchHistory()
  }, [fetchHistory])

  return {
    records,
    courses,
    summary,
    loading,
    error,
    refetch: fetchHistory
  }
}

export type { TrainerTeachingHistoryRow as TrainerHistoryRow }
