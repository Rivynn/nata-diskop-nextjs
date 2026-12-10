'use client'

import { useCallback, useEffect, useState } from 'react'

import type {
  TrainerTaskCategory,
  TrainerTaskItem,
  TrainerTaskUrgency
} from '@/services/trainer/trainer-tasks.service'

export interface TrainerTasksSummary {
  totalTasks: number
  urgentTasks: number
  attendanceTasks: number
  assessmentTasks: number
  certificateTasks: number
  postTrainingTasks: number
}

export interface TrainerTaskCourseOption {
  id: string
  code: string
  title: string
}

export const useTrainerTasks = () => {
  const [tasks, setTasks] = useState<TrainerTaskItem[]>([])
  const [courses, setCourses] = useState<TrainerTaskCourseOption[]>([])
  const [summary, setSummary] = useState<TrainerTasksSummary>({
    totalTasks: 0,
    urgentTasks: 0,
    attendanceTasks: 0,
    assessmentTasks: 0,
    certificateTasks: 0,
    postTrainingTasks: 0
  })
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)

  const fetchTasks = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)

      const res = await fetch('/api/trainer/tasks', {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store'
      })

      const json = await res.json()

      if (!res.ok || !json?.success) {
        throw new Error(json?.message || 'Gagal memuat antrean tugas instruktur.')
      }

      setTasks(json.data?.tasks ?? [])
      setCourses(json.data?.courses ?? [])
      if (json.data?.summary) {
        setSummary(json.data.summary)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan saat memuat tugas.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchTasks()
  }, [fetchTasks])

  return {
    tasks,
    courses,
    summary,
    loading,
    error,
    refetch: fetchTasks
  }
}

export type { TrainerTaskCategory, TrainerTaskItem, TrainerTaskUrgency }
