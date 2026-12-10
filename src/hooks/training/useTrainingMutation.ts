'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

import type { TrainingUpsertPayload } from '@/services/training.service'

export function useTrainingMutation<TData = unknown>() {
  const isMountedRef = useRef(false)
  const [submitting, setSubmitting] = useState(false)
  const [loadingDetail, setLoadingDetail] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [data, setData] = useState<TData | null>(null)

  useEffect(() => {
    isMountedRef.current = true
    return () => {
      isMountedRef.current = false
    }
  }, [])

  const fetchTraining = useCallback(async (id: string) => {
    if (!id.trim()) return null
    setLoadingDetail(true)
    setError(null)
    try {
      const res = await fetch(
        `/api/admin/trainings/${encodeURIComponent(id.trim())}`,
        {
          method: 'GET',
          credentials: 'include',
          cache: 'no-store'
        }
      )
      const json = await res.json().catch(() => null)
      if (!res.ok || json?.success === false) {
        throw new Error(
          json?.message || 'Gagal memuat data program pelatihan.'
        )
      }
      if (isMountedRef.current) {
        setData(json?.data ?? null)
      }
      return json?.data ?? null
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Gagal memuat data program pelatihan.'
      if (isMountedRef.current) setError(msg)
      throw err
    } finally {
      if (isMountedRef.current) setLoadingDetail(false)
    }
  }, [])

  const createTraining = useCallback(async (payload: TrainingUpsertPayload) => {
    setSubmitting(true)
    setError(null)
    try {
      const res = await fetch('/api/admin/trainings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload)
      })
      const json = await res.json().catch(() => null)
      if (!res.ok || json?.success === false) {
        throw new Error(json?.message || 'Gagal membuat program pelatihan.')
      }
      if (isMountedRef.current) {
        setData(json?.data ?? null)
      }
      return json?.data ?? null
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Gagal membuat program pelatihan.'
      if (isMountedRef.current) setError(msg)
      throw err
    } finally {
      if (isMountedRef.current) setSubmitting(false)
    }
  }, [])

  const updateTraining = useCallback(
    async (id: string, payload: Partial<TrainingUpsertPayload>) => {
      setSubmitting(true)
      setError(null)
      try {
        const res = await fetch(
          `/api/admin/trainings/${encodeURIComponent(id.trim())}`,
          {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify(payload)
          }
        )
        const json = await res.json().catch(() => null)
        if (!res.ok || json?.success === false) {
          throw new Error(
            json?.message || 'Gagal memperbarui program pelatihan.'
          )
        }
        if (isMountedRef.current) {
          setData(json?.data ?? null)
        }
        return json?.data ?? null
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : 'Gagal memperbarui program pelatihan.'
        if (isMountedRef.current) setError(msg)
        throw err
      } finally {
        if (isMountedRef.current) setSubmitting(false)
      }
    },
    []
  )

  return {
    data,
    submitting,
    loadingDetail,
    error,
    setError,
    fetchTraining,
    createTraining,
    updateTraining
  }
}
