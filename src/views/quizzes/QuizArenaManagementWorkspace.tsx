'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'

import Link from 'next/link'

import Alert from '@mui/material/Alert'
import Avatar from '@mui/material/Avatar'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Checkbox from '@mui/material/Checkbox'
import Chip from '@mui/material/Chip'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import Divider from '@mui/material/Divider'
import FormControlLabel from '@mui/material/FormControlLabel'
import Grid from '@mui/material/Grid2'
import IconButton from '@mui/material/IconButton'
import InputAdornment from '@mui/material/InputAdornment'
import LinearProgress from '@mui/material/LinearProgress'
import MenuItem from '@mui/material/MenuItem'
import Radio from '@mui/material/Radio'
import RadioGroup from '@mui/material/RadioGroup'
import Select from '@mui/material/Select'
import Skeleton from '@mui/material/Skeleton'
import Switch from '@mui/material/Switch'
import Tab from '@mui/material/Tab'
import Tabs from '@mui/material/Tabs'
import TextField from '@mui/material/TextField'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'

import Swal from 'sweetalert2'
import CustomAvatar from '@core/components/mui/Avatar'
import { notify } from '@/libs/toast'
import type {
  QuizArenaStatus,
  QuizCategory,
  QuizLanguage,
  QuizQuestionModePolicy,
  QuizQuestionOrder,
  QuizQuestionScope,
  QuizQuestionType
} from '@/generated/prisma/client'
import type {
  QuizActorRole,
  QuizAnswerReviewDTO,
  QuizArenaAdminDTO,
  QuizAttemptAdminDTO,
  QuizQuestionTemplateDTO
} from '@/services/quiz-arena.service'

import GamificationLeaderboardCard from './GamificationLeaderboardCard'
import QuizTemplateBuilderDialog from './QuizTemplateBuilderDialog'

type TrainingOption = {
  id: string
  code: string
  title: string
  status: string
}

type WorkspacePayload = {
  permissions: {
    actorRole: QuizActorRole
    canManageQuiz: boolean
  }
  trainings: TrainingOption[]
  arenas: QuizArenaAdminDTO[]
  globalTemplates: QuizQuestionTemplateDTO[]
  trainingTemplates: QuizQuestionTemplateDTO[]
}

type Props = {
  trainingId?: string
}

const QUESTION_TYPE_META: Record<
  QuizQuestionType,
  { label: string; color: 'primary' | 'info' | 'warning' | 'success' | 'error'; icon: string }
> = {
  MULTIPLE_CHOICE: { label: 'PG Cepat', color: 'primary', icon: 'tabler-layout-grid' },
  ESSAY: { label: 'Essay Auto', color: 'info', icon: 'tabler-align-left' },
  WORD_BLANK: { label: 'Tebak Kata', color: 'warning', icon: 'tabler-abc' },
  CARD_FLIP: { label: 'Card Flip', color: 'success', icon: 'tabler-cards' },
  GARTIC_CONCEPT: { label: 'Sketsa Konsep', color: 'error', icon: 'tabler-palette' }
}

const formatDateTime = (iso?: string | null) => {
  if (!iso) return '-'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '-'
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(d)
}

const QuizArenaManagementWorkspace = ({ trainingId }: Props) => {
  const [data, setData] = useState<WorkspacePayload | null>(null)
  const [loading, setLoading] = useState(true)
  const [mutating, setMutating] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [mainTab, setMainTab] = useState<'arenas' | 'training_bank' | 'global_bank' | 'leaderboard'>(
    'arenas'
  )
  const [selectedTrainingFilter, setSelectedTrainingFilter] = useState<string>(trainingId || '')
  const [typeFilter, setTypeFilter] = useState<QuizQuestionType | 'ALL'>('ALL')
  const [langFilter, setLangFilter] = useState<QuizLanguage | 'ALL'>('ALL')
  const [searchQuery, setSearchQuery] = useState('')

  // Question Builder Dialog
  const [builderOpen, setBuilderOpen] = useState(false)
  const [editingTemplate, setEditingTemplate] = useState<QuizQuestionTemplateDTO | null>(null)
  const [builderDefaultScope, setBuilderDefaultScope] = useState<QuizQuestionScope>('GLOBAL')

  // Clone Dialog
  const [cloneSource, setCloneSource] = useState<QuizQuestionTemplateDTO | null>(null)
  const [cloneTargetTrainingId, setCloneTargetTrainingId] = useState('')
  const [cloneTargetArenaId, setCloneTargetArenaId] = useState('')

  // Arena Create / Edit Dialog
  const [arenaDialogOpen, setArenaDialogOpen] = useState(false)
  const [editingArena, setEditingArena] = useState<QuizArenaAdminDTO | null>(null)
  const [arenaTrainingId, setArenaTrainingId] = useState(trainingId || '')
  const [arenaTitle, setArenaTitle] = useState('')
  const [arenaDesc, setArenaDesc] = useState('')
  const [arenaCategory, setArenaCategory] = useState<QuizCategory>('EVALUATION')
  const [arenaStatus, setArenaStatus] = useState<QuizArenaStatus>('OPEN')
  const [arenaLanguage, setArenaLanguage] = useState<QuizLanguage>('ID')
  const [arenaModePolicy, setArenaModePolicy] = useState<QuizQuestionModePolicy>('CONSISTENT')
  const [arenaConsistentType, setArenaConsistentType] =
    useState<QuizQuestionType>('MULTIPLE_CHOICE')
  const [arenaQuestionOrder, setArenaQuestionOrder] = useState<QuizQuestionOrder>('SEQUENTIAL')
  const [arenaStreakBonus, setArenaStreakBonus] = useState(true)
  const [arenaAllowRetry, setArenaAllowRetry] = useState(true)
  const [arenaPassingScore, setArenaPassingScore] = useState('70')
  const [arenaMaxAttempts, setArenaMaxAttempts] = useState('')
  const [selectedTemplateIds, setSelectedTemplateIds] = useState<string[]>([])

  // Attempts & Essay Review Dialog
  const [reviewArena, setReviewArena] = useState<QuizArenaAdminDTO | null>(null)
  const [attempts, setAttempts] = useState<QuizAttemptAdminDTO[]>([])
  const [attemptsLoading, setAttemptsLoading] = useState(false)
  const [editingAnswer, setEditingAnswer] = useState<{
    attemptId: string
    answer: QuizAnswerReviewDTO
  } | null>(null)
  const [manualScoreInput, setManualScoreInput] = useState('')
  const [reviewerNoteInput, setReviewerNoteInput] = useState('')

  const effectiveTrainingFilter = trainingId || selectedTrainingFilter

  const loadWorkspace = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const qs = effectiveTrainingFilter
        ? `?trainingId=${encodeURIComponent(effectiveTrainingFilter)}`
        : ''
      const res = await fetch(`/api/quizzes/workspace${qs}`, { cache: 'no-store' })
      const json = await res.json().catch(() => null)
      if (!res.ok || !json?.success || !json?.data) {
        throw new Error(json?.message || 'Gagal memuat workspace kuis & arena.')
      }
      setData(json.data as WorkspacePayload)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data kuis.')
    } finally {
      setLoading(false)
    }
  }, [effectiveTrainingFilter])

  useEffect(() => {
    void loadWorkspace()
  }, [loadWorkspace])

  const canManage = Boolean(data?.permissions.canManageQuiz)

  const filterTemplatesList = useCallback(
    (items: QuizQuestionTemplateDTO[]) => {
      const q = searchQuery.trim().toLowerCase()
      return items.filter(t => {
        if (typeFilter !== 'ALL' && t.type !== typeFilter) return false
        if (langFilter !== 'ALL' && t.language !== langFilter) return false
        if (!q) return true
        return [t.title ?? '', t.prompt, t.clue ?? '', t.trainingTitle ?? '', t.trainingCode ?? '']
          .join(' ')
          .toLowerCase()
          .includes(q)
      })
    },
    [langFilter, searchQuery, typeFilter]
  )

  const filteredGlobal = useMemo(
    () => filterTemplatesList(data?.globalTemplates ?? []),
    [data?.globalTemplates, filterTemplatesList]
  )
  const filteredScoped = useMemo(
    () => filterTemplatesList(data?.trainingTemplates ?? []),
    [data?.trainingTemplates, filterTemplatesList]
  )

  const filteredArenas = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return (data?.arenas ?? []).filter(a => {
      if (langFilter !== 'ALL' && a.language !== langFilter) return false
      if (!q) return true
      return [a.title, a.description ?? '', a.trainingTitle, a.trainingCode]
        .join(' ')
        .toLowerCase()
        .includes(q)
    })
  }, [data?.arenas, langFilter, searchQuery])

  const openCreateTemplate = (scope: QuizQuestionScope) => {
    setEditingTemplate(null)
    setBuilderDefaultScope(scope)
    setBuilderOpen(true)
  }

  const openEditTemplate = (tpl: QuizQuestionTemplateDTO) => {
    setEditingTemplate(tpl)
    setBuilderDefaultScope(tpl.scope)
    setBuilderOpen(true)
  }

  const handleDeleteTemplate = async (tpl: QuizQuestionTemplateDTO) => {
    const confirm = await Swal.fire({
      title: 'Hapus Template Soal?',
      html: `Soal <strong>${tpl.title || tpl.prompt.slice(0, 60)}</strong> akan dihapus dari bank soal.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Ya, Hapus',
      cancelButtonText: 'Batal',
      confirmButtonColor: '#d32f2f'
    })
    if (!confirm.isConfirmed) return

    setMutating(true)
    try {
      const res = await fetch(`/api/quizzes/templates/${encodeURIComponent(tpl.id)}`, {
        method: 'DELETE'
      })
      const json = await res.json().catch(() => null)
      if (!res.ok || !json?.success) throw new Error(json?.message || 'Gagal menghapus soal.')
      notify.success('Soal berhasil dihapus.')
      await loadWorkspace()
    } catch (err) {
      notify.error(err instanceof Error ? err.message : 'Gagal menghapus soal.')
    } finally {
      setMutating(false)
    }
  }

  const openCloneDialog = (tpl: QuizQuestionTemplateDTO) => {
    setCloneSource(tpl)
    setCloneTargetTrainingId(effectiveTrainingFilter || data?.trainings[0]?.id || '')
    setCloneTargetArenaId('')
  }

  const handleConfirmClone = async () => {
    if (!cloneSource || !cloneTargetTrainingId) {
      notify.error('Pilih pelatihan tujuan terlebih dahulu.')
      return
    }

    setMutating(true)
    try {
      const res = await fetch('/api/quizzes/templates/clone', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          templateId: cloneSource.id,
          targetTrainingId: cloneTargetTrainingId,
          quizArenaId: cloneTargetArenaId || null
        })
      })
      const json = await res.json().catch(() => null)
      if (!res.ok || !json?.success) throw new Error(json?.message || 'Gagal clone template.')
      notify.success(json.message || 'Template berhasil disalin ke pelatihan!')
      setCloneSource(null)
      await loadWorkspace()
    } catch (err) {
      notify.error(err instanceof Error ? err.message : 'Gagal menyalin template.')
    } finally {
      setMutating(false)
    }
  }

  const openCreateArena = () => {
    setEditingArena(null)
    setArenaTrainingId(effectiveTrainingFilter || data?.trainings[0]?.id || '')
    setArenaTitle('')
    setArenaDesc('')
    setArenaCategory('EVALUATION')
    setArenaStatus('OPEN')
    setArenaLanguage('ID')
    setArenaModePolicy('CONSISTENT')
    setArenaConsistentType('MULTIPLE_CHOICE')
    setArenaQuestionOrder('SEQUENTIAL')
    setArenaStreakBonus(true)
    setArenaAllowRetry(true)
    setArenaPassingScore('70')
    setArenaMaxAttempts('')
    setSelectedTemplateIds([])
    setArenaDialogOpen(true)
  }

  const openEditArena = (arena: QuizArenaAdminDTO) => {
    setEditingArena(arena)
    setArenaTrainingId(arena.trainingId)
    setArenaTitle(arena.title)
    setArenaDesc(arena.description ?? '')
    setArenaCategory(arena.category)
    setArenaStatus(arena.status)
    setArenaLanguage(arena.language)
    setArenaModePolicy(arena.questionModePolicy)
    setArenaConsistentType(
      arena.consistentType ?? arena.items[0]?.template.type ?? 'MULTIPLE_CHOICE'
    )
    setArenaQuestionOrder(arena.questionOrder)
    setArenaStreakBonus(arena.streakBonusEnabled)
    setArenaAllowRetry(arena.allowRetry)
    setArenaPassingScore(String(arena.passingScore))
    setArenaMaxAttempts(arena.maxAttempts ? String(arena.maxAttempts) : '')
    setSelectedTemplateIds(arena.items.map(i => i.questionTemplateId))
    setArenaDialogOpen(true)
  }

  const handleSaveArena = async () => {
    if (!arenaTrainingId || !arenaTitle.trim()) {
      notify.error('Pelatihan dan judul kuis / arena wajib diisi.')
      return
    }

    setMutating(true)
    try {
      const endpoint = editingArena
        ? `/api/quizzes/arenas/${encodeURIComponent(editingArena.id)}`
        : '/api/quizzes/arenas'
      const method = editingArena ? 'PATCH' : 'POST'

      const body = editingArena
        ? {
            title: arenaTitle.trim(),
            description: arenaDesc.trim() || null,
            category: arenaCategory,
            status: arenaStatus,
            language: arenaLanguage,
            questionModePolicy: arenaModePolicy,
            consistentType: arenaModePolicy === 'CONSISTENT' ? arenaConsistentType : null,
            questionOrder: arenaQuestionOrder,
            streakBonusEnabled: arenaStreakBonus,
            allowRetry: arenaAllowRetry,
            passingScore: Math.min(100, Math.max(0, Number(arenaPassingScore) || 70)),
            maxAttempts: arenaMaxAttempts.trim() ? Math.max(1, Number(arenaMaxAttempts)) : null,
            orderedTemplateIds: selectedTemplateIds
          }
        : {
            trainingId: arenaTrainingId,
            title: arenaTitle.trim(),
            description: arenaDesc.trim() || null,
            category: arenaCategory,
            status: arenaStatus,
            language: arenaLanguage,
            questionModePolicy: arenaModePolicy,
            consistentType: arenaModePolicy === 'CONSISTENT' ? arenaConsistentType : null,
            questionOrder: arenaQuestionOrder,
            streakBonusEnabled: arenaStreakBonus,
            allowRetry: arenaAllowRetry,
            passingScore: Math.min(100, Math.max(0, Number(arenaPassingScore) || 70)),
            maxAttempts: arenaMaxAttempts.trim() ? Math.max(1, Number(arenaMaxAttempts)) : null,
            templateIds: selectedTemplateIds
          }

      const res = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      })
      const json = await res.json().catch(() => null)
      if (!res.ok || !json?.success) throw new Error(json?.message || 'Gagal menyimpan kuis.')

      notify.success(json.message || 'Kuis / Arena berhasil disimpan!')
      setArenaDialogOpen(false)
      await loadWorkspace()
    } catch (err) {
      notify.error(err instanceof Error ? err.message : 'Gagal menyimpan kuis / arena.')
    } finally {
      setMutating(false)
    }
  }

  const handleQuickToggleStatus = async (arena: QuizArenaAdminDTO) => {
    const nextStatus: QuizArenaStatus = arena.status === 'OPEN' ? 'LOCKED' : 'OPEN'
    setMutating(true)
    try {
      const res = await fetch(`/api/quizzes/arenas/${encodeURIComponent(arena.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus })
      })
      const json = await res.json().catch(() => null)
      if (!res.ok || !json?.success) throw new Error(json?.message || 'Gagal mengubah status.')
      notify.success(
        nextStatus === 'OPEN'
          ? `"${arena.title}" dibuka untuk diakses peserta.`
          : `"${arena.title}" berhasil dikunci.`
      )
      await loadWorkspace()
    } catch (err) {
      notify.error(err instanceof Error ? err.message : 'Gagal mengubah status kuis.')
    } finally {
      setMutating(false)
    }
  }

  const handleDeleteArena = async (arena: QuizArenaAdminDTO) => {
    const confirm = await Swal.fire({
      title: 'Hapus Kuis / Arena?',
      html: `Kuis <strong>${arena.title}</strong> akan dihapus. Soal di bank tetap aman.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Ya, Hapus',
      cancelButtonText: 'Batal',
      confirmButtonColor: '#d32f2f'
    })
    if (!confirm.isConfirmed) return

    setMutating(true)
    try {
      const res = await fetch(`/api/quizzes/arenas/${encodeURIComponent(arena.id)}`, {
        method: 'DELETE'
      })
      const json = await res.json().catch(() => null)
      if (!res.ok || !json?.success) throw new Error(json?.message || 'Gagal menghapus kuis.')
      notify.success('Kuis / Arena dihapus.')
      await loadWorkspace()
    } catch (err) {
      notify.error(err instanceof Error ? err.message : 'Gagal menghapus kuis.')
    } finally {
      setMutating(false)
    }
  }

  const openAttemptsReview = async (arena: QuizArenaAdminDTO) => {
    setReviewArena(arena)
    setAttemptsLoading(true)
    try {
      const res = await fetch(`/api/quizzes/arenas/${encodeURIComponent(arena.id)}/attempts`, {
        cache: 'no-store'
      })
      const json = await res.json().catch(() => null)
      if (!res.ok || !json?.success) throw new Error(json?.message || 'Gagal memuat percobaan.')
      setAttempts((json.data as QuizAttemptAdminDTO[]) ?? [])
    } catch (err) {
      notify.error(err instanceof Error ? err.message : 'Gagal memuat percobaan peserta.')
    } finally {
      setAttemptsLoading(false)
    }
  }

  const handleSaveManualReview = async () => {
    if (!editingAnswer) return
    setMutating(true)
    try {
      const res = await fetch(
        `/api/quizzes/attempts/${encodeURIComponent(editingAnswer.attemptId)}/answers/${encodeURIComponent(editingAnswer.answer.id)}/review`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            manualScore: Number(manualScoreInput) || 0,
            reviewerNote: reviewerNoteInput.trim() || null,
            markReviewed: true
          })
        }
      )
      const json = await res.json().catch(() => null)
      if (!res.ok || !json?.success) throw new Error(json?.message || 'Gagal menyimpan review.')

      setAttempts((json.data as QuizAttemptAdminDTO[]) ?? [])
      setEditingAnswer(null)
      notify.success('Nilai manual tersimpan & nilai evaluasi disinkronkan!')
      await loadWorkspace()
    } catch (err) {
      notify.error(err instanceof Error ? err.message : 'Gagal menyimpan review.')
    } finally {
      setMutating(false)
    }
  }

  if (loading && !data) {
    return (
      <Box className='flex flex-col gap-4'>
        <Skeleton variant='rounded' height={110} />
        <Skeleton variant='rounded' height={360} />
      </Box>
    )
  }

  if (error || !data) {
    return (
      <Alert
        severity='error'
        action={
          <Button color='inherit' size='small' onClick={() => void loadWorkspace()}>
            Muat Ulang
          </Button>
        }
      >
        {error || 'Gagal memuat manajemen Kuis & Arena.'}
      </Alert>
    )
  }

  const openArenasCount = data.arenas.filter(a => a.status === 'OPEN').length
  const totalNeedsReview = data.arenas.reduce((sum, a) => sum + a.needsReviewCount, 0)

  const selectableTemplatesForArena = [
    ...(data.trainingTemplates.filter(t => !arenaTrainingId || t.trainingId === arenaTrainingId)),
    ...data.globalTemplates
  ].filter(t => (arenaModePolicy === 'CONSISTENT' ? t.type === arenaConsistentType : true))

  return (
    <Box className='flex flex-col gap-5'>
      {mutating && <LinearProgress className='rounded' />}

      {/* Header & KPI Strip */}
      <Card variant='outlined' className='rounded-2xl'>
        <CardContent className='p-5 flex flex-col gap-4'>
          <div className='flex flex-wrap items-start justify-between gap-4'>
            <div>
              <div className='flex flex-wrap items-center gap-2'>
                <Typography variant='h5' className='font-bold'>
                  Kuis &amp; Arena Interaktif (PG Cepat, Essay, co_n___, Card Flip, Sketsa Konsep)
                </Typography>
                <Chip
                  size='small'
                  color={canManage ? 'success' : 'info'}
                  variant='tonal'
                  label={
                    canManage
                      ? 'Akses Penuh Pegawai & Admin'
                      : 'Mode Pantau Pelatih'
                  }
                />
              </div>
              <Typography variant='body2' color='text.secondary' className='mt-1'>
                Kelola Template Soal Global lintas pelatihan, snapshot soal khusus pelatihan (anti-duplikasi), kontrol buka/kunci arena, serta review Essay otomatis.
              </Typography>
            </div>

            {canManage && (
              <div className='flex flex-wrap items-center gap-2'>
                <Button
                  variant='tonal'
                  color='secondary'
                  startIcon={<i className='tabler-database-plus' />}
                  onClick={() => openCreateTemplate(effectiveTrainingFilter ? 'TRAINING_SCOPED' : 'GLOBAL')}
                >
                  Buat Soal / Template
                </Button>
                <Button
                  variant='contained'
                  color='primary'
                  startIcon={<i className='tabler-device-gamepad-2' />}
                  onClick={openCreateArena}
                >
                  Buat Kuis / Arena Baru
                </Button>
              </div>
            )}
          </div>

          <Grid container spacing={3}>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <Box className='rounded-xl border border-divider p-3.5 flex items-center justify-between'>
                <div>
                  <Typography variant='caption' color='text.secondary'>
                    Kuis &amp; Arena
                  </Typography>
                  <Typography variant='h5' className='font-bold mt-0.5'>
                    {data.arenas.length}{' '}
                    <Typography component='span' variant='caption' color='success.main'>
                      ({openArenasCount} Terbuka)
                    </Typography>
                  </Typography>
                </div>
                <CustomAvatar variant='rounded' skin='light' color='primary' size={40}>
                  <i className='tabler-device-gamepad-2 text-lg' />
                </CustomAvatar>
              </Box>
            </Grid>

            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <Box className='rounded-xl border border-divider p-3.5 flex items-center justify-between'>
                <div>
                  <Typography variant='caption' color='text.secondary'>
                    Template Global
                  </Typography>
                  <Typography variant='h5' className='font-bold mt-0.5'>
                    {data.globalTemplates.length}
                  </Typography>
                </div>
                <CustomAvatar variant='rounded' skin='light' color='info' size={40}>
                  <i className='tabler-world text-lg' />
                </CustomAvatar>
              </Box>
            </Grid>

            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <Box className='rounded-xl border border-divider p-3.5 flex items-center justify-between'>
                <div>
                  <Typography variant='caption' color='text.secondary'>
                    Soal Khusus Pelatihan
                  </Typography>
                  <Typography variant='h5' className='font-bold mt-0.5'>
                    {data.trainingTemplates.length}
                  </Typography>
                </div>
                <CustomAvatar variant='rounded' skin='light' color='success' size={40}>
                  <i className='tabler-folders text-lg' />
                </CustomAvatar>
              </Box>
            </Grid>

            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <Box className='rounded-xl border border-divider p-3.5 flex items-center justify-between'>
                <div>
                  <Typography variant='caption' color='text.secondary'>
                    Essay Perlu Review
                  </Typography>
                  <Typography
                    variant='h5'
                    className='font-bold mt-0.5'
                    color={totalNeedsReview > 0 ? 'warning.main' : 'text.primary'}
                  >
                    {totalNeedsReview}
                  </Typography>
                </div>
                <CustomAvatar variant='rounded' skin='light' color='warning' size={40}>
                  <i className='tabler-file-check text-lg' />
                </CustomAvatar>
              </Box>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {/* Main Workspace Tabs + Filters */}
      <Card variant='outlined' className='rounded-2xl'>
        <Box className='border-b border-divider px-4 pt-2 flex flex-wrap items-center justify-between gap-2'>
          <Tabs value={mainTab} onChange={(_, v) => setMainTab(v)} variant='scrollable' scrollButtons='auto'>
            <Tab
              value='arenas'
              icon={<i className='tabler-trophy text-lg' />}
              iconPosition='start'
              label={`Daftar Kuis & Arena (${data.arenas.length})`}
            />
            <Tab
              value='training_bank'
              icon={<i className='tabler-folders text-lg' />}
              iconPosition='start'
              label={`Bank Soal Pelatihan (${data.trainingTemplates.length})`}
            />
            <Tab
              value='global_bank'
              icon={<i className='tabler-world text-lg' />}
              iconPosition='start'
              label={`Template Soal Global (${data.globalTemplates.length})`}
            />
            <Tab
              value='leaderboard'
              icon={<i className='tabler-flame text-lg' />}
              iconPosition='start'
              label='Papan Peringkat & Streak'
            />
          </Tabs>
        </Box>

        <CardContent className='p-5 flex flex-col gap-4'>
          {/* Filters */}
          <div className='flex flex-col lg:flex-row lg:items-center gap-3'>
            <TextField
              fullWidth
              size='small'
              placeholder='Cari judul kuis, pertanyaan soal, atau pelatihan...'
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position='start'>
                      <i className='tabler-search text-lg' />
                    </InputAdornment>
                  )
                }
              }}
            />

            {!trainingId && (
              <Select
                size='small'
                displayEmpty
                value={selectedTrainingFilter}
                onChange={e => setSelectedTrainingFilter(e.target.value)}
                sx={{ minWidth: 230 }}
              >
                <MenuItem value=''>Semua Pelatihan</MenuItem>
                {data.trainings.map(tr => (
                  <MenuItem key={tr.id} value={tr.id}>
                    {tr.code} — {tr.title}
                  </MenuItem>
                ))}
              </Select>
            )}

            {mainTab !== 'arenas' && mainTab !== 'leaderboard' && (
              <Select
                size='small'
                value={typeFilter}
                onChange={e => setTypeFilter(e.target.value as QuizQuestionType | 'ALL')}
                sx={{ minWidth: 165 }}
              >
                <MenuItem value='ALL'>Semua Mode Soal</MenuItem>
                <MenuItem value='MULTIPLE_CHOICE'>PG Cepat</MenuItem>
                <MenuItem value='ESSAY'>Essay Auto-Score</MenuItem>
                <MenuItem value='WORD_BLANK'>Tebak Kata co_n___</MenuItem>
                <MenuItem value='CARD_FLIP'>Card Flip Memori</MenuItem>
                <MenuItem value='GARTIC_CONCEPT'>Arena Sketsa Konsep</MenuItem>
              </Select>
            )}

            <Select
              size='small'
              value={langFilter}
              onChange={e => setLangFilter(e.target.value as QuizLanguage | 'ALL')}
              sx={{ minWidth: 130 }}
            >
              <MenuItem value='ALL'>ID &amp; EN</MenuItem>
              <MenuItem value='ID'>Bahasa ID</MenuItem>
              <MenuItem value='EN'>English EN</MenuItem>
            </Select>
          </div>

          {/* TAB 1: ARENAS */}
          {mainTab === 'arenas' && (
            <div className='flex flex-col gap-3.5'>
              {filteredArenas.length === 0 ? (
                <Box className='rounded-xl border border-dashed border-divider py-12 text-center'>
                  <Typography variant='h6' className='font-semibold'>
                    Belum Ada Kuis / Arena Interaktif
                  </Typography>
                  <Typography variant='body2' color='text.secondary' className='mt-1'>
                    Buat kuis evaluasi atau Fun Arena Sketsa Konsep &amp; Card Flip untuk pelatihan ini.
                  </Typography>
                </Box>
              ) : (
                filteredArenas.map(arena => (
                  <Card
                    key={arena.id}
                    variant='outlined'
                    className='rounded-xl overflow-hidden'
                    sx={{
                      borderLeftWidth: 5,
                      borderLeftColor:
                        arena.category === 'FUN_ARENA'
                          ? 'var(--mui-palette-warning-main)'
                          : 'var(--mui-palette-primary-main)'
                    }}
                  >
                    <CardContent className='p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4'>
                      <div className='min-w-0 flex-1'>
                        <div className='flex flex-wrap items-center gap-2 mb-1.5'>
                          <Chip
                            size='small'
                            variant='filled'
                            color={arena.category === 'FUN_ARENA' ? 'warning' : 'primary'}
                            label={
                              arena.category === 'FUN_ARENA'
                                ? 'FUN ARENA · XP & SERU-SERUAN'
                                : 'EVALUASI NILAI PELATIHAN'
                            }
                            sx={{ fontWeight: 700 }}
                          />
                          <Chip
                            size='small'
                            variant='tonal'
                            color={arena.status === 'OPEN' ? 'success' : 'error'}
                            icon={
                              <i
                                className={
                                  arena.status === 'OPEN' ? 'tabler-lock-open text-xs' : 'tabler-lock text-xs'
                                }
                              />
                            }
                            label={arena.status === 'OPEN' ? 'Terbuka (OPEN)' : 'Terkunci (LOCKED)'}
                          />
                          <Chip size='small' variant='outlined' label={arena.language} />
                          <Chip
                            size='small'
                            variant='tonal'
                            color={arena.questionModePolicy === 'CONSISTENT' ? 'info' : 'secondary'}
                            label={
                              arena.questionModePolicy === 'CONSISTENT'
                                ? `Konsisten: ${arena.consistentType ? QUESTION_TYPE_META[arena.consistentType].label : '1 Mode'}`
                                : 'Campuran Tipe'
                            }
                          />
                          <Chip
                            size='small'
                            variant='outlined'
                            label={arena.questionOrder === 'RANDOM' ? 'Urutan Acak' : 'Berurutan'}
                          />
                          {arena.needsReviewCount > 0 && (
                            <Chip
                              size='small'
                              color='warning'
                              label={`${arena.needsReviewCount} Perlu Review Essay`}
                            />
                          )}
                        </div>

                        <Typography variant='h6' className='font-bold'>
                          {arena.title}
                        </Typography>
                        <Typography variant='caption' color='text.secondary' className='block mt-0.5'>
                          {arena.trainingCode} — {arena.trainingTitle} • {arena.itemsCount} Soal •{' '}
                          {arena.attemptsCount} Percobaan • KKM {arena.passingScore}%
                        </Typography>

                        {arena.items.length > 0 && (
                          <div className='mt-2.5 flex flex-wrap gap-1.5'>
                            {Array.from(new Set(arena.items.map(i => i.template.type))).map(t => (
                              <Chip
                                key={t}
                                size='small'
                                variant='tonal'
                                color={QUESTION_TYPE_META[t].color}
                                icon={<i className={`${QUESTION_TYPE_META[t].icon} text-xs`} />}
                                label={QUESTION_TYPE_META[t].label}
                              />
                            ))}
                          </div>
                        )}
                      </div>

                      <div className='flex flex-wrap items-center gap-2 shrink-0'>
                        {canManage && (
                          <Button
                            size='small'
                            variant='tonal'
                            color={arena.status === 'OPEN' ? 'warning' : 'success'}
                            startIcon={
                              <i
                                className={arena.status === 'OPEN' ? 'tabler-lock' : 'tabler-lock-open'}
                              />
                            }
                            onClick={() => void handleQuickToggleStatus(arena)}
                          >
                            {arena.status === 'OPEN' ? 'Kunci' : 'Buka'}
                          </Button>
                        )}
                        <Button
                          size='small'
                          variant='tonal'
                          color='info'
                          startIcon={<i className='tabler-list-check' />}
                          onClick={() => void openAttemptsReview(arena)}
                        >
                          Nilai &amp; Review ({arena.attemptsCount})
                        </Button>
                        <Button
                          size='small'
                          variant='tonal'
                          color='success'
                          component={Link}
                          href={`/participant/trainings/${arena.trainingId}/learning/quizzes/${arena.id}`}
                          target='_blank'
                          startIcon={<i className='tabler-player-play' />}
                        >
                          Preview Arena
                        </Button>
                        {canManage && (
                          <>
                            <Button
                              size='small'
                              variant='contained'
                              color='primary'
                              startIcon={<i className='tabler-edit' />}
                              onClick={() => openEditArena(arena)}
                            >
                              Rakit Soal
                            </Button>
                            <IconButton
                              size='small'
                              color='error'
                              onClick={() => void handleDeleteArena(arena)}
                            >
                              <i className='tabler-trash text-lg' />
                            </IconButton>
                          </>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          )}

          {/* TAB 2 & TAB 3: TEMPLATE BANK */}
          {(mainTab === 'training_bank' || mainTab === 'global_bank') && (
            <div className='flex flex-col gap-3'>
              <div className='flex flex-wrap items-center justify-between gap-2'>
                <Typography variant='body2' color='text.secondary'>
                  {mainTab === 'global_bank'
                    ? 'Template Global dapat di-clone menjadi salinan snapshot ke pelatihan mana saja tanpa merusak template aslinya.'
                    : 'Soal khusus pelatihan aman diubah langsung atau disalin ulang ke pelatihan lain.'}
                </Typography>
                {canManage && (
                  <Button
                    size='small'
                    variant='tonal'
                    color='primary'
                    startIcon={<i className='tabler-plus' />}
                    onClick={() =>
                      openCreateTemplate(
                        mainTab === 'global_bank' ? 'GLOBAL' : 'TRAINING_SCOPED'
                      )
                    }
                  >
                    {mainTab === 'global_bank'
                      ? 'Tambah Template Global'
                      : 'Tambah Soal Khusus Pelatihan'}
                  </Button>
                )}
              </div>

              {(mainTab === 'global_bank' ? filteredGlobal : filteredScoped).length === 0 ? (
                <Box className='rounded-xl border border-dashed border-divider py-12 text-center'>
                  <Typography variant='body1' color='text.secondary'>
                    Belum ada soal yang cocok dengan filter saat ini.
                  </Typography>
                </Box>
              ) : (
                <Grid container spacing={3}>
                  {(mainTab === 'global_bank' ? filteredGlobal : filteredScoped).map(tpl => {
                    const meta = QUESTION_TYPE_META[tpl.type]
                    return (
                      <Grid key={tpl.id} size={{ xs: 12, md: 6 }}>
                        <Card variant='outlined' className='h-full rounded-xl'>
                          <CardContent className='p-4 flex flex-col justify-between h-full gap-3'>
                            <div>
                              <div className='flex flex-wrap items-center justify-between gap-2 mb-2'>
                                <div className='flex flex-wrap items-center gap-1.5'>
                                  <Chip
                                    size='small'
                                    variant='tonal'
                                    color={meta.color}
                                    icon={<i className={`${meta.icon} text-xs`} />}
                                    label={meta.label}
                                  />
                                  <Chip size='small' variant='outlined' label={tpl.language} />
                                  <Chip size='small' color='primary' variant='tonal' label={`${tpl.points} pts`} />
                                  {tpl.timerSeconds && (
                                    <Chip size='small' variant='outlined' label={`${tpl.timerSeconds}s`} />
                                  )}
                                </div>
                                <Chip
                                  size='small'
                                  variant='tonal'
                                  color={tpl.scope === 'GLOBAL' ? 'info' : 'secondary'}
                                  label={tpl.scope === 'GLOBAL' ? 'Global' : tpl.trainingCode || 'Pelatihan'}
                                />
                              </div>

                              {tpl.title && (
                                <Typography variant='subtitle2' className='font-bold'>
                                  {tpl.title}
                                </Typography>
                              )}
                              <Typography variant='body2' color='text.secondary' className='mt-1 line-clamp-2'>
                                {tpl.prompt}
                              </Typography>
                              {tpl.sourceTemplateTitle && (
                                <Typography variant='caption' color='info.main' className='block mt-1.5'>
                                  <i className='tabler-copy text-xs mr-1' />
                                  Snapshot dari: {tpl.sourceTemplateTitle}
                                </Typography>
                              )}
                            </div>

                            <div className='flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-divider'>
                              <Typography variant='caption' color='text.disabled'>
                                Dipakai di {tpl.usageCount} arena
                              </Typography>
                              {canManage && (
                                <div className='flex items-center gap-1.5'>
                                  <Button
                                    size='small'
                                    variant='tonal'
                                    color='success'
                                    startIcon={<i className='tabler-copy' />}
                                    onClick={() => openCloneDialog(tpl)}
                                  >
                                    Clone ke Pelatihan
                                  </Button>
                                  <Tooltip title='Edit Soal'>
                                    <IconButton size='small' onClick={() => openEditTemplate(tpl)}>
                                      <i className='tabler-edit text-base' />
                                    </IconButton>
                                  </Tooltip>
                                  <Tooltip title='Hapus Soal'>
                                    <IconButton
                                      size='small'
                                      color='error'
                                      onClick={() => void handleDeleteTemplate(tpl)}
                                    >
                                      <i className='tabler-trash text-base' />
                                    </IconButton>
                                  </Tooltip>
                                </div>
                              )}
                            </div>
                          </CardContent>
                        </Card>
                      </Grid>
                    )
                  })}
                </Grid>
              )}
            </div>
          )}

          {/* TAB 4: LEADERBOARD LIVE */}
          {mainTab === 'leaderboard' && (
            <GamificationLeaderboardCard trainingId={effectiveTrainingFilter || undefined} />
          )}
        </CardContent>
      </Card>

      {/* Builder Modal */}
      <QuizTemplateBuilderDialog
        open={builderOpen}
        onClose={() => setBuilderOpen(false)}
        onSaved={loadWorkspace}
        editingTemplate={editingTemplate}
        defaultScope={builderDefaultScope}
        defaultTrainingId={effectiveTrainingFilter}
        trainings={data.trainings}
      />

      {/* Clone Template Modal */}
      <Dialog open={Boolean(cloneSource)} onClose={() => !mutating && setCloneSource(null)} maxWidth='sm' fullWidth>
        <DialogTitle component='div'>
          <Typography component='h2' variant='h6' className='font-bold'>
            Clone Template ke Pelatihan (Snapshot Aman)
          </Typography>
          <Typography component='p' variant='caption' color='text.secondary'>
            Membuat salinan terpisah khusus pelatihan target sehingga template sumber tidak ikut berubah saat diedit.
          </Typography>
        </DialogTitle>
        <DialogContent dividers className='flex flex-col gap-4 py-4'>
          {cloneSource && (
            <Alert severity='info'>
              Sumber: <strong>{cloneSource.title || cloneSource.prompt.slice(0, 80)}</strong>
            </Alert>
          )}
          <Select
            fullWidth
            size='small'
            value={cloneTargetTrainingId}
            onChange={e => {
              setCloneTargetTrainingId(e.target.value)
              setCloneTargetArenaId('')
            }}
          >
            {data.trainings.map(tr => (
              <MenuItem key={tr.id} value={tr.id}>
                {tr.code} — {tr.title}
              </MenuItem>
            ))}
          </Select>

          <Select
            fullWidth
            size='small'
            displayEmpty
            value={cloneTargetArenaId}
            onChange={e => setCloneTargetArenaId(e.target.value)}
          >
            <MenuItem value=''>Simpan di Bank Soal Pelatihan saja (Opsional pilih arena)</MenuItem>
            {data.arenas
              .filter(a => a.trainingId === cloneTargetTrainingId)
              .map(a => (
                <MenuItem key={a.id} value={a.id}>
                  Langsung masukkan ke: {a.title}
                </MenuItem>
              ))}
          </Select>
        </DialogContent>
        <DialogActions className='px-6 py-4'>
          <Button variant='tonal' color='secondary' onClick={() => setCloneSource(null)}>
            Batal
          </Button>
          <Button variant='contained' disabled={mutating} onClick={() => void handleConfirmClone()}>
            Clone Sekarang
          </Button>
        </DialogActions>
      </Dialog>

      {/* Create / Edit Arena & Question Assembly Dialog */}
      <Dialog
        open={arenaDialogOpen}
        onClose={() => !mutating && setArenaDialogOpen(false)}
        maxWidth='md'
        fullWidth
      >
        <DialogTitle component='div' className='flex items-center justify-between gap-2'>
          <div>
            <Typography component='h2' variant='h6' className='font-bold'>
              {editingArena ? 'Pengaturan & Rakit Soal Kuis / Arena' : 'Buat Kuis / Arena Interaktif Baru'}
            </Typography>
            <Typography component='p' variant='caption' color='text.secondary'>
              Pilih dari soal pelatihan maupun template global (otomatis ter-snapshot ke pelatihan).
            </Typography>
          </div>
          <IconButton size='small' onClick={() => !mutating && setArenaDialogOpen(false)}>
            <i className='tabler-x' />
          </IconButton>
        </DialogTitle>
        <DialogContent dividers className='flex flex-col gap-4 py-4'>
          {!editingArena && !trainingId && (
            <Select
              fullWidth
              size='small'
              value={arenaTrainingId}
              onChange={e => setArenaTrainingId(e.target.value)}
            >
              {data.trainings.map(tr => (
                <MenuItem key={tr.id} value={tr.id}>
                  {tr.code} — {tr.title}
                </MenuItem>
              ))}
            </Select>
          )}

          <TextField
            fullWidth
            size='small'
            label='Judul Kuis / Arena'
            placeholder='Contoh: Kuis Evaluasi HPP & Arena Sketsa Istilah Usaha'
            value={arenaTitle}
            onChange={e => setArenaTitle(e.target.value)}
          />

          <TextField
            fullWidth
            multiline
            rows={2}
            size='small'
            label='Deskripsi / Aturan Main (Opsional)'
            value={arenaDesc}
            onChange={e => setArenaDesc(e.target.value)}
          />

          <Grid container spacing={3}>
            <Grid size={{ xs: 12, sm: 4 }}>
              <Typography variant='caption' color='text.secondary' className='mb-1 block'>
                Mode &amp; Dampak Nilai
              </Typography>
              <RadioGroup
                value={arenaCategory}
                onChange={e => setArenaCategory(e.target.value as QuizCategory)}
              >
                <FormControlLabel
                  value='EVALUATION'
                  control={<Radio size='small' />}
                  label='Evaluasi (Masuk Nilai Pelatihan)'
                />
                <FormControlLabel
                  value='FUN_ARENA'
                  control={<Radio size='small' />}
                  label='Fun Arena (Poin XP & Seru-seruan)'
                />
              </RadioGroup>
            </Grid>

            <Grid size={{ xs: 12, sm: 4 }}>
              <Typography variant='caption' color='text.secondary' className='mb-1 block'>
                Status Akses
              </Typography>
              <Select
                fullWidth
                size='small'
                value={arenaStatus}
                onChange={e => setArenaStatus(e.target.value as QuizArenaStatus)}
              >
                <MenuItem value='OPEN'>OPEN (Terbuka Kapan Saja)</MenuItem>
                <MenuItem value='LOCKED'>LOCKED (Dikunci Admin/Pegawai)</MenuItem>
              </Select>
            </Grid>

            <Grid size={{ xs: 12, sm: 4 }}>
              <Typography variant='caption' color='text.secondary' className='mb-1 block'>
                Bahasa Default
              </Typography>
              <Select
                fullWidth
                size='small'
                value={arenaLanguage}
                onChange={e => setArenaLanguage(e.target.value as QuizLanguage)}
              >
                <MenuItem value='ID'>Indonesia (ID)</MenuItem>
                <MenuItem value='EN'>English (EN)</MenuItem>
              </Select>
            </Grid>
          </Grid>

          <Grid container spacing={3}>
            <Grid size={{ xs: 12, sm: 4 }}>
              <Typography variant='caption' color='text.secondary' className='mb-1 block'>
                Kebijakan Tipe Soal
              </Typography>
              <Select
                fullWidth
                size='small'
                value={arenaModePolicy}
                onChange={e => {
                  const next = e.target.value as QuizQuestionModePolicy
                  setArenaModePolicy(next)
                  if (next === 'CONSISTENT') {
                    setSelectedTemplateIds(prev =>
                      prev.filter(id => {
                        const t = [...(data?.trainingTemplates ?? []), ...(data?.globalTemplates ?? [])].find(
                          x => x.id === id
                        )
                        return t?.type === arenaConsistentType
                      })
                    )
                  }
                }}
              >
                <MenuItem value='CONSISTENT'>Konsisten (1 Mode Soal Saja)</MenuItem>
                <MenuItem value='MIXED'>Campuran (Semua Tipe Boleh)</MenuItem>
              </Select>
            </Grid>

            {arenaModePolicy === 'CONSISTENT' && (
              <Grid size={{ xs: 12, sm: 4 }}>
                <Typography variant='caption' color='text.secondary' className='mb-1 block'>
                  Fokus Mode Soal
                </Typography>
                <Select
                  fullWidth
                  size='small'
                  value={arenaConsistentType}
                  onChange={e => {
                    const nextType = e.target.value as QuizQuestionType
                    setArenaConsistentType(nextType)
                    setSelectedTemplateIds(prev =>
                      prev.filter(id => {
                        const t = [...(data?.trainingTemplates ?? []), ...(data?.globalTemplates ?? [])].find(
                          x => x.id === id
                        )
                        return t?.type === nextType
                      })
                    )
                  }}
                >
                  <MenuItem value='MULTIPLE_CHOICE'>Pilihan Ganda Cepat Saja</MenuItem>
                  <MenuItem value='ESSAY'>Essay Auto-Score Saja</MenuItem>
                  <MenuItem value='WORD_BLANK'>Tebak Kata (co_n___) Saja</MenuItem>
                  <MenuItem value='CARD_FLIP'>Card Flip Memori Saja</MenuItem>
                  <MenuItem value='GARTIC_CONCEPT'>Arena Sketsa Konsep Saja</MenuItem>
                </Select>
              </Grid>
            )}

            <Grid size={{ xs: 12, sm: arenaModePolicy === 'CONSISTENT' ? 4 : 8 }}>
              <Typography variant='caption' color='text.secondary' className='mb-1 block'>
                Urutan Penyajian Soal
              </Typography>
              <Select
                fullWidth
                size='small'
                value={arenaQuestionOrder}
                onChange={e => setArenaQuestionOrder(e.target.value as QuizQuestionOrder)}
              >
                <MenuItem value='SEQUENTIAL'>Berurutan (Sesuai Urutan Bank)</MenuItem>
                <MenuItem value='RANDOM'>Acak (Random Setiap Sesi)</MenuItem>
              </Select>
            </Grid>
          </Grid>

          <Grid container spacing={3}>
            <Grid size={{ xs: 6, sm: 3 }}>
              <TextField
                fullWidth
                size='small'
                type='number'
                label='KKM / Passing Score (%)'
                value={arenaPassingScore}
                onChange={e => setArenaPassingScore(e.target.value)}
              />
            </Grid>
            <Grid size={{ xs: 6, sm: 3 }}>
              <TextField
                fullWidth
                size='small'
                type='number'
                label='Maks Percobaan (Kosong = bebas)'
                value={arenaMaxAttempts}
                onChange={e => setArenaMaxAttempts(e.target.value)}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }} className='flex flex-wrap items-center gap-4'>
              <FormControlLabel
                control={
                  <Switch
                    checked={arenaStreakBonus}
                    onChange={e => setArenaStreakBonus(e.target.checked)}
                  />
                }
                label='Bonus Streak'
              />
              <FormControlLabel
                control={
                  <Switch
                    checked={arenaAllowRetry}
                    onChange={e => setArenaAllowRetry(e.target.checked)}
                  />
                }
                label='Izinkan Ulang'
              />
            </Grid>
          </Grid>

          <Divider />

          <div>
            <Typography variant='subtitle2' className='font-bold mb-2'>
              Pilih Soal dari Bank ({selectedTemplateIds.length} terpilih)
            </Typography>
            <Box className='max-h-60 overflow-y-auto rounded-xl border border-divider p-2 flex flex-col gap-1.5'>
              {selectableTemplatesForArena.map(tpl => {
                const checked = selectedTemplateIds.includes(tpl.id)
                const meta = QUESTION_TYPE_META[tpl.type]
                return (
                  <Box
                    key={tpl.id}
                    onClick={() =>
                      setSelectedTemplateIds(prev =>
                        checked ? prev.filter(id => id !== tpl.id) : [...prev, tpl.id]
                      )
                    }
                    className={`cursor-pointer flex items-center justify-between gap-2 rounded-lg p-2 transition-colors ${
                      checked ? 'bg-primary/10 border border-primary/30' : 'hover:bg-actionHover'
                    }`}
                  >
                    <div className='flex items-center gap-2 min-w-0'>
                      <Checkbox size='small' checked={checked} />
                      <Chip size='small' variant='tonal' color={meta.color} label={meta.label} />
                      <Chip
                        size='small'
                        variant='outlined'
                        color={tpl.scope === 'GLOBAL' ? 'info' : 'secondary'}
                        label={tpl.scope === 'GLOBAL' ? 'Global' : 'Pelatihan'}
                      />
                      <Typography variant='body2' className='truncate font-medium'>
                        {tpl.title || tpl.prompt}
                      </Typography>
                    </div>
                    <Typography variant='caption' color='text.secondary' className='shrink-0'>
                      {tpl.points} pts
                    </Typography>
                  </Box>
                )
              })}
            </Box>
          </div>
        </DialogContent>
        <DialogActions className='px-6 py-4'>
          <Button variant='tonal' color='secondary' onClick={() => setArenaDialogOpen(false)}>
            Batal
          </Button>
          <Button variant='contained' disabled={mutating} onClick={() => void handleSaveArena()}>
            {editingArena ? 'Simpan Perubahan' : 'Terbitkan Kuis / Arena'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Review Attempts & Manual Essay Score Override Dialog */}
      <Dialog
        open={Boolean(reviewArena)}
        onClose={() => !mutating && setReviewArena(null)}
        maxWidth='md'
        fullWidth
      >
        {reviewArena && (
          <>
            <DialogTitle component='div' className='flex items-center justify-between gap-2'>
              <div>
                <Typography component='h2' variant='h6' className='font-bold'>
                  Hasil &amp; Review Nilai: {reviewArena.title}
                </Typography>
                <Typography component='p' variant='caption' color='text.secondary'>
                  Tinjau jawaban peserta, kata kunci Essay yang cocok, dan lakukan override nilai manual bila perlu.
                </Typography>
              </div>
              <IconButton size='small' onClick={() => setReviewArena(null)}>
                <i className='tabler-x' />
              </IconButton>
            </DialogTitle>
            <DialogContent dividers className='flex flex-col gap-4 py-4'>
              {attemptsLoading ? (
                <Skeleton variant='rounded' height={180} />
              ) : attempts.length === 0 ? (
                <Typography variant='body2' color='text.secondary' className='py-8 text-center'>
                  Belum ada peserta yang mengumpulkan kuis / arena ini.
                </Typography>
              ) : (
                attempts.map(att => (
                  <Card key={att.id} variant='outlined' className='rounded-xl'>
                    <CardContent className='p-4 flex flex-col gap-3'>
                      <div className='flex flex-wrap items-center justify-between gap-3'>
                        <div className='flex items-center gap-2.5'>
                          <Avatar src={att.avatarUrl || undefined} sx={{ width: 36, height: 36 }}>
                            {att.userFullName.charAt(0)}
                          </Avatar>
                          <div>
                            <Typography variant='subtitle2' className='font-bold'>
                              {att.userFullName}
                            </Typography>
                            <Typography variant='caption' color='text.secondary'>
                              Dikirim {formatDateTime(att.submittedAt)} • Streak Maks {att.maxStreak} •{' '}
                              {att.xpEarned} XP
                            </Typography>
                          </div>
                        </div>

                        <div className='flex flex-wrap items-center gap-2'>
                          {att.needsReview && (
                            <Chip size='small' color='warning' label='Perlu Review Manual' />
                          )}
                          <Chip
                            size='small'
                            color='primary'
                            label={`${att.finalScore}/${att.maxPossibleScore} (${att.percentageScore}%)`}
                            sx={{ fontWeight: 700 }}
                          />
                        </div>
                      </div>

                      <div className='flex flex-col gap-2'>
                        {att.answers.map((ans, idx) => (
                          <Box key={ans.id} className='rounded-lg bg-actionHover/50 p-3'>
                            <div className='flex flex-wrap items-center justify-between gap-2 mb-1'>
                              <div className='flex items-center gap-1.5'>
                                <Chip
                                  size='small'
                                  variant='tonal'
                                  color={QUESTION_TYPE_META[ans.questionType].color}
                                  label={`#${idx + 1} ${QUESTION_TYPE_META[ans.questionType].label}`}
                                />
                                <Typography variant='body2' className='font-semibold'>
                                  {ans.questionTitle || ans.questionPrompt.slice(0, 70)}
                                </Typography>
                              </div>
                              <div className='flex items-center gap-2'>
                                {ans.needsReview && (
                                  <Chip size='small' color='warning' variant='tonal' label='Review' />
                                )}
                                <Chip
                                  size='small'
                                  color={ans.manualScore !== null ? 'warning' : 'success'}
                                  label={`Skor: ${ans.finalScore}/${ans.maxPoints}${ans.manualScore !== null ? ' (Manual)' : ' (Auto)'}`}
                                />
                                {canManage && (
                                  <Button
                                    size='small'
                                    variant='outlined'
                                    onClick={() => {
                                      setEditingAnswer({ attemptId: att.id, answer: ans })
                                      setManualScoreInput(String(ans.finalScore))
                                      setReviewerNoteInput(ans.reviewerNote ?? '')
                                    }}
                                  >
                                    Override Nilai
                                  </Button>
                                )}
                              </div>
                            </div>

                            {ans.questionType === 'ESSAY' && Boolean(ans.answerJson?.essayText) && (
                              <Typography variant='body2' color='text.secondary' className='mt-1'>
                                Jawaban: &ldquo;{String(ans.answerJson?.essayText)}&rdquo;
                              </Typography>
                            )}
                            {ans.matchedKeywords.length > 0 && (
                              <div className='mt-1.5 flex flex-wrap gap-1'>
                                {ans.matchedKeywords.map(kw => (
                                  <Chip
                                    key={kw.phrase}
                                    size='small'
                                    color='success'
                                    variant='tonal'
                                    label={`Cocok: "${kw.phrase}"`}
                                  />
                                ))}
                              </div>
                            )}
                            {ans.reviewerNote && (
                              <Typography variant='caption' color='warning.main' className='block mt-1'>
                                Catatan Reviewer: {ans.reviewerNote}
                              </Typography>
                            )}
                          </Box>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </DialogContent>
          </>
        )}
      </Dialog>

      {/* Sub-dialog Override Manual Answer Score */}
      <Dialog
        open={Boolean(editingAnswer)}
        onClose={() => !mutating && setEditingAnswer(null)}
        maxWidth='xs'
        fullWidth
      >
        {editingAnswer && (
          <>
            <DialogTitle component='div'>
              <Typography component='h2' variant='h6' className='font-bold'>
                Review &amp; Override Skor Jawaban
              </Typography>
            </DialogTitle>
            <DialogContent dividers className='flex flex-col gap-3 py-4'>
              <TextField
                fullWidth
                size='small'
                type='number'
                label={`Skor Manual (0 - ${editingAnswer.answer.maxPoints})`}
                value={manualScoreInput}
                onChange={e => setManualScoreInput(e.target.value)}
                slotProps={{ htmlInput: { min: 0, max: editingAnswer.answer.maxPoints } }}
              />
              <TextField
                fullWidth
                multiline
                rows={3}
                size='small'
                label='Catatan Reviewer (Opsional)'
                value={reviewerNoteInput}
                onChange={e => setReviewerNoteInput(e.target.value)}
              />
            </DialogContent>
            <DialogActions className='px-6 py-3'>
              <Button variant='tonal' color='secondary' onClick={() => setEditingAnswer(null)}>
                Batal
              </Button>
              <Button variant='contained' disabled={mutating} onClick={() => void handleSaveManualReview()}>
                Simpan Review
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>
    </Box>
  )
}

export default QuizArenaManagementWorkspace
