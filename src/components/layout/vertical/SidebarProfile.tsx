'use client'

import { useCallback, useEffect, useState } from 'react'

// MUI Imports
import Typography from '@mui/material/Typography'
import Tooltip from '@mui/material/Tooltip'

// Components Imports
import CustomAvatar from '@core/components/mui/Avatar'

// Hooks Imports
import useVerticalNav from '@menu/hooks/useVerticalNav'

// Style Imports
import styles from './SidebarProfile.module.css'

type SidebarProfileProps = {
  name?: string
  role?: string
  avatar?: string
}

type AuthMeResponse = {
  success?: boolean
  authenticated?: boolean
  data?: {
    fullName?: string | null
    avatarUrl?: string | null
    roleLabel?: string | null
    roles?: Array<{
      name?: string
      displayName?: string
      panel?: string
    }>
  } | null
}

const DEFAULT_AVATAR = '/images/avatars/default.png'

const resolveRoleLabel = (data: NonNullable<AuthMeResponse['data']>): string => {
  if (typeof data.roleLabel === 'string' && data.roleLabel.trim()) {
    return data.roleLabel.trim()
  }

  const roles = Array.isArray(data.roles) ? data.roles : []
  const adminRole = roles.find(r => r?.panel === 'ADMIN')?.displayName || roles.find(r => r?.panel === 'ADMIN')?.name
  const firstRole = roles[0]?.displayName || roles[0]?.name

  return adminRole || firstRole || 'Administrator'
}

const SidebarProfile = ({
                          name,
                          role,
                          avatar
                        }: SidebarProfileProps) => {
  const { isCollapsed } = useVerticalNav()

  const [liveName, setLiveName] = useState<string>(name || 'Admin DISKOP')
  const [liveRole, setLiveRole] = useState<string>(role || 'Administrator')
  const [liveAvatar, setLiveAvatar] = useState<string>(avatar || DEFAULT_AVATAR)

  const syncUser = useCallback(async () => {
    try {
      const response = await fetch('/api/auth/me', {
        method: 'GET',
        headers: { Accept: 'application/json' },
        cache: 'no-store'
      })

      const contentType = response.headers.get('content-type') || ''

      if (!contentType.includes('application/json')) return

      const json = (await response.json()) as AuthMeResponse

      if (response.ok && json.authenticated !== false && json.data) {
        const fullName = json.data.fullName?.trim()
        const roleText = resolveRoleLabel(json.data)
        const avatarSrc = json.data.avatarUrl?.trim()

        if (!name && fullName) {
          setLiveName(fullName)
        }

        if (!role && roleText) {
          setLiveRole(roleText)
        }

        if (!avatar) {
          setLiveAvatar(avatarSrc || DEFAULT_AVATAR)
        }
      }
    } catch (error) {
      console.error('Failed to sync sidebar profile:', error)
    }
  }, [name, role, avatar])

  useEffect(() => {
    if (name) setLiveName(name)
    if (role) setLiveRole(role)
    if (avatar) setLiveAvatar(avatar)
  }, [name, role, avatar])

  useEffect(() => {
    syncUser()

    const handleSync = () => {
      syncUser()
    }

    window.addEventListener('focus', handleSync)
    window.addEventListener('profile:updated', handleSync)

    return () => {
      window.removeEventListener('focus', handleSync)
      window.removeEventListener('profile:updated', handleSync)
    }
  }, [syncUser])

  const displayName = name || liveName || 'Admin DISKOP'
  const displayRole = role || liveRole || 'Administrator'
  const displayAvatar = avatar || liveAvatar || DEFAULT_AVATAR

  const profileContent = (
    <div
      className={`${styles.profile} ${
        isCollapsed ? styles.collapsed : styles.expanded
      }`}
    >
      {/* Ambient glow */}
      <div className={styles.ambientGlow} />

      {/* Profile container */}
      <div className={styles.profileInner}>
        {/* Avatar */}
        <div className={styles.avatarWrapper}>
          <div className={styles.avatarGlow} />

          <CustomAvatar
            src={displayAvatar}
            alt={displayName}
            size={isCollapsed ? 46 : 52}
            className={styles.avatar}
          >
            {displayName.slice(0, 1).toUpperCase()}
          </CustomAvatar>

          {/* Online status */}
          <span className={styles.online}>
            <span className={styles.onlinePulse} />
          </span>
        </div>

        {/* Profile information */}
        <div className={styles.profileInfo}>
          <Typography
            className={styles.name}
            color='text.primary'
          >
            {displayName}
          </Typography>

          <div className={styles.roleWrapper}>
            <span className={styles.roleDot} />

            <Typography
              variant='body2'
              color='text.secondary'
              className={styles.role}
            >
              {displayRole}
            </Typography>
          </div>
        </div>

        {/* Collapsed indicator */}
        <div className={styles.collapsedIndicator}>
          <span />
        </div>
      </div>

      {/* Bottom accent */}
      {!isCollapsed && (
        <div className={styles.accentLine}>
          <span />
        </div>
      )}
    </div>
  )

  if (isCollapsed) {
    return (
      <Tooltip
        title={
          <div className={styles.tooltipContent}>
            <strong>{displayName}</strong>
            <span>{displayRole}</span>
          </div>
        }
        placement='right'
        arrow
      >
        <div>{profileContent}</div>
      </Tooltip>
    )
  }

  return profileContent
}

export default SidebarProfile
