'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

import type {
  RegistrationHistoryType,
  RegistrationStatus,
  TrainingRegistrationTableType
} from '@/types/apps/registrationTypes'

export type RegistrationDecisionInput = {
  action: RegistrationHistoryType['action']
  description: string
  newStatus?: RegistrationStatus
  notes?: string
  rejectionReason?: string
}

export function useRegistrations(
  initialData?: TrainingRegistrationTableType[] | null
) {
  const isMountedRef = useRef(false)
  const [registrations, setRegistrations] = useState<
    TrainingRegistrationTableType[]
  >(initialData ?? [])
  const [loading, setLoading] = useState(!initialData)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    isMountedRef.current = true
    return () => {
      isMountedRef.current = false
    }
  }, [])

  const refetch = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/admin/registrations', {
        method: 'GET',
        credentials: 'include',
        cache: 'no-store'
      })
      const json = await res.json().catch(() => null)

      if (!res.ok || json?.success === false) {
        throw new Error(
          json?.message || 'Gagal memuat data pendaftaran pelatihan.'
        )
      }

      const list = Array.isArray(json?.data)
        ? json.data
        : Array.isArray(json?.items)
          ? json.items
          : []

      if (isMountedRef.current) {
        setRegistrations(list)
      }
    } catch (err) {
      if (isMountedRef.current) {
        setError(
          err instanceof Error
            ? err.message
            : 'Gagal memuat data pendaftaran pelatihan.'
        )
      }
    } finally {
      if (isMountedRef.current) {
        setLoading(false)
      }
    }
  }, [])

  useEffect(() => {
    if (initialData !== undefined && initialData !== null) {
      setRegistrations(initialData)
      return
    }

    void refetch()
  }, [initialData, refetch])

  const applyDecision = useCallback(
    async (registrationId: string, decision: RegistrationDecisionInput) => {
      const res = await fetch(
        `/api/admin/registrations/${encodeURIComponent(registrationId)}/decision`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify(decision)
        }
      )

      const json = await res.json().catch(() => null)
      if (!res.ok || json?.success === false) {
        throw new Error(
          json?.message || 'Gagal memperbarui status pendaftaran.'
        )
      }

      const updatedMeta = json?.data ?? {}
      const now = updatedMeta.updatedAt || new Date().toISOString()

      setRegistrations(previous =>
        previous.map(item => {
          if (item.id !== registrationId) return item

          const newHistoryEntry: RegistrationHistoryType = updatedMeta.historyItem ?? {
            id:
              typeof crypto !== 'undefined' && 'randomUUID' in crypto
                ? crypto.randomUUID()
                : String(Date.now()),
            registrationId: item.id,
            action: decision.action,
            previousStatus: decision.newStatus
              ? item.registrationStatus
              : null,
            newStatus: decision.newStatus ?? null,
            description: decision.description,
            notes: decision.notes ?? null,
            changedById: null,
            changedByName: updatedMeta.reviewedByName || 'Administrator',
            changedAt: now
          }

          return {
            ...item,
            registrationStatus:
              updatedMeta.registrationStatus ??
              decision.newStatus ??
              item.registrationStatus,
            reviewedAt:
              updatedMeta.reviewedAt ??
              (decision.newStatus ? now : item.reviewedAt),
            reviewedById: updatedMeta.reviewedById ?? item.reviewedById,
            reviewedByName:
              updatedMeta.reviewedByName ??
              (decision.newStatus ? 'Administrator' : item.reviewedByName),
            rejectionReason:
              updatedMeta.rejectionReason !== undefined
                ? updatedMeta.rejectionReason
                : decision.rejectionReason ?? item.rejectionReason,
            adminNotes:
              updatedMeta.adminNotes !== undefined
                ? updatedMeta.adminNotes
                : decision.action === 'note_added'
                  ? decision.notes ?? item.adminNotes
                  : item.adminNotes,
            history: [...(item.history ?? []), newHistoryEntry],
            updatedAt: now
          }
        })
      )
    },
    []
  )

  return {
    registrations,
    setRegistrations,
    loading,
    error,
    setError,
    refetch,
    applyDecision
  }
}
