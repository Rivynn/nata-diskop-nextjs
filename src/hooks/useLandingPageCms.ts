'use client'

import { useCallback, useEffect, useState } from 'react'

import {
  DEFAULT_LANDING_PAGE_DTO,
  mergeLandingData,
  type LandingPageDTO,
  type LandingPageFullData,
  type PromotionTrainingPublicItem
} from '@/views/front-pages/landing-page/defaultLandingData'

type UseLandingPageCmsOptions = {
  initialData?: Partial<Record<string, unknown>> | null
  endpoint?: string
}

export type SaveLandingPageResult =
  | { ok: true; message: string; data: LandingPageDTO }
  | { ok: false; message: string }

function parsePromotionTrainings(raw: unknown): PromotionTrainingPublicItem[] {
  if (!Array.isArray(raw)) return []

  return raw as PromotionTrainingPublicItem[]
}

export function useLandingPageCms(options?: UseLandingPageCmsOptions) {
  const endpoint = options?.endpoint ?? '/api/cms/landing-page'
  const hasInitial = options?.initialData !== undefined && options?.initialData !== null

  const [data, setData] = useState<LandingPageDTO>(() =>
    hasInitial
      ? {
        ...mergeLandingData(options?.initialData),
        promotionTrainings: parsePromotionTrainings(options?.initialData?.promotionTrainings),
        updatedAt:
          typeof options?.initialData?.updatedAt === 'string'
            ? options.initialData.updatedAt
            : null
      }
      : { ...DEFAULT_LANDING_PAGE_DTO, promotionTrainings: [] }
  )
  const [loading, setLoading] = useState<boolean>(!hasInitial)
  const [saving, setSaving] = useState<boolean>(false)
  const [error, setError] = useState<string | null>(null)

  const fetchCms = useCallback(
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
          throw new Error(json?.message || `Gagal memuat CMS landing page (${res.status})`)
        }

        const payload = json?.data ?? json

        setData({
          ...mergeLandingData(payload),
          promotionTrainings: parsePromotionTrainings(payload?.promotionTrainings),
          updatedAt: typeof payload?.updatedAt === 'string' ? payload.updatedAt : null
        })
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') return

        setError((err as Error)?.message || 'Terjadi kesalahan saat memuat data CMS')
        setData(prev => (hasInitial ? prev : { ...DEFAULT_LANDING_PAGE_DTO, promotionTrainings: [] }))
      } finally {
        if (!signal?.aborted) {
          setLoading(false)
        }
      }
    },
    [endpoint, hasInitial]
  )

  useEffect(() => {
    const controller = new AbortController()

    fetchCms(controller.signal)

    return () => controller.abort()
  }, [fetchCms])

  const saveCms = useCallback(
    async (payload: LandingPageFullData): Promise<SaveLandingPageResult> => {
      setSaving(true)

      try {
        const res = await fetch(endpoint, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        })

        const json = await res.json().catch(() => null)

        if (!res.ok || json?.success === false) {
          return {
            ok: false,
            message: json?.message || `Gagal menyimpan konfigurasi landing page (${res.status})`
          }
        }

        const rawSaved = json?.data ?? payload
        const nextDto: LandingPageDTO = {
          ...mergeLandingData(rawSaved),
          promotionTrainings: parsePromotionTrainings(rawSaved?.promotionTrainings ?? data.promotionTrainings),
          updatedAt: typeof rawSaved?.updatedAt === 'string' ? rawSaved.updatedAt : new Date().toISOString()
        }

        setData(nextDto)

        return {
          ok: true,
          message: json?.message || 'Konfigurasi landing page berhasil disimpan.',
          data: nextDto
        }
      } catch (err) {
        return {
          ok: false,
          message: (err as Error)?.message || 'Terjadi kesalahan jaringan saat menyimpan.'
        }
      } finally {
        setSaving(false)
      }
    },
    [endpoint, data.promotionTrainings]
  )

  return {
    data,
    loading,
    saving,
    error,
    refetch: () => fetchCms(),
    saveCms
  }
}
