'use client'

import { useCallback, useState } from 'react'

import { certificateService } from '@/services/certificate.service'
import type { CertificateType } from '@/types/apps/certificateTypes'

type UseCertificateMutationOptions = {
  onSuccess?: (updated: CertificateType) => void
  onError?: (message: string) => void
}

export function useCertificateMutation(
  options?: UseCertificateMutationOptions
) {
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const issueCertificate = useCallback(
    async (
      record: CertificateType,
      extra?: { issuedBy?: string; adminNotes?: string }
    ): Promise<CertificateType> => {
      setSubmitting(true)
      setError(null)

      try {
        const updated = await certificateService.issue(record.id, extra)
        options?.onSuccess?.(updated)
        return updated
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : 'Gagal menerbitkan sertifikat.'
        setError(message)
        options?.onError?.(message)
        throw err
      } finally {
        setSubmitting(false)
      }
    },
    [options]
  )

  const revokeCertificate = useCallback(
    async (
      record: CertificateType,
      reason: string
    ): Promise<CertificateType> => {
      setSubmitting(true)
      setError(null)

      try {
        const updated = await certificateService.revoke(record.id, reason)
        options?.onSuccess?.(updated)
        return updated
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : 'Gagal membatalkan sertifikat.'
        setError(message)
        options?.onError?.(message)
        throw err
      } finally {
        setSubmitting(false)
      }
    },
    [options]
  )

  const updateAdminNote = useCallback(
    async (
      record: CertificateType,
      adminNotes: string
    ): Promise<CertificateType> => {
      setSubmitting(true)
      setError(null)

      try {
        const updated = await certificateService.updateNote(
          record.id,
          adminNotes
        )
        options?.onSuccess?.(updated)
        return updated
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : 'Gagal menyimpan catatan administrator.'
        setError(message)
        options?.onError?.(message)
        throw err
      } finally {
        setSubmitting(false)
      }
    },
    [options]
  )

  return {
    submitting,
    error,
    setError,
    issueCertificate,
    revokeCertificate,
    updateAdminNote
  }
}
