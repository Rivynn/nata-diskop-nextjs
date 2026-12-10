'use client'

import { useCallback, useEffect, useState } from 'react'

// MUI Imports
import Card from '@mui/material/Card'
import CardHeader from '@mui/material/CardHeader'
import CardContent from '@mui/material/CardContent'
import Typography from '@mui/material/Typography'
import TimelineItem from '@mui/lab/TimelineItem'
import TimelineSeparator from '@mui/lab/TimelineSeparator'
import TimelineConnector from '@mui/lab/TimelineConnector'
import TimelineContent from '@mui/lab/TimelineContent'
import TimelineDot from '@mui/lab/TimelineDot'
import Skeleton from '@mui/material/Skeleton'
import { styled } from '@mui/material/styles'
import MuiTimeline from '@mui/lab/Timeline'
import type { TimelineProps } from '@mui/lab/Timeline'

// Component Imports
import CustomAvatar from '@core/components/mui/Avatar'

type DotColor = 'primary' | 'success' | 'warning' | 'info' | 'secondary' | 'error'

type ActivityLogItem = {
  id: string
  action: string
  module: string
  description: string
  metadata: unknown
  ipAddress: string | null
  userAgent: string | null
  createdAt: string
}

type ActivityLogsApiResponse = {
  success?: boolean
  data?: {
    userFullName?: string
    userAvatarUrl?: string | null
    items?: ActivityLogItem[]
  }
}

const Timeline = styled(MuiTimeline)<TimelineProps>({
  '& .MuiTimelineItem-root': {
    '&:before': {
      display: 'none'
    }
  }
})

const formatRelativeTime = (isoDate: string): string => {
  const target = new Date(isoDate)

  if (Number.isNaN(target.getTime())) return '-'

  const diffSec = Math.max(0, Math.floor((Date.now() - target.getTime()) / 1000))
  const diffMin = Math.floor(diffSec / 60)
  const diffHours = Math.floor(diffMin / 60)
  const diffDays = Math.floor(diffHours / 24)

  if (diffSec < 60) return 'Baru saja'
  if (diffMin < 60) return `${diffMin} menit lalu`
  if (diffHours < 24) return `${diffHours} jam lalu`
  if (diffDays === 1) return 'Kemarin'
  if (diffDays < 7) return `${diffDays} hari lalu`
  if (diffDays < 30) {
    const weeks = Math.floor(diffDays / 7)

    return `${weeks} minggu lalu`
  }

  return new Intl.DateTimeFormat('id-ID', {
    month: 'long',
    year: 'numeric'
  }).format(target)
}

const parseDeviceName = (userAgent?: string | null): string => {
  if (!userAgent) return 'Perangkat Web'
  const ua = userAgent.toLowerCase()

  if (ua.includes('windows')) return 'Windows PC'
  if (ua.includes('macintosh') || ua.includes('mac os')) return 'macOS'
  if (ua.includes('android')) return 'Android'
  if (ua.includes('iphone') || ua.includes('ipad') || ua.includes('ios')) return 'iOS'
  if (ua.includes('linux')) return 'Linux'

  return 'Browser Web'
}

type RowStyleType = 'doc' | 'avatar' | 'icon' | 'device'

type MappedActivity = {
  title: string
  timeLabel: string
  description: string
  color: DotColor
  rowType: RowStyleType
  docName?: string
  iconClass?: string
  metaTitle?: string
  metaSubtitle?: string
}

const mapLogToRow = (
  item: ActivityLogItem,
  userFullName: string,
  userAvatarUrl: string | null
): MappedActivity => {
  const act = item.action.toUpperCase()
  const mod = item.module.toUpperCase()
  const metaObj =
    item.metadata && typeof item.metadata === 'object'
      ? (item.metadata as Record<string, unknown>)
      : null

  const timeLabel = formatRelativeTime(item.createdAt)

  if (act.includes('LOGIN_SUCCESS') || act === 'AUTH_LOGIN') {
    return {
      title: 'Login berhasil',
      timeLabel,
      description: item.description,
      color: 'primary',
      rowType: 'device',
      iconClass: 'tabler-login-2',
      metaTitle: parseDeviceName(item.userAgent),
      metaSubtitle: item.ipAddress || 'Banjarbaru, Kalimantan Selatan'
    }
  }

  if (act.includes('LOGIN_FAILED') || act.includes('BLOCKED')) {
    return {
      title: 'Login gagal terdeteksi',
      timeLabel,
      description: item.description,
      color: 'error',
      rowType: 'device',
      iconClass: 'tabler-shield-x',
      metaTitle: parseDeviceName(item.userAgent),
      metaSubtitle: item.ipAddress || 'Sesi ditolak'
    }
  }

  if (act.includes('LOGOUT')) {
    return {
      title: 'Keluar dari sesi',
      timeLabel,
      description: item.description,
      color: 'secondary',
      rowType: 'icon',
      iconClass: 'tabler-logout',
      metaTitle: 'Sesi Akun'
    }
  }

  if (act.includes('PASSWORD') || mod === 'SECURITY') {
    return {
      title: 'Kata sandi diubah',
      timeLabel,
      description: item.description,
      color: 'warning',
      rowType: 'icon',
      iconClass: 'tabler-lock',
      metaTitle: 'Keamanan Akun'
    }
  }

  if (act.includes('SIGNATURE') || mod === 'SIGNATURE') {
    const fileName =
      typeof metaObj?.fileName === 'string' && metaObj.fileName.trim()
        ? metaObj.fileName.trim()
        : typeof metaObj?.version === 'number' || typeof metaObj?.version === 'string'
          ? `signature-v${metaObj.version}.pdf`
          : 'signature.pdf'

    return {
      title: 'Tanda tangan diperbarui',
      timeLabel,
      description: item.description,
      color: 'info',
      rowType: 'doc',
      docName: fileName
    }
  }

  if (act.includes('AVATAR') || act.includes('PHOTO')) {
    return {
      title: 'Foto profil diperbarui',
      timeLabel,
      description: item.description,
      color: 'info',
      rowType: 'avatar',
      metaTitle: userFullName
    }
  }

  if (mod === 'PROFILE' || act.includes('PROFILE')) {
    const updatedFields = Array.isArray(metaObj?.updatedFields)
      ? metaObj.updatedFields.filter((f): f is string => typeof f === 'string')
      : []

    if (updatedFields.length === 1 && updatedFields[0] === 'avatarUrl') {
      return {
        title: 'Foto profil diperbarui',
        timeLabel,
        description: item.description,
        color: 'info',
        rowType: 'avatar',
        metaTitle: userFullName
      }
    }

    return {
      title: 'Profil diperbarui',
      timeLabel,
      description: item.description,
      color: 'success',
      rowType: 'avatar',
      metaTitle: userFullName
    }
  }

  if (mod === 'INTEGRATION' || act.includes('INTEGRATION')) {
    return {
      title: 'Pengaturan notifikasi diperbarui',
      timeLabel,
      description: item.description,
      color: 'info',
      rowType: 'icon',
      iconClass: 'tabler-bell',
      metaTitle: 'Integrasi Sistem'
    }
  }

  return {
    title: act
      .toLowerCase()
      .replace(/_/g, ' ')
      .replace(/\b\w/g, char => char.toUpperCase()),
    timeLabel,
    description: item.description,
    color: 'success',
    rowType: 'icon',
    iconClass: 'tabler-building-community',
    metaTitle: item.module || 'DISKOP Banjarbaru'
  }
}

const ActivityTimeline = () => {
  const [items, setItems] = useState<ActivityLogItem[]>([])
  const [userFullName, setUserFullName] = useState('Pengguna')
  const [userAvatarUrl, setUserAvatarUrl] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const fetchLogs = useCallback(async () => {
    try {
      const response = await fetch('/api/account/activity-logs', {
        method: 'GET',
        headers: { Accept: 'application/json' },
        cache: 'no-store'
      })

      const contentType = response.headers.get('content-type') || ''

      if (!contentType.includes('application/json')) return

      const json = (await response.json()) as ActivityLogsApiResponse

      if (response.ok && json.success && json.data) {
        setItems(json.data.items ?? [])
        if (json.data.userFullName) {
          setUserFullName(json.data.userFullName)
        }
        setUserAvatarUrl(json.data.userAvatarUrl ?? null)
      }
    } catch (error) {
      console.error('Failed to fetch activity logs:', error)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchLogs()

    const handleSync = () => {
      fetchLogs()
    }

    window.addEventListener('focus', handleSync)
    window.addEventListener('profile:updated', handleSync)

    return () => {
      window.removeEventListener('focus', handleSync)
      window.removeEventListener('profile:updated', handleSync)
    }
  }, [fetchLogs])

  return (
    <Card>
      <CardHeader
        title='Log Aktivitas'
        avatar={<i className='tabler-chart-bar text-textSecondary' />}
        titleTypographyProps={{ variant: 'h5' }}
      />

      <CardContent
        sx={{
          height: 650,
          overflowY: 'auto',
          overflowX: 'hidden',
          '&::-webkit-scrollbar': {
            width: 6
          },
          '&::-webkit-scrollbar-thumb': {
            borderRadius: 10,
            backgroundColor: 'var(--mui-palette-divider)'
          },
          '&::-webkit-scrollbar-track': {
            backgroundColor: 'transparent'
          },
          scrollbarWidth: 'thin',
          scrollbarColor: 'var(--mui-palette-divider) transparent'
        }}
      >
        {isLoading && items.length === 0 ? (
          <div className='flex flex-col gap-4'>
            {Array.from({ length: 5 }).map((_, idx) => (
              <Skeleton key={idx} variant='rounded' height={72} />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className='flex flex-col items-center justify-center h-full text-center py-10 gap-2'>
            <Typography className='text-textPrimary font-medium'>
              Belum ada log aktivitas
            </Typography>
            <Typography variant='caption'>
              Aktivitas akun akan tampil di sini setelah tercatat.
            </Typography>
          </div>
        ) : (
          <Timeline>
            {items.map((item, index) => {
              const row = mapLogToRow(item, userFullName, userAvatarUrl)
              const isLast = index === items.length - 1

              return (
                <TimelineItem key={item.id}>
                  <TimelineSeparator>
                    <TimelineDot color={row.color} />
                    {!isLast && <TimelineConnector />}
                  </TimelineSeparator>

                  <TimelineContent>
                    <div className='flex items-center justify-between flex-wrap gap-x-4 pbe-[7px]'>
                      <Typography className='text-textPrimary font-medium'>
                        {row.title}
                      </Typography>

                      <Typography variant='caption'>
                        {row.timeLabel}
                      </Typography>
                    </div>

                    <Typography className='mbe-2'>
                      {row.description}
                    </Typography>

                    {row.rowType === 'doc' && (
                      <div className='flex'>
                        <div className='flex gap-2.5 items-center pli-2.5 bg-actionHover plb-[0.3125rem] rounded'>
                          <img
                            alt={row.docName || 'document.pdf'}
                            src='/images/icons/pdf-document.png'
                            className='bs-5'
                          />

                          <Typography className='font-medium'>
                            {row.docName || 'document.pdf'}
                          </Typography>
                        </div>
                      </div>
                    )}

                    {row.rowType === 'avatar' && (
                      <div className='flex items-center gap-2'>
                        <CustomAvatar
                          src={userAvatarUrl || '/images/avatars/1.png'}
                          skin='light'
                          size={24}
                          color='primary'
                        />

                        <Typography variant='body2'>
                          {row.metaTitle || userFullName}
                        </Typography>
                      </div>
                    )}

                    {row.rowType === 'icon' && (
                      <div className='flex items-center gap-2'>
                        <CustomAvatar
                          skin='light'
                          color={row.color}
                          size={24}
                        >
                          <i className={row.iconClass || 'tabler-lock'} />
                        </CustomAvatar>

                        <Typography variant='body2'>
                          {row.metaTitle || item.module}
                        </Typography>
                      </div>
                    )}

                    {row.rowType === 'device' && (
                      <div className='flex items-center gap-2'>
                        <CustomAvatar
                          skin='light'
                          color={row.color}
                          size={24}
                        >
                          <i className={row.iconClass || 'tabler-device-laptop'} />
                        </CustomAvatar>

                        <div>
                          <Typography variant='body2' className='font-medium'>
                            {row.metaTitle || 'Perangkat Web'}
                          </Typography>

                          {row.metaSubtitle && (
                            <Typography variant='caption'>
                              {row.metaSubtitle}
                            </Typography>
                          )}
                        </div>
                      </div>
                    )}
                  </TimelineContent>
                </TimelineItem>
              )
            })}
          </Timeline>
        )}
      </CardContent>
    </Card>
  )
}

export default ActivityTimeline
