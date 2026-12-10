'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

import type {
  StaffCategoryPeriod,
  StaffDashboardPayload
} from '@/services/staff/staff-dashboard.service'

export function useStaffDashboard(initialOptions?: {
  period?: StaffCategoryPeriod
  search?: string
}) {
  const [period, setPeriod] = useState<StaffCategoryPeriod>(
    initialOptions?.period ?? 'month'
  )
  const [search, setSearch] = useState<string>(initialOptions?.search ?? '')
  const [data, setData] = useState<StaffDashboardPayload | null>(null)
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)

  const abortRef = useRef<AbortController | null>(null)

  const fetchDashboard = useCallback(
    async (overrides?: {
      period?: StaffCategoryPeriod
      search?: string
    }) => {
      const targetPeriod = overrides?.period ?? period
      const targetSearch = overrides?.search ?? search

      abortRef.current?.abort()
      const controller = new AbortController()
      abortRef.current = controller

      setLoading(true)
      setError(null)

      try {
        const params = new URLSearchParams({
          period: targetPeriod,
          ...(targetSearch.trim() ? { search: targetSearch.trim() } : {})
        })

        const res = await fetch(`/api/staff/dashboard?${params.toString()}`, {
          method: 'GET',
          headers: { Accept: 'application/json' },
          cache: 'no-store',
          signal: controller.signal
        })

        const json = await res.json().catch(() => null)

        if (!res.ok || json?.success === false || !json?.data) {
          throw new Error(json?.message || 'Gagal memuat data dashboard pegawai.')
        }

        setData(json.data as StaffDashboardPayload)
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') return
        setError((err as Error)?.message || 'Terjadi kesalahan saat memuat data.')
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    },
    [period, search]
  )

  useEffect(() => {
    void fetchDashboard()

    return () => {
      abortRef.current?.abort()
    }
  }, [fetchDashboard])

  return {
    data,
    loading,
    error,
    period,
    setPeriod,
    search,
    setSearch,
    refresh: fetchDashboard
  }
}
