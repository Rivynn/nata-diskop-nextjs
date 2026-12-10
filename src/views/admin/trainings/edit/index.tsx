'use client'

import { useCallback, useEffect, useState } from 'react'
import type { ComponentType, ReactNode } from 'react'

import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  LinearProgress,
  Stepper,
  Step as MuiStep,
  StepLabel,
  Typography
} from '@mui/material'

import classnames from 'classnames'
import Swal from 'sweetalert2'

import CustomAvatar from '@core/components/mui/Avatar'
import StepperWrapper from '@core/styles/stepper'
import { useTrainingMutation } from '@/hooks/training/useTrainingMutation'
import type { TrainingUpsertPayload } from '@/services/training.service'

import StepTrainingInfo from './steps/StepTrainingInfo'
import StepMedia from './steps/StepMedia'
import StepScheduleRegistration from './steps/StepScheduleRegistration'
import StepAssessment from './steps/StepAssessment'
import StepReview from './steps/StepReview'

type StepItem = {
  icon: string
  title: string
  subtitle: string
}

type StepData = Record<string, unknown>

export type EditTrainingWizardData = {
  trainingInfo: StepData
  media: StepData
  scheduleRegistration: StepData
  assessment: StepData
}

type EditTrainingProps = {
  trainingId: string
  initialStep?: number
  onSuccess?: (result: unknown) => void
  onCancel?: () => void
}

const steps: StepItem[] = [
  {
    icon: 'tabler-file-text',
    title: 'Informasi Program',
    subtitle: 'Identitas, kategori, dan deskripsi'
  },
  {
    icon: 'tabler-photo',
    title: 'Cover & Promosi',
    subtitle: 'Visual dan konten promosi'
  },
  {
    icon: 'tabler-calendar-event',
    title: 'Jadwal & Pendaftaran',
    subtitle: 'Jadwal sesi, kuota, dan seleksi'
  },
  {
    icon: 'tabler-chart-bar',
    title: 'Penilaian & Sertifikat',
    subtitle: 'Rentang nilai dan kelulusan'
  },
  {
    icon: 'tabler-clipboard-check',
    title: 'Ringkasan & Simpan',
    subtitle: 'Periksa dan simpan perubahan'
  }
]

const TrainingInfoStep = StepTrainingInfo as ComponentType<any>
const MediaStep = StepMedia as ComponentType<any>
const ScheduleRegistrationStep =
  StepScheduleRegistration as ComponentType<any>
const AssessmentStep = StepAssessment as ComponentType<any>
const ReviewStep = StepReview as ComponentType<any>

const createEmptyWizardData = (): EditTrainingWizardData => ({
  trainingInfo: {},
  media: {},
  scheduleRegistration: {},
  assessment: {}
})

function extractPersistedUrl(raw: unknown, fallback?: unknown): string | null {
  if (
    typeof fallback === 'string' &&
    fallback.trim() &&
    !fallback.startsWith('blob:')
  ) {
    return fallback.trim()
  }
  if (typeof raw === 'string' && raw.trim() && !raw.startsWith('blob:')) {
    return raw.trim()
  }
  if (raw && typeof raw === 'object') {
    const rec = raw as Record<string, unknown>
    for (const key of ['url', 'coverUrl', 'bannerUrl']) {
      const val = rec[key]
      if (typeof val === 'string' && val.trim() && !val.startsWith('blob:')) {
        return val.trim()
      }
    }
  }
  return null
}

function buildEditTrainingPayload(
  wizardData: EditTrainingWizardData
): TrainingUpsertPayload {
  const info = wizardData.trainingInfo ?? {}
  const media = wizardData.media ?? {}
  const schedule = wizardData.scheduleRegistration ?? {}
  const assessment = wizardData.assessment ?? {}
  const promo =
    media.promotion && typeof media.promotion === 'object'
      ? (media.promotion as Record<string, unknown>)
      : {}

  const rawInstructors = Array.isArray(info.instructors) ? info.instructors : []
  const instructors = rawInstructors.map(item => {
    const rec = item as Record<string, unknown>
    return {
      id: String(rec.id ?? ''),
      trainerProfileId: String(rec.trainerProfileId ?? rec.id ?? ''),
      role: rec.role === 'head' ? ('HEAD' as const) : ('INSTRUCTOR' as const)
    }
  })

  const isEnabledAssessment =
    typeof assessment.enabled === 'boolean'
      ? assessment.enabled
      : typeof assessment.assessmentEnabled === 'boolean'
        ? assessment.assessmentEnabled
        : true

  return {
    title: String(info.title ?? '').trim(),
    slug: String(info.slug ?? '').trim() || undefined,
    category: String(info.category ?? '').trim() || undefined,
    categoryId:
      typeof info.categoryId === 'number' ? info.categoryId : undefined,
    vendorId:
      info.partnerId !== null &&
      info.partnerId !== undefined &&
      info.partnerId !== ''
        ? Number(info.partnerId)
        : null,
    level: String(info.level ?? '').trim() || undefined,
    method: String(info.method ?? '').trim() || undefined,
    shortDescription: String(info.shortDescription ?? '').trim(),
    description:
      String(
        info.description ?? media.description ?? info.shortDescription ?? ''
      ).trim() || undefined,
    targetAudience: String(info.targetAudience ?? '').trim() || undefined,
    competencies: Array.isArray(info.competencies)
      ? info.competencies.map(String)
      : [],
    tags: Array.isArray(info.tags) ? info.tags.map(String) : [],
    benefits: Array.isArray(info.benefits) ? info.benefits.map(String) : [],
    requirements: Array.isArray(info.requirements)
      ? info.requirements.map(String)
      : [],
    startDate: info.startDate ? String(info.startDate) : null,
    endDate: info.endDate ? String(info.endDate) : null,
    instructors,

    // Step Media
    coverUrl: extractPersistedUrl(media.cover, media.coverUrl),
    bannerUrl: extractPersistedUrl(media.banner, media.bannerUrl),
    bannerDescription:
      String(
        media.bannerDescription ?? promo.bannerShortDescription ?? ''
      ).trim() || null,
    promotionDescription:
      String(
        media.promotionDescription ?? promo.promotionDescription ?? ''
      ).trim() || null,
    isFeatured:
      typeof media.isFeatured === 'boolean'
        ? media.isFeatured
        : typeof promo.isFeatured === 'boolean'
          ? promo.isFeatured
          : undefined,
    isPublished:
      typeof media.isPublished === 'boolean'
        ? media.isPublished
        : typeof promo.isPublished === 'boolean'
          ? promo.isPublished
          : undefined,

    // Step Jadwal & Pendaftaran
    registrationStart: schedule.registrationStart
      ? String(schedule.registrationStart)
      : null,
    registrationEnd: schedule.registrationEnd
      ? String(schedule.registrationEnd)
      : null,
    registrationOpen:
      typeof schedule.registrationOpen === 'boolean'
        ? schedule.registrationOpen
        : undefined,
    waitingListEnabled:
      typeof schedule.waitingListEnabled === 'boolean'
        ? schedule.waitingListEnabled
        : undefined,
    quota:
      typeof schedule.quota === 'number'
        ? schedule.quota
        : Number(schedule.quota) || undefined,
    minParticipants:
      typeof schedule.minParticipants === 'number'
        ? schedule.minParticipants
        : Number(schedule.minParticipants) || undefined,
    status: schedule.status ? String(schedule.status) : undefined,
    sessions: Array.isArray(schedule.sessions)
      ? (schedule.sessions as TrainingUpsertPayload['sessions'])
      : [],

    // Step Penilaian & Sertifikat
    assessmentEnabled: isEnabledAssessment,
    passingScore:
      typeof assessment.passingScore === 'number' && assessment.passingScore >= 0
        ? assessment.passingScore
        : Number(assessment.passingScore) || 75,
    gradeRanges: assessment.gradeRanges,
    certificateEnabled:
      typeof assessment.certificateEnabled === 'boolean'
        ? assessment.certificateEnabled
        : undefined,
    certificateNote: assessment.certificateNote
      ? String(assessment.certificateNote)
      : null
  }
}

const EditTraining = ({
                        trainingId,
                        initialStep = 0,
                        onSuccess,
                        onCancel
                      }: EditTrainingProps) => {
  const {
    submitting,
    loadingDetail,
    error,
    setError,
    fetchTraining,
    updateTraining
  } = useTrainingMutation<Record<string, unknown>>()

  const [activeStep, setActiveStep] = useState(
    Math.max(0, Math.min(initialStep, steps.length - 1))
  )
  const [wizardData, setWizardData] = useState<EditTrainingWizardData>(
    createEmptyWizardData
  )
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false)
  const [trainingCode, setTrainingCode] = useState<string>('')
  const [trainingTitle, setTrainingTitle] = useState<string>('')
  const [masterOptions, setMasterOptions] = useState<{
    instructors?: Array<{ id: string; trainerProfileId?: string; name: string; email?: string; avatar?: string }>
    partners?: Array<{ id: number | string; name: string }>
    categories?: string[]
  }>({})

  useEffect(() => {
    let active = true
    void (async () => {
      try {
        const res = await fetch('/api/admin/trainings/options', {
          cache: 'no-store',
          credentials: 'include'
        })
        const json = await res.json().catch(() => null)
        if (!active || !res.ok || !json?.success || !json?.data) return
        setMasterOptions({
          instructors: Array.isArray(json.data.instructors) ? json.data.instructors : undefined,
          partners: Array.isArray(json.data.partners) ? json.data.partners : undefined,
          categories:
            Array.isArray(json.data.categories) && json.data.categories.length > 0
              ? json.data.categories
              : undefined
        })
      } catch {
        // Fallback ke default bila request opsi gagal
      }
    })()

    return () => {
      active = false
    }
  }, [])

  const loadTrainingDetail = useCallback(async () => {
    if (!trainingId?.trim()) return

    const record = await fetchTraining(trainingId)
    if (!record) return

    setTrainingCode(String(record.code ?? ''))
    setTrainingTitle(String(record.title ?? ''))

    const mappedInstructors = Array.isArray(record.instructors)
      ? record.instructors.map((item: any) => ({
        id: String(item.trainerProfileId ?? item.id ?? ''),
        trainerProfileId: String(item.trainerProfileId ?? ''),
        name: String(item.trainerProfile?.user?.fullName ?? 'Instruktur'),
        email: String(item.trainerProfile?.user?.email ?? ''),
        role: item.isLead || item.role === 'HEAD' ? 'head' : 'instructor'
      }))
      : []

    const mappedSessions = Array.isArray(record.sessions)
      ? record.sessions.map((s: any, idx: number) => ({
        id: String(s.id ?? `session-${idx + 1}`),
        order: Number(s.sessionNumber ?? idx + 1),
        title: String(s.title ?? `Sesi ${idx + 1}`),
        description: String(s.description ?? ''),
        date: s.sessionDate ? String(s.sessionDate).split('T')[0] : null,
        location: String(s.location ?? ''),
        materials: Array.isArray(s.materials)
          ? s.materials.map((m: any, mIdx: number) => ({
            id: String(m.id ?? `material-${idx + 1}-${mIdx + 1}`),
            order: Number(m.order ?? mIdx + 1),
            title: String(m.title ?? `Materi ${mIdx + 1}`),
            description: String(m.description ?? ''),
            startTime: String(m.startTime ?? '08:00'),
            endTime: String(m.endTime ?? '09:00'),
            durationMinutes: Number(m.durationMinutes ?? 0)
          }))
          : []
      }))
      : []

    setWizardData({
      trainingInfo: {
        title: record.title ?? '',
        slug: record.slug ?? '',
        category: record.category?.name ?? '',
        categoryId: record.categoryId ?? null,
        level: String(record.level ?? 'BEGINNER').toLowerCase(),
        method: String(record.method ?? 'OFFLINE').toLowerCase(),
        shortDescription: record.shortDescription ?? '',
        description: record.description ?? '',
        competencies: Array.isArray(record.competencies)
          ? record.competencies
          : [],
        tags: Array.isArray(record.tags) ? record.tags : [],
        targetAudience: record.targetAudience ?? '',
        benefits: Array.isArray(record.benefits) ? record.benefits : [],
        requirements: Array.isArray(record.requirements)
          ? record.requirements
          : [],
        startDate: record.startDate ?? '',
        endDate: record.endDate ?? '',
        instructors: mappedInstructors,
        partnerId: record.vendorId ?? null,
        partnerName: record.vendor?.companyName ?? ''
      },
      media: {
        cover: record.coverUrl
          ? { url: String(record.coverUrl), name: 'Cover Pelatihan' }
          : null,
        banner: record.bannerUrl
          ? { url: String(record.bannerUrl), name: 'Banner Promosi' }
          : null,
        coverUrl: record.coverUrl ?? '',
        bannerUrl: record.bannerUrl ?? '',
        bannerDescription: record.bannerDescription ?? '',
        promotionDescription: record.promotionDescription ?? '',
        isFeatured: Boolean(record.isFeatured),
        isPublished: Boolean(record.isPublished),
        promotion: {
          bannerShortDescription: record.bannerDescription ?? '',
          promotionDescription: record.promotionDescription ?? '',
          isPublished: Boolean(record.isPublished),
          isFeatured: Boolean(record.isFeatured)
        }
      },
      scheduleRegistration: {
        registrationStart: record.registrationStart
          ? String(record.registrationStart).split('T')[0]
          : '',
        registrationEnd: record.registrationEnd
          ? String(record.registrationEnd).split('T')[0]
          : '',
        registrationOpen: Boolean(record.registrationOpen),
        waitingListEnabled: Boolean(record.waitingListEnabled),
        quota: record.quota ?? 30,
        minParticipants: record.minParticipants ?? 1,
        status: record.status ?? 'DRAFT',
        sessions: mappedSessions
      },
      assessment: {
        enabled: Boolean(record.assessmentEnabled),
        assessmentEnabled: Boolean(record.assessmentEnabled),
        passingScore: record.passingScore ?? 75,
        gradeRanges: record.gradeRanges ?? [],
        certificateEnabled: Boolean(record.certificateEnabled),
        certificateNote: record.certificateNote ?? ''
      }
    })
    setHasUnsavedChanges(false)
  }, [fetchTraining, trainingId])

  useEffect(() => {
    let active = true
    void (async () => {
      try {
        if (active) {
          await loadTrainingDetail()
        }
      } catch {
        // Error state dikelola oleh useTrainingMutation
      }
    })()

    return () => {
      active = false
    }
  }, [loadTrainingDetail])

  const handleDataChange = useCallback(
    (key: keyof EditTrainingWizardData, data: StepData, markDirty = true) => {
      setWizardData(previous => {
        if (previous[key] === data) return previous
        if (markDirty) {
          setHasUnsavedChanges(true)
        }
        return {
          ...previous,
          [key]: data
        }
      })
    },
    []
  )

  const handleTrainingInfoChange = useCallback(
    (data: StepData, markDirty = true) =>
      handleDataChange('trainingInfo', data, markDirty),
    [handleDataChange]
  )

  const handleMediaChange = useCallback(
    (data: StepData, markDirty = true) =>
      handleDataChange('media', data, markDirty),
    [handleDataChange]
  )

  const handleScheduleDataChange = useCallback(
    (data: StepData, markDirty = true) =>
      handleDataChange('scheduleRegistration', data, markDirty),
    [handleDataChange]
  )

  const handleAssessmentChange = useCallback(
    (data: StepData, markDirty = true) =>
      handleDataChange('assessment', data, markDirty),
    [handleDataChange]
  )

  const handleNext = useCallback(() => {
    setActiveStep(previous => Math.min(previous + 1, steps.length - 1))
  }, [])

  const handlePrev = useCallback(() => {
    setActiveStep(previous => Math.max(previous - 1, 0))
  }, [])

  const handleGoToStep = useCallback((step: number) => {
    setActiveStep(Math.max(0, Math.min(step, steps.length - 1)))
  }, [])

  const handleSaveCurrentStep = useCallback(async () => {
    if (!trainingId) return
    setError(null)
    const payload = buildEditTrainingPayload(wizardData)

    try {
      const updated = await updateTraining(trainingId, payload)
      setHasUnsavedChanges(false)
      await Swal.fire({
        title: 'Tersimpan!',
        text: `Perubahan pada "${steps[activeStep]?.title}" berhasil disimpan.`,
        icon: 'success',
        timer: 1400,
        showConfirmButton: false
      })
      onSuccess?.(updated)
    } catch (err) {
      await Swal.fire({
        title: 'Gagal Menyimpan',
        text:
          err instanceof Error
            ? err.message
            : 'Terjadi kesalahan saat menyimpan perubahan.',
        icon: 'error'
      })
    }
  }, [
    activeStep,
    onSuccess,
    setError,
    trainingId,
    updateTraining,
    wizardData
  ])

  const handleFinalSubmit = useCallback(async () => {
    if (!trainingId) return
    setError(null)
    const payload = buildEditTrainingPayload(wizardData)

    const confirm = await Swal.fire({
      title: 'Simpan Semua Perubahan?',
      text: 'Seluruh perubahan data program pelatihan akan disimpan ke database.',
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Ya, Perbarui',
      cancelButtonText: 'Batal',
      confirmButtonColor: '#16805A',
      cancelButtonColor: '#6c757d',
      reverseButtons: true
    })

    if (!confirm.isConfirmed) return

    try {
      const updated = await updateTraining(trainingId, payload)
      setHasUnsavedChanges(false)

      await Swal.fire({
        title: 'Berhasil!',
        text: 'Program pelatihan berhasil diperbarui.',
        icon: 'success',
        confirmButtonColor: '#16805A'
      })

      onSuccess?.(updated)
    } catch (err) {
      await Swal.fire({
        title: 'Gagal Memperbarui',
        text:
          err instanceof Error
            ? err.message
            : 'Terjadi kesalahan saat memperbarui program pelatihan.',
        icon: 'error'
      })
    }
  }, [onSuccess, setError, trainingId, updateTraining, wizardData])

  const getStepContent = (step: number): ReactNode => {
    switch (step) {
      case 0:
        return (
          <TrainingInfoStep
            activeStep={step}
            handleNext={handleNext}
            handlePrev={handlePrev}
            steps={steps}
            initialData={wizardData.trainingInfo}
            onDataChange={handleTrainingInfoChange}
            instructorOptions={masterOptions.instructors}
            partnerOptions={masterOptions.partners}
            categoryOptions={masterOptions.categories}
            isEditMode
          />
        )

      case 1:
        return (
          <MediaStep
            activeStep={step}
            handleNext={handleNext}
            handlePrev={handlePrev}
            steps={steps}
            initialData={wizardData.media}
            onDataChange={handleMediaChange}
            trainingDescription={String(
              wizardData.trainingInfo.description ??
              wizardData.trainingInfo.shortDescription ??
              ''
            )}
            isEditMode
          />
        )

      case 2:
        return (
          <ScheduleRegistrationStep
            activeStep={step}
            handleNext={handleNext}
            handlePrev={handlePrev}
            steps={steps}
            trainingStartDate={String(wizardData.trainingInfo.startDate ?? '')}
            trainingEndDate={String(wizardData.trainingInfo.endDate ?? '')}
            initialData={wizardData.scheduleRegistration}
            onDataChange={handleScheduleDataChange}
            isEditMode
          />
        )

      case 3:
        return (
          <AssessmentStep
            activeStep={step}
            handleNext={handleNext}
            handlePrev={handlePrev}
            steps={steps}
            initialData={wizardData.assessment}
            onDataChange={handleAssessmentChange}
            isEditMode
          />
        )

      case 4:
        return (
          <ReviewStep
            activeStep={step}
            handleNext={handleFinalSubmit}
            handlePrev={handlePrev}
            handleGoToStep={handleGoToStep}
            steps={steps}
            data={wizardData}
            submitting={submitting}
            isEditMode
          />
        )

      default:
        return null
    }
  }

  return (
    <Box display='flex' flexDirection='column' gap={4}>
      {(loadingDetail || submitting) && <LinearProgress />}

      {error && (
        <Alert severity='error' onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {/* Top Flexible Edit Bar */}
      <Card sx={{ borderRadius: 3 }}>
        <CardContent className='flex flex-wrap items-center justify-between gap-3'>
          <Box className='flex flex-col gap-0.5'>
            <Box className='flex flex-wrap items-center gap-2'>
              <Typography variant='h6'>Edit Program Pelatihan</Typography>
              {trainingCode && (
                <Chip size='small' variant='tonal' label={trainingCode} />
              )}
              <Chip
                size='small'
                color={hasUnsavedChanges ? 'warning' : 'success'}
                variant='tonal'
                label={
                  hasUnsavedChanges
                    ? 'Ada perubahan belum disimpan'
                    : 'Tersinkronisasi'
                }
              />
            </Box>
            {trainingTitle && (
              <Typography variant='body2' color='text.secondary'>
                {trainingTitle}
              </Typography>
            )}
          </Box>

          <Box className='flex flex-wrap items-center gap-2'>
            {onCancel && (
              <Button
                variant='text'
                color='secondary'
                size='small'
                onClick={onCancel}
                disabled={submitting || loadingDetail}
              >
                Kembali
              </Button>
            )}

            {activeStep < steps.length - 1 && (
              <Button
                variant='tonal'
                color='primary'
                size='small'
                startIcon={<i className='tabler-device-floppy' />}
                onClick={handleSaveCurrentStep}
                disabled={submitting || loadingDetail}
              >
                Simpan Step Ini
              </Button>
            )}
          </Box>
        </CardContent>
      </Card>

      <Card
        className='flex flex-col md:flex-row'
        sx={{
          borderRadius: 3,
          overflow: 'hidden',
          minWidth: 0
        }}
      >
        {/* Wizard Navigation (Bebas klik step mana saja) */}
        <CardContent
          className='max-md:border-be md:min-is-[300px] md:border-ie'
          sx={{
            width: { xs: '100%', md: 320 },
            flexShrink: 0,
            p: { xs: 3, md: 4 },
            borderColor: 'divider'
          }}
        >
          <StepperWrapper>
            <Stepper
              activeStep={activeStep}
              orientation='vertical'
              connector={<></>}
              className='flex flex-col gap-4 min-is-[220px]'
            >
              {steps.map((item, index) => (
                <MuiStep key={item.title} completed={false}>
                  <StepLabel
                    icon={<></>}
                    onClick={() => handleGoToStep(index)}
                    className='cursor-pointer p-1'
                  >
                    <div className='step-label'>
                      <CustomAvatar
                        variant='rounded'
                        skin={activeStep === index ? 'filled' : 'light'}
                        {...(activeStep === index && {
                          color: 'primary',
                          className: 'shadow-primarySm'
                        })}
                        size={38}
                      >
                        <i
                          className={classnames(item.icon, '!text-[22px]')}
                        />
                      </CustomAvatar>

                      <Box className='flex flex-col' sx={{ minWidth: 0 }}>
                        <Typography
                          color='text.primary'
                          className='step-title'
                          fontWeight={activeStep === index ? 700 : 500}
                        >
                          {item.title}
                        </Typography>

                        <Typography
                          className='step-subtitle'
                          variant='caption'
                          color='text.secondary'
                          sx={{ overflowWrap: 'anywhere' }}
                        >
                          {item.subtitle}
                        </Typography>
                      </Box>
                    </div>
                  </StepLabel>
                </MuiStep>
              ))}
            </Stepper>
          </StepperWrapper>
        </CardContent>

        {/* Active Step Content */}
        <CardContent
          className='min-w-0 flex-1 pbs-6'
          sx={{
            p: { xs: 3, md: 4 },
            minWidth: 0,
            overflow: 'hidden'
          }}
        >
          {getStepContent(activeStep)}
        </CardContent>
      </Card>
    </Box>
  )
}

export default EditTraining
