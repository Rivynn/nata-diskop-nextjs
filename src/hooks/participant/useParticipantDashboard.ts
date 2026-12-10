'use client'

import { useCallback, useEffect, useState } from 'react'

export type ParticipantProfileData = {
  fullName: string
  nik: string | null
  phone: string | null
  birthPlace: string | null
  birthDate: string | null
  gender: string | null
  address: string | null
  education: string | null
  occupation: string | null
  companyName: string | null
  businessName: string | null
  businessField: string | null
  motivation: string | null
}

export type ActiveRegistrationSummary = {
  id: string
  registrationCode: string
  trainingId: string
  trainingTitle: string
  batchLabel: string | null
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'WAITLISTED' | 'CANCELLED'
  reviewedByName: string | null
  adminNotes: string | null
  rejectionReason: string | null
  registeredAt: string
}

export type UpcomingSessionSummary = {
  id: string
  trainingId: string
  trainingTitle: string
  sessionNumber: number
  title: string
  sessionDate: string
  location: string | null
}

export type ParticipantTrainingRow = {
  id: string
  trainingId: string
  code: string
  title: string
  batchLabel: string | null
  status: string
  attendanceStatus: string
  completedSessions: number
  totalSessions: number
  finalScore: number | null
  hasCertificate: boolean
  href: string
}

export type ParticipantDashboardPayload = {
  userName: string
  profile: ParticipantProfileData
  profileCompletion: {
    percentage: number
    isComplete: boolean
    missingFields: string[]
  }
  stats: {
    activeTrainingsCount: number
    completedTrainingsCount: number
    certificatesCount: number
  }
  activeRegistration: ActiveRegistrationSummary | null
  upcomingSession: UpcomingSessionSummary | null
  trainings: ParticipantTrainingRow[]
}

const initialProfile: ParticipantProfileData = {
  fullName: '',
  nik: '',
  phone: '',
  birthPlace: '',
  birthDate: '',
  gender: '',
  address: '',
  education: '',
  occupation: '',
  companyName: '',
  businessName: '',
  businessField: '',
  motivation: ''
}

const initialData: ParticipantDashboardPayload = {
  userName: 'Peserta',
  profile: initialProfile,
  profileCompletion: {
    percentage: 0,
    isComplete: false,
    missingFields: []
  },
  stats: {
    activeTrainingsCount: 0,
    completedTrainingsCount: 0,
    certificatesCount: 0
  },
  activeRegistration: null,
  upcomingSession: null,
  trainings: []
}

export const useParticipantDashboard = () => {
  const [data, setData] = useState<ParticipantDashboardPayload>(initialData)
  const [loading, setLoading] = useState<boolean>(true)
  const [savingProfile, setSavingProfile] = useState<boolean>(false)
  const [error, setError] = useState<string | null>(null)
  const [profileSuccess, setProfileSuccess] = useState<string | null>(null)

  const fetchDashboard = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)

      const res = await fetch('/api/participant/dashboard', {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store'
      })

      const json = await res.json()

      if (!res.ok || !json?.success) {
        throw new Error(json?.message || 'Gagal memuat data dashboard.')
      }

      if (json.data) {
        setData(json.data)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan saat memuat data.')
    } finally {
      setLoading(false)
    }
  }, [])

  const saveBiodata = useCallback(
    async (payload: ParticipantProfileData) => {
      try {
        setSavingProfile(true)
        setError(null)
        setProfileSuccess(null)

        const res = await fetch('/api/participant/profile', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        })

        const json = await res.json()

        if (!res.ok || !json?.success) {
          throw new Error(json?.message || 'Gagal menyimpan biodata.')
        }

        setProfileSuccess('Biodata berhasil disimpan.')
        await fetchDashboard()
        return true
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Terjadi kesalahan saat menyimpan biodata.')
        return false
      } finally {
        setSavingProfile(false)
      }
    },
    [fetchDashboard]
  )

  useEffect(() => {
    fetchDashboard()
  }, [fetchDashboard])

  return {
    data,
    loading,
    savingProfile,
    error,
    profileSuccess,
    refetch: fetchDashboard,
    saveBiodata
  }
}
