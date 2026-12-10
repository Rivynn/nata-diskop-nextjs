'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'

import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import IconButton from '@mui/material/IconButton'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'
import { styled } from '@mui/material/styles'

import TimelineDot from '@mui/lab/TimelineDot'
import TimelineItem from '@mui/lab/TimelineItem'
import TimelineContent from '@mui/lab/TimelineContent'
import TimelineSeparator from '@mui/lab/TimelineSeparator'
import TimelineConnector from '@mui/lab/TimelineConnector'
import MuiTimeline from '@mui/lab/Timeline'
import type { TimelineProps } from '@mui/lab/Timeline'

import CustomAvatar from '@core/components/mui/Avatar'
import type { UseInstructorDetailsReturn } from '@/hooks/instructor/useInstructorDetails'

const Timeline = styled(MuiTimeline)<TimelineProps>({
  paddingLeft: 0,
  paddingRight: 0,
  paddingTop: 0,
  paddingBottom: 0,

  '& .MuiTimelineItem-root': {
    width: '100%',

    '&:before': {
      display: 'none'
    }
  }
})

type Props = {
  instructorId?: string
  detailsState?: UseInstructorDetailsReturn
}

type ActivityCategory =
  | 'login'
  | 'logout'
  | 'profile'
  | 'training'
  | 'material'
  | 'evaluation'
  | 'certificate'
  | 'security'
  | 'general'

type ActivityColor = 'primary' | 'success' | 'info' | 'warning' | 'error'

type ActivityItem = {
  id: string
  title: string
  description: string
  module: string
  time: string
  date: string
  category: ActivityCategory
  color: ActivityColor
  attachment?: {
    name: string
    url?: string
    type: 'pdf' | 'image'
  }
  training?: {
    name: string
  }
}

type RawActivityLog = {
  id?: string | number
  title?: string
  activity?: string
  action?: string
  description?: string
  module?: string
  createdAt?: string
  date?: string
  time?: string
  targetType?: string | null
  targetName?: string | null
  metadata?: Record<string, unknown> | null
}

const detectCategoryAndColor = (
  rawModule?: string,
  rawAction?: string,
  rawTitle?: string
): { category: ActivityCategory; color: ActivityColor } => {
  const hay = `${rawModule || ''} ${rawAction || ''} ${rawTitle || ''}`.toLowerCase()

  if (hay.includes('logout') || hay.includes('keluar')) {
    return { category: 'logout', color: 'error' }
  }
  if (hay.includes('login') || hay.includes('masuk')) {
    return { category: 'login', color: 'success' }
  }
  if (hay.includes('password') || hay.includes('kata sandi') || hay.includes('keamanan') || hay.includes('session')) {
    return { category: 'security', color: 'warning' }
  }
  if (hay.includes('sertifikat') || hay.includes('certif') || hay.includes('kompetensi')) {
    return { category: 'certificate', color: 'success' }
  }
  if (hay.includes('materi') || hay.includes('material') || hay.includes('modul')) {
    return { category: 'material', color: 'info' }
  }
  if (hay.includes('evaluasi') || hay.includes('penilaian') || hay.includes('rating')) {
    return { category: 'evaluation', color: 'warning' }
  }
  if (hay.includes('pelatihan') || hay.includes('training') || hay.includes('sesi')) {
    return { category: 'training', color: 'primary' }
  }
  if (hay.includes('profil') || hay.includes('profile') || hay.includes('keahlian') || hay.includes('dokumen')) {
    return { category: 'profile', color: 'info' }
  }

  return { category: 'general', color: 'primary' }
}

const formatDatePart = (isoOrDate?: string) => {
  if (!isoOrDate) return '-'
  const d = new Date(isoOrDate)
  if (Number.isNaN(d.getTime())) return isoOrDate
  return d.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  })
}

const formatTimePart = (isoOrDate?: string) => {
  if (!isoOrDate) return ''
  const d = new Date(isoOrDate)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  })
}

const mapRawLogsToItems = (logs: RawActivityLog[]): ActivityItem[] => {
  return logs.map((log, idx) => {
    const title = log.title || log.activity || log.action || 'Aktivitas Pelatih'
    const moduleName = log.module || 'Umum'
    const { category, color } = detectCategoryAndColor(moduleName, log.action, title)

    const meta = log.metadata && typeof log.metadata === 'object' ? log.metadata : {}
    const trainingName =
      typeof meta.trainingName === 'string'
        ? meta.trainingName
        : log.targetType?.toLowerCase().includes('training') && log.targetName
          ? log.targetName
          : undefined

    const attachmentName =
      typeof meta.fileName === 'string'
        ? meta.fileName
        : typeof meta.attachmentName === 'string'
          ? meta.attachmentName
          : undefined

    const attachmentUrl =
      typeof meta.fileUrl === 'string'
        ? meta.fileUrl
        : typeof meta.attachmentUrl === 'string'
          ? meta.attachmentUrl
          : undefined

    const isImage =
      typeof meta.mimeType === 'string' && meta.mimeType.startsWith('image/')

    return {
      id: String(log.id ?? `act-${idx}`),
      title,
      description: log.description || '-',
      module: moduleName,
      date: log.date || formatDatePart(log.createdAt),
      time: log.time || formatTimePart(log.createdAt),
      category,
      color,
      ...(trainingName ? { training: { name: trainingName } } : {}),
      ...(attachmentName
        ? {
          attachment: {
            name: attachmentName,
            url: attachmentUrl,
            type: isImage ? 'image' : 'pdf'
          }
        }
        : {})
    }
  })
}

const ActivityTimeline = ({ instructorId, detailsState }: Props) => {
  const initialLogs = useMemo((): ActivityItem[] => {
    const detail = detailsState?.detail as
      | { activityLogs?: RawActivityLog[]; activities?: RawActivityLog[] }
      | null
      | undefined
    const list = detail?.activityLogs ?? detail?.activities ?? []
    return Array.isArray(list) ? mapRawLogsToItems(list) : []
  }, [detailsState?.detail])

  const [items, setItems] = useState<ActivityItem[]>(initialLogs)
  const [refreshing, setRefreshing] = useState(false)

  useEffect(() => {
    setItems(initialLogs)
  }, [initialLogs])

  const handleRefresh = useCallback(async () => {
    setRefreshing(true)
    try {
      if (detailsState?.refetch) {
        await detailsState.refetch()
      } else if (instructorId) {
        const res = await fetch(
          `/api/admin/instructors/${encodeURIComponent(instructorId)}`,
          { cache: 'no-store', credentials: 'include' }
        )
        const json = await res.json().catch(() => null)
        const logs = json?.data?.activityLogs ?? json?.data?.activities ?? []
        if (Array.isArray(logs)) {
          setItems(mapRawLogsToItems(logs))
        }
      }
    } finally {
      setRefreshing(false)
    }
  }, [detailsState, instructorId])

  const getIcon = (category: ActivityCategory) => {
    switch (category) {
      case 'login':
        return 'tabler-login'
      case 'logout':
        return 'tabler-logout'
      case 'profile':
        return 'tabler-user-edit'
      case 'training':
        return 'tabler-school'
      case 'material':
        return 'tabler-file-upload'
      case 'evaluation':
        return 'tabler-message-star'
      case 'certificate':
        return 'tabler-certificate'
      case 'security':
        return 'tabler-shield-lock'
      default:
        return 'tabler-history'
    }
  }

  return (
    <Card>
      <CardContent className='flex flex-col gap-6'>
        {/* Header */}
        <div className='flex flex-wrap items-center justify-between gap-4'>
          <div className='flex items-center gap-3'>
            <CustomAvatar variant='rounded' skin='light' color='primary' size={44}>
              <i className='tabler-history text-[1.35rem]' />
            </CustomAvatar>

            <div className='flex flex-col gap-0.5'>
              <div className='flex flex-wrap items-center gap-2'>
                <Typography variant='h5'>Aktivitas</Typography>
                <Chip
                  label={`${items.length} Aktivitas`}
                  size='small'
                  variant='tonal'
                  color='primary'
                />
              </div>

              <Typography variant='body2' color='text.secondary'>
                Riwayat aktivitas yang dilakukan oleh pelatih.
              </Typography>
            </div>
          </div>

          <Tooltip title='Muat ulang'>
            <span>
              <IconButton
                size='small'
                disabled={refreshing || Boolean(detailsState?.loading)}
                onClick={() => void handleRefresh()}
              >
                <i className={`tabler-refresh ${refreshing ? 'animate-spin' : ''}`} />
              </IconButton>
            </span>
          </Tooltip>
        </div>

        {/* Scrollable Timeline */}
        {items.length === 0 ? (
          <div className='flex flex-col items-center justify-center rounded-xl border border-dashed border-divider p-10 text-center gap-3'>
            <CustomAvatar variant='rounded' skin='light' color='secondary' size={48}>
              <i className='tabler-history-off text-2xl' />
            </CustomAvatar>
            <Typography variant='subtitle1' className='font-medium'>
              Belum ada riwayat aktivitas
            </Typography>
            <Typography variant='body2' color='text.secondary' className='max-w-md'>
              Aktivitas akun dan program pelatihan yang dilakukan oleh pelatih akan tercatat di sini.
            </Typography>
          </div>
        ) : (
          <div
            className='overflow-y-auto pe-2'
            style={{ maxHeight: 620 }}
          >
            <Timeline>
              {items.map((item, index) => (
                <TimelineItem key={item.id}>
                  <TimelineSeparator>
                    <TimelineDot
                      color={item.color}
                      sx={{
                        boxShadow: 'none',
                        margin: 0,
                        width: 34,
                        height: 34,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                    >
                      <i className={`${getIcon(item.category)} text-[1rem]`} />
                    </TimelineDot>

                    {index !== items.length - 1 && <TimelineConnector />}
                  </TimelineSeparator>

                  <TimelineContent
                    className='flex flex-col gap-2'
                    sx={{ paddingTop: 0, paddingBottom: 5 }}
                  >
                    <div className='flex flex-wrap items-center justify-between gap-x-2 gap-y-1'>
                      <div className='flex flex-wrap items-center gap-2'>
                        <Typography className='font-medium' color='text.primary'>
                          {item.title}
                        </Typography>

                        <Chip
                          label={item.module}
                          size='small'
                          variant='tonal'
                          color={item.color}
                          sx={{
                            height: 22,
                            '& .MuiChip-label': { px: 1.5 }
                          }}
                        />
                      </div>

                      <Typography variant='caption'>
                        {item.time ? `${item.date} • ${item.time}` : item.date}
                      </Typography>
                    </div>

                    <Typography>{item.description}</Typography>

                    {item.training && (
                      <div className='flex items-center gap-2.5 is-fit rounded bg-actionHover plb-[5px] pli-2.5'>
                        <CustomAvatar
                          variant='rounded'
                          skin='light'
                          color='primary'
                          size={28}
                        >
                          <i className='tabler-school text-[0.9rem]' />
                        </CustomAvatar>

                        <Typography variant='body2' className='font-medium'>
                          {item.training.name}
                        </Typography>
                      </div>
                    )}

                    {item.attachment && (
                      <div className='flex items-center gap-2.5 is-fit rounded bg-actionHover plb-[5px] pli-2.5'>
                        <img
                          alt={item.attachment.name}
                          src='/images/icons/pdf-document.png'
                          className='h-5'
                        />

                        <Typography className='font-medium'>
                          {item.attachment.name}
                        </Typography>

                        {item.attachment.url ? (
                          <Tooltip title='Lihat dokumen'>
                            <IconButton
                              size='small'
                              className='mis-1'
                              component='a'
                              href={item.attachment.url}
                              target='_blank'
                              rel='noopener noreferrer'
                            >
                              <i className='tabler-eye text-[1rem]' />
                            </IconButton>
                          </Tooltip>
                        ) : null}
                      </div>
                    )}
                  </TimelineContent>
                </TimelineItem>
              ))}
            </Timeline>
          </div>
        )}

        {/* Footer */}
        <div className='rounded-lg bg-actionHover px-4 py-3'>
          <div className='flex items-center gap-2'>
            <i className='tabler-info-circle text-textSecondary' />

            <Typography variant='caption' color='text.secondary'>
              Aktivitas ini hanya mencatat tindakan yang dilakukan oleh pelatih pada akun dan
              program pelatihannya.
            </Typography>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

export default ActivityTimeline
