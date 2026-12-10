'use client'

import { useCallback, useEffect, useState } from 'react'

export type TrainerCourseRole = 'HEAD' | 'INSTRUCTOR'

export interface TrainerCourseItem {
  id: string
  publicId: string
  code: string
  slug: string
  title: string
  batchLabel: string | null
  shortDescription?: string | null
  categoryName?: string | null
  vendorName?: string | null
  isCollaborative?: boolean
  level?: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' | string
  status: string
  method: string
  startDate: string | null
  endDate: string | null
  quota: number
  coverUrl?: string | null
  bannerUrl?: string | null
  assessmentEnabled?: boolean
  certificateEnabled?: boolean
  hasPostTraining?: boolean
  role: TrainerCourseRole
  isLead: boolean
  roleNote?: string | null
  participantCount: number
  completedSessions: number
  totalSessions: number
  gradedCount?: number
  certificateCount?: number
}

export interface TrainerTrainingsStats {
  totalTrainings: number
  ongoingTrainings: number
  openTrainings: number
  completedTrainings: number
  headCount: number
  instructorCount: number
}

export const useTrainerTrainings = () => {
  const [courses, setCourses] = useState<TrainerCourseItem[]>([])
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)

  const fetchTrainings = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)

      const res = await fetch('/api/trainer/dashboard', {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store'
      })

      const json = await res.json()

      if (!res.ok || !json?.success) {
        throw new Error(json?.message || 'Gagal memuat daftar kelas pelatihan.')
      }

      setCourses(json.data?.courses ?? [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan saat memuat kelas.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchTrainings()
  }, [fetchTrainings])

  const stats: TrainerTrainingsStats = {
    totalTrainings: courses.length,
    ongoingTrainings: courses.filter(c => c.status === 'ONGOING').length,
    openTrainings: courses.filter(c => c.status === 'OPEN').length,
    completedTrainings: courses.filter(c => c.status === 'COMPLETED').length,
    headCount: courses.filter(c => c.role === 'HEAD' || c.isLead).length,
    instructorCount: courses.filter(c => !(c.role === 'HEAD' || c.isLead)).length
  }

  return {
    courses,
    stats,
    loading,
    error,
    refetch: fetchTrainings
  }
}
