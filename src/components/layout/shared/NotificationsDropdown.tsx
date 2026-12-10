'use client'

import { useRef, useState, useEffect } from 'react'
import type { MouseEvent, ReactNode } from 'react'
import { useRouter } from 'next/navigation'

import IconButton from '@mui/material/IconButton'
import Badge from '@mui/material/Badge'
import Popper from '@mui/material/Popper'
import Fade from '@mui/material/Fade'
import Paper from '@mui/material/Paper'
import ClickAwayListener from '@mui/material/ClickAwayListener'
import Typography from '@mui/material/Typography'
import Chip from '@mui/material/Chip'
import Tooltip from '@mui/material/Tooltip'
import Divider from '@mui/material/Divider'
import Avatar from '@mui/material/Avatar'
import useMediaQuery from '@mui/material/useMediaQuery'
import Button from '@mui/material/Button'
import type { Theme } from '@mui/material/styles'

import classnames from 'classnames'
import PerfectScrollbar from 'react-perfect-scrollbar'

import type { ThemeColor } from '@core/types'
import type { CustomAvatarProps } from '@core/components/mui/Avatar'
import CustomAvatar from '@core/components/mui/Avatar'
import themeConfig from '@configs/themeConfig'
import { useSettings } from '@core/hooks/useSettings'
import { useNotifications } from '@/hooks/useNotifications'
import { getInitials } from '@/utils/getInitials'

export type NotificationsType = {
  id?: string
  title: string
  subtitle: string
  time: string
  read: boolean
  href?: string | null
} & (
  | {
  avatarImage?: string
  avatarIcon?: never
  avatarText?: never
  avatarColor?: never
  avatarSkin?: never
}
  | {
  avatarIcon?: string
  avatarColor?: ThemeColor
  avatarSkin?: CustomAvatarProps['skin']
  avatarImage?: never
  avatarText?: never
}
  | {
  avatarText?: string
  avatarColor?: ThemeColor
  avatarSkin?: CustomAvatarProps['skin']
  avatarImage?: never
  avatarIcon?: never
}
  )

const ScrollWrapper = ({ children, hidden }: { children: ReactNode; hidden: boolean }) => {
  if (hidden) {
    return <div className='overflow-x-hidden bs-full'>{children}</div>
  }

  return (
    <PerfectScrollbar className='bs-full' options={{ wheelPropagation: false, suppressScrollX: true }}>
      {children}
    </PerfectScrollbar>
  )
}

const getAvatar = (
  params: Pick<
    NotificationsType,
    'avatarImage' | 'avatarIcon' | 'title' | 'avatarText' | 'avatarColor' | 'avatarSkin'
  >
) => {
  const { avatarImage, avatarIcon, avatarText, title, avatarColor, avatarSkin } = params

  if (avatarImage) {
    return <Avatar src={avatarImage} />
  } else if (avatarIcon) {
    return (
      <CustomAvatar color={avatarColor} skin={avatarSkin || 'light-static'}>
        <i className={avatarIcon} />
      </CustomAvatar>
    )
  } else {
    return (
      <CustomAvatar color={avatarColor} skin={avatarSkin || 'light-static'}>
        {avatarText || getInitials(title)}
      </CustomAvatar>
    )
  }
}

const NotificationDropdown = ({
                                notifications = [],
                                pollIntervalMs = 15000
                              }: {
  notifications?: NotificationsType[]
  pollIntervalMs?: number
}) => {
  const [open, setOpen] = useState(false)
  const router = useRouter()

  const anchorRef = useRef<HTMLButtonElement>(null)
  const ref = useRef<HTMLDivElement | null>(null)

  const hidden = useMediaQuery((theme: Theme) => theme.breakpoints.down('lg'))
  const isSmallScreen = useMediaQuery((theme: Theme) => theme.breakpoints.down('sm'))
  const { settings } = useSettings()

  const {
    notifications: notificationsState,
    unreadCount,
    allRead,
    setNotificationRead,
    removeNotification,
    toggleReadAll
  } = useNotifications({
    initialNotifications: notifications,
    pollIntervalMs,
    isDropdownOpen: open
  })

  const handleClose = () => {
    setOpen(false)
  }

  const handleToggle = () => {
    setOpen(prevOpen => !prevOpen)
  }

  const handleNotificationItemClick = (notification: NotificationsType, index: number) => {
    void setNotificationRead(index, true)
    setOpen(false)

    if (notification.href) {
      router.push(notification.href)
    }
  }

  const handleReadClick = (event: MouseEvent<HTMLElement>, value: boolean, index: number) => {
    event.stopPropagation()
    void setNotificationRead(index, value)
  }

  const handleRemoveClick = (event: MouseEvent<HTMLElement>, index: number) => {
    event.stopPropagation()
    void removeNotification(index)
  }

  useEffect(() => {
    const adjustPopoverHeight = () => {
      if (ref.current) {
        const availableHeight = window.innerHeight - 100
        ref.current.style.height = `${Math.min(availableHeight, 550)}px`
      }
    }

    window.addEventListener('resize', adjustPopoverHeight)
    return () => window.removeEventListener('resize', adjustPopoverHeight)
  }, [])

  return (
    <>
      <IconButton ref={anchorRef} onClick={handleToggle} className='text-textPrimary'>
        <Badge
          color='error'
          className='cursor-pointer'
          variant='dot'
          overlap='circular'
          invisible={unreadCount === 0}
          sx={{
            '& .MuiBadge-dot': {
              top: 6,
              right: 5,
              boxShadow: 'var(--mui-palette-background-paper) 0px 0px 0px 2px'
            }
          }}
          anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
        >
          <i className='tabler-bell' />
        </Badge>
      </IconButton>

      <Popper
        open={open}
        transition
        disablePortal
        placement='bottom-end'
        ref={ref}
        anchorEl={anchorRef.current}
        {...(isSmallScreen
          ? {
            className: 'is-full !mbs-3 z-[1] max-bs-[550px] bs-[550px]',
            modifiers: [
              {
                name: 'preventOverflow',
                options: {
                  padding: themeConfig.layoutPadding
                }
              }
            ]
          }
          : { className: 'is-96 !mbs-3 z-[1] max-bs-[550px] bs-[550px]' })}
      >
        {({ TransitionProps, placement }) => (
          <Fade
            {...TransitionProps}
            style={{ transformOrigin: placement === 'bottom-end' ? 'right top' : 'left top' }}
          >
            <Paper
              className={classnames(
                'bs-full',
                settings.skin === 'bordered' ? 'border shadow-none' : 'shadow-lg'
              )}
            >
              <ClickAwayListener onClickAway={handleClose}>
                <div className='bs-full flex flex-col'>
                  <div className='flex items-center justify-between plb-3.5 pli-4 is-full gap-2'>
                    <Typography variant='h6' className='flex-auto'>
                      Notifikasi
                    </Typography>
                    {unreadCount > 0 && (
                      <Chip
                        size='small'
                        variant='tonal'
                        color='primary'
                        label={`${unreadCount} Baru`}
                      />
                    )}
                    {notificationsState.length > 0 && (
                      <Tooltip
                        title={allRead ? 'Tandai semua belum dibaca' : 'Tandai semua dibaca'}
                        placement={placement === 'bottom-end' ? 'left' : 'right'}
                        slotProps={{
                          popper: {
                            sx: {
                              '& .MuiTooltip-tooltip': {
                                transformOrigin:
                                  placement === 'bottom-end'
                                    ? 'right center !important'
                                    : 'right center !important'
                              }
                            }
                          }
                        }}
                      >
                        <IconButton
                          size='small'
                          onClick={() => void toggleReadAll()}
                          className='text-textPrimary'
                        >
                          <i className={allRead ? 'tabler-mail' : 'tabler-mail-opened'} />
                        </IconButton>
                      </Tooltip>
                    )}
                  </div>
                  <Divider />
                  <ScrollWrapper hidden={hidden}>
                    {notificationsState.length === 0 ? (
                      <div className='flex items-center justify-center bs-full p-6 text-center'>
                        <Typography variant='body2' color='text.secondary'>
                          Belum ada notifikasi.
                        </Typography>
                      </div>
                    ) : (
                      notificationsState.map((notification, index) => {
                        const {
                          title,
                          subtitle,
                          time,
                          read,
                          href,
                          avatarImage,
                          avatarIcon,
                          avatarText,
                          avatarColor,
                          avatarSkin
                        } = notification

                        return (
                          <div
                            key={notification.id ?? index}
                            className={classnames(
                              'flex plb-3 pli-4 gap-3 cursor-pointer hover:bg-actionHover group',
                              {
                                'border-be': index !== notificationsState.length - 1
                              }
                            )}
                            onClick={() => handleNotificationItemClick(notification, index)}
                          >
                            {getAvatar({
                              avatarImage,
                              avatarIcon,
                              title,
                              avatarText,
                              avatarColor,
                              avatarSkin
                            })}
                            <div className='flex flex-col flex-auto min-is-0'>
                              <Typography
                                variant='body2'
                                className='font-medium mbe-1'
                                color='text.primary'
                              >
                                {title}
                              </Typography>
                              <Typography variant='caption' color='text.secondary' className='mbe-2'>
                                {subtitle}
                              </Typography>
                              <div className='flex items-center justify-between gap-2'>
                                <Typography variant='caption' color='text.disabled'>
                                  {time}
                                </Typography>
                                {href && (
                                  <Typography
                                    variant='caption'
                                    color='primary.main'
                                    className='font-medium'
                                  >
                                    Buka halaman →
                                  </Typography>
                                )}
                              </div>
                            </div>
                            <div className='flex flex-col items-end gap-2'>
                              <Badge
                                variant='dot'
                                color={read ? 'secondary' : 'primary'}
                                onClick={e => handleReadClick(e, !read, index)}
                                className={classnames('mbs-1 mie-1', {
                                  'invisible group-hover:visible': read
                                })}
                              />
                              <i
                                className='tabler-x text-xl invisible group-hover:visible'
                                onClick={e => handleRemoveClick(e, index)}
                              />
                            </div>
                          </div>
                        )
                      })
                    )}
                  </ScrollWrapper>
                  <Divider />
                  <div className='p-4'>
                    <Button fullWidth variant='contained' size='small' onClick={handleClose}>
                      Tutup Panel Notifikasi
                    </Button>
                  </div>
                </div>
              </ClickAwayListener>
            </Paper>
          </Fade>
        )}
      </Popper>
    </>
  )
}

export default NotificationDropdown
