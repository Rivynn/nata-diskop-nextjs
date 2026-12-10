'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

import type {
  AdminDashboardPayload,
  CategoryPeriod,
  InstructorSortType
} from '@/services/admin-dashboard.service'

export function useAdminDashboard(initialOptions?: {
  period?: CategoryPeriod
  sortBy?: InstructorSortType
  search?: string
}) {
  const [period, setPeriod] = useState<CategoryPeriod>(
    initialOptions?.period ?? 'month'
  )
  const [sortBy, setSortBy] = useState<InstructorSortType>(
    initialOptions?.sortBy ?? 'trainings'
  )
  const [search, setSearch] = useState<string>(initialOptions?.search ?? '')

  const [data, setData] = useState<AdminDashboardPayload | null>(null)
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)

  const abortRef = useRef<AbortController | null>(null)

  const fetchDashboard = useCallback(
    async (overrides?: {
      period?: CategoryPeriod
      sortBy?: InstructorSortType
      search?: string
    }) => {
      const targetPeriod = overrides?.period ?? period
      const targetSortBy = overrides?.sortBy ?? sortBy
      const targetSearch = overrides?.search ?? search

      abortRef.current?.abort()
      const controller = new AbortController()
      abortRef.current = controller

      setLoading(true)
      setError(null)

      try {
        const params = new URLSearchParams({
          period: targetPeriod,
          sortBy: targetSortBy,
          ...(targetSearch.trim() ? { search: targetSearch.trim() } : {})
        })

        const res = await fetch(`/api/admin/dashboard?${params.toString()}`, {
          method: 'GET',
          headers: { Accept: 'application/json' },
          cache: 'no-store',
          signal: controller.signal
        })

        const json = await res.json().catch(() => null)

        if (!res.ok || json?.success === false || !json?.data) {
          throw new Error(json?.message || 'Gagal memuat data dashboard.')
        }

        setData(json.data as AdminDashboardPayload)
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') return
        setError((err as Error)?.message || 'Terjadi kesalahan saat memuat data.')
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    },
    [period, sortBy, search]
  )

  useEffect(() => {
    fetchDashboard()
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
    sortBy,
    setSortBy,
    search,
    setSearch,
    refresh: fetchDashboard
  }
}
