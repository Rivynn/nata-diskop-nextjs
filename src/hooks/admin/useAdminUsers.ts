'use client'

import { useCallback, useEffect, useState } from 'react'

import type { AdminUserRow, UserStatsSummary } from '@/services/user-management.service'

type UsersApiResponse = {
  success?: boolean
  message?: string
  data?: AdminUserRow[]
  stats?: UserStatsSummary
}

const DEFAULT_STATS: UserStatsSummary = {
  totalUsers: 0,
  activeUsers: 0,
  pendingUsers: 0,
  newUsersThisMonth: 0,
  totalTrend: '0%',
  activeTrend: '0%',
  pendingTrend: '0%',
  newTrend: '0%'
}

export const useAdminUsers = (initialUsers?: AdminUserRow[]) => {
  const [users, setUsers] = useState<AdminUserRow[]>(initialUsers ?? [])
  const [stats, setStats] = useState<UserStatsSummary>(DEFAULT_STATS)
  const [isLoading, setIsLoading] = useState(!initialUsers?.length)
  const [errorMessage, setErrorMessage] = useState('')

  const fetchUsers = useCallback(async (options?: { silent?: boolean }) => {
    const isSilent = Boolean(options?.silent)

    try {
      if (!isSilent) setIsLoading(true)
      setErrorMessage('')

      const res = await fetch('/api/admin/users', {
        method: 'GET',
        headers: { Accept: 'application/json' },
        cache: 'no-store'
      })

      const json = (await res.json()) as UsersApiResponse

      if (!res.ok || json.success === false) {
        throw new Error(json.message || 'Gagal memuat daftar pengguna.')
      }

      setUsers(Array.isArray(json.data) ? json.data : [])
      if (json.stats) {
        setStats(json.stats)
      }
    } catch (error) {
      console.error('useAdminUsers fetchUsers error:', error)
      setErrorMessage(
        error instanceof Error ? error.message : 'Gagal memuat daftar pengguna.'
      )
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchUsers({ silent: Boolean(initialUsers?.length) })

    const handleSync = () => {
      if (document.visibilityState === 'visible') {
        fetchUsers({ silent: true })
      }
    }

    window.addEventListener('focus', handleSync)
    window.addEventListener('roles:updated', handleSync)
    window.addEventListener('profile:updated', handleSync)

    return () => {
      window.removeEventListener('focus', handleSync)
      window.removeEventListener('roles:updated', handleSync)
      window.removeEventListener('profile:updated', handleSync)
    }
  }, [fetchUsers, initialUsers?.length])

  const createUser = useCallback(
    async (
      payload: Record<string, unknown>
    ): Promise<{ ok: boolean; message: string; user?: AdminUserRow }> => {
      try {
        const res = await fetch('/api/admin/users', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json'
          },
          body: JSON.stringify(payload)
        })

        const json = await res.json()

        if (!res.ok || json?.success === false) {
          return {
            ok: false,
            message: json?.message || 'Gagal menambah pengguna.'
          }
        }

        await fetchUsers({ silent: true })

        if (typeof window !== 'undefined') {
          window.dispatchEvent(new Event('roles:updated'))
          window.dispatchEvent(new Event('profile:updated'))
        }

        return {
          ok: true,
          message: json?.message || 'Pengguna berhasil ditambahkan.',
          user: json?.data
        }
      } catch (error) {
        return {
          ok: false,
          message:
            error instanceof Error ? error.message : 'Gagal menambah pengguna.'
        }
      }
    },
    [fetchUsers]
  )

  const patchUser = useCallback(
    async (
      userId: string | number,
      payload: Record<string, unknown>
    ): Promise<{ ok: boolean; message: string }> => {
      try {
        const res = await fetch(`/api/admin/users/${userId}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json'
          },
          body: JSON.stringify(payload)
        })

        const json = await res.json()

        if (!res.ok || json?.success === false) {
          return {
            ok: false,
            message: json?.message || 'Gagal memperbarui pengguna.'
          }
        }

        await fetchUsers({ silent: true })

        if (typeof window !== 'undefined') {
          window.dispatchEvent(new Event('roles:updated'))
          window.dispatchEvent(new Event('profile:updated'))
        }

        return {
          ok: true,
          message: json?.message || 'Data pengguna berhasil diperbarui.'
        }
      } catch (error) {
        return {
          ok: false,
          message:
            error instanceof Error ? error.message : 'Gagal memperbarui pengguna.'
        }
      }
    },
    [fetchUsers]
  )

  const removeUser = useCallback(
    async (userId: string | number): Promise<{ ok: boolean; message: string }> => {
      try {
        const res = await fetch(`/api/admin/users/${userId}`, {
          method: 'DELETE',
          headers: { Accept: 'application/json' }
        })

        const json = await res.json()

        if (!res.ok || json?.success === false) {
          return {
            ok: false,
            message: json?.message || 'Gagal menghapus pengguna.'
          }
        }

        setUsers(prev => prev.filter(item => String(item.id) !== String(userId)))
        await fetchUsers({ silent: true })

        if (typeof window !== 'undefined') {
          window.dispatchEvent(new Event('roles:updated'))
          window.dispatchEvent(new Event('profile:updated'))
        }

        return {
          ok: true,
          message: json?.message || 'Pengguna berhasil dihapus.'
        }
      } catch (error) {
        return {
          ok: false,
          message:
            error instanceof Error ? error.message : 'Gagal menghapus pengguna.'
        }
      }
    },
    [fetchUsers]
  )

  return {
    users,
    setUsers,
    stats,
    isLoading,
    errorMessage,
    refetchUsers: () => fetchUsers({ silent: true }),
    createUser,
    patchUser,
    removeUser
  }
}
