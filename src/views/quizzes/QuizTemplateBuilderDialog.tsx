'use client'

import { useEffect, useState } from 'react'

import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Checkbox from '@mui/material/Checkbox'
import Chip from '@mui/material/Chip'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import FormControlLabel from '@mui/material/FormControlLabel'
import Grid from '@mui/material/Grid2'
import IconButton from '@mui/material/IconButton'
import MenuItem from '@mui/material/MenuItem'
import Radio from '@mui/material/Radio'
import RadioGroup from '@mui/material/RadioGroup'
import Select from '@mui/material/Select'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'

import { motion } from 'framer-motion'

import { notify } from '@/libs/toast'
import type {
  QuizLanguage,
  QuizQuestionScope,
  QuizQuestionType
} from '@/generated/prisma/client'
import type {
  CardFlipPayload,
  EssayRubricPayload,
  GarticConceptPayload,
  MultipleChoiceOption,
  QuizQuestionTemplateDTO,
  WordBlankPayload
} from '@/services/quiz-arena.service'

type TrainingOption = {
  id: string
  code: string
  title: string
}

type Props = {
  open: boolean
  onClose: () => void
  onSaved: () => Promise<void> | void
  editingTemplate?: QuizQuestionTemplateDTO | null
  defaultScope?: QuizQuestionScope
  defaultTrainingId?: string
  trainings: TrainingOption[]
}

const KAHOOT_COLORS = ['#EA5455', '#28C76F', '#FF9F43', '#00CFE8', '#7367F0', '#9E95F5']

function makeBlankPatternFromWord(word: string): string {
  const clean = word.trim().toLowerCase()
  if (!clean) return ''
  return clean
    .split('')
    .map((ch, idx) => {
      if (ch === ' ') return ' '
      if (idx === 0 || idx === 1 || (clean.length > 5 && idx === 3)) return ch
      return '_'
    })
    .join('')
}

const QuizTemplateBuilderDialog = ({
  open,
  onClose,
  onSaved,
  editingTemplate,
  defaultScope = 'GLOBAL',
  defaultTrainingId = '',
  trainings
}: Props) => {
  const [saving, setSaving] = useState(false)
  const [scope, setScope] = useState<QuizQuestionScope>(defaultScope)
  const [trainingId, setTrainingId] = useState(defaultTrainingId)
  const [type, setType] = useState<QuizQuestionType>('MULTIPLE_CHOICE')
  const [language, setLanguage] = useState<QuizLanguage>('ID')
  const [title, setTitle] = useState('')
  const [prompt, setPrompt] = useState('')
  const [clue, setClue] = useState('')
  const [points, setPoints] = useState('100')
  const [timerSeconds, setTimerSeconds] = useState('25')

  // MULTIPLE_CHOICE
  const [choices, setChoices] = useState<MultipleChoiceOption[]>([
    { id: 'opt-a', text: '', isCorrect: true, color: KAHOOT_COLORS[0] },
    { id: 'opt-b', text: '', isCorrect: false, color: KAHOOT_COLORS[1] },
    { id: 'opt-c', text: '', isCorrect: false, color: KAHOOT_COLORS[2] },
    { id: 'opt-d', text: '', isCorrect: false, color: KAHOOT_COLORS[3] }
  ])

  // ESSAY
  const [essayKeywords, setEssayKeywords] = useState<
    Array<{ id: string; phrase: string; weightPoints: string; matchMode: 'CONTAINS' | 'EXACT' }>
  >([
    { id: 'kw-1', phrase: '', weightPoints: '50', matchMode: 'CONTAINS' },
    { id: 'kw-2', phrase: '', weightPoints: '50', matchMode: 'CONTAINS' }
  ])
  const [essaySample, setEssaySample] = useState('')
  const [essayThreshold, setEssayThreshold] = useState('65')

  // WORD_BLANK
  const [wordAnswer, setWordAnswer] = useState('')
  const [wordPattern, setWordPattern] = useState('')
  const [wordVariants, setWordVariants] = useState('')

  // CARD_FLIP
  const [cardFront, setCardFront] = useState('')
  const [cardBack, setCardBack] = useState('')
  const [cardFlipHint, setCardFlipHint] = useState('')
  const [previewFlipped, setPreviewFlipped] = useState(false)

  // GARTIC_CONCEPT
  const [garticWord, setGarticWord] = useState('')
  const [garticVariants, setGarticVariants] = useState('')
  const [garticCategoryHint, setGarticCategoryHint] = useState('')
  const [garticDuration, setGarticDuration] = useState('60')

  useEffect(() => {
    if (!open) return

    if (editingTemplate) {
      setScope(editingTemplate.scope)
      setTrainingId(editingTemplate.trainingId || defaultTrainingId || trainings[0]?.id || '')
      setType(editingTemplate.type)
      setLanguage(editingTemplate.language)
      setTitle(editingTemplate.title ?? '')
      setPrompt(editingTemplate.prompt)
      setClue(editingTemplate.clue ?? '')
      setPoints(String(editingTemplate.points))
      setTimerSeconds(editingTemplate.timerSeconds ? String(editingTemplate.timerSeconds) : '')

      if (editingTemplate.type === 'MULTIPLE_CHOICE') {
        const opts = (
          (editingTemplate.optionsJson as { choices?: MultipleChoiceOption[] } | null)?.choices ??
          []
        ).map((c, idx) => ({
          id: c.id || `opt-${idx}`,
          text: c.text || '',
          isCorrect: Boolean(c.isCorrect),
          color: c.color || KAHOOT_COLORS[idx % KAHOOT_COLORS.length]
        }))
        setChoices(
          opts.length >= 2
            ? opts
            : [
                { id: 'opt-a', text: '', isCorrect: true, color: KAHOOT_COLORS[0] },
                { id: 'opt-b', text: '', isCorrect: false, color: KAHOOT_COLORS[1] }
              ]
        )
      } else if (editingTemplate.type === 'ESSAY') {
        const rubric = (editingTemplate.rubricJson as EssayRubricPayload | null) ?? null
        setEssayKeywords(
          rubric?.keywords?.length
            ? rubric.keywords.map((k, idx) => ({
                id: k.id || `kw-${idx}`,
                phrase: k.phrase,
                weightPoints: String(k.weightPoints),
                matchMode: k.matchMode === 'EXACT' ? 'EXACT' : 'CONTAINS'
              }))
            : [{ id: 'kw-1', phrase: '', weightPoints: '100', matchMode: 'CONTAINS' }]
        )
        setEssaySample(rubric?.sampleAnswer ?? '')
        setEssayThreshold(String(rubric?.manualReviewThreshold ?? 65))
      } else if (editingTemplate.type === 'WORD_BLANK') {
        const wb = (editingTemplate.optionsJson as WordBlankPayload | null) ?? null
        setWordAnswer(wb?.answer ?? '')
        setWordPattern(wb?.pattern ?? '')
        setWordVariants((wb?.acceptedVariants ?? []).join(', '))
      } else if (editingTemplate.type === 'CARD_FLIP') {
        const cf = (editingTemplate.optionsJson as CardFlipPayload | null) ?? null
        setCardFront(cf?.frontText ?? '')
        setCardBack(cf?.backText ?? '')
        setCardFlipHint(cf?.flipHint ?? '')
        setPreviewFlipped(false)
      } else if (editingTemplate.type === 'GARTIC_CONCEPT') {
        const gc = (editingTemplate.optionsJson as GarticConceptPayload | null) ?? null
        setGarticWord(gc?.targetWord ?? '')
        setGarticVariants((gc?.acceptedVariants ?? []).join(', '))
        setGarticCategoryHint(gc?.categoryHint ?? '')
        setGarticDuration(String(gc?.drawDurationSec ?? 60))
      }
    } else {
      setScope(defaultScope)
      setTrainingId(defaultTrainingId || trainings[0]?.id || '')
      setType('MULTIPLE_CHOICE')
      setLanguage('ID')
      setTitle('')
      setPrompt('')
      setClue('')
      setPoints('100')
      setTimerSeconds('25')
      setChoices([
        { id: 'opt-a', text: '', isCorrect: true, color: KAHOOT_COLORS[0] },
        { id: 'opt-b', text: '', isCorrect: false, color: KAHOOT_COLORS[1] },
        { id: 'opt-c', text: '', isCorrect: false, color: KAHOOT_COLORS[2] },
        { id: 'opt-d', text: '', isCorrect: false, color: KAHOOT_COLORS[3] }
      ])
      setEssayKeywords([
        { id: 'kw-1', phrase: '', weightPoints: '50', matchMode: 'CONTAINS' },
        { id: 'kw-2', phrase: '', weightPoints: '50', matchMode: 'CONTAINS' }
      ])
      setEssaySample('')
      setEssayThreshold('65')
      setWordAnswer('')
      setWordPattern('')
      setWordVariants('')
      setCardFront('')
      setCardBack('')
      setCardFlipHint('')
      setPreviewFlipped(false)
      setGarticWord('')
      setGarticVariants('')
      setGarticCategoryHint('')
      setGarticDuration('60')
    }
  }, [defaultScope, defaultTrainingId, editingTemplate, open, trainings])

  const handleSubmit = async () => {
    let optionsJson: unknown = null
    let rubricJson: unknown = null

    if (type === 'MULTIPLE_CHOICE') {
      optionsJson = {
        choices: choices
          .filter(c => c.text.trim())
          .map((c, idx) => ({
            id: c.id || `opt-${idx}`,
            text: c.text.trim(),
            isCorrect: c.isCorrect,
            color: c.color || KAHOOT_COLORS[idx % KAHOOT_COLORS.length]
          }))
      }
    } else if (type === 'ESSAY') {
      rubricJson = {
        keywords: essayKeywords
          .filter(k => k.phrase.trim())
          .map((k, idx) => ({
            id: k.id || `kw-${idx}`,
            phrase: k.phrase.trim(),
            weightPoints: Math.max(0, Number(k.weightPoints) || 0),
            matchMode: k.matchMode
          })),
        sampleAnswer: essaySample.trim() || null,
        manualReviewThreshold: Math.min(100, Math.max(0, Number(essayThreshold) || 65))
      }
    } else if (type === 'WORD_BLANK') {
      optionsJson = {
        pattern: (wordPattern.trim() || makeBlankPatternFromWord(wordAnswer)).toLowerCase(),
        answer: wordAnswer.trim().toLowerCase(),
        acceptedVariants: wordVariants
          .split(',')
          .map(s => s.trim().toLowerCase())
          .filter(Boolean)
      }
    } else if (type === 'CARD_FLIP') {
      optionsJson = {
        frontText: cardFront.trim(),
        backText: cardBack.trim(),
        flipHint: cardFlipHint.trim() || null
      }
    } else if (type === 'GARTIC_CONCEPT') {
      optionsJson = {
        targetWord: garticWord.trim(),
        acceptedVariants: garticVariants
          .split(',')
          .map(s => s.trim())
          .filter(Boolean),
        categoryHint: garticCategoryHint.trim() || null,
        drawDurationSec: Math.min(300, Math.max(15, Number(garticDuration) || 60))
      }
    }

    setSaving(true)
    try {
      const endpoint = editingTemplate
        ? `/api/quizzes/templates/${encodeURIComponent(editingTemplate.id)}`
        : '/api/quizzes/templates'
      const method = editingTemplate ? 'PATCH' : 'POST'

      const res = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scope,
          trainingId: scope === 'TRAINING_SCOPED' ? trainingId || null : null,
          type,
          language,
          title: title.trim() || null,
          prompt: prompt.trim(),
          clue: clue.trim() || null,
          points: Math.max(1, Number(points) || 100),
          timerSeconds: timerSeconds.trim() ? Math.max(5, Number(timerSeconds)) : null,
          optionsJson,
          rubricJson
        })
      })

      const json = await res.json().catch(() => null)
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || 'Gagal menyimpan template soal.')
      }

      notify.success(json.message || 'Soal berhasil disimpan.')
      await onSaved()
      onClose()
    } catch (err) {
      notify.error(err instanceof Error ? err.message : 'Gagal menyimpan soal.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onClose={() => !saving && onClose()} maxWidth='md' fullWidth>
      <DialogTitle component='div' className='flex items-center justify-between gap-3'>
        <div>
          <Typography component='h2' variant='h6' className='font-bold'>
            {editingTemplate ? 'Edit Soal / Template' : 'Buat Soal / Template Baru'}
          </Typography>
          <Typography component='p' variant='caption' color='text.secondary'>
            Mendukung Pilihan Ganda Cepat, Essay Auto-Score, Tebak Huruf co_n___, Card Flip Memori, dan Arena Sketsa Konsep ID/EN.
          </Typography>
        </div>
        <IconButton size='small' onClick={() => !saving && onClose()}>
          <i className='tabler-x' />
        </IconButton>
      </DialogTitle>

      <DialogContent dividers className='flex flex-col gap-4 py-4'>
        {editingTemplate?.sourceTemplateId && (
          <Alert severity='info'>
            Soal ini merupakan hasil snapshot dari template global/lain. Mengubah soal ini{' '}
            <strong>tidak akan merusak template sumber aslinya</strong>.
          </Alert>
        )}

        <Grid container spacing={3}>
          <Grid size={{ xs: 12, sm: 4 }}>
            <Typography variant='caption' color='text.secondary' className='mb-1 block'>
              Tingkat / Scope Template
            </Typography>
            <RadioGroup
              row
              value={scope}
              onChange={e => setScope(e.target.value as QuizQuestionScope)}
            >
              <FormControlLabel value='GLOBAL' control={<Radio size='small' />} label='Global' />
              <FormControlLabel
                value='TRAINING_SCOPED'
                control={<Radio size='small' />}
                label='Khusus Pelatihan'
              />
            </RadioGroup>
          </Grid>

          <Grid size={{ xs: 12, sm: 4 }}>
            <Typography variant='caption' color='text.secondary' className='mb-1 block'>
              Mode Soal Interaktif
            </Typography>
            <Select
              fullWidth
              size='small'
              value={type}
              onChange={e => setType(e.target.value as QuizQuestionType)}
            >
              <MenuItem value='MULTIPLE_CHOICE'>Pilihan Ganda Cepat</MenuItem>
              <MenuItem value='ESSAY'>Essay Auto-Score</MenuItem>
              <MenuItem value='WORD_BLANK'>Tebak Kata (co_n___)</MenuItem>
              <MenuItem value='CARD_FLIP'>Card Flip (Latihan Ingatan)</MenuItem>
              <MenuItem value='GARTIC_CONCEPT'>Arena Sketsa &amp; Tebak Konsep</MenuItem>
            </Select>
          </Grid>

          <Grid size={{ xs: 12, sm: 4 }}>
            <Typography variant='caption' color='text.secondary' className='mb-1 block'>
              Bahasa Soal
            </Typography>
            <Select
              fullWidth
              size='small'
              value={language}
              onChange={e => setLanguage(e.target.value as QuizLanguage)}
            >
              <MenuItem value='ID'>Indonesia (ID)</MenuItem>
              <MenuItem value='EN'>English (EN)</MenuItem>
            </Select>
          </Grid>
        </Grid>

        {scope === 'TRAINING_SCOPED' && (
          <Select
            fullWidth
            size='small'
            displayEmpty
            value={trainingId}
            onChange={e => setTrainingId(e.target.value)}
          >
            <MenuItem value=''>Pilih Pelatihan Target...</MenuItem>
            {trainings.map(tr => (
              <MenuItem key={tr.id} value={tr.id}>
                {tr.code} — {tr.title}
              </MenuItem>
            ))}
          </Select>
        )}

        <Grid container spacing={3}>
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField
              fullWidth
              size='small'
              label='Judul Singkat / Label Bank Soal (Opsional)'
              placeholder='Contoh: Pemahaman HPP / Istilah Modal Kerja'
              value={title}
              onChange={e => setTitle(e.target.value)}
            />
          </Grid>
          <Grid size={{ xs: 6, sm: 3 }}>
            <TextField
              fullWidth
              size='small'
              type='number'
              label='Bobot Poin'
              value={points}
              onChange={e => setPoints(e.target.value)}
              slotProps={{ htmlInput: { min: 1, max: 1000 } }}
            />
          </Grid>
          <Grid size={{ xs: 6, sm: 3 }}>
            <TextField
              fullWidth
              size='small'
              type='number'
              label='Timer Detik (Opsional)'
              placeholder='Misal: 25'
              value={timerSeconds}
              onChange={e => setTimerSeconds(e.target.value)}
              slotProps={{ htmlInput: { min: 5, max: 600 } }}
            />
          </Grid>
        </Grid>

        <TextField
          fullWidth
          multiline
          rows={2}
          size='small'
          label='Pertanyaan / Instruksi Utama'
          placeholder='Tulis pertanyaan soal, skenario kasus, atau instruksi bermain...'
          value={prompt}
          onChange={e => setPrompt(e.target.value)}
        />

        <TextField
          fullWidth
          size='small'
          label='Petunjuk / Clue Tambahan (Opsional)'
          placeholder='Contoh: Istilah akuntansi bahasa Inggris untuk persediaan...'
          value={clue}
          onChange={e => setClue(e.target.value)}
        />

        {/* MODE 1: MULTIPLE CHOICE KAHOOT */}
        {type === 'MULTIPLE_CHOICE' && (
          <Box className='rounded-xl border border-divider p-4 flex flex-col gap-3'>
            <div className='flex items-center justify-between gap-2'>
              <Typography variant='subtitle2' className='font-bold'>
                Opsi Jawaban Pilihan Ganda Cepat (Centang Kunci yang Benar)
              </Typography>
              {choices.length < 6 && (
                <Button
                  size='small'
                  variant='tonal'
                  startIcon={<i className='tabler-plus' />}
                  onClick={() =>
                    setChoices(prev => [
                      ...prev,
                      {
                        id: `opt-${Date.now()}`,
                        text: '',
                        isCorrect: false,
                        color: KAHOOT_COLORS[prev.length % KAHOOT_COLORS.length]
                      }
                    ])
                  }
                >
                  Tambah Opsi
                </Button>
              )}
            </div>

            <Grid container spacing={2.5}>
              {choices.map((opt, idx) => (
                <Grid key={opt.id} size={{ xs: 12, sm: 6 }}>
                  <Box
                    className='flex items-center gap-2 rounded-xl border p-2.5'
                    sx={{
                      borderColor: opt.isCorrect ? 'success.main' : 'divider',
                      borderLeftWidth: 5,
                      borderLeftColor: opt.color || KAHOOT_COLORS[idx % KAHOOT_COLORS.length]
                    }}
                  >
                    <Checkbox
                      size='small'
                      color='success'
                      checked={opt.isCorrect}
                      onChange={e =>
                        setChoices(prev =>
                          prev.map((c, i) => (i === idx ? { ...c, isCorrect: e.target.checked } : c))
                        )
                      }
                    />
                    <TextField
                      fullWidth
                      size='small'
                      placeholder={`Opsi ${String.fromCharCode(65 + idx)}`}
                      value={opt.text}
                      onChange={e =>
                        setChoices(prev =>
                          prev.map((c, i) => (i === idx ? { ...c, text: e.target.value } : c))
                        )
                      }
                    />
                    {choices.length > 2 && (
                      <IconButton
                        size='small'
                        color='error'
                        onClick={() => setChoices(prev => prev.filter((_, i) => i !== idx))}
                      >
                        <i className='tabler-trash text-base' />
                      </IconButton>
                    )}
                  </Box>
                </Grid>
              ))}
            </Grid>
          </Box>
        )}

        {/* MODE 2: ESSAY AUTO-SCORE RUBRIC */}
        {type === 'ESSAY' && (
          <Box className='rounded-xl border border-divider p-4 flex flex-col gap-3'>
            <div className='flex flex-wrap items-center justify-between gap-2'>
              <div>
                <Typography variant='subtitle2' className='font-bold'>
                  Rubrik Kata Kunci Essay (Auto-Score)
                </Typography>
                <Typography variant='caption' color='text.secondary'>
                  Sistem menormalisasi huruf kecil &amp; tanda baca, lalu mencocokkan frasa kata kunci di bawah.
                </Typography>
              </div>
              <Button
                size='small'
                variant='tonal'
                startIcon={<i className='tabler-plus' />}
                onClick={() =>
                  setEssayKeywords(prev => [
                    ...prev,
                    { id: `kw-${Date.now()}`, phrase: '', weightPoints: '25', matchMode: 'CONTAINS' }
                  ])
                }
              >
                Tambah Kata Kunci
              </Button>
            </div>

            {essayKeywords.map((kw, idx) => (
              <div key={kw.id} className='flex flex-wrap sm:flex-nowrap items-center gap-2'>
                <TextField
                  fullWidth
                  size='small'
                  label={`Kata Kunci / Frasa #${idx + 1}`}
                  placeholder='Misal: biaya tetap / titik impas / arus kas'
                  value={kw.phrase}
                  onChange={e =>
                    setEssayKeywords(prev =>
                      prev.map((x, i) => (i === idx ? { ...x, phrase: e.target.value } : x))
                    )
                  }
                />
                <TextField
                  size='small'
                  type='number'
                  label='Bobot'
                  value={kw.weightPoints}
                  onChange={e =>
                    setEssayKeywords(prev =>
                      prev.map((x, i) => (i === idx ? { ...x, weightPoints: e.target.value } : x))
                    )
                  }
                  sx={{ width: 100 }}
                />
                <Select
                  size='small'
                  value={kw.matchMode}
                  onChange={e =>
                    setEssayKeywords(prev =>
                      prev.map((x, i) =>
                        i === idx
                          ? { ...x, matchMode: e.target.value as 'CONTAINS' | 'EXACT' }
                          : x
                      )
                    )
                  }
                  sx={{ minWidth: 135 }}
                >
                  <MenuItem value='CONTAINS'>Mengandung</MenuItem>
                  <MenuItem value='EXACT'>Kata Utuh</MenuItem>
                </Select>
                {essayKeywords.length > 1 && (
                  <IconButton
                    size='small'
                    color='error'
                    onClick={() => setEssayKeywords(prev => prev.filter((_, i) => i !== idx))}
                  >
                    <i className='tabler-trash text-base' />
                  </IconButton>
                )}
              </div>
            ))}

            <Grid container spacing={2.5} className='pt-1'>
              <Grid size={{ xs: 12, sm: 8 }}>
                <TextField
                  fullWidth
                  size='small'
                  label='Contoh Jawaban Ideal (Ditampilkan setelah submit)'
                  value={essaySample}
                  onChange={e => setEssaySample(e.target.value)}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 4 }}>
                <TextField
                  fullWidth
                  size='small'
                  type='number'
                  label='Batas Perlu Review (%)'
                  helperText='Skor < batas ditandai review manual'
                  value={essayThreshold}
                  onChange={e => setEssayThreshold(e.target.value)}
                />
              </Grid>
            </Grid>
          </Box>
        )}

        {/* MODE 3: WORD_BLANK (co_n___) */}
        {type === 'WORD_BLANK' && (
          <Box className='rounded-xl border border-divider p-4 flex flex-col gap-3'>
            <Typography variant='subtitle2' className='font-bold'>
              Konfigurasi Tebak Huruf (Contoh: co_n___)
            </Typography>
            <Grid container spacing={2.5}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  size='small'
                  label='Kata Jawaban Lengkap'
                  placeholder='Contoh: consent atau koperasi'
                  value={wordAnswer}
                  onChange={e => setWordAnswer(e.target.value)}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <div className='flex items-center gap-2'>
                  <TextField
                    fullWidth
                    size='small'
                    label='Pola Tampilan (Huruf kecil & _ )'
                    placeholder='Contoh: co_n___'
                    value={wordPattern}
                    onChange={e => setWordPattern(e.target.value.toLowerCase())}
                  />
                  <Button
                    size='small'
                    variant='tonal'
                    onClick={() => setWordPattern(makeBlankPatternFromWord(wordAnswer))}
                    disabled={!wordAnswer.trim()}
                  >
                    Auto Pola
                  </Button>
                </div>
              </Grid>
            </Grid>

            {(wordPattern || wordAnswer) && (
              <Box className='rounded-xl bg-actionHover/60 p-3'>
                <Typography variant='caption' color='text.secondary' className='block mb-1.5'>
                  Pratinjau Kotak Huruf Peserta:
                </Typography>
                <div className='flex flex-wrap gap-1.5'>
                  {(wordPattern || makeBlankPatternFromWord(wordAnswer))
                    .toLowerCase()
                    .split('')
                    .map((ch, idx) => (
                      <Chip
                        key={`${ch}-${idx}`}
                        size='small'
                        color={ch === '_' ? 'secondary' : 'primary'}
                        variant={ch === '_' ? 'outlined' : 'filled'}
                        label={ch === ' ' ? '␣' : ch.toLowerCase()}
                        sx={{ fontWeight: 700, minWidth: 32 }}
                      />
                    ))}
                </div>
              </Box>
            )}

            <TextField
              fullWidth
              size='small'
              label='Variasi Jawaban Diterima (Opsional, pisahkan koma)'
              placeholder='Contoh: koperasi simpan pinjam, ksp'
              value={wordVariants}
              onChange={e => setWordVariants(e.target.value)}
            />
          </Box>
        )}

        {/* MODE 4: CARD_FLIP (FRAMER MOTION PREVIEW) */}
        {type === 'CARD_FLIP' && (
          <Box className='rounded-xl border border-divider p-4 flex flex-col gap-3'>
            <div className='flex items-center justify-between gap-2'>
              <Typography variant='subtitle2' className='font-bold'>
                Kartu Bolak-Balik (Flashcard ID / EN)
              </Typography>
              <Button
                size='small'
                variant='tonal'
                startIcon={<i className='tabler-refresh' />}
                onClick={() => setPreviewFlipped(prev => !prev)}
              >
                Pratinjau Balik Kartu
              </Button>
            </div>
            <Grid container spacing={2.5}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  multiline
                  rows={2}
                  size='small'
                  label='Sisi Depan (Istilah / Pertanyaan)'
                  placeholder='Contoh: Break-Even Point (BEP)'
                  value={cardFront}
                  onChange={e => setCardFront(e.target.value)}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  multiline
                  rows={2}
                  size='small'
                  label='Sisi Belakang (Definisi / Jawaban)'
                  placeholder='Contoh: Titik impas saat total pendapatan sama dengan total biaya.'
                  value={cardBack}
                  onChange={e => setCardBack(e.target.value)}
                />
              </Grid>
            </Grid>
            <TextField
              fullWidth
              size='small'
              label='Petunjuk Tambahan di Kartu (Opsional)'
              value={cardFlipHint}
              onChange={e => setCardFlipHint(e.target.value)}
            />

            <Box sx={{ perspective: '1000px' }}>
              <motion.div
                onClick={() => setPreviewFlipped(prev => !prev)}
                animate={{ rotateY: previewFlipped ? 180 : 0 }}
                transition={{ duration: 0.45, type: 'spring', stiffness: 220, damping: 20 }}
                className='cursor-pointer rounded-xl border border-primary/40 bg-primary/5 p-4 text-center'
                style={{ transformStyle: 'preserve-3d' }}
              >
                <div style={{ transform: previewFlipped ? 'rotateY(180deg)' : 'none' }}>
                  <Chip
                    size='small'
                    color={previewFlipped ? 'success' : 'primary'}
                    label={previewFlipped ? 'SISI BELAKANG (JAWABAN)' : 'SISI DEPAN (ISTILAH)'}
                    className='mb-1.5'
                  />
                  <Typography variant='body1' className='font-bold'>
                    {previewFlipped
                      ? cardBack || 'Isi jawaban belakang...'
                      : cardFront || 'Isi pertanyaan/istilah depan...'}
                  </Typography>
                </div>
              </motion.div>
            </Box>
          </Box>
        )}

        {/* MODE 5: GARTIC_CONCEPT (ID / EN) */}
        {type === 'GARTIC_CONCEPT' && (
          <Box className='rounded-xl border border-divider p-4 flex flex-col gap-3'>
            <Typography variant='subtitle2' className='font-bold'>
              Konfigurasi Arena Sketsa Konsep (ID / EN)
            </Typography>
            <Grid container spacing={2.5}>
              <Grid size={{ xs: 12, sm: 5 }}>
                <TextField
                  fullWidth
                  size='small'
                  label='Istilah / Kata yang Digambar'
                  placeholder={language === 'EN' ? 'e.g., Supply Chain' : 'Misal: Rantai Pasok'}
                  value={garticWord}
                  onChange={e => setGarticWord(e.target.value)}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 4 }}>
                <TextField
                  fullWidth
                  size='small'
                  label='Kategori Petunjuk'
                  placeholder='Misal: Logistik / Pemasaran'
                  value={garticCategoryHint}
                  onChange={e => setGarticCategoryHint(e.target.value)}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 3 }}>
                <TextField
                  fullWidth
                  size='small'
                  type='number'
                  label='Durasi Gambar (dtk)'
                  value={garticDuration}
                  onChange={e => setGarticDuration(e.target.value)}
                />
              </Grid>
            </Grid>
            <TextField
              fullWidth
              size='small'
              label='Sinonim / Variasi Jawaban Benar (pisahkan koma)'
              placeholder='Contoh: supply chain, distribusi produk'
              value={garticVariants}
              onChange={e => setGarticVariants(e.target.value)}
            />
          </Box>
        )}
      </DialogContent>

      <DialogActions className='px-6 py-4'>
        <Button variant='tonal' color='secondary' onClick={() => !saving && onClose()}>
          Batal
        </Button>
        <Button variant='contained' disabled={saving} onClick={() => void handleSubmit()}>
          {saving ? 'Menyimpan...' : editingTemplate ? 'Simpan Perubahan' : 'Simpan Soal'}
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export default QuizTemplateBuilderDialog
