'use client'

import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

export type InstructorDetailData = {
  id: string
  userId: string
  trainerCode: string | null
  fullName: string
  username: string
  email: string
  status: 'active' | 'inactive'
  userStatus: string
  isActive: boolean
  isVerified: boolean
  avatarUrl: string
  lastLoginAt: string | null
  createdAt: string
  profile: {
    nik: string
    phone: string
    birthPlace: string
    birthDate: string | null
    gender: string
    nationality: string
    maritalStatus: string
    religion: string
    address: string
    postalCode: string
    province: { code: string; name: string }
    regency: { code: string; name: string }
    district: { code: string; name: string }
    village: { code: string; name: string }
  }
  professional: {
    education: string
    institution: string
    major: string
    graduationYear: number | null
    position: string
    experienceYears: number
    specialization: string
    bio: string
    description: string
  }
  engagement: {
    type: 'permanent' | 'contract' | 'unattached'
    status: 'active' | 'inactive' | 'ended'
    startDate: string | null
    endDate: string | null
    organization: {
      id: number | null
      source: 'vendor' | 'organization'
      code: string | null
      name: string
      type: string
      city: string
    } | null
  }
  stats: {
    rating: number
    totalReviews: number
    totalTrainings: number
    totalParticipants: number
    totalDocuments: number
  }
  expertises: Array<{
    id: number
    name: string
    slug: string
    color: string
    isPrimary: boolean
    notes: string
  }>
  documents: Array<{
    id: string
    publicId: string
    key: string
    documentType: string
    title: string
    description: string
    fileUrl: string
    fileName: string
    fileSize: number
    mimeType: string
    status: 'new' | 'verified' | 'rejected'
    rejectionReason: string
    verifiedAt: string | null
    createdAt: string
  }>
  ratings: Array<{
    id: string
    rating: number
    title: string
    comment: string
    evaluatorSource: string
    reviewerName: string
    reviewerAvatar: string | null
    trainingTitle: string | null
    createdAt: string
  }>
  trainings: Array<{
    id: string
    trainingId: string
    code: string
    title: string
    status: string
    method: string
    startDate: string | null
    endDate: string | null
    quota: number
    role: string
    isLead: boolean
    assignedAt: string
  }>
}

export function useInstructorDetails(instructorId: string) {
  const router = useRouter()

  const [detail, setDetail] = useState<InstructorDetailData | null>(null)
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string>('')
  const [updatingStatus, setUpdatingStatus] = useState<boolean>(false)
  const [deleting, setDeleting] = useState<boolean>(false)

  const fetchDetail = useCallback(
    async (signal?: AbortSignal) => {
      if (!instructorId) return
      setLoading(true)
      setError('')

      try {
        const res = await fetch(
          `/api/admin/instructors/${encodeURIComponent(instructorId)}/detail`,
          {
            cache: 'no-store',
            credentials: 'include',
            signal
          }
        )
        const json = await res.json().catch(() => null)

        if (!res.ok || !json?.success || !json.data) {
          throw new Error(json?.message || 'Gagal memuat detail pelatih.')
        }

        setDetail(json.data as InstructorDetailData)
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return
        setError(err instanceof Error ? err.message : 'Terjadi kesalahan saat memuat data.')
      } finally {
        setLoading(false)
      }
    },
    [instructorId]
  )

  useEffect(() => {
    const controller = new AbortController()
    void fetchDetail(controller.signal)

    return () => controller.abort()
  }, [fetchDetail])

  const toggleStatus = useCallback(async () => {
    if (!instructorId || !detail) return false
    setUpdatingStatus(true)
    setError('')

    const nextAction = detail.isActive ? 'deactivate' : 'activate'

    try {
      const res = await fetch(
        `/api/admin/instructors/${encodeURIComponent(instructorId)}/status`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ action: nextAction })
        }
      )
      const json = await res.json().catch(() => null)

      if (!res.ok || !json?.success) {
        throw new Error(json?.message || 'Gagal memperbarui status pelatih.')
      }

      setDetail(prev =>
        prev
          ? {
            ...prev,
            isActive: Boolean(json.data?.isActive),
            status: json.data?.isActive ? 'active' : 'inactive',
            engagement: {
              ...prev.engagement,
              status: json.data?.isActive ? 'active' : 'inactive'
            }
          }
          : prev
      )

      return true
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memperbarui status pelatih.')
      return false
    } finally {
      setUpdatingStatus(false)
    }
  }, [detail, instructorId])

  const deleteInstructor = useCallback(async () => {
    if (!instructorId) return false
    setDeleting(true)
    setError('')

    try {
      const res = await fetch(
        `/api/admin/instructors/${encodeURIComponent(instructorId)}/detail`,
        {
          method: 'DELETE',
          credentials: 'include'
        }
      )
      const json = await res.json().catch(() => null)

      if (!res.ok || !json?.success) {
        throw new Error(json?.message || 'Gagal menghapus data pelatih.')
      }

      router.push('/admin/instructors')
      router.refresh()

      return true
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus data pelatih.')
      return false
    } finally {
      setDeleting(false)
    }
  }, [instructorId, router])

  return {
    detail,
    loading,
    error,
    setError,
    updatingStatus,
    deleting,
    refetch: fetchDetail,
    toggleStatus,
    deleteInstructor
  }
}

export type UseInstructorDetailsReturn = ReturnType<typeof useInstructorDetails>
