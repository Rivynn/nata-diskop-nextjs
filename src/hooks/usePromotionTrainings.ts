'use client'

import { useCallback, useEffect, useState } from 'react'

import type { PromotionTrainingPublicItem } from '@/views/front-pages/landing-page/defaultLandingData'

type UsePromotionTrainingsOptions = {
  initialData?: PromotionTrainingPublicItem[] | null
  endpoint?: string
}

function normalizeItems(raw: unknown): PromotionTrainingPublicItem[] {
  if (!Array.isArray(raw)) return []

  return raw as PromotionTrainingPublicItem[]
}

export function usePromotionTrainings(options?: UsePromotionTrainingsOptions) {
  const endpoint = options?.endpoint ?? '/api/public/trainings/promotion'
  const hasInitial = Array.isArray(options?.initialData)

  const [trainings, setTrainings] = useState<PromotionTrainingPublicItem[]>(() =>
    hasInitial ? normalizeItems(options?.initialData) : []
  )
  const [loading, setLoading] = useState<boolean>(!hasInitial)
  const [error, setError] = useState<string | null>(null)

  const fetchPromotionTrainings = useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true)
      setError(null)

      try {
        const res = await fetch(endpoint, {
          method: 'GET',
          cache: 'no-store',
          signal
        })

        const json = await res.json().catch(() => null)

        if (!res.ok || json?.success === false) {
          throw new Error(json?.message || `Gagal memuat pelatihan promosi (${res.status})`)
        }

        const payload = Array.isArray(json?.data) ? json.data : json

        setTrainings(normalizeItems(payload))
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') return

        setError((err as Error)?.message || 'Terjadi kesalahan saat memuat pelatihan promosi')
        setTrainings([])
      } finally {
        if (!signal?.aborted) {
          setLoading(false)
        }
      }
    },
    [endpoint]
  )

  useEffect(() => {
    const controller = new AbortController()

    fetchPromotionTrainings(controller.signal)

    return () => controller.abort()
  }, [fetchPromotionTrainings])

  return {
    trainings,
    loading,
    error,
    refetch: () => fetchPromotionTrainings()
  }
}
