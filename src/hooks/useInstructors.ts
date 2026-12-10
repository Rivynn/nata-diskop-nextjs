'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'

import Swal from 'sweetalert2'

import type {
  ChipColor,
  ExpertiseOptionDTO,
  InstructorCardDTO
} from '@/services/instructor.service'

export type { ChipColor, ExpertiseOptionDTO, InstructorCardDTO }
export type InstructorCardType = InstructorCardDTO

export type InstructorHeaderType = {
  title: string
  description: string
  coverImg: string
  location: string
  totalInstructors: number
  activeInstructors: number
  totalExpertise: number
  averageRating: number
  totalReviews: number
  totalTrainings: number
}

type UseInstructorsOptions = {
  initialData?: InstructorCardType[]
  initialExpertiseCatalog?: ExpertiseOptionDTO[]
  skipInitialFetch?: boolean
  showAlerts?: boolean
}

type RefreshOptions = {
  silent?: boolean
}

async function extractApiMessage(res: Response, fallback: string): Promise<string> {
  const json = (await res.json().catch(() => null)) as { message?: string; error?: string } | null

  return json?.message || json?.error || `${fallback} (HTTP ${res.status})`
}

export function useInstructors(options: UseInstructorsOptions = {}) {
  const {
    initialData = [],
    initialExpertiseCatalog = [],
    skipInitialFetch = false,
    showAlerts = true
  } = options

  const [instructors, setInstructors] = useState<InstructorCardType[]>(initialData)
  const [expertiseCatalog, setExpertiseCatalog] = useState<ExpertiseOptionDTO[]>(
    initialExpertiseCatalog
  )
  const [loading, setLoading] = useState(!skipInitialFetch)
  const [error, setError] = useState<string | null>(null)

  const notifySuccess = useCallback(
    async (title: string, text?: string) => {
      if (!showAlerts) return
      await Swal.fire({
        icon: 'success',
        title,
        text,
        timer: 1800,
        showConfirmButton: false
      })
    },
    [showAlerts]
  )

  const notifyError = useCallback(
    async (title: string, text: string) => {
      if (!showAlerts) return
      await Swal.fire({
        icon: 'error',
        title,
        text
      })
    },
    [showAlerts]
  )

  const refresh = useCallback(async (refreshOptions: RefreshOptions = {}) => {
    const { silent = false } = refreshOptions

    if (!silent) {
      setLoading(true)
    }

    setError(null)

    try {
      const res = await fetch('/api/admin/instructors', {
        cache: 'no-store',
        credentials: 'include'
      })

      const json = (await res.json().catch(() => null)) as {
        instructors?: InstructorCardType[]
        expertiseCatalog?: ExpertiseOptionDTO[]
        message?: string
      } | null

      if (!res.ok) {
        throw new Error(json?.message || `HTTP ${res.status}`)
      }

      setInstructors(Array.isArray(json?.instructors) ? json.instructors : [])
      setExpertiseCatalog(
        Array.isArray(json?.expertiseCatalog) ? json.expertiseCatalog : []
      )
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal memuat data pelatih'

      setError(msg)
      if (!silent) {
        setInstructors([])
      }
    } finally {
      if (!silent) {
        setLoading(false)
      }
    }
  }, [])

  useEffect(() => {
    if (!skipInitialFetch) {
      void refresh()
    }
  }, [skipInitialFetch, refresh])

  const headerStats = useMemo<InstructorHeaderType>(() => {
    const totalInstructors = instructors.length
    const activeInstructors = instructors.filter(item => item.status === 'active').length
    const totalReviews = instructors.reduce((sum, item) => sum + (item.totalReviews || 0), 0)

    const totalTrainings = instructors.reduce(
      (sum, item) => sum + (item.totalTrainings || 0),
      0
    )

    const ratedItems = instructors.filter(item => item.rating > 0)

    const averageRating =
      ratedItems.length > 0
        ? ratedItems.reduce((sum, item) => sum + item.rating, 0) / ratedItems.length
        : 0

    const usedExpertiseIds = new Set<number>()

    for (const item of instructors) {
      for (const exp of item.expertise ?? []) {
        usedExpertiseIds.add(exp.id)
      }
    }

    const totalExpertise =
      expertiseCatalog.length > 0 ? expertiseCatalog.length : usedExpertiseIds.size

    return {
      title: 'SDM Pelatih',
      description:
        'Kelola tenaga pelatih, kompetensi, keahlian, dan performa pelatih yang mendukung program pelatihan DISKOP.',
      coverImg: '/images/pages/banner-diskop.png',
      location: 'Kota Banjarbaru',
      totalInstructors,
      activeInstructors,
      totalExpertise,
      averageRating,
      totalReviews,
      totalTrainings
    }
  }, [instructors, expertiseCatalog])

  const toggleFavorite = useCallback(
    async (trainerProfileId: string) => {
      const target = instructors.find(item => item.id === trainerProfileId)
      const previousFavorite = Boolean(target?.isFavorite)
      const nextFavorite = !previousFavorite

      setInstructors(prev =>
        prev.map(item =>
          item.id === trainerProfileId ? { ...item, isFavorite: nextFavorite } : item
        )
      )

      try {
        const res = await fetch(
          `/api/admin/instructors/${encodeURIComponent(trainerProfileId)}/favorite`,
          {
            method: 'POST',
            credentials: 'include'
          }
        )

        if (!res.ok) {
          const msg = await extractApiMessage(res, 'Gagal memperbarui favorit pelatih')

          setInstructors(prev =>
            prev.map(item =>
              item.id === trainerProfileId
                ? { ...item, isFavorite: previousFavorite }
                : item
            )
          )
          await notifyError('Gagal', msg)
          return
        }

        const json = (await res.json().catch(() => null)) as {
          isFavorite?: boolean
          message?: string
        } | null

        const finalFavorite =
          typeof json?.isFavorite === 'boolean' ? json.isFavorite : nextFavorite

        setInstructors(prev =>
          prev.map(item =>
            item.id === trainerProfileId
              ? { ...item, isFavorite: finalFavorite }
              : item
          )
        )

        await refresh({ silent: true })
        await notifySuccess(
          finalFavorite ? 'Ditambahkan ke Favorit' : 'Dihapus dari Favorit',
          json?.message
        )
      } catch (err) {
        console.error('[toggleFavorite]', err)
        setInstructors(prev =>
          prev.map(item =>
            item.id === trainerProfileId
              ? { ...item, isFavorite: previousFavorite }
              : item
          )
        )
        await notifyError(
          'Gagal',
          err instanceof Error ? err.message : 'Terjadi kesalahan saat memperbarui favorit'
        )
      }
    },
    [instructors, notifyError, notifySuccess, refresh]
  )

  const saveExpertises = useCallback(
    async (trainerProfileId: string, expertiseIds: number[]) => {
      try {
        const res = await fetch(
          `/api/admin/instructors/${encodeURIComponent(trainerProfileId)}/expertises`,
          {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ expertiseIds })
          }
        )

        const json = (await res.json().catch(() => null)) as { message?: string } | null

        if (!res.ok) {
          throw new Error(
            json?.message || `Gagal menyimpan keahlian pelatih (HTTP ${res.status})`
          )
        }

        await refresh({ silent: true })
        await notifySuccess(
          'Keahlian Disimpan',
          json?.message || 'Daftar keahlian pelatih berhasil diperbarui.'
        )
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : 'Gagal menyimpan keahlian pelatih'

        await notifyError('Gagal Menyimpan Keahlian', msg)
        throw err
      }
    },
    [notifyError, notifySuccess, refresh]
  )

  const toggleStatus = useCallback(
    async (trainerProfileId: string, nextStatus: 'active' | 'inactive') => {
      try {
        const res = await fetch(
          `/api/admin/instructors/${encodeURIComponent(trainerProfileId)}`,
          {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ status: nextStatus })
          }
        )

        const json = (await res.json().catch(() => null)) as { message?: string } | null

        if (!res.ok) {
          throw new Error(
            json?.message || `Gagal memperbarui status pelatih (HTTP ${res.status})`
          )
        }

        setInstructors(prev =>
          prev.map(item =>
            item.id === trainerProfileId
              ? {
                ...item,
                status: nextStatus,
                isPopular: nextStatus === 'inactive' ? false : item.isPopular
              }
              : item
          )
        )

        await refresh({ silent: true })
        await notifySuccess(
          'Status Diperbarui',
          json?.message ||
          `Status pelatih diubah menjadi ${nextStatus === 'active' ? 'Aktif' : 'Nonaktif'}.`
        )
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : 'Gagal memperbarui status pelatih'

        await notifyError('Gagal Memperbarui Status', msg)
        throw err
      }
    },
    [notifyError, notifySuccess, refresh]
  )

  const deleteInstructor = useCallback(
    async (trainerProfileId: string) => {
      try {
        const res = await fetch(
          `/api/admin/instructors/${encodeURIComponent(trainerProfileId)}`,
          {
            method: 'DELETE',
            credentials: 'include'
          }
        )

        const json = (await res.json().catch(() => null)) as { message?: string } | null

        if (!res.ok) {
          throw new Error(
            json?.message || `Gagal menghapus pelatih (HTTP ${res.status})`
          )
        }

        setInstructors(prev => prev.filter(item => item.id !== trainerProfileId))
        await refresh({ silent: true })
        await notifySuccess(
          'Pelatih Dihapus',
          json?.message || 'Data pelatih berhasil dihapus.'
        )
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Gagal menghapus pelatih'

        await notifyError('Gagal Menghapus Pelatih', msg)
        throw err
      }
    },
    [notifyError, notifySuccess, refresh]
  )

  return {
    instructors,
    expertiseCatalog,
    headerStats,
    loading,
    error,
    refresh,
    toggleFavorite,
    saveExpertises,
    toggleStatus,
    deleteInstructor
  }
}
