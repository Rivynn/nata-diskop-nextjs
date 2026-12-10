'use client'

import { useCallback, useEffect, useState } from 'react'

export type ExpertiseInstructorType = {
  id: string
  name: string
  avatar: string
}

export type InstructorExpertiseType = {
  id: number
  publicId?: string
  name: string
  slug: string
  color?: string
  description?: string | null
  notes?: string | null
  isActive?: boolean
  totalInstructors: number
  totalTrainings: number
  instructors: ExpertiseInstructorType[]
  createdAt: string
  updatedAt: string
}

export type ExpertisePayload = {
  name: string
  slug: string
  instructorIds: string[]
}

export type ExpertiseActionResult = {
  ok: boolean
  message: string
  data?: InstructorExpertiseType
}

function normalizeExpertise(item: any): InstructorExpertiseType {
  const instructors = Array.isArray(item?.instructors) ? item.instructors : []
  const totalInstructors = Number(
    item?.totalInstructors ?? item?.total_instructors ?? instructors.length ?? 0
  )
  const totalTrainings = Number(
    item?.totalTrainings ?? item?.total_trainings ?? item?._count?.trainings ?? 0
  )

  return {
    ...item,
    id: Number(item?.id),
    name: String(item?.name ?? ''),
    slug: String(item?.slug ?? ''),
    totalInstructors: Number.isNaN(totalInstructors) ? 0 : totalInstructors,
    totalTrainings: Number.isNaN(totalTrainings) ? 0 : totalTrainings,
    instructors,
    createdAt: String(item?.createdAt ?? item?.created_at ?? ''),
    updatedAt: String(item?.updatedAt ?? item?.updated_at ?? '')
  }
}

function extractExpertisesList(json: unknown): InstructorExpertiseType[] {
  if (!json || typeof json !== 'object') return []
  const obj = json as Record<string, any>

  const rawList = Array.isArray(obj?.data?.expertises)
    ? obj.data.expertises
    : Array.isArray(obj?.expertises)
      ? obj.expertises
      : Array.isArray(obj?.data)
        ? obj.data
        : Array.isArray(json)
          ? json
          : []

  return rawList.map(normalizeExpertise)
}

function extractInstructorsList(json: unknown): ExpertiseInstructorType[] {
  if (!json || typeof json !== 'object') return []
  const obj = json as Record<string, any>

  if (Array.isArray(obj?.data?.instructors)) return obj.data.instructors
  if (Array.isArray(obj?.instructors)) return obj.instructors
  if (Array.isArray(obj?.data?.availableInstructors)) return obj.data.availableInstructors

  return []
}

export const useExpertises = () => {
  const [expertises, setExpertises] = useState<InstructorExpertiseType[]>([])
  const [availableInstructors, setAvailableInstructors] = useState<ExpertiseInstructorType[]>([])
  const [loading, setLoading] = useState<boolean>(true)
  const [submitting, setSubmitting] = useState<boolean>(false)
  const [error, setError] = useState<string | null>(null)

  const fetchExpertises = useCallback(async () => {
    setLoading(true)
    setError(null)

    try {
      const res = await fetch('/api/expertises', {
        method: 'GET',
        headers: { Accept: 'application/json' },
        cache: 'no-store'
      })

      const json = await res.json().catch(() => null)

      if (!res.ok || json?.success === false) {
        setError(json?.message || 'Gagal memuat data keahlian pelatih.')
        setExpertises([])
        setAvailableInstructors([])
        return
      }

      setExpertises(extractExpertisesList(json))
      setAvailableInstructors(extractInstructorsList(json))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data keahlian pelatih.')
      setExpertises([])
      setAvailableInstructors([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void fetchExpertises()
  }, [fetchExpertises])

  const createExpertise = useCallback(
    async (payload: ExpertisePayload): Promise<ExpertiseActionResult> => {
      setSubmitting(true)
      try {
        const res = await fetch('/api/expertises', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(payload)
        })

        const json = await res.json().catch(() => null)

        if (!res.ok || json?.success === false) {
          return {
            ok: false,
            message: json?.message || 'Gagal menambahkan keahlian pelatih.'
          }
        }

        await fetchExpertises()

        return {
          ok: true,
          message: json?.message || 'Keahlian pelatih berhasil ditambahkan.',
          data: json?.data ? normalizeExpertise(json.data) : undefined
        }
      } catch (err) {
        return {
          ok: false,
          message: err instanceof Error ? err.message : 'Gagal menambahkan keahlian pelatih.'
        }
      } finally {
        setSubmitting(false)
      }
    },
    [fetchExpertises]
  )

  const updateExpertise = useCallback(
    async (id: number, payload: Partial<ExpertisePayload>): Promise<ExpertiseActionResult> => {
      setSubmitting(true)
      try {
        const res = await fetch(`/api/expertises/${id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(payload)
        })

        const json = await res.json().catch(() => null)

        if (!res.ok || json?.success === false) {
          return {
            ok: false,
            message: json?.message || 'Gagal memperbarui keahlian pelatih.'
          }
        }

        await fetchExpertises()

        return {
          ok: true,
          message: json?.message || 'Keahlian pelatih berhasil diperbarui.',
          data: json?.data ? normalizeExpertise(json.data) : undefined
        }
      } catch (err) {
        return {
          ok: false,
          message: err instanceof Error ? err.message : 'Gagal memperbarui keahlian pelatih.'
        }
      } finally {
        setSubmitting(false)
      }
    },
    [fetchExpertises]
  )

  const deleteExpertise = useCallback(
    async (id: number): Promise<ExpertiseActionResult> => {
      setSubmitting(true)
      try {
        const res = await fetch(`/api/expertises/${id}`, {
          method: 'DELETE',
          headers: { Accept: 'application/json' }
        })

        const json = await res.json().catch(() => null)

        if (!res.ok || json?.success === false) {
          return {
            ok: false,
            message: json?.message || 'Gagal menghapus keahlian pelatih.'
          }
        }

        await fetchExpertises()

        return {
          ok: true,
          message: json?.message || 'Keahlian pelatih berhasil dihapus.'
        }
      } catch (err) {
        return {
          ok: false,
          message: err instanceof Error ? err.message : 'Gagal menghapus keahlian pelatih.'
        }
      } finally {
        setSubmitting(false)
      }
    },
    [fetchExpertises]
  )

  return {
    expertises,
    availableInstructors,
    loading,
    submitting,
    error,
    refetch: fetchExpertises,
    createExpertise,
    updateExpertise,
    deleteExpertise
  }
}
