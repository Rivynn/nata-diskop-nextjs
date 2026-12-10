'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'

import type { ClientNotificationItem } from '@/services/notification.service'
import type { NotificationsType } from '@components/layout/shared/NotificationsDropdown'

function mapToDropdownItem(item: ClientNotificationItem): NotificationsType {
  if (item.avatarImage) {
    return {
      id: item.id,
      title: item.title,
      subtitle: item.subtitle,
      time: item.time,
      read: item.read,
      href: item.href,
      avatarImage: item.avatarImage
    }
  }

  if (item.avatarText) {
    return {
      id: item.id,
      title: item.title,
      subtitle: item.subtitle,
      time: item.time,
      read: item.read,
      href: item.href,
      avatarText: item.avatarText,
      avatarColor: item.avatarColor
    }
  }

  return {
    id: item.id,
    title: item.title,
    subtitle: item.subtitle,
    time: item.time,
    read: item.read,
    href: item.href,
    avatarIcon: item.avatarIcon || 'tabler-bell',
    avatarColor: item.avatarColor
  }
}

export function useNotifications(options?: {
  initialNotifications?: NotificationsType[]
  pollIntervalMs?: number
  isDropdownOpen?: boolean
}) {
  const pathname = usePathname()
  const initialNotifications = options?.initialNotifications ?? []
  const pollIntervalMs = options?.pollIntervalMs ?? 15000
  const isDropdownOpen = options?.isDropdownOpen ?? false

  const [notifications, setNotifications] = useState<NotificationsType[]>(initialNotifications)
  const [isLoading, setIsLoading] = useState(initialNotifications.length === 0)
  const isDropdownOpenRef = useRef(isDropdownOpen)

  useEffect(() => {
    isDropdownOpenRef.current = isDropdownOpen
  }, [isDropdownOpen])

  const refresh = useCallback(
    async (autoRead = false) => {
      try {
        const params = new URLSearchParams({
          limit: '20',
          autoRead: autoRead ? 'true' : 'false'
        })

        if (pathname) {
          params.set('pathname', pathname)
        }

        const res = await fetch(`/api/notifications?${params.toString()}`, {
          method: 'GET',
          cache: 'no-store'
        })

        if (!res.ok) return

        const json = await res.json().catch(() => null)
        if (json?.success && Array.isArray(json.data)) {
          setNotifications((json.data as ClientNotificationItem[]).map(mapToDropdownItem))
        }
      } catch {
        // Abaikan gangguan jaringan sesaat saat sinkronisasi latar belakang
      } finally {
        setIsLoading(false)
      }
    },
    [pathname]
  )

  useEffect(() => {
    void refresh(false)

    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void refresh(isDropdownOpenRef.current)
      }
    }, pollIntervalMs)

    const handleSync = () => {
      if (document.visibilityState === 'visible') {
        void refresh(isDropdownOpenRef.current)
      }
    }

    const handleCustomRefresh = () => {
      void refresh(isDropdownOpenRef.current)
    }

    window.addEventListener('focus', handleSync)
    document.addEventListener('visibilitychange', handleSync)
    window.addEventListener('notifications:refresh', handleCustomRefresh)

    return () => {
      window.clearInterval(timer)
      window.removeEventListener('focus', handleSync)
      document.removeEventListener('visibilitychange', handleSync)
      window.removeEventListener('notifications:refresh', handleCustomRefresh)
    }
  }, [pollIntervalMs, refresh])

  useEffect(() => {
    if (!isDropdownOpen) return

    setNotifications(prev => prev.map(item => ({ ...item, read: true })))
    void refresh(true)
  }, [isDropdownOpen, refresh])

  const unreadCount = notifications.filter(item => !item.read).length
  const allRead = notifications.length > 0 && notifications.every(item => item.read)

  const setNotificationRead = useCallback(async (index: number, read: boolean) => {
    setNotifications(prev => {
      const target = prev[index]
      if (!target) return prev

      if (target.id) {
        void fetch('/api/notifications', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: target.id, read })
        })
      }

      return prev.map((item, idx) => (idx === index ? { ...item, read } : item))
    })
  }, [])

  const removeNotification = useCallback(async (index: number) => {
    setNotifications(prev => {
      const target = prev[index]

      if (!target) return prev

      if (target.id) {
        void fetch(`/api/notifications/${encodeURIComponent(target.id)}`, {
          method: 'DELETE'
        })
      }

      return prev.filter((_, idx) => idx !== index)
    })
  }, [])

  const toggleReadAll = useCallback(async () => {
    const nextRead = !allRead

    setNotifications(prev => prev.map(item => ({ ...item, read: nextRead })))

    void fetch('/api/notifications', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ markAll: true, read: nextRead })
    })
  }, [allRead])

  return {
    notifications,
    unreadCount,
    allRead,
    isLoading,
    refresh,
    setNotificationRead,
    removeNotification,
    toggleReadAll
  }
}
