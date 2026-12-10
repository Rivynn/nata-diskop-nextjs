'use client'

import { useCallback, useEffect, useState } from 'react'

import type {
  ParticipantRegistrationItem,
  ParticipantRegistrationsPayload
} from '@/services/participant/participantRegistration.service'

const initialPayload: ParticipantRegistrationsPayload = {
  summary: {
    total: 0,
    pending: 0,
    approved: 0,
    rejectedOrCancelled: 0
  },
  registrations: []
}

async function parseJsonSafe(res: Response) {
  const text = await res.text()
  if (!text) return null

  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

export const useParticipantRegistrations = () => {
  const [data, setData] = useState<ParticipantRegistrationsPayload>(initialPayload)
  const [loading, setLoading] = useState<boolean>(true)
  const [cancellingId, setCancellingId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  const clearFeedback = useCallback(() => {
    setError(null)
    setSuccessMessage(null)
  }, [])

  const fetchRegistrations = useCallback(async (withLoading = true) => {
    try {
      if (withLoading) {
        setLoading(true)
      }
      setError(null)

      const res = await fetch('/api/participant/registrations', {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store'
      })

      const json = await parseJsonSafe(res)

      if (!res.ok || !json?.success) {
        throw new Error(json?.message || `Gagal memuat data pendaftaran (${res.status}).`)
      }

      if (json.data) {
        setData({
          summary: json.data.summary ?? initialPayload.summary,
          registrations: Array.isArray(json.data.registrations) ? json.data.registrations : []
        })
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan saat memuat data.')
    } finally {
      if (withLoading) {
        setLoading(false)
      }
    }
  }, [])

  const cancelRegistration = useCallback(
    async (registrationId: string) => {
      if (!registrationId || cancellingId) return false

      try {
        setCancellingId(registrationId)
        setError(null)
        setSuccessMessage(null)

        const res = await fetch(`/api/participant/registrations/${registrationId}/cancel`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' }
        })

        const json = await parseJsonSafe(res)

        if (!res.ok || !json?.success) {
          throw new Error(json?.message || `Gagal membatalkan pendaftaran (${res.status}).`)
        }

        setSuccessMessage(json.message || 'Pendaftaran berhasil dibatalkan.')
        await fetchRegistrations(false)
        return true
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Terjadi kesalahan saat membatalkan.')
        return false
      } finally {
        setCancellingId(null)
      }
    },
    [cancellingId, fetchRegistrations]
  )

  useEffect(() => {
    let active = true

    const run = async () => {
      if (!active) return
      await fetchRegistrations(true)
    }

    run()

    return () => {
      active = false
    }
  }, [fetchRegistrations])

  return {
    summary: data.summary,
    registrations: data.registrations as ParticipantRegistrationItem[],
    loading,
    cancellingId,
    error,
    successMessage,
    clearFeedback,
    refetch: () => fetchRegistrations(true),
    cancelRegistration
  }
}
