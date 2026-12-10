'use client'

import { useCallback, useEffect, useState } from 'react'
import type { PermissionRowType } from '@/types/apps/permissionTypes'

export type PermissionPayload = {
  name: string
  description?: string
  assignedTo?: string[]
}

export type PermissionActionResult = {
  ok: boolean
  message: string
  data?: PermissionRowType
}

export const usePermissions = (initialData?: PermissionRowType[]) => {
  const [permissions, setPermissions] = useState<PermissionRowType[]>(initialData ?? [])
  const [loading, setLoading] = useState<boolean>(!initialData || initialData.length === 0)
  const [submitting, setSubmitting] = useState<boolean>(false)
  const [error, setError] = useState<string | null>(null)

  const fetchPermissions = useCallback(async () => {
    setLoading(true)
    setError(null)

    try {
      const res = await fetch('/api/permissions', {
        method: 'GET',
        headers: { Accept: 'application/json' },
        cache: 'no-store'
      })

      const json = await res.json().catch(() => null)

      if (!res.ok || json?.success === false) {
        setError(json?.message || 'Gagal memuat data permissions.')
        setPermissions([])
        return
      }

      const list = Array.isArray(json?.data) ? json.data : []
      setPermissions(list)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data permissions.')
      setPermissions([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void fetchPermissions()
  }, [fetchPermissions])

  const createPermission = useCallback(
    async (payload: PermissionPayload): Promise<PermissionActionResult> => {
      setSubmitting(true)
      try {
        const res = await fetch('/api/permissions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(payload)
        })

        const json = await res.json().catch(() => null)

        if (!res.ok || json?.success === false) {
          return {
            ok: false,
            message: json?.message || 'Gagal menambahkan permission.'
          }
        }

        await fetchPermissions()

        return {
          ok: true,
          message: json?.message || 'Permission berhasil ditambahkan.',
          data: json?.data
        }
      } catch (err) {
        return {
          ok: false,
          message: err instanceof Error ? err.message : 'Gagal menambahkan permission.'
        }
      } finally {
        setSubmitting(false)
      }
    },
    [fetchPermissions]
  )

  const updatePermission = useCallback(
    async (id: string, payload: PermissionPayload): Promise<PermissionActionResult> => {
      setSubmitting(true)
      try {
        const res = await fetch(`/api/permissions/${id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(payload)
        })

        const json = await res.json().catch(() => null)

        if (!res.ok || json?.success === false) {
          return {
            ok: false,
            message: json?.message || 'Gagal memperbarui permission.'
          }
        }

        await fetchPermissions()

        return {
          ok: true,
          message: json?.message || 'Permission berhasil diperbarui.',
          data: json?.data
        }
      } catch (err) {
        return {
          ok: false,
          message: err instanceof Error ? err.message : 'Gagal memperbarui permission.'
        }
      } finally {
        setSubmitting(false)
      }
    },
    [fetchPermissions]
  )

  const deletePermission = useCallback(
    async (id: string): Promise<PermissionActionResult> => {
      setSubmitting(true)
      try {
        const res = await fetch(`/api/permissions/${id}`, {
          method: 'DELETE',
          headers: { Accept: 'application/json' }
        })

        const json = await res.json().catch(() => null)

        if (!res.ok || json?.success === false) {
          return {
            ok: false,
            message: json?.message || 'Gagal menghapus permission.'
          }
        }

        await fetchPermissions()

        return {
          ok: true,
          message: json?.message || 'Permission berhasil dihapus.'
        }
      } catch (err) {
        return {
          ok: false,
          message: err instanceof Error ? err.message : 'Gagal menghapus permission.'
        }
      } finally {
        setSubmitting(false)
      }
    },
    [fetchPermissions]
  )

  return {
    permissions,
    loading,
    submitting,
    error,
    refetch: fetchPermissions,
    createPermission,
    updatePermission,
    deletePermission
  }
}
