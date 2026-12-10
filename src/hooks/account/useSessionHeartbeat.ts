'use client'

import { useCallback, useEffect, useRef } from 'react'

const HEARTBEAT_INTERVAL_MS = 60 * 1000 // Kirim ping tiap 1 menit
const ACTIVE_INTERACTION_WINDOW_MS = 5 * 60 * 1000 // Dianggap aktif jika ada interaksi dalam 5 menit terakhir

export const useSessionHeartbeat = (enabled = true) => {
  const lastInteractionRef = useRef<number>(Date.now())
  const lastBeatSentRef = useRef<number>(0)

  const sendHeartbeat = useCallback(async (force = false) => {
    if (!enabled || typeof window === 'undefined') return
    if (document.visibilityState !== 'visible') return

    const now = Date.now()
    const hasRecentInteraction = now - lastInteractionRef.current <= ACTIVE_INTERACTION_WINDOW_MS
    const enoughTimePassed = now - lastBeatSentRef.current >= HEARTBEAT_INTERVAL_MS - 2000

    if (!force && (!hasRecentInteraction || !enoughTimePassed)) {
      return
    }

    lastBeatSentRef.current = now

    try {
      await fetch('/api/account/sessions/heartbeat', {
        method: 'POST',
        headers: { Accept: 'application/json' },
        cache: 'no-store'
      })
    } catch {
      // Abaikan error jaringan sesaat agar tidak mengganggu UX
    }
  }, [enabled])

  useEffect(() => {
    if (!enabled || typeof window === 'undefined') return

    const markActive = () => {
      const wasIdle = Date.now() - lastInteractionRef.current > ACTIVE_INTERACTION_WINDOW_MS
      lastInteractionRef.current = Date.now()

      // Jika baru balik beraktivitas setelah idle, kirim ping segera
      if (wasIdle) {
        sendHeartbeat(true)
      }
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        lastInteractionRef.current = Date.now()
        sendHeartbeat(true)
      }
    }

    // Kirim ping awal saat mount
    sendHeartbeat(true)

    const events: (keyof WindowEventMap)[] = [
      'mousemove',
      'mousedown',
      'keydown',
      'scroll',
      'touchstart'
    ]

    for (const evt of events) {
      window.addEventListener(evt, markActive, { passive: true })
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)

    const timer = window.setInterval(() => {
      sendHeartbeat(false)
    }, HEARTBEAT_INTERVAL_MS)

    return () => {
      window.clearInterval(timer)
      for (const evt of events) {
        window.removeEventListener(evt, markActive)
      }
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [enabled, sendHeartbeat])
}
