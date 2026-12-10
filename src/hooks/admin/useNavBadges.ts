'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

export type AdminNavBadgeMap = Record<string, number>

export const NAV_BADGES_REFRESH_EVENT = 'admin:badges:refresh'

export function dispatchNavBadgesRefresh() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(NAV_BADGES_REFRESH_EVENT))
  }
}

export function useNavBadges(pollIntervalMs = 25000) {
  const isMountedRef = useRef(false)
  const [badges, setBadges] = useState<AdminNavBadgeMap>({})

  const fetchBadges = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/nav-badges', {
        method: 'GET',
        credentials: 'include',
        cache: 'no-store'
      })
      if (!res.ok) return

      const json = await res.json().catch(() => null)
      const nextBadges = json?.data

      if (
        isMountedRef.current &&
        nextBadges &&
        typeof nextBadges === 'object'
      ) {
        setBadges(nextBadges as AdminNavBadgeMap)
      }
    } catch {
      // Abaikan error jaringan sementara agar sidebar tetap aman
    }
  }, [])

  useEffect(() => {
    isMountedRef.current = true
    void fetchBadges()

    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void fetchBadges()
      }
    }, pollIntervalMs)

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        void fetchBadges()
      }
    }

    const handleCustomRefresh = () => {
      void fetchBadges()
    }

    window.addEventListener('focus', handleVisibilityOrFocus)
    document.addEventListener('visibilitychange', handleVisibilityOrFocus)
    window.addEventListener(NAV_BADGES_REFRESH_EVENT, handleCustomRefresh)

    return () => {
      isMountedRef.current = false
      window.clearInterval(interval)
      window.removeEventListener('focus', handleVisibilityOrFocus)
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus)
      window.removeEventListener(NAV_BADGES_REFRESH_EVENT, handleCustomRefresh)
    }
  }, [fetchBadges, pollIntervalMs])

  return { badges, refetchBadges: fetchBadges }
}
