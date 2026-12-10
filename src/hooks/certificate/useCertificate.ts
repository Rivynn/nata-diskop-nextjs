'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'

import {
  calculateCertificateStats,
  certificateService
} from '@/services/certificate.service'
import type { CertificateStats } from '@/services/certificate.service'
import type {
  CertificateStatus,
  CertificateType
} from '@/types/apps/certificateTypes'
import { useCertificateMutation } from './useCertificateMutation'

const EMPTY_STATS: CertificateStats = {
  total: 0,
  issued: 0,
  pending: 0,
  revoked: 0
}

export function useCertificate() {
  const [certificates, setCertificates] = useState<CertificateType[]>([])
  const [stats, setStats] = useState<CertificateStats>(EMPTY_STATS)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [statusFilter, setStatusFilter] = useState<CertificateStatus | 'all'>(
    'all'
  )
  const [trainingFilter, setTrainingFilter] = useState('all')
  const [issuerFilter, setIssuerFilter] = useState('all')

  const fetchCertificates = useCallback(async () => {
    setLoading(true)
    setError(null)

    try {
      const result = await certificateService.list()
      setCertificates(result.items)
      setStats(result.stats ?? calculateCertificateStats(result.items))
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Gagal memuat data sertifikat dari database.'
      setError(message)
      setCertificates([])
      setStats(EMPTY_STATS)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void fetchCertificates()
  }, [fetchCertificates])

  const {
    submitting,
    error: mutationError,
    setError: setMutationError,
    issueCertificate: runIssueApi,
    revokeCertificate: runRevokeApi,
    updateAdminNote: runUpdateNoteApi
  } = useCertificateMutation()

  const trainingOptions = useMemo(() => {
    const map = new Map<string, string>()
    certificates.forEach(d => {
      map.set(d.training.trainingId, d.training.trainingName)
    })
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }))
  }, [certificates])

  const issuerOptions = useMemo(() => {
    const set = new Set<string>()
    certificates.forEach(d => {
      if (d.issuedBy) set.add(d.issuedBy)
    })
    return Array.from(set)
  }, [certificates])

  const filteredCertificates = useMemo(() => {
    return certificates.filter(d => {
      const matchStatus = statusFilter === 'all' || d.status === statusFilter
      const matchTraining =
        trainingFilter === 'all' || d.training.trainingId === trainingFilter
      const matchIssuer =
        issuerFilter === 'all' || d.issuedBy === issuerFilter
      return matchStatus && matchTraining && matchIssuer
    })
  }, [certificates, statusFilter, trainingFilter, issuerFilter])

  const resetFilters = useCallback(() => {
    setStatusFilter('all')
    setTrainingFilter('all')
    setIssuerFilter('all')
  }, [])

  const issueCertificate = useCallback(
    async (record: CertificateType): Promise<CertificateType> => {
      const updated = await runIssueApi(record)
      setCertificates(prev => {
        const next = prev.map(item => (item.id === record.id ? updated : item))
        setStats(calculateCertificateStats(next))
        return next
      })
      return updated
    },
    [runIssueApi]
  )

  const revokeCertificate = useCallback(
    async (
      record: CertificateType,
      reason: string
    ): Promise<CertificateType> => {
      const updated = await runRevokeApi(record, reason)
      setCertificates(prev => {
        const next = prev.map(item => (item.id === record.id ? updated : item))
        setStats(calculateCertificateStats(next))
        return next
      })
      return updated
    },
    [runRevokeApi]
  )

  const updateAdminNote = useCallback(
    async (
      record: CertificateType,
      adminNotes: string
    ): Promise<CertificateType> => {
      const updated = await runUpdateNoteApi(record, adminNotes)
      setCertificates(prev =>
        prev.map(item => (item.id === record.id ? updated : item))
      )
      return updated
    },
    [runUpdateNoteApi]
  )

  return {
    certificates,
    filteredCertificates,
    stats,
    loading,
    submitting,
    error: error ?? mutationError,
    setError: (msg: string | null) => {
      setError(msg)
      setMutationError(msg)
    },
    statusFilter,
    setStatusFilter,
    trainingFilter,
    setTrainingFilter,
    issuerFilter,
    setIssuerFilter,
    trainingOptions,
    issuerOptions,
    resetFilters,
    refetch: fetchCertificates,
    issueCertificate,
    revokeCertificate,
    updateAdminNote
  }
}
