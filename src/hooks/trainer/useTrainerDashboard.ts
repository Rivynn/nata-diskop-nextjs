'use client'

import { useCallback, useEffect, useState } from 'react'

export interface TrainerDashboardCourse {
  id: string
  publicId: string
  code: string
  title: string
  batchLabel: string | null
  status: string
  method: string
  startDate: string | null
  endDate: string | null
  quota: number
  role: 'HEAD' | 'INSTRUCTOR'
  isLead: boolean
  participantCount: number
  completedSessions: number
  totalSessions: number
}

export interface TrainerDashboardUpcomingSession {
  id: string
  trainingId: string
  trainingCode: string
  trainingTitle: string
  sessionNumber: number
  title: string
  sessionDate: string
  location: string | null
  status: string
}

export interface TrainerDashboardRating {
  id: string
  trainingId: string | null
  trainingTitle: string | null
  reviewerName: string | null
  rating: number
  title: string | null
  comment: string | null
  createdAt: string
}

export interface TrainerDashboardPayload {
  trainer: {
    id: string
    trainerCode: string | null
    fullName: string
    avatarUrl: string | null
    isVerified: boolean
    rating: number
    totalReviews: number
  }
  stats: {
    totalTrainings: number
    ongoingTrainings: number
    totalParticipants: number
    pendingTasks: number
    completedSessionsCount?: number
    totalSessionsCount?: number
    weeklyHours?: number
    weeklyMinutes?: number
    weeklyGrowthLabel?: string
    weeklyChartSeries?: number[]
    weeklyChartLabels?: string[]
  }
  courses: TrainerDashboardCourse[]
  upcomingSessions: TrainerDashboardUpcomingSession[]
  recentRatings: TrainerDashboardRating[]
}

export const useTrainerDashboard = () => {
  const [data, setData] = useState<TrainerDashboardPayload | null>(null)
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)

  const fetchDashboard = useCallback(async () => {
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
        throw new Error(json?.message || 'Gagal memuat data dashboard instruktur.')
      }

      setData(json.data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan saat memuat data.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchDashboard()
  }, [fetchDashboard])

  return {
    data,
    loading,
    error,
    refetch: fetchDashboard
  }
}
