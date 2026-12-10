'use client'

import { useCallback, useState } from 'react'

import type { TrainingUpsertPayload } from '@/services/training.service'

export function useTrainingMutation<TDetail = Record<string, unknown>>() {
  const [submitting, setSubmitting] = useState(false)
  const [loadingDetail, setLoadingDetail] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchTraining = useCallback(
    async (id: string): Promise<TDetail | null> => {
      const cleanId = id?.trim()
      if (!cleanId) return null

      setLoadingDetail(true)
      setError(null)

      try {
        const res = await fetch(`/api/admin/trainings/${cleanId}`, {
          method: 'GET',
          cache: 'no-store'
        })
        const json = await res.json().catch(() => ({}))

        if (!res.ok || json?.success === false) {
          throw new Error(
            json?.message || 'Gagal memuat detail program pelatihan.'
          )
        }

        return (json.data ?? json) as TDetail
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : 'Gagal memuat detail program pelatihan.'
        setError(msg)
        throw err
      } finally {
        setLoadingDetail(false)
      }
    },
    []
  )

  const createTraining = useCallback(
    async (payload: TrainingUpsertPayload) => {
      setSubmitting(true)
      setError(null)

      try {
        const res = await fetch('/api/admin/trainings', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        })
        const json = await res.json().catch(() => ({}))

        if (!res.ok || json?.success === false) {
          throw new Error(
            json?.message || 'Gagal membuat program pelatihan baru.'
          )
        }

        return json.data ?? json
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : 'Gagal membuat program pelatihan baru.'
        setError(msg)
        throw err
      } finally {
        setSubmitting(false)
      }
    },
    []
  )

  const updateTraining = useCallback(
    async (id: string, payload: TrainingUpsertPayload) => {
      const cleanId = id?.trim()
      if (!cleanId) {
        throw new Error('ID pelatihan tidak valid.')
      }

      setSubmitting(true)
      setError(null)

      try {
        const res = await fetch(`/api/admin/trainings/${cleanId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        })
        const json = await res.json().catch(() => ({}))

        if (!res.ok || json?.success === false) {
          throw new Error(
            json?.message || 'Gagal memperbarui program pelatihan.'
          )
        }

        return json.data ?? json
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : 'Gagal memperbarui program pelatihan.'
        setError(msg)
        throw err
      } finally {
        setSubmitting(false)
      }
    },
    []
  )

  return {
    submitting,
    loadingDetail,
    error,
    setError,
    fetchTraining,
    createTraining,
    updateTraining
  }
}
