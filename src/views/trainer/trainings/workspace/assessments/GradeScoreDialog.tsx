'use client'

import { useEffect, useState } from 'react'

import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import Divider from '@mui/material/Divider'
import FormControlLabel from '@mui/material/FormControlLabel'
import Grid from '@mui/material/Grid2'
import Radio from '@mui/material/Radio'
import RadioGroup from '@mui/material/RadioGroup'
import Switch from '@mui/material/Switch'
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
      useAutoTaskScore: boolean
      finalScoreSource: 'AUTO' | 'MANUAL'
      manualFinalScore: number | null
      manualOverrideReason: string | null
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
  const [useAutoTaskScore, setUseAutoTaskScore] = useState(true)
  const [taskScore, setTaskScore] = useState('0')
  const [examScore, setExamScore] = useState('0')
  const [practiceScore, setPracticeScore] = useState('0')
  const [finalScoreSource, setFinalScoreSource] = useState<'AUTO' | 'MANUAL'>('AUTO')
  const [manualFinalScore, setManualFinalScore] = useState('')
  const [manualOverrideReason, setManualOverrideReason] = useState('')
  const [feedback, setFeedback] = useState('')

  useEffect(() => {
    if (open && item) {
      const hasAutoTask = item.autoTaskScore !== null
      const usingAuto = item.manualTaskScore === null && hasAutoTask
      setUseAutoTaskScore(usingAuto)
      setTaskScore(String(item.taskScore ?? item.autoTaskScore ?? 0))
      setExamScore(String(item.examScore ?? 0))
      setPracticeScore(String(item.practiceScore ?? 0))
      setFinalScoreSource(item.finalScoreSource ?? 'AUTO')
      setManualFinalScore(
        item.manualFinalScore !== null
          ? String(item.manualFinalScore)
          : item.finalScore !== null
            ? String(item.finalScore)
            : ''
      )
      setManualOverrideReason(item.manualOverrideReason ?? '')
      setFeedback(item.feedback ?? '')
    }
  }, [open, item])

  const effectiveTaskNum =
    useAutoTaskScore && item?.autoTaskScore !== null && item?.autoTaskScore !== undefined
      ? item.autoTaskScore
      : Number(taskScore) || 0

  const previewAutoFinal = Number(
    (
      effectiveTaskNum * 0.3 +
      (Number(examScore) || 0) * 0.3 +
      (Number(practiceScore) || 0) * 0.4
    ).toFixed(2)
  )

  const previewEffectiveFinal =
    finalScoreSource === 'MANUAL' && manualFinalScore.trim() !== ''
      ? Number(manualFinalScore) || 0
      : previewAutoFinal

  const handleSave = async () => {
    if (!item) return
    await onSubmit(item.participantId, {
      taskScore: effectiveTaskNum,
      examScore: Number(examScore) || 0,
      practiceScore: Number(practiceScore) || 0,
      feedback,
      useAutoTaskScore,
      finalScoreSource,
      manualFinalScore:
        finalScoreSource === 'MANUAL' && manualFinalScore.trim() !== ''
          ? Number(manualFinalScore) || 0
          : null,
      manualOverrideReason:
        finalScoreSource === 'MANUAL' ? manualOverrideReason.trim() || null : null
    })
  }

  return (
    <Dialog open={open} onClose={submitting ? undefined : onClose} maxWidth='sm' fullWidth>
      <DialogTitle component='div'>
        <Typography component='h2' variant='h6' fontWeight={700}>
          Beri / Perbarui Nilai Peserta
        </Typography>
        <Typography component='p' variant='caption' color='text.secondary'>
          {item ? `${item.fullName} • KKM: ${passingScore}` : ''}
        </Typography>
      </DialogTitle>

      <DialogContent dividers className='flex flex-col gap-4 py-4'>
        {item?.autoTaskScore !== null && item?.autoTaskScore !== undefined ? (
          <Box className='rounded-xl border border-primary/20 bg-primary/5 p-3.5'>
            <div className='flex items-center justify-between gap-2'>
              <Typography variant='subtitle2' fontWeight={700} color='primary'>
                Nilai Otomatis dari Tugas Terbobot
              </Typography>
              <Chip size='small' color='primary' label={item.autoTaskScore} sx={{ fontWeight: 700 }} />
            </div>
            <FormControlLabel
              className='mt-1'
              control={
                <Switch
                  size='small'
                  checked={useAutoTaskScore}
                  onChange={e => {
                    setUseAutoTaskScore(e.target.checked)
                    if (e.target.checked && item.autoTaskScore !== null) {
                      setTaskScore(String(item.autoTaskScore))
                    }
                  }}
                />
              }
              label={
                <Typography variant='caption'>
                  Ikuti akumulasi nilai tugas otomatis ({item.autoTaskScore})
                </Typography>
              }
            />
          </Box>
        ) : (
          <Alert severity='info'>
            Belum ada tugas peserta yang dinilai pada tab Tugas &amp; Pengumpulan. Anda dapat mengisi komponen nilai secara langsung atau menilai lewat tugas terlebih dahulu.
          </Alert>
        )}

        <Grid container spacing={4}>
          <Grid size={{ xs: 12, sm: 4 }}>
            <CustomTextField
              fullWidth
              type='number'
              label='Tugas (30%)'
              disabled={useAutoTaskScore && item != null && item.autoTaskScore !== null}
              value={useAutoTaskScore && item != null && item.autoTaskScore !== null ? String(item.autoTaskScore) : taskScore}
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
        </Grid>

        <Divider />

        <div>
          <Typography variant='subtitle2' fontWeight={700} className='mb-1'>
            Mode Nilai Akhir
          </Typography>
          <RadioGroup
            row
            value={finalScoreSource}
            onChange={e => setFinalScoreSource(e.target.value as 'AUTO' | 'MANUAL')}
          >
            <FormControlLabel
              value='AUTO'
              control={<Radio size='small' />}
              label={`Otomatis Sistem (${previewAutoFinal})`}
            />
            <FormControlLabel
              value='MANUAL'
              control={<Radio size='small' />}
              label='Nilai Akhir Manual Pelatih'
            />
          </RadioGroup>
        </div>

        {finalScoreSource === 'MANUAL' && (
          <Box className='flex flex-col gap-3 rounded-xl border border-warning/30 bg-warning/5 p-3.5'>
            <CustomTextField
              fullWidth
              type='number'
              label='Nilai Akhir Manual Pelatih (0–100)'
              value={manualFinalScore}
              onChange={e => setManualFinalScore(e.target.value)}
              slotProps={{ htmlInput: { min: 0, max: 100, step: 0.5 } }}
            />
            <CustomTextField
              fullWidth
              label='Alasan / Keterangan Nilai Manual'
              placeholder='Contoh: Penyesuaian keaktifan praktik di kelas...'
              value={manualOverrideReason}
              onChange={e => setManualOverrideReason(e.target.value)}
            />
          </Box>
        )}

        <CustomTextField
          fullWidth
          multiline
          rows={3}
          label='Catatan Pelatih'
          value={feedback}
          onChange={e => setFeedback(e.target.value)}
        />

        <Box className='flex items-center justify-between rounded-lg bg-actionHover px-3.5 py-2'>
          <Typography variant='body2' color='text.secondary'>
            Nilai Akhir Dipakai:{' '}
            <strong>{previewEffectiveFinal}</strong> (
            {previewEffectiveFinal >= passingScore ? 'Lulus' : 'Belum Lulus'})
          </Typography>
          <Chip
            size='small'
            variant='tonal'
            color={finalScoreSource === 'MANUAL' ? 'warning' : 'success'}
            label={finalScoreSource === 'MANUAL' ? 'Manual Pelatih' : 'Otomatis Sistem'}
          />
        </Box>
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
