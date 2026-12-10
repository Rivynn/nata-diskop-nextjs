'use client'

import { useCallback, useEffect, useState } from 'react'

export type TrainingCategoryType = {
  id: number
  publicId?: string
  name: string
  slug: string
  description: string
  totalTrainings: number
  totalParticipants: number
  status: 'active' | 'inactive'
  createdAt: string
  updatedAt: string
}

export type TrainingCategoryPayload = {
  name: string
  slug: string
  description?: string
  status: 'active' | 'inactive'
}

export type TrainingCategoryActionResult = {
  ok: boolean
  message: string
  data?: TrainingCategoryType
}

export const useTrainingCategories = () => {
  const [categories, setCategories] = useState<TrainingCategoryType[]>([])
  const [loading, setLoading] = useState<boolean>(true)
  const [submitting, setSubmitting] = useState<boolean>(false)
  const [error, setError] = useState<string | null>(null)

  const fetchCategories = useCallback(async () => {
    setLoading(true)
    setError(null)

    try {
      const res = await fetch('/api/training-categories', {
        method: 'GET',
        headers: { Accept: 'application/json' },
        cache: 'no-store'
      })

      const json = await res.json().catch(() => null)

      if (!res.ok || json?.success === false) {
        setError(json?.message || 'Gagal memuat kategori pelatihan.')
        setCategories([])
        return
      }

      setCategories(Array.isArray(json?.data) ? json.data : [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat kategori pelatihan.')
      setCategories([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void fetchCategories()
  }, [fetchCategories])

  const createCategory = useCallback(
    async (payload: TrainingCategoryPayload): Promise<TrainingCategoryActionResult> => {
      setSubmitting(true)
      try {
        const res = await fetch('/api/training-categories', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(payload)
        })

        const json = await res.json().catch(() => null)

        if (!res.ok || json?.success === false) {
          return {
            ok: false,
            message: json?.message || 'Gagal menambahkan kategori pelatihan.'
          }
        }

        await fetchCategories()

        return {
          ok: true,
          message: json?.message || 'Kategori pelatihan berhasil ditambahkan.',
          data: json?.data
        }
      } catch (err) {
        return {
          ok: false,
          message: err instanceof Error ? err.message : 'Gagal menambahkan kategori pelatihan.'
        }
      } finally {
        setSubmitting(false)
      }
    },
    [fetchCategories]
  )

  const updateCategory = useCallback(
    async (
      id: number,
      payload: Partial<TrainingCategoryPayload>
    ): Promise<TrainingCategoryActionResult> => {
      setSubmitting(true)
      try {
        const res = await fetch(`/api/training-categories/${id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(payload)
        })

        const json = await res.json().catch(() => null)

        if (!res.ok || json?.success === false) {
          return {
            ok: false,
            message: json?.message || 'Gagal memperbarui kategori pelatihan.'
          }
        }

        await fetchCategories()

        return {
          ok: true,
          message: json?.message || 'Kategori pelatihan berhasil diperbarui.',
          data: json?.data
        }
      } catch (err) {
        return {
          ok: false,
          message: err instanceof Error ? err.message : 'Gagal memperbarui kategori pelatihan.'
        }
      } finally {
        setSubmitting(false)
      }
    },
    [fetchCategories]
  )

  const deleteCategory = useCallback(
    async (id: number): Promise<TrainingCategoryActionResult> => {
      setSubmitting(true)
      try {
        const res = await fetch(`/api/training-categories/${id}`, {
          method: 'DELETE',
          headers: { Accept: 'application/json' }
        })

        const json = await res.json().catch(() => null)

        if (!res.ok || json?.success === false) {
          return {
            ok: false,
            message: json?.message || 'Gagal menghapus kategori pelatihan.'
          }
        }

        await fetchCategories()

        return {
          ok: true,
          message: json?.message || 'Kategori pelatihan berhasil dihapus.'
        }
      } catch (err) {
        return {
          ok: false,
          message: err instanceof Error ? err.message : 'Gagal menghapus kategori pelatihan.'
        }
      } finally {
        setSubmitting(false)
      }
    },
    [fetchCategories]
  )

  return {
    categories,
    loading,
    submitting,
    error,
    refetch: fetchCategories,
    createCategory,
    updateCategory,
    deleteCategory
  }
}
