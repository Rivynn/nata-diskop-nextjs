'use client'

import { useCallback, useEffect, useState } from 'react'

export type InstructorCardData = {
  instructorId: string
  publicId?: string
  trainerCode: string
  instructorName: string
  avatar: string
  role: string
  trainingName: string
  trainingType: string
  trainingCode: string
  batch: string
  startDate: string
  endDate: string
  sessionCount: string
  location: string
  room: string
  organizer: string
  department: string
  status: string
  isActive: boolean
  verificationCode: string
}

export type UseInstructorCardReturn = {
  cardData: InstructorCardData | null
  loading: boolean
  error: string | null
  refetch: () => Promise<void>
}

const formatDateId = (raw?: string | Date | null, fallback = '-'): string => {
  if (!raw) return fallback
  const d = raw instanceof Date ? raw : new Date(raw)
  if (Number.isNaN(d.getTime())) return String(raw)
  return d.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric'
  })
}

const mapStatusLabel = (raw?: string | null): { label: string; isActive: boolean } => {
  const val = (raw || '').trim().toUpperCase()
  if (val === 'ACTIVE') return { label: 'Aktif', isActive: true }
  if (val === 'INACTIVE') return { label: 'Nonaktif', isActive: false }
  if (val === 'ENDED') return { label: 'Berakhir', isActive: false }
  return { label: 'Aktif', isActive: true }
}

const buildVerificationCode = (seed: string): string => {
  const clean = seed.replace(/[^a-zA-Z0-9]/g, '').toUpperCase()
  if (!clean) return 'TRN-VERIFIED'
  return `TRN-${clean.slice(-8)}`
}

export function useInstructorCard(instructorId?: string): UseInstructorCardReturn {
  const [cardData, setCardData] = useState<InstructorCardData | null>(null)
  const [loading, setLoading] = useState<boolean>(Boolean(instructorId))
  const [error, setError] = useState<string | null>(null)

  const fetchCard = useCallback(async () => {
    if (!instructorId) {
      setCardData(null)
      setLoading(false)
      setError(null)
      return
    }

    setLoading(true)
    setError(null)

    try {
      const res = await fetch(
        `/api/admin/instructors/${encodeURIComponent(instructorId)}`,
        {
          method: 'GET',
          cache: 'no-store',
          credentials: 'include'
        }
      )

      const json = await res.json().catch(() => null)
      if (!res.ok || !json?.success || !json?.data) {
        throw new Error(json?.message || 'Gagal memuat data kartu pelatih.')
      }

      const raw = json.data
      const profile = raw.trainerProfile ?? raw
      const user = raw.user ?? profile.user ?? {}
      const userProfile = user.profile ?? raw.profile ?? {}

      const assignments = Array.isArray(profile.trainingAssignments)
        ? profile.trainingAssignments
        : Array.isArray(raw.trainingAssignments)
          ? raw.trainingAssignments
          : Array.isArray(raw.trainings)
            ? raw.trainings
            : []

      const activeAssignment = assignments[0] ?? null
      const training = activeAssignment?.training ?? activeAssignment ?? {}
      const sessions = Array.isArray(training.sessions) ? training.sessions : []
      const firstSession = sessions[0] ?? null

      const rawStatus =
        profile.engagementStatus ?? raw.engagementStatus ?? user.status ?? 'ACTIVE'
      const statusInfo = mapStatusLabel(rawStatus)

      const displayCode =
        profile.trainerCode || raw.trainerCode || profile.id || raw.id || instructorId

      const instructorName =
        user.fullName || raw.fullName || user.username || 'Pelatih'

      const roleLabel =
        activeAssignment?.roleNote ||
        (activeAssignment?.isLead || activeAssignment?.role === 'HEAD'
          ? 'Pelatih Utama'
          : profile.position || raw.position || 'Pelatih')

      const startRaw = training.startDate || profile.engagementStartDate || null
      const endRaw = training.endDate || profile.engagementEndDate || null

      const mapped: InstructorCardData = {
        instructorId: String(displayCode),
        publicId: String(user.publicId || profile.id || raw.id || instructorId),
        trainerCode: String(displayCode),
        instructorName: String(instructorName),
        avatar: userProfile.avatarUrl || raw.avatarUrl || '/images/avatars/default.png',
        role: String(roleLabel),
        trainingName:
          training.title ||
          training.name ||
          profile.specialization ||
          raw.specialization ||
          'Belum ada penugasan pelatihan',
        trainingType:
          training.category?.name ||
          training.method ||
          'Program Pelatihan',
        trainingCode: training.code || '-',
        batch: training.batchLabel || training.batch || '-',
        startDate: formatDateId(startRaw),
        endDate: formatDateId(endRaw),
        sessionCount: sessions.length > 0 ? `${sessions.length} Sesi` : '-',
        location:
          firstSession?.location ||
          training.location ||
          profile.organizationName ||
          raw.organization?.name ||
          '-',
        room: firstSession?.room || training.room || '-',
        organizer:
          raw.institutionSettings?.institutionName ||
          'Pemerintah Kota Banjarbaru',
        department:
          raw.institutionSettings?.departmentName ||
          'Dinas Koperasi dan Usaha Mikro',
        status: statusInfo.label,
        isActive: statusInfo.isActive,
        verificationCode:
          raw.verificationCode || buildVerificationCode(String(displayCode))
      }

      setCardData(mapped)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan saat memuat kartu.')
      setCardData(null)
    } finally {
      setLoading(false)
    }
  }, [instructorId])

  useEffect(() => {
    void fetchCard()
  }, [fetchCard])

  return {
    cardData,
    loading,
    error,
    refetch: fetchCard
  }
}
