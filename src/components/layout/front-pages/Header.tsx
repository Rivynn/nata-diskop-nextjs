'use client'

// React Imports
import { useCallback, useEffect, useMemo, useState } from 'react'

// Next Imports
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'

// MUI Imports
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import Typography from '@mui/material/Typography'
import Chip from '@mui/material/Chip'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import Divider from '@mui/material/Divider'
import ListItemIcon from '@mui/material/ListItemIcon'
import useMediaQuery from '@mui/material/useMediaQuery'
import useScrollTrigger from '@mui/material/useScrollTrigger'
import type { Theme } from '@mui/material/styles'

// Third-party Imports
import classnames from 'classnames'

// Type Imports
import type { Mode } from '@core/types'

// Component Imports
import Logo from '@components/layout/shared/Logo'
import ModeDropdown from '@components/layout/shared/ModeDropdown'
import FrontMenu from './FrontMenu'
import CustomIconButton from '@core/components/mui/IconButton'
import CustomAvatar from '@core/components/mui/Avatar'

// Util Imports
import { frontLayoutClasses } from '@layouts/utils/layoutClasses'
import { getInitials } from '@/utils/getInitials'

// Styles Imports
import styles from './styles.module.css'

export type AuthHeaderUser = {
  id?: string | number
  fullName?: string
  name?: string
  email?: string
  role?: string
  homePath?: string
  avatar?: string | null
  avatarUrl?: string | null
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

const ROLE_LABEL_MAP: Record<string, string> = {
  admin: 'Administrator',
  administrator: 'Administrator',
  super_admin: 'Super Admin',
  staff: 'Pegawai',
  pegawai: 'Pegawai',
  trainer: 'Pelatih',
  pelatih: 'Pelatih',
  participant: 'Peserta',
  peserta: 'Peserta',
  vendor: 'Mitra',
  mitra: 'Mitra'
}

const resolveDashboardPath = (user?: AuthHeaderUser | null): string => {
  if (!user) return '/admin'
  if (user.homePath && user.homePath.startsWith('/')) {
    return user.homePath
  }

  const normalizedRole = String(user.role ?? '').trim().toLowerCase()
  return ROLE_DASHBOARD_MAP[normalizedRole] || '/admin'
}

const resolveRoleLabel = (rawRole?: string): string | null => {
  const clean = String(rawRole ?? '').trim().toLowerCase()
  if (!clean) return null
  return ROLE_LABEL_MAP[clean] || clean
}

const UserAvatarBadge = ({
                           src,
                           name,
                           size = 38
                         }: {
  src?: string
  name: string
  size?: number
}) => {
  const [imgError, setImgError] = useState(false)

  useEffect(() => {
    setImgError(false)
  }, [src])

  if (src && !imgError) {
    return (
      <CustomAvatar
        src={src}
        alt={name}
        size={size}
        imgProps={{
          onError: () => setImgError(true)
        }}
      />
    )
  }

  return (
    <CustomAvatar size={size} color='primary' skin='light'>
      {getInitials(name)}
    </CustomAvatar>
  )
}

const Header = ({ mode }: { mode: Mode }) => {
  const pathname = usePathname()
  const router = useRouter()

  const [isDrawerOpen, setIsDrawerOpen] = useState(false)
  const [currentUser, setCurrentUser] = useState<AuthHeaderUser | null>(null)
  const [isCheckingAuth, setIsCheckingAuth] = useState(true)
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null)

  const isBelowLgScreen = useMediaQuery((theme: Theme) => theme.breakpoints.down('lg'))

  const trigger = useScrollTrigger({
    threshold: 0,
    disableHysteresis: true
  })

  const fetchSessionUser = useCallback(async () => {
    setIsCheckingAuth(true)
    try {
      const endpoints = ['/api/auth/me', '/api/auth/session', '/api/session']
      let foundUser: AuthHeaderUser | null = null

      for (const endpoint of endpoints) {
        const res = await fetch(endpoint, {
          method: 'GET',
          headers: { Accept: 'application/json' },
          cache: 'no-store'
        })

        if (!res.ok) continue

        const json = await res.json().catch(() => null)
        const candidate =
          json?.user ??
          json?.data?.user ??
          (json?.data &&
          typeof json.data === 'object' &&
          ('email' in json.data || 'fullName' in json.data || 'id' in json.data)
            ? json.data
            : null)

        if (candidate && typeof candidate === 'object') {
          foundUser = candidate as AuthHeaderUser
          break
        }
      }

      setCurrentUser(foundUser)
    } catch {
      setCurrentUser(null)
    } finally {
      setIsCheckingAuth(false)
    }
  }, [])

  useEffect(() => {
    void fetchSessionUser()
  }, [fetchSessionUser, pathname])

  const isAuthenticated = Boolean(
    currentUser &&
    (currentUser.id || currentUser.email || currentUser.fullName || currentUser.name)
  )
  const dashboardHref = useMemo(() => resolveDashboardPath(currentUser), [currentUser])

  const displayName = useMemo(() => {
    const raw =
      currentUser?.fullName || currentUser?.name || currentUser?.email || 'Pengguna'
    return String(raw).trim()
  }, [currentUser])

  const roleLabel = useMemo(() => resolveRoleLabel(currentUser?.role), [currentUser])

  const avatarSrc = useMemo(() => {
    const raw = currentUser?.avatar || currentUser?.avatarUrl || ''
    return String(raw).trim() || undefined
  }, [currentUser])

  const navItems: FrontNavItem[] = useMemo(
    () => [
      { label: 'Beranda', href: '/' },
      { label: 'Program Pelatihan', href: '/#pelatihan' },
      { label: 'Dashboard', href: dashboardHref, requiresAuth: true }
    ],
    [dashboardHref]
  )

  const handleOpenProfileMenu = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget)
  }

  const handleCloseProfileMenu = () => {
    setAnchorEl(null)
  }

  const handleLogout = async () => {
    handleCloseProfileMenu()
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: { Accept: 'application/json' }
      })
    } catch {
      // Abaikan error jaringan saat logout
    } finally {
      setCurrentUser(null)
      router.push('/auth/login')
      router.refresh()
    }
  }

  const isMenuOpen = Boolean(anchorEl)

  return (
    <header className={classnames(frontLayoutClasses.header, styles.header)}>
      <div
        className={classnames(frontLayoutClasses.navbar, styles.navbar, {
          [styles.headerScrolled]: trigger
        })}
      >
        <div className={classnames(frontLayoutClasses.navbarContent, styles.navbarContent)}>
          {isBelowLgScreen ? (
            <div className='flex items-center gap-2 sm:gap-4'>
              <IconButton onClick={() => setIsDrawerOpen(true)} className='-mis-2'>
                <i className='tabler-menu-2 text-textPrimary' />
              </IconButton>

              <Link href='/'>
                <Logo />
              </Link>

              <FrontMenu
                mode={mode}
                isDrawerOpen={isDrawerOpen}
                setIsDrawerOpen={setIsDrawerOpen}
                isAuthenticated={isAuthenticated}
                dashboardHref={dashboardHref}
                navItems={navItems}
              />
            </div>
          ) : (
            <div className='flex items-center gap-10'>
              <Link href='/'>
                <Logo />
              </Link>

              <FrontMenu
                mode={mode}
                isDrawerOpen={isDrawerOpen}
                setIsDrawerOpen={setIsDrawerOpen}
                isAuthenticated={isAuthenticated}
                dashboardHref={dashboardHref}
                navItems={navItems}
              />
            </div>
          )}

          <div className='flex items-center gap-2 sm:gap-4'>
            <ModeDropdown />

            {isCheckingAuth ? null : isAuthenticated ? (
              <>
                <IconButton
                  onClick={handleOpenProfileMenu}
                  aria-label='Menu profil pengguna'
                  aria-expanded={isMenuOpen}
                  className={classnames('p-0.5 rounded-full transition-transform', {
                    'ring-2 ring-primary/40': isMenuOpen
                  })}
                >
                  <UserAvatarBadge src={avatarSrc} name={displayName} size={38} />
                </IconButton>

                <Menu
                  anchorEl={anchorEl}
                  open={isMenuOpen}
                  onClose={handleCloseProfileMenu}
                  anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
                  transformOrigin={{ vertical: 'top', horizontal: 'right' }}
                  slotProps={{
                    paper: {
                      className: 'min-w-[250px] mt-2 rounded-xl shadow-lg'
                    }
                  }}
                >
                  <div className='flex items-center gap-3 px-4 py-3'>
                    <UserAvatarBadge src={avatarSrc} name={displayName} size={42} />
                    <div className='flex flex-col min-w-0 flex-1'>
                      <Typography
                        variant='subtitle2'
                        className='font-semibold text-textPrimary truncate'
                      >
                        {displayName}
                      </Typography>
                      {currentUser?.email && (
                        <Typography
                          variant='caption'
                          color='text.secondary'
                          className='truncate'
                        >
                          {currentUser.email}
                        </Typography>
                      )}
                      {roleLabel && (
                        <Chip
                          size='small'
                          variant='tonal'
                          color='primary'
                          label={roleLabel}
                          className='mt-1.5 w-fit h-5 text-[11px]'
                        />
                      )}
                    </div>
                  </div>

                  <Divider />

                  <div className='py-1'>
                    <MenuItem
                      component={Link}
                      href={dashboardHref}
                      onClick={handleCloseProfileMenu}
                      className='gap-2 py-2.5'
                    >
                      <ListItemIcon className='min-w-0'>
                        <i className='tabler-layout-dashboard text-lg text-textSecondary' />
                      </ListItemIcon>
                      <Typography variant='body2' className='font-medium'>
                        Dashboard
                      </Typography>
                    </MenuItem>

                    <MenuItem
                      component={Link}
                      href='/profile'
                      onClick={handleCloseProfileMenu}
                      className='gap-2 py-2.5'
                    >
                      <ListItemIcon className='min-w-0'>
                        <i className='tabler-user text-lg text-textSecondary' />
                      </ListItemIcon>
                      <Typography variant='body2' className='font-medium'>
                        Profil Saya
                      </Typography>
                    </MenuItem>
                  </div>

                  <Divider />

                  <div className='py-1'>
                    <MenuItem onClick={handleLogout} className='gap-2 py-2.5'>
                      <ListItemIcon className='min-w-0'>
                        <i className='tabler-logout text-lg text-error' />
                      </ListItemIcon>
                      <Typography color='error.main' variant='body2' className='font-medium'>
                        Keluar
                      </Typography>
                    </MenuItem>
                  </div>
                </Menu>
              </>
            ) : isBelowLgScreen ? (
              <CustomIconButton
                component={Link}
                variant='contained'
                href='/auth/login'
                color='primary'
                aria-label='Masuk'
              >
                <i className='tabler-login-2 text-xl' />
              </CustomIconButton>
            ) : (
              <Button
                component={Link}
                variant='contained'
                href='/auth/login'
                startIcon={<i className='tabler-login-2 text-xl' />}
                className='whitespace-nowrap'
              >
                Masuk
              </Button>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}

export default Header
