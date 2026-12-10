import { useCallback, useEffect, useState } from 'react'
import type { MouseEvent, MutableRefObject } from 'react'

import type { RoleCardDto } from '@/services/role.service'

export type RoleUserItem = {
  id: string | number
  name: string
  username: string
  avatar: string
  avatarColor?: string
}

export type RoleCardItem = {
  id: string
  title: string
  key: string
  icon: string
  description: string
  color: 'success' | 'info' | 'warning' | 'secondary' | 'primary'
  totalUsers: number
  users: RoleUserItem[]
}

type RolesApiResponse = {
  success?: boolean
  message?: string
  data?: RoleCardDto[]
}

const mapDtoToCardItem = (dto: RoleCardDto): RoleCardItem => ({
  id: dto.id,
  title: dto.title,
  key: dto.key,
  icon: dto.icon,
  description: dto.description,
  color: dto.color,
  totalUsers: dto.totalUsers ?? dto.users.length,
  users: dto.users.map(u => ({
    id: u.id,
    name: u.name,
    username: u.username,
    avatar: u.avatar.startsWith('/') || u.avatar.startsWith('http') || u.avatar.startsWith('data:')
      ? u.avatar
      : `/images/avatars/${u.avatar}`
  }))
})

export const useRoleCards = (cardRefs: MutableRefObject<Record<string, HTMLDivElement | null>>) => {
  const [roles, setRoles] = useState<RoleCardItem[]>([])
  const [hoveredRole, setHoveredRole] = useState<string | null>(null)
  const [copiedKey, setCopiedKey] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchRoles = useCallback(async () => {
    try {
      setError('')

      const response = await fetch('/api/roles', {
        method: 'GET',
        headers: { Accept: 'application/json' },
        cache: 'no-store'
      })

      const contentType = response.headers.get('content-type') || ''

      if (!contentType.includes('application/json')) {
        throw new Error('Respons server tidak valid.')
      }

      const json = (await response.json()) as RolesApiResponse

      if (!response.ok || json.success === false) {
        throw new Error(json.message || 'Gagal memuat data role.')
      }

      setRoles((json.data ?? []).map(mapDtoToCardItem))
    } catch (err) {
      console.error('Failed to fetch roles:', err)
      setError(err instanceof Error ? err.message : 'Gagal memuat data role.')
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchRoles()

    const handleSync = () => {
      fetchRoles()
    }

    window.addEventListener('focus', handleSync)
    window.addEventListener('roles:updated', handleSync)

    return () => {
      window.removeEventListener('focus', handleSync)
      window.removeEventListener('roles:updated', handleSync)
    }
  }, [fetchRoles])

  const handleMouseMove = useCallback(
    (event: MouseEvent<HTMLDivElement>, roleKey: string) => {
      const card = cardRefs.current[roleKey]

      if (!card) return

      const rect = card.getBoundingClientRect()

      const x = event.clientX - rect.left
      const y = event.clientY - rect.top

      const centerX = rect.width / 2
      const centerY = rect.height / 2

      const rotateX = ((centerY - y) / centerY) * 3
      const rotateY = ((x - centerX) / centerX) * 3

      card.style.setProperty('--rotate-x', `${rotateX}deg`)
      card.style.setProperty('--rotate-y', `${rotateY}deg`)
      card.style.setProperty('--mouse-x', `${x}px`)
      card.style.setProperty('--mouse-y', `${y}px`)
    },
    [cardRefs]
  )

  const handleMouseEnter = useCallback((roleKey: string) => {
    setHoveredRole(roleKey)
  }, [])

  const handleMouseLeave = useCallback(
    (roleKey: string) => {
      const card = cardRefs.current[roleKey]

      if (card) {
        card.style.setProperty('--rotate-x', '0deg')
        card.style.setProperty('--rotate-y', '0deg')
      }

      setHoveredRole(null)
    },
    [cardRefs]
  )

  const handleCopyRole = useCallback(async (roleKey: string) => {
    try {
      await navigator.clipboard.writeText(roleKey)
      setCopiedKey(roleKey)
      window.setTimeout(() => {
        setCopiedKey(prev => (prev === roleKey ? null : prev))
      }, 1500)
    } catch {
      // Clipboard API may be unavailable in some environments.
    }
  }, [])

  return {
    roles,
    hoveredRole,
    copiedKey,
    isLoading,
    error,
    refetchRoles: fetchRoles,
    handleMouseMove,
    handleMouseEnter,
    handleMouseLeave,
    handleCopyRole
  }
}
