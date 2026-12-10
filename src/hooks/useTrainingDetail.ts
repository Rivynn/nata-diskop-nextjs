'use client'

import { useCallback, useEffect, useState } from 'react'

import type {
  ApplicantStatus,
  AttendanceStatusKey,
  DocumentStatus,
  TrainingDetailRecord
} from '@/services/training-detail.service'

export function useTrainingDetail(
  slugOrId: string,
  initialData?: TrainingDetailRecord | null
) {
  const [detail, setDetail] = useState<TrainingDetailRecord | null>(
    initialData ?? null
  )
  const [loading, setLoading] = useState<boolean>(!initialData)
  const [mutating, setMutating] = useState<boolean>(false)
  const [error, setError] = useState<string | null>(null)

  const fetchDetail = useCallback(async () => {
    if (!slugOrId) return null
    setLoading(true)
    setError(null)

    try {
      const res = await fetch(
        `/api/admin/trainings/${encodeURIComponent(slugOrId)}/detail`,
        { cache: 'no-store' }
      )
      const json = await res.json()

      if (!res.ok || json?.success === false) {
        throw new Error(json?.message || 'Gagal memuat detail pelatihan.')
      }

      setDetail(json.data ?? null)
      return json.data as TrainingDetailRecord | null
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Terjadi kesalahan saat memuat detail pelatihan.'
      setError(message)
      return null
    } finally {
      setLoading(false)
    }
  }, [slugOrId])

  const patchDetail = useCallback(
    async (payload: Record<string, unknown>) => {
      if (!slugOrId) return null
      setMutating(true)
      setError(null)

      try {
        const res = await fetch(
          `/api/admin/trainings/${encodeURIComponent(slugOrId)}/detail`,
          {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          }
        )
        const json = await res.json()

        if (!res.ok || json?.success === false) {
          throw new Error(
            json?.message || 'Gagal memperbarui data pelatihan.'
          )
        }

        setDetail(json.data ?? null)
        return json.data as TrainingDetailRecord | null
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : 'Gagal memperbarui data pelatihan.'
        setError(message)
        throw err
      } finally {
        setMutating(false)
      }
    },
    [slugOrId]
  )

  const updateSettings = useCallback(
    (payload: {
      isPublished?: boolean
      isFeatured?: boolean
      registrationOpen?: boolean
    }) => patchDetail(payload),
    [patchDetail]
  )

  const submitApplicantDecision = useCallback(
    (payload: {
      applicantId: string
      status: Exclude<ApplicantStatus, 'pending'>
      reviewerName: string
      decisionNote?: string
      documents?: Array<{ id: string; status: DocumentStatus }>
    }) => patchDetail(payload),
    [patchDetail]
  )

  const updateParticipantAttendance = useCallback(
    (participantId: string, attendance: AttendanceStatusKey) =>
      patchDetail({ participantId, attendance }),
    [patchDetail]
  )

  useEffect(() => {
    if (initialData) {
      setDetail(initialData)
      setLoading(false)
      return
    }
    fetchDetail()
  }, [slugOrId, initialData, fetchDetail])

  return {
    detail,
    loading,
    mutating,
    error,
    refetch: fetchDetail,
    patchDetail,
    updateSettings,
    submitApplicantDecision,
    updateParticipantAttendance
  }
}
