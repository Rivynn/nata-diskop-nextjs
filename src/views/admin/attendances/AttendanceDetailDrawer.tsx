'use client'

import { useEffect, useState } from 'react'

import Accordion from '@mui/material/Accordion'
import AccordionDetails from '@mui/material/AccordionDetails'
import AccordionSummary from '@mui/material/AccordionSummary'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import Divider from '@mui/material/Divider'
import Drawer from '@mui/material/Drawer'
import FormControlLabel from '@mui/material/FormControlLabel'
import IconButton from '@mui/material/IconButton'
import Radio from '@mui/material/Radio'
import RadioGroup from '@mui/material/RadioGroup'
import Typography from '@mui/material/Typography'

import classnames from 'classnames'

import CustomAvatar from '@core/components/mui/Avatar'
import CustomTextField from '@core/components/mui/TextField'
import type { ThemeColor } from '@core/types'
import type {
  AttendanceMethod,
  AttendanceSessionLog,
  AttendanceStatus,
  ParticipantTrainingSummary,
  TrainingStatus
} from '@/types/apps/attendanceTypes'
import { getInitials } from '@/utils/getInitials'

type AttendanceDetailDrawerProps = {
  open: boolean
  onClose: () => void
  summary: ParticipantTrainingSummary | null
  submitting?: boolean
  attendanceStatusConfig: Record<
    AttendanceStatus,
    { color: ThemeColor; label: string }
  >
  trainingStatusConfig: Record<
    TrainingStatus,
    { color: ThemeColor; label: string }
  >
  methodConfig: Record<AttendanceMethod, { icon: string; label: string }>
  onSaveSession: (
    summary: ParticipantTrainingSummary,
    sessionId: number,
    newStatus: AttendanceStatus,
    notes: string
  ) => Promise<void>
}

const formatDateTime = (value?: string) => {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '-'
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(date)
}

const formatShortDate = (value?: string) => {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '-'
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  }).format(date)
}

const AttendanceDetailDrawer = ({
                                  open,
                                  onClose,
                                  summary,
                                  submitting = false,
                                  attendanceStatusConfig,
                                  trainingStatusConfig,
                                  methodConfig,
                                  onSaveSession
                                }: AttendanceDetailDrawerProps) => {
  const [expandedSessionId, setExpandedSessionId] = useState<number | null>(null)
  const [editingSessionId, setEditingSessionId] = useState<number | null>(null)
  const [editStatus, setEditStatus] = useState<AttendanceStatus>('present')
  const [editNotes, setEditNotes] = useState('')

  useEffect(() => {
    setExpandedSessionId(null)
    setEditingSessionId(null)
    setEditStatus('present')
    setEditNotes('')
  }, [summary, open])

  const handleStartEdit = (session: AttendanceSessionLog) => {
    setExpandedSessionId(session.sessionId)
    setEditingSessionId(session.sessionId)
    setEditStatus(session.status)
    setEditNotes(session.adminNotes ?? '')
  }

  const handleSubmitEdit = async (sessionId: number) => {
    if (!summary) return
    await onSaveSession(summary, sessionId, editStatus, editNotes)
    setEditingSessionId(null)
  }

  return (
    <Drawer
      anchor='right'
      open={open}
      onClose={onClose}
      PaperProps={{ sx: { width: { xs: '100%', sm: 720 } } }}
    >
      <Box
        sx={{
          p: 5,
          borderBottom: 1,
          borderColor: 'divider',
          position: 'sticky',
          top: 0,
          bgcolor: 'background.paper',
          zIndex: 9
        }}
      >
        <div className='flex items-start justify-between gap-3'>
          <div className='flex items-center gap-3'>
            {summary && (
              <CustomAvatar size={48}>
                {getInitials(summary.participant.fullName)}
              </CustomAvatar>
            )}
            <div>
              <Typography variant='h5'>
                {summary?.participant.fullName}
              </Typography>
              <Typography variant='body2' color='text.secondary'>
                {summary?.participant.email}
              </Typography>
            </div>
          </div>
          <IconButton onClick={onClose}>
            <i className='tabler-x' />
          </IconButton>
        </div>

        {summary && (
          <div className='flex flex-wrap gap-2 mt-4'>
            <Chip
              size='small'
              variant='tonal'
              icon={<i className='tabler-book' />}
              label={summary.training.trainingName}
            />
            <Chip
              size='small'
              variant='tonal'
              color={
                trainingStatusConfig[summary.training.trainingStatus].color
              }
              label={
                trainingStatusConfig[summary.training.trainingStatus].label
              }
            />
            <Chip
              size='small'
              variant='tonal'
              color='secondary'
              label={summary.training.trainingBatch}
            />
            <Chip
              size='small'
              variant='outlined'
              icon={<i className='tabler-user-star' />}
              label={summary.trainerName}
            />
          </div>
        )}
      </Box>

      <Box sx={{ p: 5 }}>
        {summary && (
          <>
            <div className='grid grid-cols-2 sm:grid-cols-4 gap-3 mbe-6'>
              <Box
                className='rounded-lg border p-3 text-center'
                sx={{ borderColor: 'success.main' }}
              >
                <Typography variant='h5' color='success.main'>
                  {summary.attendanceStats.present}
                </Typography>
                <Typography variant='caption'>Hadir</Typography>
              </Box>
              <Box
                className='rounded-lg border p-3 text-center'
                sx={{ borderColor: 'info.main' }}
              >
                <Typography variant='h5' color='info.main'>
                  {summary.attendanceStats.permission}
                </Typography>
                <Typography variant='caption'>Izin</Typography>
              </Box>
              <Box
                className='rounded-lg border p-3 text-center'
                sx={{ borderColor: 'warning.main' }}
              >
                <Typography variant='h5' color='warning.main'>
                  {summary.attendanceStats.sick}
                </Typography>
                <Typography variant='caption'>Sakit</Typography>
              </Box>
              <Box
                className='rounded-lg border p-3 text-center'
                sx={{ borderColor: 'error.main' }}
              >
                <Typography variant='h5' color='error.main'>
                  {summary.attendanceStats.absent}
                </Typography>
                <Typography variant='caption'>Alpa</Typography>
              </Box>
            </div>

            <Typography variant='h6' className='mbe-3'>
              Riwayat Sesi ({summary.sessions.length}/
              {summary.training.totalSessions})
            </Typography>

            <div className='flex flex-col gap-3'>
              {[...summary.sessions]
                .sort((a, b) => a.sessionNumber - b.sessionNumber)
                .map(sesi => {
                  const isEditing = editingSessionId === sesi.sessionId
                  const isExpanded =
                    expandedSessionId === sesi.sessionId || isEditing

                  return (
                    <Accordion
                      key={sesi.sessionId}
                      expanded={isExpanded}
                      onChange={(_, nextExpanded) => {
                        setExpandedSessionId(
                          nextExpanded ? sesi.sessionId : null
                        )
                        if (!nextExpanded && isEditing) {
                          setEditingSessionId(null)
                        }
                      }}
                      disableGutters
                    >
                      <AccordionSummary
                        expandIcon={<i className='tabler-chevron-down' />}
                      >
                        <div className='flex items-center justify-between w-full gap-3 pe-3'>
                          <div className='flex items-center gap-3'>
                            <Chip
                              size='small'
                              variant='tonal'
                              color='primary'
                              label={`Sesi ${sesi.sessionNumber}`}
                            />
                            <div className='flex flex-col'>
                              <Typography variant='body2' fontWeight='medium'>
                                {sesi.sessionTitle}
                              </Typography>
                              <Typography
                                variant='caption'
                                color='text.secondary'
                              >
                                {formatShortDate(sesi.sessionDate)} •{' '}
                                {sesi.startTime}-{sesi.endTime}
                              </Typography>
                            </div>
                          </div>
                          <Chip
                            size='small'
                            variant='tonal'
                            color={attendanceStatusConfig[sesi.status].color}
                            label={attendanceStatusConfig[sesi.status].label}
                          />
                        </div>
                      </AccordionSummary>
                      <AccordionDetails>
                        <Divider className='mbe-4' />

                        {isEditing ? (
                          <Box
                            sx={{
                              bgcolor: 'action.hover',
                              p: 4,
                              borderRadius: 1
                            }}
                          >
                            <Typography variant='subtitle2' className='mbe-2'>
                              Ubah Status Kehadiran
                            </Typography>
                            <RadioGroup
                              row
                              value={editStatus}
                              onChange={e =>
                                setEditStatus(
                                  e.target.value as AttendanceStatus
                                )
                              }
                              className='mbe-4'
                            >
                              <FormControlLabel
                                value='present'
                                control={
                                  <Radio color='success' size='small' />
                                }
                                label='Hadir'
                              />
                              <FormControlLabel
                                value='permission'
                                control={<Radio color='info' size='small' />}
                                label='Izin'
                              />
                              <FormControlLabel
                                value='sick'
                                control={
                                  <Radio color='warning' size='small' />
                                }
                                label='Sakit'
                              />
                              <FormControlLabel
                                value='absent'
                                control={<Radio color='error' size='small' />}
                                label='Alpa'
                              />
                            </RadioGroup>
                            <CustomTextField
                              fullWidth
                              multiline
                              rows={2}
                              size='small'
                              label='Catatan Admin'
                              value={editNotes}
                              disabled={submitting}
                              onChange={e => setEditNotes(e.target.value)}
                              placeholder='Alasan perubahan, surat dokter, dll...'
                              className='mbe-4'
                            />
                            <div className='flex justify-end gap-2'>
                              <Button
                                size='small'
                                variant='outlined'
                                color='secondary'
                                disabled={submitting}
                                onClick={() => setEditingSessionId(null)}
                              >
                                Batal
                              </Button>
                              <Button
                                size='small'
                                variant='contained'
                                disabled={submitting}
                                onClick={() => handleSubmitEdit(sesi.sessionId)}
                                startIcon={
                                  <i className='tabler-device-floppy' />
                                }
                              >
                                Simpan
                              </Button>
                            </div>
                          </Box>
                        ) : (
                          <>
                            <div className='grid grid-cols-1 sm:grid-cols-2 gap-4 mbe-4'>
                              <Box>
                                <Typography
                                  variant='caption'
                                  color='text.secondary'
                                >
                                  Check-in / Check-out
                                </Typography>
                                <Typography
                                  variant='body2'
                                  fontWeight='medium'
                                >
                                  {sesi.checkInTime || '-'} /{' '}
                                  {sesi.checkOutTime || '-'}
                                </Typography>
                              </Box>
                              <Box>
                                <Typography
                                  variant='caption'
                                  color='text.secondary'
                                >
                                  Terakhir Diubah
                                </Typography>
                                <Typography
                                  variant='body2'
                                  fontWeight='medium'
                                >
                                  {formatDateTime(sesi.lastUpdated)}
                                </Typography>
                              </Box>
                              <Box>
                                <Typography
                                  variant='caption'
                                  color='text.secondary'
                                >
                                  Metode Absensi
                                </Typography>
                                <div className='flex items-center gap-1'>
                                  <i
                                    className={classnames(
                                      methodConfig[sesi.method].icon,
                                      'text-base text-textSecondary'
                                    )}
                                  />
                                  <Typography variant='body2'>
                                    {methodConfig[sesi.method].label}
                                  </Typography>
                                </div>
                              </Box>
                              <Box>
                                <Typography
                                  variant='caption'
                                  color='text.secondary'
                                >
                                  Diabsen Oleh
                                </Typography>
                                <Typography variant='body2'>
                                  {sesi.recordedBy}
                                </Typography>
                              </Box>
                            </div>

                            {sesi.adminNotes && (
                              <Box
                                sx={{
                                  bgcolor: 'error.lighterOpacity',
                                  p: 2,
                                  borderRadius: 1,
                                  borderLeft: 3,
                                  borderColor: 'error.main'
                                }}
                                className='mbe-4'
                              >
                                <Typography
                                  variant='caption'
                                  color='error.main'
                                  fontWeight='bold'
                                >
                                  Catatan Admin
                                </Typography>
                                <Typography variant='body2'>
                                  {sesi.adminNotes}
                                </Typography>
                              </Box>
                            )}

                            {sesi.history && sesi.history.length > 0 && (
                              <Box className='mbe-4'>
                                <Typography
                                  variant='caption'
                                  color='text.secondary'
                                  fontWeight='bold'
                                >
                                  RIWAYAT PERUBAHAN SESI INI
                                </Typography>
                                <div className='flex flex-col gap-2 mt-2'>
                                  {[...sesi.history].reverse().map(h => (
                                    <div
                                      key={h.id}
                                      className='flex items-start gap-2 p-2 rounded bg-actionHover'
                                    >
                                      <i className='tabler-history text-sm text-textSecondary mt-1' />
                                      <div className='flex-1'>
                                        <Typography variant='caption'>
                                          {h.description}
                                        </Typography>
                                        <div className='flex items-center gap-1 mt-1'>
                                          <i className='tabler-user text-xs text-textDisabled' />
                                          <Typography
                                            variant='caption'
                                            color='text.disabled'
                                          >
                                            {h.changedByName} •{' '}
                                            {formatDateTime(h.changedAt)}
                                          </Typography>
                                        </div>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </Box>
                            )}

                            <div className='flex justify-end'>
                              <Button
                                size='small'
                                variant='tonal'
                                disabled={submitting}
                                startIcon={<i className='tabler-edit' />}
                                onClick={() => handleStartEdit(sesi)}
                              >
                                Ubah Kehadiran
                              </Button>
                            </div>
                          </>
                        )}
                      </AccordionDetails>
                    </Accordion>
                  )
                })}
            </div>
          </>
        )}
      </Box>
    </Drawer>
  )
}

export default AttendanceDetailDrawer
