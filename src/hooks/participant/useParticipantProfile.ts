'use client'

import { useCallback, useEffect, useState } from 'react'

import type {
  ParticipantProfileData,
  UpdateParticipantProfileInput
} from '@/services/participant/participantProfile.service'

async function parseJsonSafe(res: Response) {
  const text = await res.text()
  if (!text) return null
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

export const useParticipantProfile = () => {
  const [data, setData] = useState<ParticipantProfileData | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  const fetchProfile = useCallback(async (withLoading = true) => {
    try {
      if (withLoading) setLoading(true)
      setError(null)

      const res = await fetch('/api/participant/profile', {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store'
      })

      const json = await parseJsonSafe(res)
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || `Gagal memuat biodata (${res.status}).`)
      }

      setData(json.data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan saat memuat biodata.')
    } finally {
      if (withLoading) setLoading(false)
    }
  }, [])

  const saveProfile = useCallback(async (payload: UpdateParticipantProfileInput) => {
    try {
      setSaving(true)
      setError(null)
      setSuccessMessage(null)

      const res = await fetch('/api/participant/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })

      const json = await parseJsonSafe(res)
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || `Gagal menyimpan biodata (${res.status}).`)
      }

      setData(json.data)
      setSuccessMessage('Biodata peserta berhasil diperbarui.')
      return true
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan biodata.')
      return false
    } finally {
      setSaving(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    ;(async () => {
      if (!active) return
      await fetchProfile(true)
    })()
    return () => {
      active = false
    }
  }, [fetchProfile])

  return {
    data,
    loading,
    saving,
    error,
    successMessage,
    clearMessages: () => {
      setError(null)
      setSuccessMessage(null)
    },
    saveProfile,
    refetch: () => fetchProfile(true)
  }
}
