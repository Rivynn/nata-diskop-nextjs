'use client'

import { useCallback, useEffect, useState } from 'react'

import type { PublicTrainingItem } from '@/services/public-training.service'

export type PublicTraining = PublicTrainingItem

export type PublicActorRole = 'guest' | 'peserta' | 'pelatih' | 'pegawai' | 'admin'

export type PublicActorInfo = {
  id?: string | number
  fullName: string
  email?: string | null
  rawRole?: string | null
  role: PublicActorRole
}

export type TrainingCardAction = {
  kind:
    | 'register'
    | 'login-to-register'
    | 'trainer-portal'
    | 'admin-manage'
    | 'full'
    | 'closed'
  label: string
  href: string | null
  disabled: boolean
  variant: 'contained' | 'outlined'
  icon: string
  helperText?: string
}

function mapActorRole(rawRole?: string | null): PublicActorRole {
  const normalized = String(rawRole ?? '')
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '_')

  if (!normalized) return 'guest'
  if (['admin', 'administrator', 'super_admin'].includes(normalized)) return 'admin'
  if (['staff', 'pegawai', 'employee', 'operator'].includes(normalized)) return 'pegawai'
  if (['trainer', 'pelatih', 'instructor', 'instruktur'].includes(normalized)) return 'pelatih'
  if (['participant', 'peserta', 'user', 'member', 'umkm'].includes(normalized)) return 'peserta'

  return 'peserta'
}

function extractUserObject(json: unknown): Record<string, any> | null {
  if (!json || typeof json !== 'object') return null

  const root = json as Record<string, any>

  if (root.authenticated === false) return null

  const candidates = [
    root.user,
    root.data?.user,
    root.session?.user,
    root.data
  ]

  for (const item of candidates) {
    if (!item || typeof item !== 'object') continue

    const obj = item as Record<string, any>

    if (
      obj.id !== undefined ||
      obj.email !== undefined ||
      obj.fullName !== undefined ||
      obj.name !== undefined ||
      obj.role !== undefined ||
      obj.roleName !== undefined
    ) {
      return obj
    }
  }

  return null
}

function extractRoleString(candidate: Record<string, any>): string {
  const raw =
    candidate.role ??
    candidate.roleName ??
    candidate.role_name ??
    candidate.userRole ??
    candidate.type ??
    ''

  if (typeof raw === 'string') return raw

  if (raw && typeof raw === 'object') {
    return String(raw.name ?? raw.code ?? raw.slug ?? raw.title ?? '')
  }

  return ''
}

export function resolveTrainingAction(
  training: PublicTraining,
  actorRole: PublicActorRole
): TrainingCardAction {
  const remaining = Math.max(training.quota - training.registered, 0)
  const isOpen = training.status === 'Pendaftaran Dibuka'

  if (!isOpen) {
    return {
      kind: 'closed',
      label: training.status || 'Segera Dibuka',
      href: null,
      disabled: true,
      variant: 'contained',
      icon: 'tabler-clock-hour-4',
      helperText: 'Pendaftaran belum dibuka'
    }
  }

  if (training.quota > 0 && remaining <= 0) {
    return {
      kind: 'full',
      label: 'Kuota Penuh',
      href: null,
      disabled: true,
      variant: 'outlined',
      icon: 'tabler-users-minus',
      helperText: 'Kuota peserta sudah penuh'
    }
  }

  if (actorRole === 'pelatih') {
    return {
      kind: 'trainer-portal',
      label: 'Portal Pelatih',
      href: '/trainer',
      disabled: false,
      variant: 'outlined',
      icon: 'tabler-presentation',
      helperText: 'Akun pelatih mengelola sesi pelatihan di portal pelatih'
    }
  }

  if (actorRole === 'pegawai' || actorRole === 'admin') {
    return {
      kind: 'admin-manage',
      label: 'Kelola Pelatihan',
      href: '/admin',
      disabled: false,
      variant: 'outlined',
      icon: 'tabler-settings',
      helperText:
        actorRole === 'admin'
          ? 'Kelola program pelatihan di panel admin'
          : 'Kelola data & peserta di panel pegawai'
    }
  }

  const registerHref = `/trainings/${training.slug}/register`

  if (actorRole === 'peserta') {
    return {
      kind: 'register',
      label: 'Daftar Pelatihan',
      href: registerHref,
      disabled: false,
      variant: 'contained',
      icon: 'tabler-user-plus',
      helperText: 'Daftar sebagai peserta pelatihan'
    }
  }

  return {
    kind: 'register',
    label: 'Daftar Pelatihan',
    href: registerHref,
    disabled: false,
    variant: 'contained',
    icon: 'tabler-user-plus',
    helperText: 'Lihat syarat & daftar sebagai peserta pelatihan'
  }
}

export function usePublicTrainings(options?: { search?: string }) {
  const search = options?.search ?? ''

  const [trainings, setTrainings] = useState<PublicTraining[]>([])
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)
  const [actor, setActor] = useState<PublicActorInfo>({
    fullName: 'Pengunjung',
    role: 'guest'
  })
  const [checkingActor, setCheckingActor] = useState<boolean>(true)

  const fetchActor = useCallback(async (signal?: AbortSignal) => {
    setCheckingActor(true)

    try {
      const endpoints = ['/api/auth/me', '/api/auth/session', '/api/session']

      for (const endpoint of endpoints) {
        const res = await fetch(endpoint, {
          method: 'GET',
          headers: { Accept: 'application/json' },
          cache: 'no-store',
          credentials: 'include',
          signal
        })

        if (!res.ok) continue

        const json = await res.json().catch(() => null)
        const candidate = extractUserObject(json)

        if (candidate) {
          const rawRole = extractRoleString(candidate)
          const fullName = String(
            candidate.fullName ?? candidate.name ?? candidate.email ?? 'Pengguna'
          ).trim()

          setActor({
            id: candidate.id,
            fullName,
            email: typeof candidate.email === 'string' ? candidate.email : null,
            rawRole,
            role: mapActorRole(rawRole)
          })

          return
        }
      }

      setActor({ fullName: 'Pengunjung', role: 'guest' })
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') return
      setActor({ fullName: 'Pengunjung', role: 'guest' })
    } finally {
      if (!signal?.aborted) {
        setCheckingActor(false)
      }
    }
  }, [])

  const fetchTrainings = useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true)
      setError(null)

      try {
        const qs = search.trim()
          ? `?search=${encodeURIComponent(search.trim())}`
          : ''

        const res = await fetch(`/api/public/trainings${qs}`, {
          method: 'GET',
          headers: { Accept: 'application/json' },
          cache: 'no-store',
          signal
        })

        const json = await res.json().catch(() => null)

        if (!res.ok || json?.success === false) {
          throw new Error(json?.message || `Gagal memuat data pelatihan (${res.status})`)
        }

        const list = Array.isArray(json?.data) ? (json.data as PublicTraining[]) : []

        setTrainings(list)
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') return

        setTrainings([])
        setError((err as Error)?.message || 'Gagal memuat data pelatihan dari database.')
      } finally {
        if (!signal?.aborted) {
          setLoading(false)
        }
      }
    },
    [search]
  )

  useEffect(() => {
    const controller = new AbortController()

    void fetchActor(controller.signal)
    void fetchTrainings(controller.signal)

    return () => controller.abort()
  }, [fetchActor, fetchTrainings])

  const getTrainingAction = useCallback(
    (training: PublicTraining): TrainingCardAction => {
      return resolveTrainingAction(training, actor.role)
    },
    [actor.role]
  )

  return {
    trainings,
    loading,
    error,
    actor,
    actorRole: actor.role,
    checkingActor,
    refetch: () => fetchTrainings(),
    refreshActor: () => fetchActor(),
    getTrainingAction
  }
}
