'use client'

import { useCallback, useEffect, useState } from 'react'

import type {
  TrainerCertificateCourseOption,
  TrainerCertificateRow,
  TrainerCertificateSummary
} from '@/services/trainer/trainer-certificate.service'

const defaultSummary: TrainerCertificateSummary = {
  total: 0,
  issued: 0,
  draft: 0,
  revoked: 0
}

export const useTrainerCertificates = () => {
  const [certificates, setCertificates] = useState<TrainerCertificateRow[]>([])
  const [courses, setCourses] = useState<TrainerCertificateCourseOption[]>([])
  const [summary, setSummary] = useState<TrainerCertificateSummary>(defaultSummary)
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)

  const fetchCertificates = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)

      const res = await fetch('/api/trainer/certificates', {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store'
      })

      const json = await res.json()

      if (!res.ok || !json?.success) {
        throw new Error(json?.message || 'Gagal memuat daftar sertifikat.')
      }

      setCertificates(json.data?.certificates ?? [])
      setCourses(json.data?.courses ?? [])
      if (json.data?.summary) {
        setSummary(json.data.summary)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan saat memuat sertifikat.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchCertificates()
  }, [fetchCertificates])

  return {
    certificates,
    courses,
    summary,
    loading,
    error,
    refetch: fetchCertificates
  }
}

export type { TrainerCertificateRow, TrainerCertificateSummary, TrainerCertificateCourseOption }
