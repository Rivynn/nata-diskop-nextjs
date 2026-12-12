'use client'

// React Imports
import { useCallback, useEffect, useState, type MouseEvent } from 'react'

// Next Imports
import { usePathname } from 'next/navigation'
import Link from 'next/link'

// MUI Imports
import Chip from '@mui/material/Chip'
import Collapse from '@mui/material/Collapse'
import Divider from '@mui/material/Divider'
import ListItemIcon from '@mui/material/ListItemIcon'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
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
import { useLandingPageCms } from '@/hooks/useLandingPageCms'
import type { MobileAppEntryCms } from '@/views/front-pages/landing-page/defaultLandingData'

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

  const { data: cmsData } = useLandingPageCms()
  const natataApp = cmsData.mobileApps.natata
  const natatihApp = cmsData.mobileApps.natatih

  const [sessionAuth, setSessionAuth] = useState<boolean>(false)
  const [roleDashboardHref, setRoleDashboardHref] = useState<string>('/admin')
  const [productAnchorEl, setProductAnchorEl] = useState<null | HTMLElement>(null)
  const [mobileProductOpen, setMobileProductOpen] = useState(false)

  const handleOpenProductMenu = (event: MouseEvent<HTMLElement>) => {
    setProductAnchorEl(event.currentTarget)
  }

  const handleCloseProductMenu = () => {
    setProductAnchorEl(null)
  }

  const isAppDownloadable = (app: MobileAppEntryCms) =>
    app.enabled && (app.status === 'LIVE' || app.status === 'DEMO') && Boolean(app.apkDownloadUrl.trim())

  const getAppBadgeLabel = (app: MobileAppEntryCms) => {
    if (isAppDownloadable(app)) {
      return app.status === 'DEMO' ? 'Demo' : 'Unduh'
    }
    if (app.status === 'MAINTENANCE') return 'Maintenance'
    return 'Segera'
  }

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
          PRODUCT DROPDOWN (NataTa, NataTih & Catur)
          ============================================ */}
      {isBelowLgScreen ? (
        <div className='flex flex-col'>
          <button
            type='button'
            onClick={() => setMobileProductOpen(prev => !prev)}
            className='flex items-center justify-between plb-3 pli-1.5 text-left font-medium text-textPrimary hover:text-primary bg-transparent border-0 cursor-pointer'
          >
            <span className='inline-flex items-center gap-1.5'>
              <i className='tabler-apps text-base opacity-80' />
              <span>Product</span>
            </span>
            <i className={mobileProductOpen ? 'tabler-chevron-up text-base' : 'tabler-chevron-down text-base'} />
          </button>

          <Collapse in={mobileProductOpen}>
            <div className='flex flex-col gap-1 ps-4 pb-2'>
              {[natataApp, natatihApp].map(app => {
                const ready = isAppDownloadable(app)
                const content = (
                  <>
                    <span className='inline-flex items-center gap-2 text-sm text-textPrimary font-medium'>
                      <i
                        className={
                          ready
                            ? 'tabler-download text-base text-success'
                            : 'tabler-lock text-base text-textSecondary'
                        }
                      />
                      <span>Download {app.name}</span>
                    </span>
                    <Chip
                      size='small'
                      color={ready ? 'success' : 'secondary'}
                      variant='tonal'
                      label={getAppBadgeLabel(app)}
                      sx={{ height: 20, fontSize: '0.68rem' }}
                    />
                  </>
                )

                return ready ? (
                  <a
                    key={app.appId}
                    href={app.apkDownloadUrl}
                    download={`${app.appId}-${app.versionLabel || 'latest'}.apk`}
                    target='_blank'
                    rel='noopener noreferrer'
                    onClick={() => setIsDrawerOpen(false)}
                    className='flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left hover:bg-actionHover no-underline'
                  >
                    {content}
                  </a>
                ) : (
                  <Link
                    key={app.appId}
                    href='/#mobile-apps'
                    onClick={() => setIsDrawerOpen(false)}
                    className='flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left hover:bg-actionHover no-underline'
                  >
                    {content}
                  </Link>
                )
              })}

              <Link
                href='/catur'
                onClick={() => setIsDrawerOpen(false)}
                className='flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left hover:bg-actionHover no-underline'
              >
                <span className='inline-flex items-center gap-2 text-sm text-textPrimary font-medium'>
                  <i className='tabler-chess-knight text-base text-warning' />
                  <span>Catur (Bot &amp; Mabar)</span>
                </span>
                <Chip
                  size='small'
                  color='success'
                  variant='tonal'
                  label='Main'
                  sx={{ height: 20, fontSize: '0.68rem' }}
                />
              </Link>
            </div>
          </Collapse>
        </div>
      ) : (
        <>
          <Typography
            component='button'
            type='button'
            color='text.primary'
            onClick={handleOpenProductMenu}
            aria-haspopup='true'
            aria-expanded={Boolean(productAnchorEl)}
            className='inline-flex items-center gap-1 font-medium plb-3 pli-1.5 hover:text-primary bg-transparent border-0 cursor-pointer'
          >
            <span>Product</span>
            <i className='tabler-chevron-down text-sm opacity-70' />
          </Typography>

          <Menu
            anchorEl={productAnchorEl}
            open={Boolean(productAnchorEl)}
            onClose={handleCloseProductMenu}
            anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
            transformOrigin={{ vertical: 'top', horizontal: 'left' }}
            slotProps={{
              paper: {
                className: 'min-w-[275px] mt-1.5 rounded-xl shadow-lg'
              }
            }}
          >
            <div className='px-3.5 py-2 flex items-center justify-between gap-2'>
              <Typography variant='caption' color='text.secondary' className='font-bold uppercase tracking-wider'>
                Ekosistem Product Nata
              </Typography>
              <Chip
                size='small'
                color='primary'
                variant='tonal'
                label='DISKOP'
                sx={{ height: 18, fontSize: '0.65rem' }}
              />
            </div>

            <Divider />

            {[natataApp, natatihApp].map(app => {
              const ready = isAppDownloadable(app)
              const iconClass =
                app.appId === 'natata' ? 'tabler-device-mobile text-xl text-success' : 'tabler-chalkboard text-xl text-primary'

              return ready ? (
                <MenuItem
                  key={app.appId}
                  component='a'
                  href={app.apkDownloadUrl}
                  download={`${app.appId}-${app.versionLabel || 'latest'}.apk`}
                  target='_blank'
                  rel='noopener noreferrer'
                  onClick={() => {
                    handleCloseProductMenu()
                    setIsDrawerOpen(false)
                  }}
                  className='gap-3 py-2.5'
                >
                  <ListItemIcon className='min-w-0'>
                    <i className={iconClass} />
                  </ListItemIcon>
                  <div className='flex-1 min-w-0'>
                    <div className='flex items-center justify-between gap-2'>
                      <Typography variant='body2' className='font-semibold'>
                        Download {app.name}
                      </Typography>
                      <Chip
                        size='small'
                        color='success'
                        variant='tonal'
                        icon={<i className='tabler-download text-xs' />}
                        label={getAppBadgeLabel(app)}
                        sx={{ height: 20, fontSize: '0.68rem' }}
                      />
                    </div>
                    <Typography variant='caption' color='text.secondary' className='block truncate'>
                      {app.subtitle}
                    </Typography>
                  </div>
                </MenuItem>
              ) : (
                <MenuItem
                  key={app.appId}
                  component={Link}
                  href='/#mobile-apps'
                  onClick={() => {
                    handleCloseProductMenu()
                    setIsDrawerOpen(false)
                  }}
                  className='gap-3 py-2.5'
                >
                  <ListItemIcon className='min-w-0'>
                    <i className={iconClass} />
                  </ListItemIcon>
                  <div className='flex-1 min-w-0'>
                    <div className='flex items-center justify-between gap-2'>
                      <Typography variant='body2' className='font-semibold'>
                        Download {app.name}
                      </Typography>
                      <Chip
                        size='small'
                        color='secondary'
                        variant='tonal'
                        icon={<i className='tabler-lock text-xs' />}
                        label={getAppBadgeLabel(app)}
                        sx={{ height: 20, fontSize: '0.68rem' }}
                      />
                    </div>
                    <Typography variant='caption' color='text.secondary' className='block truncate'>
                      {app.subtitle}
                    </Typography>
                  </div>
                </MenuItem>
              )
            })}

            <Divider />

            <MenuItem
              component={Link}
              href='/catur'
              onClick={() => {
                handleCloseProductMenu()
                setIsDrawerOpen(false)
              }}
              className='gap-3 py-2.5'
            >
              <ListItemIcon className='min-w-0'>
                <i className='tabler-chess-knight text-xl text-warning' />
              </ListItemIcon>
              <div className='flex-1 min-w-0'>
                <div className='flex items-center justify-between gap-2'>
                  <Typography variant='body2' className='font-semibold'>
                    Catur (Bot &amp; PvP)
                  </Typography>
                  <Chip
                    size='small'
                    color='success'
                    variant='tonal'
                    icon={<i className='tabler-player-play text-xs' />}
                    label='Main'
                    sx={{ height: 20, fontSize: '0.68rem' }}
                  />
                </div>
                <Typography variant='caption' color='text.secondary' className='block truncate'>
                  Lawan Bot AI atau Mabar Guest Real-Time
                </Typography>
              </div>
            </MenuItem>
          </Menu>
        </>
      )}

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
