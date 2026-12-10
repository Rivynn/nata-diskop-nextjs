'use client'

import { useCallback, useEffect, useState } from 'react'

import type {
  ListTrainingsParams,
  TrainingListItem,
  TrainingUpsertPayload
} from '@/services/training.service'

export type UseTrainingsOptions = ListTrainingsParams & {
  initialData?: TrainingListItem[]
  autoFetch?: boolean
  actorId?: string | null
  actorName?: string | null
}

export function useTrainings(options?: UseTrainingsOptions) {
  const initialData = options?.initialData
  const autoFetch = options?.autoFetch ?? true
  const actorId = options?.actorId ?? null
  const actorName = options?.actorName ?? null

  const [trainings, setTrainings] = useState<TrainingListItem[]>(
    initialData ?? []
  )
  const [loading, setLoading] = useState<boolean>(
    autoFetch && !initialData?.length
  )
  const [mutating, setMutating] = useState<boolean>(false)
  const [activeItemId, setActiveItemId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const clearError = useCallback(() => {
    setError(null)
  }, [])

  const fetchTrainings = useCallback(
    async (overrides?: ListTrainingsParams) => {
      setLoading(true)
      setError(null)

      try {
        const params = new URLSearchParams()
        const searchVal = overrides?.search ?? options?.search
        const categoryVal = overrides?.category ?? options?.category
        const statusVal = overrides?.status ?? options?.status
        const featuredVal = overrides?.featuredOnly ?? options?.featuredOnly
        const hideCompletedVal =
          overrides?.hideCompleted ?? options?.hideCompleted

        if (searchVal?.trim()) params.set('search', searchVal.trim())
        if (categoryVal && categoryVal !== 'All') {
          params.set('category', categoryVal)
        }
        if (statusVal && statusVal !== 'All') {
          params.set('status', statusVal)
        }

        if (featuredVal) params.set('featuredOnly', 'true')
        if (hideCompletedVal) params.set('hideCompleted', 'true')

        const qs = params.toString()

        const url = qs
          ? `/api/admin/trainings?${qs}`
          : '/api/admin/trainings'

        const res = await fetch(url, { cache: 'no-store' })
        const json = await res.json().catch(() => ({}))

        if (!res.ok || json?.success === false) {
          throw new Error(json?.message || 'Gagal memuat data pelatihan.')
        }

        const list: TrainingListItem[] = Array.isArray(json.data)
          ? json.data
          : []
        setTrainings(list)

return list
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : 'Terjadi kesalahan saat memuat pelatihan.'
        setError(message)

return []
      } finally {
        setLoading(false)
      }
    },
    [
      options?.search,
      options?.category,
      options?.status,
      options?.featuredOnly,
      options?.hideCompleted
    ]
  )

  const createTraining = useCallback(
    async (payload: TrainingUpsertPayload) => {
      setMutating(true)
      setError(null)

      try {
        const res = await fetch('/api/admin/trainings', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...payload,
            actorId: payload.actorId ?? actorId,
            actorName: payload.actorName ?? actorName
          })
        })
        const json = await res.json().catch(() => ({}))

        if (!res.ok || json?.success === false) {
          throw new Error(json?.message || 'Gagal membuat program pelatihan.')
        }

        await fetchTrainings()
        return json.data
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : 'Gagal membuat program pelatihan.'
        setError(message)
        throw err
      } finally {
        setMutating(false)
      }
    },
    [actorId, actorName, fetchTrainings]
  )

  const updateTraining = useCallback(
    async (id: string, payload: Partial<TrainingUpsertPayload>) => {
      setMutating(true)
      setActiveItemId(id)
      setError(null)

      try {
        const res = await fetch(`/api/admin/trainings/${id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...payload,
            actorId: payload.actorId ?? actorId,
            actorName: payload.actorName ?? actorName
          })
        })
        const json = await res.json().catch(() => ({}))

        if (!res.ok || json?.success === false) {
          throw new Error(
            json?.message || 'Gagal memperbarui program pelatihan.'
          )
        }

        await fetchTrainings()
        return json.data
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : 'Gagal memperbarui program pelatihan.'
        setError(message)
        throw err
      } finally {
        setMutating(false)
        setActiveItemId(null)
      }
    },
    [actorId, actorName, fetchTrainings]
  )

  const toggleFeatured = useCallback(
    async (id: string, featured: boolean) => {
      setMutating(true)
      setActiveItemId(id)
      setError(null)

      try {
        const res = await fetch(`/api/admin/trainings/${id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'toggle_featured',
            featured,
            actorId,
            actorName
          })
        })
        const json = await res.json().catch(() => ({}))

        if (!res.ok || json?.success === false) {
          throw new Error(json?.message || 'Gagal memperbarui status unggulan.')
        }

        setTrainings(prev =>
          prev.map(item => (item.id === id ? { ...item, featured } : item))
        )
        return json.data
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : 'Gagal memperbarui status unggulan.'
        setError(message)
        throw err
      } finally {
        setMutating(false)
        setActiveItemId(null)
      }
    },
    [actorId, actorName]
  )

  const togglePublish = useCallback(
    async (id: string, isPublished: boolean) => {
      setMutating(true)
      setActiveItemId(id)
      setError(null)

      try {
        const res = await fetch(`/api/admin/trainings/${id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'toggle_publish',
            isPublished,
            actorId,
            actorName
          })
        })
        const json = await res.json().catch(() => ({}))

        if (!res.ok || json?.success === false) {
          throw new Error(json?.message || 'Gagal memperbarui status publikasi.')
        }

        setTrainings(prev =>
          prev.map(item =>
            item.id === id
              ? {
                ...item,
                status:
                  (json.data?.status as TrainingListItem['status']) ??
                  (isPublished ? 'published' : 'draft')
              }
              : item
          )
        )
        return json.data
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : 'Gagal memperbarui status publikasi.'
        setError(message)
        throw err
      } finally {
        setMutating(false)
        setActiveItemId(null)
      }
    },
    [actorId, actorName]
  )

  const deleteTraining = useCallback(
    async (id: string) => {
      setMutating(true)
      setActiveItemId(id)
      setError(null)

      try {
        const res = await fetch(`/api/admin/trainings/${id}`, {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            actorId,
            actorName
          })
        })
        const json = await res.json().catch(() => ({}))

        if (!res.ok || json?.success === false) {
          throw new Error(json?.message || 'Gagal menghapus program pelatihan.')
        }

        setTrainings(prev => prev.filter(item => item.id !== id))
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : 'Gagal menghapus program pelatihan.'
        setError(message)
        throw err
      } finally {
        setMutating(false)
        setActiveItemId(null)
      }
    },
    [actorId, actorName]
  )

  useEffect(() => {
    if (!autoFetch) return
    fetchTrainings()
  }, [autoFetch, fetchTrainings])

  return {
    trainings,
    loading,
    mutating,
    activeItemId,
    error,
    clearError,
    refetch: fetchTrainings,
    createTraining,
    updateTraining,
    toggleFeatured,
    togglePublish,
    deleteTraining
  }
}
