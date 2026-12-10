'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'

import type { UsersType } from '@/types/apps/userTypes'

export type AdminMutationResult = {
  ok: boolean
  message: string
}

export type UseAdminManagementOptions = {
  primaryAdminId?: string | number | null
  currentUserId?: string | number | null
  onDataChange?: (data: UsersType[]) => void
}

const isSameId = (a?: string | number | null, b?: string | number | null) => {
  if (a === undefined || a === null || b === undefined || b === null) return false
  return String(a).trim() !== '' && String(a).trim() === String(b).trim()
}

const resolvePrimaryAdminId = (
  admins: UsersType[],
  explicitId?: string | number | null
): string | number | null => {
  if (explicitId !== undefined && explicitId !== null && String(explicitId).trim() !== '') {
    const matched = admins.find(item => isSameId(item.id, explicitId))
    if (matched) return matched.id
  }

  const flagged = admins.find(
    item =>
      Boolean((item as UsersType & { isPrimaryAdmin?: boolean }).isPrimaryAdmin) ||
      (item.profile?.type === 'admin' && Boolean(item.profile.isPrimary))
  )
  if (flagged) return flagged.id

  return admins[0]?.id ?? null
}

const normalizeAdminList = (rawList: unknown): UsersType[] => {
  if (!Array.isArray(rawList)) return []

  return rawList
    .filter((item): item is UsersType & { isPrimaryAdmin?: boolean } =>
      Boolean(item && typeof item === 'object')
    )
    .filter(item => !item.role || String(item.role).toLowerCase() === 'admin')
    .map(item => ({
      ...item,
      role: 'admin'
    }))
}

export function useAdminManagement({
                                     primaryAdminId,
                                     currentUserId,
                                     onDataChange
                                   }: UseAdminManagementOptions = {}) {
  const [admins, setAdmins] = useState<UsersType[]>([])
  const [activePrimaryId, setActivePrimaryId] = useState<string | number | null>(
    primaryAdminId ?? null
  )
  const [fetchedCurrentUserId, setFetchedCurrentUserId] = useState<string | number | null>(
    currentUserId ?? null
  )
  const [isLoading, setIsLoading] = useState(true)
  const [isMutating, setIsMutating] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const commitAdmins = useCallback(
    (next: UsersType[]) => {
      setAdmins(next)
      onDataChange?.(next)
    },
    [onDataChange]
  )

  const refreshAdmins = useCallback(async (): Promise<AdminMutationResult> => {
    setIsLoading(true)
    setError(null)

    try {
      const res = await fetch('/api/admin/users', {
        method: 'GET',
        headers: { Accept: 'application/json' },
        cache: 'no-store'
      })
      const json = await res.json().catch(() => null)

      if (!res.ok || json?.success === false) {
        const msg = json?.message || 'Gagal memuat data administrator dari database.'
        setError(msg)
        setAdmins([])
        onDataChange?.([])
        return { ok: false, message: msg }
      }

      const listSource = Array.isArray(json?.data?.users)
        ? json.data.users
        : Array.isArray(json?.data)
          ? json.data
          : Array.isArray(json?.users)
            ? json.users
            : []

      const normalized = normalizeAdminList(listSource)
      const resolvedPrimary =
        json?.data?.primaryAdminId ??
        json?.primaryAdminId ??
        resolvePrimaryAdminId(normalized, primaryAdminId)

      const resolvedActor =
        json?.data?.currentUserId ??
        json?.currentUserId ??
        currentUserId ??
        null

      setAdmins(normalized)
      setActivePrimaryId(resolvedPrimary)
      setFetchedCurrentUserId(resolvedActor)
      onDataChange?.(normalized)

      return { ok: true, message: 'Data administrator berhasil dimuat.' }
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Gagal memuat data administrator dari database.'
      setError(msg)
      setAdmins([])
      onDataChange?.([])
      return { ok: false, message: msg }
    } finally {
      setIsLoading(false)
    }
  }, [onDataChange, primaryAdminId, currentUserId])

  useEffect(() => {
    void refreshAdmins()
  }, [refreshAdmins])

  const effectiveCurrentUserId = useMemo(() => {
    if (currentUserId !== undefined && currentUserId !== null && String(currentUserId).trim() !== '') {
      return currentUserId
    }
    return fetchedCurrentUserId
  }, [currentUserId, fetchedCurrentUserId])

  const primaryAdmin = useMemo(
    () => admins.find(item => isSameId(item.id, activePrimaryId)) ?? null,
    [admins, activePrimaryId]
  )

  const transferCandidates = useMemo(
    () => admins.filter(item => !isSameId(item.id, activePrimaryId)),
    [admins, activePrimaryId]
  )

  const canTransferOwnership = useMemo(() => {
    if (!primaryAdmin || transferCandidates.length === 0) return false
    if (
      effectiveCurrentUserId === undefined ||
      effectiveCurrentUserId === null ||
      String(effectiveCurrentUserId).trim() === ''
    ) {
      return true
    }
    return isSameId(effectiveCurrentUserId, primaryAdmin.id)
  }, [primaryAdmin, transferCandidates.length, effectiveCurrentUserId])

  const canManageCriticalOnTarget = useCallback(
    (target: UsersType) => {
      const targetIsPrimary = isSameId(target.id, activePrimaryId)
      if (!targetIsPrimary) return true
      if (
        effectiveCurrentUserId === undefined ||
        effectiveCurrentUserId === null ||
        String(effectiveCurrentUserId).trim() === ''
      ) {
        return false
      }
      return isSameId(effectiveCurrentUserId, target.id)
    },
    [activePrimaryId, effectiveCurrentUserId]
  )

  const createAdmin = useCallback(
    async (payload: Record<string, unknown>): Promise<AdminMutationResult> => {
      setIsMutating(true)
      setError(null)

      try {
        const res = await fetch('/api/admin/users', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json'
          },
          body: JSON.stringify({
            ...payload,
            role: 'admin'
          })
        })
        const json = await res.json().catch(() => null)

        if (!res.ok || json?.success === false) {
          const msg = json?.message || 'Gagal menambah administrator.'
          setError(msg)
          return { ok: false, message: msg }
        }

        await refreshAdmins()
        return { ok: true, message: json?.message || 'Administrator berhasil ditambahkan.' }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Gagal menambah administrator.'
        setError(msg)
        return { ok: false, message: msg }
      } finally {
        setIsMutating(false)
      }
    },
    [refreshAdmins]
  )

  const patchAdmin = useCallback(
    async (
      userId: string | number,
      payload: Record<string, unknown>
    ): Promise<AdminMutationResult> => {
      setIsMutating(true)
      setError(null)

      try {
        const res = await fetch(`/api/admin/users/${userId}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json'
          },
          body: JSON.stringify(payload)
        })
        const json = await res.json().catch(() => null)

        if (!res.ok || json?.success === false) {
          const msg = json?.message || 'Gagal memperbarui administrator.'
          setError(msg)
          return { ok: false, message: msg }
        }

        await refreshAdmins()
        return { ok: true, message: json?.message || 'Administrator berhasil diperbarui.' }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Gagal memperbarui administrator.'
        setError(msg)
        return { ok: false, message: msg }
      } finally {
        setIsMutating(false)
      }
    },
    [refreshAdmins]
  )

  const deleteAdmin = useCallback(
    async (userId: string | number): Promise<AdminMutationResult> => {
      if (isSameId(userId, activePrimaryId)) {
        return {
          ok: false,
          message: 'Akun Administrator Utama tidak dapat dihapus.'
        }
      }

      setIsMutating(true)
      setError(null)

      try {
        const res = await fetch(`/api/admin/users/${userId}`, {
          method: 'DELETE',
          headers: { Accept: 'application/json' }
        })
        const json = await res.json().catch(() => null)

        if (!res.ok || json?.success === false) {
          const msg = json?.message || 'Gagal menghapus administrator.'
          setError(msg)
          return { ok: false, message: msg }
        }

        await refreshAdmins()
        return { ok: true, message: json?.message || 'Administrator berhasil dihapus.' }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Gagal menghapus administrator.'
        setError(msg)
        return { ok: false, message: msg }
      } finally {
        setIsMutating(false)
      }
    },
    [activePrimaryId, refreshAdmins]
  )

  const transferPrimaryAdmin = useCallback(
    async (toAdminId: string | number): Promise<AdminMutationResult> => {
      if (!primaryAdmin) {
        return { ok: false, message: 'Administrator Utama tidak ditemukan.' }
      }

      if (!canTransferOwnership) {
        return {
          ok: false,
          message: 'Hanya Administrator Utama yang dapat mentransfer kepemilikan.'
        }
      }

      setIsMutating(true)
      setError(null)

      try {
        const res = await fetch('/api/admin/users/transfer-primary', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json'
          },
          body: JSON.stringify({
            fromAdminId: primaryAdmin.id,
            toAdminId
          })
        })
        const json = await res.json().catch(() => null)

        if (!res.ok || json?.success === false) {
          const msg = json?.message || 'Gagal mentransfer kepemilikan Admin Utama.'
          setError(msg)
          return { ok: false, message: msg }
        }

        setActivePrimaryId(toAdminId)
        await refreshAdmins()
        return {
          ok: true,
          message: json?.message || 'Kepemilikan Administrator Utama berhasil ditransfer.'
        }
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : 'Gagal mentransfer kepemilikan Admin Utama.'
        setError(msg)
        return { ok: false, message: msg }
      } finally {
        setIsMutating(false)
      }
    },
    [primaryAdmin, canTransferOwnership, refreshAdmins]
  )

  return {
    admins,
    setAdmins: commitAdmins,
    activePrimaryId,
    primaryAdmin,
    transferCandidates,
    canTransferOwnership,
    canManageCriticalOnTarget,
    isLoading,
    isMutating,
    error,
    refreshAdmins,
    createAdmin,
    patchAdmin,
    deleteAdmin,
    transferPrimaryAdmin
  }
}
