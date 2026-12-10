'use client'

import { useCallback, useEffect, useState } from 'react'

import type { ParticipantAttendancePageDTO } from '@/services/participant/participantAttendance.service'

export function useParticipantAttendance(
  trainingId: string,
  initialData: ParticipantAttendancePageDTO | null = null
) {
  const [data, setData] = useState<ParticipantAttendancePageDTO | null>(initialData)
  const [loading, setLoading] = useState<boolean>(!initialData)
  const [submitting, setSubmitting] = useState<boolean>(false)
  const [error, setError] = useState<string | null>(null)
  const [submitMessage, setSubmitMessage] = useState<{
    type: 'success' | 'error'
    text: string
  } | null>(null)

  const fetchAttendance = useCallback(async () => {
    if (!trainingId) return

    setLoading(true)
    setError(null)

    try {
      const res = await fetch(
        `/api/participant/trainings/${encodeURIComponent(trainingId)}/learning/attendance`,
        {
          cache: 'no-store',
          credentials: 'include'
        }
      )

      const json = await res.json().catch(() => null)
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || 'Gagal memuat data absensi.')
      }

      setData(json.data ?? null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data absensi.')
    } finally {
      setLoading(false)
    }
  }, [trainingId])

  useEffect(() => {
    if (!initialData && trainingId) {
      void fetchAttendance()
    }
  }, [fetchAttendance, initialData, trainingId])

  const submitByCode = useCallback(
    async (code: string) => {
      if (!trainingId) return false

      setSubmitting(true)
      setSubmitMessage(null)

      try {
        const res = await fetch(
          `/api/participant/trainings/${encodeURIComponent(trainingId)}/learning/attendance`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ code })
          }
        )

        const json = await res.json().catch(() => null)
        if (!res.ok || !json?.success) {
          throw new Error(json?.message || 'Kode absensi tidak valid.')
        }

        setSubmitMessage({
          type: 'success',
          text: json.message || 'Absensi berhasil dicatat.'
        })
        await fetchAttendance()

        return true
      } catch (err) {
        setSubmitMessage({
          type: 'error',
          text: err instanceof Error ? err.message : 'Gagal mengirim absensi.'
        })

        return false
      } finally {
        setSubmitting(false)
      }
    },
    [fetchAttendance, trainingId]
  )

  return {
    data,
    loading,
    submitting,
    error,
    submitMessage,
    clearSubmitMessage: () => setSubmitMessage(null),
    submitByCode,
    refetch: fetchAttendance
  }
}
