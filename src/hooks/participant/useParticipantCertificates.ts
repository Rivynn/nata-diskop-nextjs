'use client'

import { useCallback, useEffect, useState } from 'react'

import type { ParticipantCertificateItem } from '@/services/participant/participantCertificate.service'

async function parseJsonSafe(res: Response) {
  const text = await res.text()
  if (!text) return null

  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

export const useParticipantCertificates = () => {
  const [certificates, setCertificates] = useState<ParticipantCertificateItem[]>([])
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)

  const fetchCertificates = useCallback(async (withLoading = true) => {
    try {
      if (withLoading) setLoading(true)
      setError(null)

      const res = await fetch('/api/participant/certificates', {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store'
      })

      const json = await parseJsonSafe(res)

      if (!res.ok || !json?.success) {
        throw new Error(json?.message || `Gagal memuat sertifikat (${res.status}).`)
      }

      setCertificates(Array.isArray(json.data) ? json.data : [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan saat memuat sertifikat.')
    } finally {
      if (withLoading) setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true

    const run = async () => {
      if (!active) return
      await fetchCertificates(true)
    }

    run()

    return () => {
      active = false
    }
  }, [fetchCertificates])

  return {
    certificates,
    loading,
    error,
    refetch: () => fetchCertificates(true)
  }
}
