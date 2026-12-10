'use client'

// React Imports
import { useCallback, useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'

// Third-party Imports
import styled from '@emotion/styled'

// Type Imports
import type { VerticalNavContextProps } from '@menu/contexts/verticalNavContext'

// Component Imports
import VuexyLogo from '@core/svg/Logo'

// Config Imports
import themeConfig from '@configs/themeConfig'

// Hook Imports
import useVerticalNav from '@menu/hooks/useVerticalNav'
import { useSettings } from '@core/hooks/useSettings'

type LogoTextProps = {
  isHovered?: VerticalNavContextProps['isHovered']
  isCollapsed?: VerticalNavContextProps['isCollapsed']
  transitionDuration?: VerticalNavContextProps['transitionDuration']
  isBreakpointReached?: VerticalNavContextProps['isBreakpointReached']
  color?: CSSProperties['color']
}

type GeneralSettingApiResponse = {
  success?: boolean
  data?: {
    applicationName?: string | null
    logoUrl?: string | null
  } | null
}

const LogoText = styled.span<LogoTextProps>`
  color: ${({ color }) => color ?? 'var(--mui-palette-text-primary)'};
  font-size: 1.375rem;
  line-height: 1.09091;
  font-weight: 700;
  letter-spacing: 0.25px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-inline-size: 170px;
  transition: ${({ transitionDuration }) =>
    `margin-inline-start ${transitionDuration}ms ease-in-out, opacity ${transitionDuration}ms ease-in-out`};

  ${({ isHovered, isCollapsed, isBreakpointReached }) =>
    !isBreakpointReached && isCollapsed && !isHovered
      ? 'opacity: 0; margin-inline-start: 0;'
      : 'opacity: 1; margin-inline-start: 12px;'}
`

const Logo = ({ color }: { color?: CSSProperties['color'] }) => {
  // Refs
  const logoTextRef = useRef<HTMLSpanElement>(null)

  // State dinamis dari DB
  const [appName, setAppName] = useState<string>(themeConfig.templateName)
  const [logoUrl, setLogoUrl] = useState<string | null>(null)
  const [imgFailed, setImgFailed] = useState(false)

  // Hooks
  const { isHovered, transitionDuration, isBreakpointReached } = useVerticalNav()
  const { settings } = useSettings()

  // Vars
  const { layout } = settings

  const fetchBrandSetting = useCallback(async () => {
    try {
      const response = await fetch('/api/system/general-settings', {
        method: 'GET',
        headers: { Accept: 'application/json' },
        cache: 'no-store'
      })

      const contentType = response.headers.get('content-type') || ''

      if (!contentType.includes('application/json')) return

      const json = (await response.json()) as GeneralSettingApiResponse

      if (response.ok && json.success && json.data) {
        if (json.data.applicationName && json.data.applicationName.trim()) {
          setAppName(json.data.applicationName.trim())
        }

        const nextLogo = json.data.logoUrl?.trim() || null

        setImgFailed(false)
        setLogoUrl(nextLogo)
      }
    } catch (error) {
      console.error('Failed to fetch brand settings:', error)
    }
  }, [])

  useEffect(() => {
    fetchBrandSetting()

    const handleSync = () => {
      fetchBrandSetting()
    }

    window.addEventListener('focus', handleSync)
    window.addEventListener('system-settings:updated', handleSync)

    return () => {
      window.removeEventListener('focus', handleSync)
      window.removeEventListener('system-settings:updated', handleSync)
    }
  }, [fetchBrandSetting])

  useEffect(() => {
    if (layout !== 'collapsed') {
      return
    }

    if (logoTextRef && logoTextRef.current) {
      if (!isBreakpointReached && layout === 'collapsed' && !isHovered) {
        logoTextRef.current?.classList.add('hidden')
      } else {
        logoTextRef.current.classList.remove('hidden')
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isHovered, layout, isBreakpointReached])

  const shouldShowCustomLogo = Boolean(logoUrl && !imgFailed)

  return (
    <div className='flex items-center min-is-0'>
      {shouldShowCustomLogo ? (
        <img
          src={logoUrl || undefined}
          alt={appName}
          onError={() => setImgFailed(true)}
          className='bs-8 is-8 object-contain shrink-0 rounded'
        />
      ) : (
        <VuexyLogo className='text-2xl text-primary shrink-0' />
      )}

      <LogoText
        color={color}
        ref={logoTextRef}
        isHovered={isHovered}
        isCollapsed={layout === 'collapsed'}
        transitionDuration={transitionDuration}
        isBreakpointReached={isBreakpointReached}
        title={appName}
      >
        {appName}
      </LogoText>
    </div>
  )
}

export default Logo
