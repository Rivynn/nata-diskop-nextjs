'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'

import type { CatalogTrainingItem } from '@/views/participant/catalog/ParticipantCatalogGrid'

export type CatalogFeedback = {
  severity: 'success' | 'error' | 'info'
  message: string
}

export function useParticipantCatalog(initialTrainings: CatalogTrainingItem[] = []) {
  const [trainings, setTrainings] = useState<CatalogTrainingItem[]>(initialTrainings)
  const [loading, setLoading] = useState<boolean>(initialTrainings.length === 0)
  const [error, setError] = useState<string | null>(null)
  const [enrollingId, setEnrollingId] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<CatalogFeedback | null>(null)

  const fetchCatalog = useCallback(async () => {
    setLoading(true)
    setError(null)

    try {
      const res = await fetch('/api/participant/catalog', {
        cache: 'no-store',
        credentials: 'include'
      })

      const json = await res.json().catch(() => null)
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || 'Gagal memuat katalog pelatihan.')
      }

      setTrainings(Array.isArray(json.data) ? json.data : [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat katalog pelatihan.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (initialTrainings.length === 0) {
      void fetchCatalog()
    }
  }, [fetchCatalog, initialTrainings.length])

  // Pelatihan yang diikuti peserta dan belum selesai
  const activeUnfinishedTrainings = useMemo(() => {
    return trainings.filter(item => {
      if (!item.isEnrolled) return false

      const finishedByAttendance = item.attendanceStatus === 'COMPLETED'
      const finishedByStatus =
        item.status === 'COMPLETED' || item.enrollmentStatus === 'COMPLETED'
      const cancelledOrRejected =
        item.status === 'CANCELLED' ||
        item.enrollmentStatus === 'REJECTED' ||
        item.enrollmentStatus === 'CANCELLED'

      return !finishedByAttendance && !finishedByStatus && !cancelledOrRejected
    })
  }, [trainings])

  const hasActiveUnfinishedTraining = activeUnfinishedTrainings.length > 0

  const stats = useMemo(() => {
    const openCount = trainings.filter(t => t.status === 'OPEN').length
    const enrolledCount = trainings.filter(t => t.isEnrolled).length

    return {
      total: trainings.length,
      openCount,
      enrolledCount
    }
  }, [trainings])

  const enrollTraining = useCallback(
    async (trainingId: string) => {
      if (hasActiveUnfinishedTraining) {
        setFeedback({
          severity: 'error',
          message:
            'Selesaikan terlebih dahulu pelatihan yang sedang diikuti sebelum mendaftar pelatihan baru.'
        })
        return false
      }

      setEnrollingId(trainingId)
      setFeedback(null)

      try {
        const res = await fetch(
          `/api/participant/trainings/${encodeURIComponent(trainingId)}/enroll`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include'
          }
        )

        const json = await res.json().catch(() => null)
        if (!res.ok || !json?.success) {
          throw new Error(json?.message || 'Gagal mendaftar pelatihan.')
        }

        const nextEnrollmentStatus = json.data?.enrollmentStatus || 'REGISTERED'

        setTrainings(prev =>
          prev.map(item =>
            item.id === trainingId
              ? {
                ...item,
                isEnrolled: true,
                enrollmentStatus: nextEnrollmentStatus,
                participantCount: item.participantCount + 1
              }
              : item
          )
        )

        setFeedback({
          severity: 'success',
          message: json?.message || 'Pendaftaran pelatihan berhasil.'
        })

        return true
      } catch (err) {
        setFeedback({
          severity: 'error',
          message: err instanceof Error ? err.message : 'Gagal mendaftar pelatihan.'
        })
        return false
      } finally {
        setEnrollingId(null)
      }
    },
    [hasActiveUnfinishedTraining]
  )

  return {
    trainings,
    loading,
    error,
    enrollingId,
    feedback,
    setFeedback,
    stats,
    activeUnfinishedTrainings,
    hasActiveUnfinishedTraining,
    refetch: fetchCatalog,
    enrollTraining
  }
}

export type UseParticipantCatalogReturn = ReturnType<typeof useParticipantCatalog>
