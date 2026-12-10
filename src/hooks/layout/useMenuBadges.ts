'use client'

import { useCallback, useEffect, useState } from 'react'

export type MenuBadgeKey =
  | 'contactInquiries'
  | 'pendingRegistrations'
  | 'pendingParticipants'

export type MenuBadgesMap = Partial<Record<MenuBadgeKey, number>>

type UseMenuBadgesOptions = {
  contactEndpoint?: string
  registrationsEndpoint?: string
  participantsEndpoint?: string
  pollIntervalMs?: number
  enabled?: boolean
}

export function triggerMenuBadgesRefresh() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('notifications:refresh'))
  }
}

export function useMenuBadges(options?: UseMenuBadgesOptions) {
  const contactEndpoint =
    options?.contactEndpoint ?? '/api/cms/contact-inquiries'
  const registrationsEndpoint =
    options?.registrationsEndpoint ?? '/api/admin/registrations'
  const participantsEndpoint =
    options?.participantsEndpoint ?? '/api/admin/participants'
  const pollIntervalMs = options?.pollIntervalMs ?? 30000
  const enabled = options?.enabled ?? true

  const [badges, setBadges] = useState<MenuBadgesMap>({})

  const fetchBadges = useCallback(
    async (signal?: AbortSignal) => {
      if (!enabled) return

      try {
        const [contactRes, regRes, partRes] = await Promise.allSettled([
          fetch(contactEndpoint, {
            method: 'GET',
            credentials: 'include',
            cache: 'no-store',
            signal
          }),
          fetch(registrationsEndpoint, {
            method: 'GET',
            credentials: 'include',
            cache: 'no-store',
            signal
          }),
          fetch(participantsEndpoint, {
            method: 'GET',
            credentials: 'include',
            cache: 'no-store',
            signal
          })
        ])

        let contactInquiries: number | undefined
        let pendingRegistrations: number | undefined
        let pendingParticipants: number | undefined

        // 1. Pesan Masuk (status === 'NEW')
        if (contactRes.status === 'fulfilled' && contactRes.value.ok) {
          const json = await contactRes.value.json().catch(() => null)
          if (json && json.success !== false && Array.isArray(json.data)) {
            contactInquiries = json.data.filter(
              (item: { status?: string }) =>
                String(item?.status || '').toUpperCase() === 'NEW'
            ).length
          }
        }

        // 2. Pendaftaran Pelatihan (registrationStatus === 'pending' / 'PENDING')
        if (regRes.status === 'fulfilled' && regRes.value.ok) {
          const json = await regRes.value.json().catch(() => null)
          if (json && json.success !== false && Array.isArray(json.data)) {
            pendingRegistrations = json.data.filter(
              (item: { registrationStatus?: string }) =>
                String(item?.registrationStatus || '').toUpperCase() ===
                'PENDING'
            ).length
          }
        }

        // 3. Verifikasi Akun Peserta (verificationStatus === 'PENDING')
        if (partRes.status === 'fulfilled' && partRes.value.ok) {
          const json = await partRes.value.json().catch(() => null)
          if (json && json.success !== false && Array.isArray(json.data)) {
            pendingParticipants = json.data.filter(
              (item: { verificationStatus?: string }) =>
                String(item?.verificationStatus || '').toUpperCase() ===
                'PENDING'
            ).length
          }
        }

        setBadges(prev => {
          const next: MenuBadgesMap = {
            ...prev,
            ...(contactInquiries !== undefined ? { contactInquiries } : {}),
            ...(pendingRegistrations !== undefined
              ? { pendingRegistrations }
              : {}),
            ...(pendingParticipants !== undefined
              ? { pendingParticipants }
              : {})
          }

          if (
            prev.contactInquiries === next.contactInquiries &&
            prev.pendingRegistrations === next.pendingRegistrations &&
            prev.pendingParticipants === next.pendingParticipants
          ) {
            return prev
          }

          return next
        })
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') return
      }
    },
    [contactEndpoint, registrationsEndpoint, participantsEndpoint, enabled]
  )

  useEffect(() => {
    if (!enabled) return

    const controller = new AbortController()

    void fetchBadges(controller.signal)

    const handleRefreshEvent = () => {
      void fetchBadges()
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void fetchBadges()
      }
    }

    window.addEventListener('notifications:refresh', handleRefreshEvent)
    document.addEventListener('visibilitychange', handleVisibilityChange)

    const timer =
      pollIntervalMs > 0
        ? window.setInterval(() => {
          void fetchBadges()
        }, pollIntervalMs)
        : undefined

    return () => {
      controller.abort()
      window.removeEventListener('notifications:refresh', handleRefreshEvent)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      if (timer) window.clearInterval(timer)
    }
  }, [enabled, fetchBadges, pollIntervalMs])

  return {
    badges,
    refetchBadges: () => fetchBadges()
  }
}
