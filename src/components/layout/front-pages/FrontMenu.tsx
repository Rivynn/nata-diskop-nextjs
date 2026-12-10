'use client'

// React Imports
import { useCallback, useEffect, useMemo, useState } from 'react'

// Next Imports
import { usePathname } from 'next/navigation'
import Link from 'next/link'

// MUI Imports
import Typography from '@mui/material/Typography'
import Drawer from '@mui/material/Drawer'
import useMediaQuery from '@mui/material/useMediaQuery'
import type { Theme } from '@mui/material/styles'
import IconButton from '@mui/material/IconButton'

// Third-party Imports
import classnames from 'classnames'

// Type Imports
import type { Mode } from '@core/types'

// Hook Imports
import { useIntersection } from '@/hooks/useIntersection'

type Props = {
  mode: Mode
  isDrawerOpen: boolean
  setIsDrawerOpen: (open: boolean) => void
  isAuthenticated?: boolean
  dashboardHref?: string
}

type WrapperProps = {
  children: React.ReactNode
  isBelowLgScreen: boolean
  className?: string
  isDrawerOpen: boolean
  setIsDrawerOpen: (open: boolean) => void
}

const ROLE_DASHBOARD_MAP: Record<string, string> = {
  admin: '/admin',
  administrator: '/admin',
  super_admin: '/admin',
  staff: '/staff',
  pegawai: '/staff',
  trainer: '/trainer',
  pelatih: '/trainer',
  participant: '/participant',
  peserta: '/participant',
  vendor: '/vendor',
  mitra: '/vendor'
}

const resolveRoleDashboardPath = (payload: unknown): string => {
  if (!payload || typeof payload !== 'object') return '/admin'

  const obj = payload as Record<string, unknown>
  if (typeof obj.homePath === 'string' && obj.homePath.startsWith('/')) {
    return obj.homePath
  }

  let rawRole: unknown = obj.role
  if (rawRole && typeof rawRole === 'object') {
    rawRole = (rawRole as Record<string, unknown>).name
  }

  if (!rawRole && Array.isArray(obj.roles) && obj.roles.length > 0) {
    const firstRole = obj.roles[0]
    if (typeof firstRole === 'string') {
      rawRole = firstRole
    } else if (firstRole && typeof firstRole === 'object') {
      const rObj = firstRole as Record<string, unknown>
      rawRole =
        rObj.role && typeof rObj.role === 'object'
          ? (rObj.role as Record<string, unknown>).name
          : rObj.name
    }
  }

  const normalized = String(rawRole ?? '')
    .trim()
    .toLowerCase()

  return ROLE_DASHBOARD_MAP[normalized] || '/admin'
}

const Wrapper = (props: WrapperProps) => {
  const {
    children,
    isBelowLgScreen,
    className,
    isDrawerOpen,
    setIsDrawerOpen
  } = props

  if (isBelowLgScreen) {
    return (
      <Drawer
        variant='temporary'
        anchor='left'
        open={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        ModalProps={{
          keepMounted: true
        }}
        sx={{
          '& .MuiDrawer-paper': {
            width: ['100%', 300]
          }
        }}
        className={classnames('p-5', className)}
      >
        <div className='p-4 flex flex-col gap-x-3'>
          <IconButton
            onClick={() => setIsDrawerOpen(false)}
            className='absolute inline-end-4 block-start-2'
            aria-label='Tutup menu'
          >
            <i className='tabler-x' />
          </IconButton>

          {children}
        </div>
      </Drawer>
    )
  }

  return (
    <div
      className={classnames(
        'flex items-center flex-wrap gap-x-4 gap-y-3',
        className
      )}
    >
      {children}
    </div>
  )
}

const FrontMenu = (props: Props) => {
  const {
    isDrawerOpen,
    setIsDrawerOpen,
    isAuthenticated: externalAuth,
    dashboardHref: externalDashboardHref
  } = props

  const pathname = usePathname()

  const isBelowLgScreen = useMediaQuery(
    (theme: Theme) => theme.breakpoints.down('lg')
  )

  const { intersections } = useIntersection()

  const [sessionAuth, setSessionAuth] = useState<boolean>(false)
  const [roleDashboardHref, setRoleDashboardHref] = useState<string>('/admin')

  const detectAuthAndRole = useCallback(async () => {
    try {
      const endpoints = ['/api/auth/me', '/api/auth/session', '/api/session']
      for (const endpoint of endpoints) {
        const res = await fetch(endpoint, {
          method: 'GET',
          headers: { Accept: 'application/json' },
          cache: 'no-store'
        })

        if (!res.ok) continue

        const json = await res.json().catch(() => null)
        const userCandidate =
          json?.user ??
          json?.data?.user ??
          (json?.data &&
          typeof json.data === 'object' &&
          ('id' in json.data || 'email' in json.data || 'role' in json.data)
            ? json.data
            : null)

        if (userCandidate && typeof userCandidate === 'object') {
          setSessionAuth(true)
          setRoleDashboardHref(resolveRoleDashboardPath(userCandidate))
          return
        }
      }

      setSessionAuth(false)
    } catch {
      setSessionAuth(false)
    }
  }, [])

  useEffect(() => {
    void detectAuthAndRole()
  }, [detectAuthAndRole, pathname])

  useEffect(() => {
    if (!isBelowLgScreen && isDrawerOpen) {
      setIsDrawerOpen(false)
    }
  }, [isBelowLgScreen, isDrawerOpen, setIsDrawerOpen])

  const isLoggedIn = externalAuth !== undefined ? externalAuth : sessionAuth
  const targetDashboardHref = externalDashboardHref || roleDashboardHref

  // ============================================
  // Landing Page State
  // ============================================

  const isHomePage = pathname === '/'

  const isFeaturedTrainingActive =
    Boolean(intersections['featured-training'])

  const isPromotionActive =
    Boolean(intersections.promotion)

  const isHowItWorksActive =
    Boolean(intersections['how-it-works'])

  const isFaqActive =
    Boolean(intersections.faq)

  const isContactActive =
    Boolean(intersections['contact-us'])

  const isLandingSectionActive =
    isFeaturedTrainingActive ||
    isPromotionActive ||
    isHowItWorksActive ||
    isFaqActive ||
    isContactActive

  const isHomeActive =
    isHomePage &&
    !isLandingSectionActive

  // ============================================
  // Training & Dashboard Page State
  // ============================================

  const isTrainingsPage =
    pathname === '/trainings' ||
    pathname.startsWith('/trainings/')

  const isDashboardActive =
    pathname === '/dashboard' ||
    pathname === targetDashboardHref ||
    pathname.startsWith(`${targetDashboardHref}/`)

  return (
    <Wrapper
      isBelowLgScreen={isBelowLgScreen}
      isDrawerOpen={isDrawerOpen}
      setIsDrawerOpen={setIsDrawerOpen}
    >
      {/* ============================================
          BERANDA
          ============================================ */}
      <Typography
        color='text.primary'
        component={Link}
        href='/'
        onClick={() => setIsDrawerOpen(false)}
        className={classnames(
          'font-medium plb-3 pli-1.5 hover:text-primary',
          {
            'text-primary': isHomeActive
          }
        )}
      >
        Beranda
      </Typography>

      {/* ============================================
          PELATIHAN
          ============================================ */}
      <Typography
        color='text.primary'
        component={Link}
        href='/trainings'
        onClick={() => setIsDrawerOpen(false)}
        className={classnames(
          'font-medium plb-3 pli-1.5 hover:text-primary',
          {
            'text-primary': isTrainingsPage
          }
        )}
      >
        Pelatihan
      </Typography>

      {/* ============================================
          PROGRAM
          ============================================ */}
      <Typography
        color='text.primary'
        component={Link}
        href='/#promotion'
        onClick={() => setIsDrawerOpen(false)}
        className={classnames(
          'font-medium plb-3 pli-1.5 hover:text-primary',
          {
            'text-primary':
              isHomePage && isPromotionActive
          }
        )}
      >
        Program
      </Typography>

      {/* ============================================
          CARA KERJA
          ============================================ */}
      <Typography
        color='text.primary'
        component={Link}
        href='/#how-it-works'
        onClick={() => setIsDrawerOpen(false)}
        className={classnames(
          'font-medium plb-3 pli-1.5 hover:text-primary',
          {
            'text-primary':
              isHomePage && isHowItWorksActive
          }
        )}
      >
        Cara Kerja
      </Typography>

      {/* ============================================
          FAQ
          ============================================ */}
      <Typography
        color='text.primary'
        component={Link}
        href='/#faq'
        onClick={() => setIsDrawerOpen(false)}
        className={classnames(
          'font-medium plb-3 pli-1.5 hover:text-primary',
          {
            'text-primary':
              isHomePage && isFaqActive
          }
        )}
      >
        FAQ
      </Typography>

      {/* ============================================
          KONTAK
          ============================================ */}
      <Typography
        color='text.primary'
        component={Link}
        href='/#contact-us'
        onClick={() => setIsDrawerOpen(false)}
        className={classnames(
          'font-medium plb-3 pli-1.5 hover:text-primary',
          {
            'text-primary':
              isHomePage && isContactActive
          }
        )}
      >
        Kontak
      </Typography>

      {/* ============================================
          DASHBOARD (Hanya tampil saat sudah login)
          ============================================ */}
      {isLoggedIn && (
        <Typography
          color='text.primary'
          component={Link}
          href='/dashboard'
          onClick={() => setIsDrawerOpen(false)}
          className={classnames(
            'font-medium plb-3 pli-1.5 hover:text-primary',
            {
              'text-primary': isDashboardActive
            }
          )}
        >
          Dashboard
        </Typography>
      )}
    </Wrapper>
  )
}

export default FrontMenu
