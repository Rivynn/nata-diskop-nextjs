import { useCallback, useEffect, useRef, useState } from 'react'

import { DEVICES_API } from '@/types/devices'
import type { RecentDeviceItem, RecentDevicesResponse } from '@/types/devices'

export const useRecentDevices = () => {
  const [devices, setDevices] = useState<RecentDeviceItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  const controllerRef = useRef<AbortController | null>(null)

  const fetchDevices = useCallback(async () => {
    controllerRef.current?.abort()
    const controller = new AbortController()

    controllerRef.current = controller

    try {
      setIsLoading(true)
      setError('')

      const response = await fetch(DEVICES_API, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        signal: controller.signal
      })

      const contentType = response.headers.get('content-type') || ''

      if (!contentType.includes('application/json')) {
        throw new Error(`Respons tidak valid (${response.status}).`)
      }

      const json = (await response.json()) as RecentDevicesResponse

      if (controller.signal.aborted) return

      if (!response.ok || json.success === false) {
        throw new Error(json.message || 'Gagal memuat perangkat terbaru.')
      }

      setDevices(Array.isArray(json.data) ? json.data : [])
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return
      console.error('Failed to fetch recent devices:', err)

      if (!controller.signal.aborted) {
        setError(err instanceof Error ? err.message : 'Gagal memuat perangkat terbaru.')
      }
    } finally {
      if (!controller.signal.aborted) {
        setIsLoading(false)
      }
    }
  }, [])

  useEffect(() => {
    fetchDevices()

    return () => {
      controllerRef.current?.abort()
    }
  }, [fetchDevices])

  return {
    devices,
    isLoading,
    error,
    refetch: fetchDevices
  }
}
