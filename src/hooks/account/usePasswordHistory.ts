'use client'

import { useCallback, useEffect, useState } from 'react'

export type PasswordHistoryItem = {
  id: string
  source: string
  note: string | null
  device: string | null
  browser: string | null
  location: string | null
  ipAddress: string | null
  changedAt: string
}

export function usePasswordHistory(limit = 10) {
  const [items, setItems] = useState<PasswordHistoryItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchHistory = useCallback(async () => {
    setLoading(true)
    setError(null)

    try {
      const res = await fetch(`/api/account/password/history?limit=${limit}`, {
        method: 'GET',
        cache: 'no-store'
      })

      const json = await res.json().catch(() => null)

      if (!res.ok || !json?.success) {
        setError(json?.message || 'Gagal memuat riwayat perubahan kata sandi.')
        setItems([])
        return
      }

      setItems(Array.isArray(json.data) ? json.data : [])
    } catch {
      setError('Terjadi kendala jaringan saat memuat riwayat.')
      setItems([])
    } finally {
      setLoading(false)
    }
  }, [limit])

  useEffect(() => {
    void fetchHistory()
  }, [fetchHistory])

  useEffect(() => {
    if (typeof window === 'undefined') return

    const onProfileUpdated = () => {
      void fetchHistory()
    }

    window.addEventListener('profile:updated', onProfileUpdated)

    return () => {
      window.removeEventListener('profile:updated', onProfileUpdated)
    }
  }, [fetchHistory])

  return {
    items,
    loading,
    error,
    refresh: fetchHistory
  }
}
