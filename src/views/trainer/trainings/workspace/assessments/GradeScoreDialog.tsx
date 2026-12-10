'use client'

import { useEffect, useState } from 'react'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import Grid from '@mui/material/Grid2'
import Typography from '@mui/material/Typography'
import CustomTextField from '@core/components/mui/TextField'
import type { TrainerAssessmentItem } from '@/services/trainer/training-assessments.service'

type Props = {
  open: boolean
  item: TrainerAssessmentItem | null
  passingScore: number
  submitting: boolean
  onClose: () => void
  onSubmit: (
    participantId: string,
    payload: {
      taskScore: number
      examScore: number
      practiceScore: number
      feedback: string
    }
  ) => Promise<void>
}

const GradeScoreDialog = ({
                            open,
                            item,
                            passingScore,
                            submitting,
                            onClose,
                            onSubmit
                          }: Props) => {
  const [taskScore, setTaskScore] = useState('0')
  const [examScore, setExamScore] = useState('0')
  const [practiceScore, setPracticeScore] = useState('0')
  const [feedback, setFeedback] = useState('')

  useEffect(() => {
    if (open && item) {
      setTaskScore(String(item.taskScore ?? 0))
      setExamScore(String(item.examScore ?? 0))
      setPracticeScore(String(item.practiceScore ?? 0))
      setFeedback(item.feedback ?? '')
    }
  }, [open, item])

  const previewFinal = Number(
    (
      (Number(taskScore) || 0) * 0.3 +
      (Number(examScore) || 0) * 0.3 +
      (Number(practiceScore) || 0) * 0.4
    ).toFixed(2)
  )

  const handleSave = async () => {
    if (!item) return
    await onSubmit(item.participantId, {
      taskScore: Number(taskScore) || 0,
      examScore: Number(examScore) || 0,
      practiceScore: Number(practiceScore) || 0,
      feedback
    })
  }

  return (
    <Dialog open={open} onClose={submitting ? undefined : onClose} maxWidth='sm' fullWidth>
      <DialogTitle>
        <Typography component='div' variant='h6' fontWeight={700}>
          Beri / Perbarui Nilai Peserta
        </Typography>
        <Typography component='div' variant='caption' color='text.secondary'>
          {item ? `${item.fullName} • KKM: ${passingScore}` : ''}
        </Typography>
      </DialogTitle>

      <DialogContent dividers className='flex flex-col gap-4 py-4'>
        <Grid container spacing={4}>
          <Grid size={{ xs: 12, sm: 4 }}>
            <CustomTextField
              fullWidth
              type='number'
              label='Tugas (30%)'
              value={taskScore}
              onChange={e => setTaskScore(e.target.value)}
              slotProps={{ htmlInput: { min: 0, max: 100 } }}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <CustomTextField
              fullWidth
              type='number'
              label='Ujian (30%)'
              value={examScore}
              onChange={e => setExamScore(e.target.value)}
              slotProps={{ htmlInput: { min: 0, max: 100 } }}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <CustomTextField
              fullWidth
              type='number'
              label='Praktik (40%)'
              value={practiceScore}
              onChange={e => setPracticeScore(e.target.value)}
              slotProps={{ htmlInput: { min: 0, max: 100 } }}
            />
          </Grid>
          <Grid size={{ xs: 12 }}>
            <CustomTextField
              fullWidth
              multiline
              rows={3}
              label='Catatan Pelatih'
              value={feedback}
              onChange={e => setFeedback(e.target.value)}
            />
          </Grid>
        </Grid>

        <Typography variant='body2' color='text.secondary'>
          Nilai Akhir: <strong>{previewFinal}</strong> (
          {previewFinal >= passingScore ? 'Lulus' : 'Belum Lulus'})
        </Typography>
      </DialogContent>

      <DialogActions className='px-6 py-4'>
        <Button variant='tonal' color='secondary' onClick={onClose} disabled={submitting}>
          Batal
        </Button>
        <Button variant='contained' onClick={handleSave} disabled={submitting}>
          {submitting ? 'Menyimpan...' : 'Simpan Nilai'}
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export default GradeScoreDialog
