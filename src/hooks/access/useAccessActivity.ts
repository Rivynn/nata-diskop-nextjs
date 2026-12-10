'use client'

import { useCallback, useEffect, useState } from 'react'

import type { AdminActivityItem } from '@/services/activity-log.service'

type ActivityApiResponse = {
  success?: boolean
  message?: string
  data?: AdminActivityItem[]
}

export const useAccessActivity = () => {
  const [activities, setActivities] = useState<AdminActivityItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  const fetchActivities = useCallback(async (options?: { silent?: boolean }) => {
    const isSilent = Boolean(options?.silent)

    try {
      if (isSilent) {
        setIsRefreshing(true)
      } else {
        setIsLoading(true)
      }

      setErrorMessage('')

      const response = await fetch('/api/admin/access/activity', {
        method: 'GET',
        headers: { Accept: 'application/json' },
        cache: 'no-store'
      })

      const contentType = response.headers.get('content-type') || ''

      if (!contentType.includes('application/json')) {
        throw new Error('Respons server tidak valid.')
      }

      const json = (await response.json()) as ActivityApiResponse

      if (!response.ok || json.success === false) {
        throw new Error(json.message || 'Gagal memuat riwayat aktivitas.')
      }

      setActivities(Array.isArray(json.data) ? json.data : [])
    } catch (error) {
      console.error('useAccessActivity fetchActivities error:', error)
      setErrorMessage(
        error instanceof Error ? error.message : 'Gagal memuat riwayat aktivitas.'
      )
    } finally {
      setIsLoading(false)
      setIsRefreshing(false)
    }
  }, [])

  useEffect(() => {
    fetchActivities()

    const handleSync = () => {
      if (document.visibilityState === 'visible') {
        fetchActivities({ silent: true })
      }
    }

    window.addEventListener('focus', handleSync)
    window.addEventListener('profile:updated', handleSync)
    window.addEventListener('sessions:updated', handleSync)
    window.addEventListener('roles:updated', handleSync)

    return () => {
      window.removeEventListener('focus', handleSync)
      window.removeEventListener('profile:updated', handleSync)
      window.removeEventListener('sessions:updated', handleSync)
      window.removeEventListener('roles:updated', handleSync)
    }
  }, [fetchActivities])

  return {
    activities,
    setActivities,
    isLoading,
    isRefreshing,
    errorMessage,
    refetchActivities: () => fetchActivities({ silent: true })
  }
}
