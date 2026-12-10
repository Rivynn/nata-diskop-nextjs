'use client'

import { useEffect, useState } from 'react'

import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import Drawer from '@mui/material/Drawer'
import IconButton from '@mui/material/IconButton'
import Typography from '@mui/material/Typography'

import CustomAvatar from '@core/components/mui/Avatar'
import CustomTextField from '@core/components/mui/TextField'
import type { ThemeColor } from '@core/types'
import type { ParticipantAssessment } from '@/types/apps/assessmentTypes'
import { getInitials } from '@/utils/getInitials'

type AssessmentDetailDrawerProps = {
  open: boolean
  onClose: () => void
  record: ParticipantAssessment | null
  submitting?: boolean
  onSaveScore: (
    record: ParticipantAssessment,
    componentId: number | string,
    componentName: string,
    score: number
  ) => Promise<ParticipantAssessment | void>
  onSaveNote: (
    record: ParticipantAssessment,
    note: string
  ) => Promise<ParticipantAssessment | void>
}

const gradeColor = (grade: string | null): ThemeColor => {
  if (!grade) return 'secondary'
  if (grade === 'A') return 'success'
  if (grade === 'B') return 'info'
  if (grade === 'C') return 'warning'
  return 'error'
}

const formatDate = (value?: string) => {
  if (!value) return '-'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return '-'
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  }).format(d)
}

const formatDateTime = (value?: string) => {
  if (!value) return '-'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return '-'
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(d)
}

const AssessmentDetailDrawer = ({
                                  open,
                                  onClose,
                                  record,
                                  submitting = false,
                                  onSaveScore,
                                  onSaveNote
                                }: AssessmentDetailDrawerProps) => {
  const [editingCompId, setEditingCompId] = useState<number | string | null>(
    null
  )
  const [editScore, setEditScore] = useState('')
  const [editNote, setEditNote] = useState('')

  useEffect(() => {
    setEditingCompId(null)
    setEditScore('')
    setEditNote(record?.adminNotes || '')
  }, [record, open])

  const handleStartEdit = (
    compId: number | string,
    currentScore: number | null
  ) => {
    setEditingCompId(compId)
    setEditScore(currentScore !== null ? String(currentScore) : '')
  }

  const handleSubmitScore = async (
    compId: number | string,
    compName: string
  ) => {
    if (!record) return
    const numScore = Number(editScore)
    if (editScore.trim() === '' || Number.isNaN(numScore) || numScore < 0 || numScore > 100) {
      const Swal = (await import('sweetalert2')).default
      Swal.fire({
        title: 'Input Tidak Valid',
        text: `Nilai ${compName} harus berupa angka 0 - 100`,
        icon: 'error',
        confirmButtonColor: '#16805A'
      })
      return
    }

    await onSaveScore(record, compId, compName, numScore)
    setEditingCompId(null)
  }

  const passingScore = record?.training.passingScore ?? 75

  return (
    <Drawer
      anchor='right'
      open={open}
      onClose={onClose}
      PaperProps={{ sx: { width: { xs: '100%', sm: 640 } } }}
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
            {record && (
              <CustomAvatar size={48}>
                {getInitials(record.participant.fullName)}
              </CustomAvatar>
            )}
            <div>
              <Typography variant='h5'>
                {record?.participant.fullName}
              </Typography>
              <Typography variant='body2' color='text.secondary'>
                {record?.participant.email}
              </Typography>
              <Typography variant='caption' color='text.secondary'>
                {record?.participant.institution || '-'}
              </Typography>
            </div>
          </div>
          <IconButton onClick={onClose}>
            <i className='tabler-x' />
          </IconButton>
        </div>

        {record && (
          <div className='flex flex-wrap gap-2 mt-4'>
            <Chip
              size='small'
              variant='tonal'
              icon={<i className='tabler-book' />}
              label={record.training.trainingName}
            />
            <Chip
              size='small'
              variant='tonal'
              color='secondary'
              label={record.training.trainingBatch}
            />
            <Chip
              size='small'
              variant='outlined'
              icon={<i className='tabler-user-star' />}
              label={record.trainerName}
            />
          </div>
        )}
      </Box>

      <Box sx={{ p: 5 }}>
        {record && (
          <>
            <Box className='p-4 rounded-lg bg-actionHover mbe-6'>
              <Typography variant='subtitle2' className='mbe-3'>
                Informasi Pelatihan & Penilaian
              </Typography>
              <div className='grid grid-cols-1 sm:grid-cols-2 gap-3'>
                <Box>
                  <Typography variant='caption' color='text.secondary'>
                    Pelatihan Dimulai
                  </Typography>
                  <Typography variant='body2' fontWeight='medium'>
                    {formatDate(record.training.startDate)}
                  </Typography>
                </Box>
                <Box>
                  <Typography variant='caption' color='text.secondary'>
                    Pelatihan Berakhir
                  </Typography>
                  <Typography variant='body2' fontWeight='medium'>
                    {formatDate(record.training.endDate)}
                  </Typography>
                </Box>
                <Box>
                  <Typography variant='caption' color='text.secondary'>
                    Terakhir Dinilai
                  </Typography>
                  <Typography variant='body2' fontWeight='medium'>
                    {formatDateTime(record.updatedAt)}
                  </Typography>
                </Box>
                <Box>
                  <Typography variant='caption' color='text.secondary'>
                    Dinilai Oleh
                  </Typography>
                  <Typography variant='body2' fontWeight='medium'>
                    {record.lastUpdatedBy || '-'}
                  </Typography>
                </Box>
              </div>
            </Box>

            <Box
              className='rounded-lg border p-4 mbe-6 text-center'
              sx={{
                borderColor:
                  record.status === 'passed'
                    ? 'success.main'
                    : record.status === 'failed'
                      ? 'error.main'
                      : 'warning.main',
                bgcolor: 'action.hover'
              }}
            >
              <Typography variant='caption' color='text.secondary'>
                Nilai Akhir & Kelulusan
              </Typography>
              <div className='flex items-center justify-center gap-4 mt-2'>
                <Typography
                  variant='h2'
                  color={
                    record.status === 'passed'
                      ? 'success.main'
                      : record.status === 'failed'
                        ? 'error.main'
                        : 'text.secondary'
                  }
                >
                  {record.finalScore ?? '-'}
                </Typography>
                <Chip
                  size='medium'
                  variant='tonal'
                  color={gradeColor(record.letterGrade)}
                  label={`Grade ${record.letterGrade ?? '-'}`}
                />
              </div>
              <Typography variant='caption' color='text.secondary'>
                Standar minimal kelulusan: {passingScore}
              </Typography>
            </Box>

            <Typography variant='h6' className='mbe-3'>
              Rincian Komponen Penilaian
            </Typography>

            <div className='flex flex-col gap-3 mbe-6'>
              {record.components.map(comp => {
                const isEditing = editingCompId === comp.id
                const hasScore = comp.score !== null && comp.score !== undefined
                return (
                  <Box key={comp.id} className='rounded-lg border p-4'>
                    <div className='flex items-start justify-between gap-4'>
                      <div className='flex-1'>
                        <Typography variant='body1' fontWeight='medium'>
                          {comp.name}
                        </Typography>
                        <Chip
                          size='small'
                          variant='tonal'
                          color='primary'
                          label={comp.type}
                          className='mt-1'
                        />
                      </div>
                      <div className='text-right shrink-0'>
                        {isEditing ? (
                          <div className='flex items-center gap-2'>
                            <CustomTextField
                              type='number'
                              size='small'
                              value={editScore}
                              disabled={submitting}
                              onChange={e => setEditScore(e.target.value)}
                              sx={{ width: 80 }}
                              inputProps={{ min: 0, max: 100 }}
                            />
                            <IconButton
                              size='small'
                              color='success'
                              disabled={submitting}
                              onClick={() =>
                                handleSubmitScore(comp.id, comp.name)
                              }
                            >
                              <i className='tabler-check' />
                            </IconButton>
                            <IconButton
                              size='small'
                              color='error'
                              disabled={submitting}
                              onClick={() => setEditingCompId(null)}
                            >
                              <i className='tabler-x' />
                            </IconButton>
                          </div>
                        ) : (
                          <>
                            <Typography
                              variant='h5'
                              color={
                                !hasScore
                                  ? 'text.secondary'
                                  : comp.score! >= passingScore
                                    ? 'success.main'
                                    : 'error.main'
                              }
                            >
                              {hasScore ? comp.score : '-'}
                            </Typography>
                            <Button
                              size='small'
                              variant='text'
                              disabled={submitting}
                              onClick={() => handleStartEdit(comp.id, comp.score)}
                            >
                              Ubah
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                  </Box>
                )
              })}
            </div>

            <Box
              className='p-4 rounded-lg border'
              sx={{ borderColor: 'divider' }}
            >
              <Typography variant='h6' className='mbe-3'>
                Catatan Administrator
              </Typography>
              <CustomTextField
                fullWidth
                multiline
                rows={3}
                placeholder='Tambahkan catatan penting untuk peserta ini...'
                value={editNote}
                disabled={submitting}
                onChange={e => setEditNote(e.target.value)}
                className='mbe-3'
              />
              <div className='flex justify-end'>
                <Button
                  size='small'
                  variant='contained'
                  disabled={submitting}
                  onClick={() => onSaveNote(record, editNote)}
                  startIcon={<i className='tabler-device-floppy' />}
                >
                  Simpan Catatan
                </Button>
              </div>
            </Box>
          </>
        )}
      </Box>
    </Drawer>
  )
}

export default AssessmentDetailDrawer
