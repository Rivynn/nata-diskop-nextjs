'use client'

import { useCallback, useEffect, useState } from 'react'

import type { SessionType } from '@/views/admin/access/sessions/types'

type SessionsApiResponse = {
  success?: boolean
  message?: string
  data?: SessionType[]
}

type TerminateApiResponse = {
  success?: boolean
  message?: string
}

const POLL_INTERVAL_MS = 30 * 1000

export const useSessions = () => {
  const [sessions, setSessions] = useState<SessionType[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [terminatingId, setTerminatingId] = useState<string | number | null>(null)
  const [errorMessage, setErrorMessage] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  const fetchSessions = useCallback(async (options?: { silent?: boolean }) => {
    const isSilent = Boolean(options?.silent)

    try {
      if (isSilent) {
        setIsRefreshing(true)
      } else {
        setIsLoading(true)
      }

      setErrorMessage('')

      const response = await fetch('/api/account/sessions', {
        method: 'GET',
        headers: { Accept: 'application/json' },
        cache: 'no-store'
      })

      const contentType = response.headers.get('content-type') || ''

      if (!contentType.includes('application/json')) {
        throw new Error('Respons server tidak valid.')
      }

      const json = (await response.json()) as SessionsApiResponse

      if (!response.ok || json.success === false) {
        throw new Error(json.message || 'Gagal memuat daftar sesi.')
      }

      setSessions(Array.isArray(json.data) ? json.data : [])
    } catch (error) {
      console.error('useSessions fetchSessions error:', error)
      setErrorMessage(
        error instanceof Error ? error.message : 'Gagal memuat daftar sesi.'
      )
    } finally {
      setIsLoading(false)
      setIsRefreshing(false)
    }
  }, [])

  useEffect(() => {
    fetchSessions()

    const handleSync = () => {
      if (document.visibilityState === 'visible') {
        fetchSessions({ silent: true })
      }
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        fetchSessions({ silent: true })
      }
    }

    const pollTimer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        fetchSessions({ silent: true })
      }
    }, POLL_INTERVAL_MS)

    window.addEventListener('focus', handleSync)
    window.addEventListener('sessions:updated', handleSync)
    document.addEventListener('visibilitychange', handleVisibilityChange)

    return () => {
      window.clearInterval(pollTimer)
      window.removeEventListener('focus', handleSync)
      window.removeEventListener('sessions:updated', handleSync)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [fetchSessions])

  const terminateSession = useCallback(async (session: SessionType): Promise<boolean> => {
    if (session.isCurrent) return false

    setTerminatingId(session.id)
    setErrorMessage('')
    setSuccessMessage('')

    try {
      const response = await fetch(`/api/account/sessions/${session.id}`, {
        method: 'DELETE',
        headers: { Accept: 'application/json' }
      })

      const contentType = response.headers.get('content-type') || ''
      const json = contentType.includes('application/json')
        ? ((await response.json()) as TerminateApiResponse)
        : null

      if (!response.ok || json?.success === false) {
        throw new Error(json?.message || 'Gagal memutuskan sesi.')
      }

      setSessions(prev => prev.filter(item => item.id !== session.id))
      setSuccessMessage(
        json?.message ||
        `Sesi ${session.user.name} (${session.operatingSystem} • ${session.browser}) berhasil diputuskan.`
      )

      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('profile:updated'))
        window.dispatchEvent(new Event('sessions:updated'))
      }

      return true
    } catch (error) {
      console.error('useSessions terminateSession error:', error)
      setErrorMessage(
        error instanceof Error ? error.message : 'Gagal memutuskan sesi.'
      )

      return false
    } finally {
      setTerminatingId(null)
    }
  }, [])

  return {
    sessions,
    setSessions,
    isLoading,
    isRefreshing,
    terminatingId,
    errorMessage,
    successMessage,
    refetchSessions: () => fetchSessions({ silent: true }),
    terminateSession
  }
}
