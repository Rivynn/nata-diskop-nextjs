
'use client'

// React Imports
import { useCallback, useEffect, useRef, useState } from 'react'
import type { MouseEvent } from 'react'

// Next Imports
import { usePathname, useRouter } from 'next/navigation'

// MUI Imports
import { styled } from '@mui/material/styles'
import Badge from '@mui/material/Badge'
import Avatar from '@mui/material/Avatar'
import Popper from '@mui/material/Popper'
import Fade from '@mui/material/Fade'
import Paper from '@mui/material/Paper'
import ClickAwayListener from '@mui/material/ClickAwayListener'
import MenuList from '@mui/material/MenuList'
import Typography from '@mui/material/Typography'
import Divider from '@mui/material/Divider'
import MenuItem from '@mui/material/MenuItem'
import Button from '@mui/material/Button'

// Hook Imports
import { useSettings } from '@core/hooks/useSettings'

export interface CurrentUserInfo {
  id?: string
  fullName?: string | null
  email?: string | null
  avatarUrl?: string | null
  phoneNumber?: string | null
  role?: string | null
  panel?: string | null
  roleLabel?: string | null
}

interface UserDropdownProps {
  user?: CurrentUserInfo | null
  profileApiUrl?: string
}

type MeApiResponse = {
  success?: boolean
  data?: CurrentUserInfo
}

// Styled component for online indicator
const BadgeContentSpan = styled('span')({
  width: 8,
  height: 8,
  borderRadius: '50%',
  cursor: 'pointer',
  backgroundColor: 'var(--mui-palette-success-main)',
  boxShadow: '0 0 0 2px var(--mui-palette-background-paper)'
})

const UserDropdown = ({
                        user,
                        profileApiUrl = '/api/auth/me'
                      }: UserDropdownProps) => {
  // States
  const [open, setOpen] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)
  const [profile, setProfile] = useState<CurrentUserInfo | null>(
    user ?? null
  )

  // Refs
  const anchorRef = useRef<HTMLDivElement>(null)

  // Hooks
  const router = useRouter()
  const pathname = usePathname()
  const { settings } = useSettings()
  const roleUpper = (profile?.role || user?.role || profile?.panel || user?.panel || '').toUpperCase()
  const isParticipant =
    Boolean(pathname?.startsWith('/participant')) ||
    roleUpper === 'PARTICIPANT' ||
    roleUpper === 'PESERTA'
  const isTrainer =
    Boolean(pathname?.startsWith('/trainer')) ||
    roleUpper === 'TRAINER' ||
    roleUpper === 'PELATIH'
  const isVendor =
    Boolean(pathname?.startsWith('/vendor')) ||
    roleUpper === 'VENDOR'
  const panelPrefix = pathname?.startsWith('/staff')
    ? '/staff'
    : isVendor
      ? '/vendor'
      : isTrainer
        ? '/trainer'
        : isParticipant
          ? '/participant'
          : '/admin'

  useEffect(() => {
    if (user) {
      setProfile(prev => ({ ...prev, ...user }))
    }
  }, [user])

  const fetchCurrentUser = useCallback(async () => {
    try {
      const response = await fetch(profileApiUrl, {
        method: 'GET',
        headers: {
          Accept: 'application/json'
        },
        cache: 'no-store'
      })

      const contentType =
        response.headers.get('content-type') || ''

      if (!contentType.includes('application/json')) return

      const json = (await response.json()) as MeApiResponse

      if (response.ok && json.success && json.data) {
        setProfile(prev => ({
          ...prev,
          ...json.data,
          avatarUrl:
            json.data?.avatarUrl ??
            prev?.avatarUrl ??
            null
        }))
      }
    } catch (error) {
      console.error(
        'Gagal memuat profil user dropdown:',
        error
      )
    }
  }, [profileApiUrl])

  useEffect(() => {
    fetchCurrentUser()

    const handleSync = () => {
      fetchCurrentUser()
    }

    window.addEventListener('focus', handleSync)
    window.addEventListener('profile:updated', handleSync)

    return () => {
      window.removeEventListener('focus', handleSync)
      window.removeEventListener('profile:updated', handleSync)
    }
  }, [fetchCurrentUser])

  const handleDropdownOpen = () => {
    setOpen(prev => {
      const next = !prev

      if (next) {
        fetchCurrentUser()
      }

      return next
    })
  }

  const handleDropdownClose = (
    event?: MouseEvent<HTMLLIElement> | MouseEvent | TouchEvent,
    url?: string
  ) => {
    if (url) {
      router.push(url)
    }

    if (
      anchorRef.current &&
      anchorRef.current.contains(event?.target as HTMLElement)
    ) {
      return
    }

    setOpen(false)
  }

  const handleUserLogout = async () => {
    if (loggingOut) return

    setLoggingOut(true)

    try {
      const response = await fetch('/api/auth/logout', {
        method: 'POST'
      })

      if (!response.ok) {
        console.error('Gagal logout:', response.status)
      }

      setOpen(false)
      router.push('/auth/login')
      router.refresh()
    } catch (error) {
      console.error('Error saat logout:', error)
    } finally {
      setLoggingOut(false)
    }
  }

  const activeUser = profile ?? user
  const displayName =
    activeUser?.fullName?.trim() || 'Pengguna'
  const displayEmail =
    activeUser?.email?.trim() || 'Email belum tersedia'
  const displayAvatar =
    activeUser?.avatarUrl?.trim() || ''

  return (
    <>
      {/* Header Avatar */}
      <Badge
        ref={anchorRef}
        overlap='circular'
        badgeContent={
          <BadgeContentSpan onClick={handleDropdownOpen} />
        }
        anchorOrigin={{
          vertical: 'bottom',
          horizontal: 'right'
        }}
        className='mis-2'
      >
        <Avatar
          key={displayAvatar || 'header-avatar-fallback'}
          ref={anchorRef}
          alt={displayName}
          src={displayAvatar}
          imgProps={{
            referrerPolicy: 'no-referrer'
          }}
          onClick={handleDropdownOpen}
          className='cursor-pointer bs-[38px] is-[38px]'
        />
      </Badge>

      {/* User Dropdown */}
      <Popper
        open={open}
        transition
        disablePortal
        placement='bottom-end'
        anchorEl={anchorRef.current}
        className='min-is-[268px] !mbs-3 z-[1]'
      >
        {({ TransitionProps, placement }) => (
          <Fade
            {...TransitionProps}
            style={{
              transformOrigin:
                placement === 'bottom-end'
                  ? 'right top'
                  : 'left top'
            }}
          >
            <Paper
              className={
                settings.skin === 'bordered'
                  ? 'border shadow-none'
                  : 'shadow-lg'
              }
            >
              <ClickAwayListener
                onClickAway={e =>
                  handleDropdownClose(e as MouseEvent | TouchEvent)
                }
              >
                <MenuList>
                  {/* User Information */}
                  <div
                    className='flex flex-col gap-2 plb-3 pli-4'
                    tabIndex={-1}
                  >
                    <div className='flex items-center gap-3'>
                      {/* Avatar with Online Indicator */}
                      <Badge
                        overlap='circular'
                        badgeContent={<BadgeContentSpan />}
                        anchorOrigin={{
                          vertical: 'bottom',
                          horizontal: 'right'
                        }}
                        className='shrink-0'
                      >
                        <Avatar
                          key={
                            displayAvatar
                              ? `menu-${displayAvatar}`
                              : 'menu-avatar-fallback'
                          }
                          alt={displayName}
                          src={displayAvatar}
                          imgProps={{
                            referrerPolicy: 'no-referrer'
                          }}
                          className='bs-[44px] is-[44px]'
                          sx={{
                            border: theme =>
                              `2px solid ${theme.palette.primary.light}`
                          }}
                        />
                      </Badge>

                      {/* User Name and Email */}
                      <div className='flex min-w-0 flex-1 flex-col'>
                        <Typography
                          className='truncate font-semibold'
                          color='text.primary'
                        >
                          {displayName}
                        </Typography>

                        <Typography
                          variant='caption'
                          color='text.secondary'
                          className='truncate'
                        >
                          {displayEmail}
                        </Typography>
                      </div>
                    </div>
                  </div>

                  <Divider className='mlb-1' />

                  {/* Profile */}
                  <MenuItem
                    className='mli-2 gap-3'
                    onClick={e =>
                      handleDropdownClose(e, `${panelPrefix}/account`)
                    }
                  >
                    <i className='tabler-user' />
                    <Typography color='text.primary'>
                      Profil Saya
                    </Typography>
                  </MenuItem>

                  {/* Face Registration (Khusus Peserta - Opsional) */}
                  {isParticipant && (
                    <MenuItem
                      className='mli-2 gap-3'
                      onClick={e =>
                        handleDropdownClose(
                          e,
                          '/participant/account/settings?tab=faceId'
                        )
                      }
                    >
                      <i className='tabler-face-id text-primary' />
                      <div className='flex flex-col'>
                        <Typography color='text.primary' className='leading-tight'>
                          Registrasi Wajah
                        </Typography>
                        <Typography variant='caption' color='text.secondary'>
                          Opsional • Face ID Absensi
                        </Typography>
                      </div>
                    </MenuItem>
                  )}

                  {!isTrainer && (
                    <MenuItem
                      className='mli-2 gap-3'
                      onClick={e =>
                        handleDropdownClose(
                          e,
                          `${panelPrefix}/account/settings`
                        )
                      }
                    >
                      <i className='tabler-settings' />
                      <Typography color='text.primary'>
                        Pengaturan Akun
                      </Typography>
                    </MenuItem>
                  )}

                  {!isTrainer && (
                    <MenuItem
                      className='mli-2 gap-3'
                      onClick={e =>
                        handleDropdownClose(
                          e,
                          `${panelPrefix}/account/change-password`
                        )
                      }
                    >
                      <i className='tabler-key' />
                      <Typography color='text.primary'>
                        Ubah Password
                      </Typography>
                    </MenuItem>
                  )}

                  {!isTrainer && (
                    <MenuItem
                      className='mli-2 gap-3'
                      onClick={e =>
                        handleDropdownClose(
                          e,
                          `${panelPrefix}/account/settings?tab=security`
                        )
                      }
                    >
                      <i className='tabler-devices' />
                      <Typography color='text.primary'>
                        Perangkat &amp; Sesi
                      </Typography>
                    </MenuItem>
                  )}

                  {!isTrainer && (
                    <MenuItem
                      className='mli-2 gap-3'
                      onClick={e =>
                        handleDropdownClose(e, `${panelPrefix}/help`)
                      }
                    >
                      <i className='tabler-help-circle' />
                      <Typography color='text.primary'>
                        Pusat Bantuan
                      </Typography>
                    </MenuItem>
                  )}

                  <Divider className='mlb-1' />

                  {/* Logout */}
                  <div className='flex items-center plb-2 pli-3'>
                    <Button
                      fullWidth
                      variant='contained'
                      color='error'
                      size='small'
                      disabled={loggingOut}
                      endIcon={<i className='tabler-logout' />}
                      onClick={handleUserLogout}
                      sx={{
                        '& .MuiButton-endIcon': {
                          marginInlineStart: 1.5
                        }
                      }}
                    >
                      {loggingOut ? 'Keluar...' : 'Keluar'}
                    </Button>
                  </div>
                </MenuList>
              </ClickAwayListener>
            </Paper>
          </Fade>
        )}
      </Popper>
    </>
  )
}

export default UserDropdown
