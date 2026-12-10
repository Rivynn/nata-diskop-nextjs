'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

import type {
  ParticipantListItemType,
  ParticipantVerificationLabel
} from '@/types/apps/participantTypes'

function normalizeVerification(
  raw?: string | null,
  userStatus?: string | null
): ParticipantVerificationLabel {
  const upper = String(raw || '')
    .trim()
    .toUpperCase()

  if (upper === 'VERIFIED' || upper === 'TERVERIFIKASI') return 'VERIFIED'
  if (upper === 'REJECTED' || upper === 'DITOLAK') return 'REJECTED'
  if (upper === 'PENDING' || upper === 'BELUM DIVERIFIKASI') return 'PENDING'

  if (String(userStatus || '').toUpperCase() === 'ACTIVE') {
    return 'VERIFIED'
  }

  return 'PENDING'
}

function normalizeParticipantItem(
  raw: Record<string, any>
): ParticipantListItemType {
  const verificationStatus = normalizeVerification(
    raw.verificationStatus,
    raw.userStatus ?? raw.status
  )

  return {
    id: String(raw.id ?? ''),
    publicId: String(raw.publicId ?? raw.id ?? ''),
    participantCode: raw.participantCode ?? null,
    fullName: String(raw.fullName ?? raw.name ?? ''),
    username: raw.username ?? null,
    email: raw.email ?? null,
    phone: raw.phone ?? null,
    nik: raw.nik ?? null,
    avatarUrl: raw.avatarUrl ?? raw.avatar ?? null,
    institution: raw.institution ?? null,
    education: raw.education ?? null,
    major: raw.major ?? null,
    graduationYear: raw.graduationYear ?? null,
    occupation: raw.occupation ?? null,
    businessName: raw.businessName ?? null,
    businessField: raw.businessField ?? null,
    interest: raw.interest ?? null,
    purpose: raw.purpose ?? null,
    motivation: raw.motivation ?? null,
    batchLabel: raw.batchLabel ?? null,
    notes: raw.notes ?? null,
    verificationStatus,
    verificationNotes: raw.verificationNotes ?? null,
    verifiedAt: raw.verifiedAt ?? null,
    userStatus: (raw.userStatus ?? 'PENDING') as ParticipantListItemType['userStatus'],
    isActive: Boolean(raw.isActive ?? true),
    createdAt: String(raw.createdAt ?? new Date().toISOString()),
    updatedAt: String(raw.updatedAt ?? new Date().toISOString())
  }
}

export function useParticipants(
  initialData?: ParticipantListItemType[] | null
) {
  const isMountedRef = useRef(false)
  const [participants, setParticipants] = useState<ParticipantListItemType[]>(
    () => (initialData ?? []).map(item => normalizeParticipantItem(item))
  )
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
      const res = await fetch('/api/admin/participants', {
        method: 'GET',
        credentials: 'include',
        cache: 'no-store'
      })
      const json = await res.json().catch(() => null)

      if (!res.ok || json?.success === false) {
        throw new Error(json?.message || 'Gagal memuat data seluruh peserta.')
      }

      const rawList = Array.isArray(json?.data)
        ? json.data
        : Array.isArray(json?.items)
          ? json.items
          : []

      if (isMountedRef.current) {
        setParticipants(
          rawList.map((item: Record<string, any>) =>
            normalizeParticipantItem(item)
          )
        )
      }
    } catch (err) {
      if (isMountedRef.current) {
        setError(
          err instanceof Error
            ? err.message
            : 'Gagal memuat data seluruh peserta.'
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
      setParticipants(initialData.map(item => normalizeParticipantItem(item)))
      return
    }

    void refetch()
  }, [initialData, refetch])

  return {
    participants,
    setParticipants,
    loading,
    error,
    setError,
    refetch
  }
}
