'use client'

import { useEffect, useMemo, useState } from 'react'
import type { SyntheticEvent, ReactNode } from 'react'

import { usePathname, useRouter, useSearchParams } from 'next/navigation'

import Tab from '@mui/material/Tab'
import TabContext from '@mui/lab/TabContext'
import TabPanel from '@mui/lab/TabPanel'
import Grid from '@mui/material/Grid2'
import LinearProgress from '@mui/material/LinearProgress'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'

import { notify } from '@/libs/toast'
import CustomTabList from '@core/components/mui/TabList'

import { useTrainingDetail } from '@/hooks/useTrainingDetail'
import type { TrainingRecord } from '@/types/admin/trainingTypes'

import OverviewTab from './tabs/OverviewTab'
import ParticipantsTab from './tabs/ParticipantsTab'
import SessionsTab from './tabs/SessionsTab'
import InstructorsTab from './tabs/InstructorsTab'
import AttendanceTab from './tabs/AttendanceTab'
import AssessmentTab from './tabs/AssessmentTab'
import EvaluationTab from './tabs/EvaluationTab'
import CertificatesTab from './tabs/CertificatesTab'
import PostTrainingTab from './tabs/PostTrainingTab'
import HistoryTab from './tabs/HistoryTab'
import TrainingAssignmentsWorkspace from '@/views/trainer/trainings/workspace/tasks/TrainingAssignmentsWorkspace'
import QuizArenaManagementWorkspace from '@/views/quizzes/QuizArenaManagementWorkspace'

import Sidebar from '@views/admin/trainings/details/Sidebar'

type Props = {
  data: TrainingRecord
  readOnly?: boolean
  backPath?: string
}

const VALID_TABS = new Set([
  'overview',
  'participants',
  'sessions',
  'instructors',
  'attendance',
  'tasks',
  'quizzes',
  'assessment',
  'evaluation',
  'certificates',
  'postTraining',
  'history'
])

type ExtendedDetail = TrainingRecord & {
  speakers?: unknown[]
  sessionsCount?: number
  materialsCount?: number
  assessmentsCount?: number
  certificatesCount?: number
  postTrainingSessionsCount?: number
  registration?: TrainingRecord['registration'] & {
    registered?: number
  }
}

const TrainingDetailsWorkspace = ({
  data,
  readOnly = false,
  backPath = '/admin/trainings'
}: Props) => {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const queryTab = searchParams.get('tab')
  const initialTab = queryTab && VALID_TABS.has(queryTab) ? queryTab : 'overview'

  const [activeTab, setActiveTab] = useState<string>(initialTab)
  const setToastMessage = (message: string) => notify.success(message)

  useEffect(() => {
    if (queryTab && VALID_TABS.has(queryTab) && queryTab !== activeTab) {
      setActiveTab(queryTab)
    }
  }, [queryTab, activeTab])

  const identifier = data.slug || data.id
  const {
    detail,
    loading,
    mutating,
    error,
    refetch,
    patchDetail,
    updateSettings,
    submitApplicantDecision,
    updateParticipantAttendance
  } = useTrainingDetail(identifier, data as unknown as any)

  const currentData = useMemo(
    () => ((detail as unknown as ExtendedDetail) ?? (data as ExtendedDetail)),
    [detail, data]
  )

  const handleChange = (_event: SyntheticEvent, value: string) => {
    setActiveTab(value)

    const params = new URLSearchParams(searchParams.toString())
    if (value === 'overview') {
      params.delete('tab')
    } else {
      params.set('tab', value)
    }

    const qs = params.toString()
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false })
  }

  const handleTogglePublish = async (nextPublished: boolean) => {
    try {
      const updated = await updateSettings({ isPublished: nextPublished })
      if (updated) {
        setToastMessage(
          nextPublished
            ? 'Program pelatihan berhasil dipublikasikan.'
            : 'Status program pelatihan diubah menjadi draft.'
        )
      }
    } catch {
      // Error sudah ditangani di hook dan ditampilkan pada Alert
    }
  }

  const handleToggleRegistration = async (nextOpen: boolean) => {
    try {
      const updated = await updateSettings({ registrationOpen: nextOpen })
      if (updated) {
        setToastMessage(
          nextOpen
            ? 'Pendaftaran peserta berhasil dibuka.'
            : 'Pendaftaran peserta berhasil ditutup.'
        )
      }
    } catch {
      // Error sudah ditangani di hook dan ditampilkan pada Alert
    }
  }

  const handleToggleFeatured = async (nextFeatured: boolean) => {
    try {
      const updated = await updateSettings({
        isFeatured: nextFeatured,
        ...(nextFeatured ? { isPublished: true } : {})
      })
      if (updated) {
        setToastMessage(
          nextFeatured
            ? 'Pelatihan dipublikasikan ke Landing Page (Unggulan).'
            : 'Pelatihan dihapus dari Landing Page (Unggulan).'
        )
      }
    } catch {
      // Error sudah ditangani di hook dan ditampilkan pada Alert
    }
  }

  const handleSaveSession = async (payload: {
    editingId: string | null
    session: Record<string, unknown>
  }) => {
    const updated = await patchDetail({
      action: 'save_session',
      editingId: payload.editingId,
      session: payload.session
    })
    if (updated) {
      setToastMessage(
        payload.editingId
          ? 'Sesi pelatihan berhasil diperbarui.'
          : 'Sesi pelatihan baru berhasil ditambahkan.'
      )
    }
  }

  const handleDeleteSession = async (sessionId: string) => {
    const updated = await patchDetail({
      action: 'delete_session',
      sessionId
    })
    if (updated) {
      setToastMessage('Sesi pelatihan berhasil dihapus.')
    }
  }

  const handleSaveInstructor = async (payload: {
    editingId: string | null
    instructors: Array<{ id: string; isHead?: boolean; isLead?: boolean }>
  }) => {
    const speakerIds = payload.instructors.map(item => item.id)
    const head =
      payload.instructors.find(item => item.isHead || item.isLead)?.id ??
      speakerIds[0] ??
      null

    const updated = await patchDetail({
      action: 'update_instructors',
      speakerIds,
      headInstructorId: head
    })
    if (updated) {
      setToastMessage('Daftar instruktur berhasil disimpan ke database.')
    }
  }

  const handleDeleteInstructor = async (payload: { id: string }) => {
    const updated = await patchDetail({
      action: 'remove_instructor',
      instructorId: payload.id
    })
    if (updated) {
      setToastMessage('Instruktur berhasil dihapus dari pelatihan.')
    }
  }

  const handleAssignHeadInstructor = async (payload: { id: string }) => {
    const updated = await patchDetail({
      action: 'assign_head_instructor',
      instructorId: payload.id
    })
    if (updated) {
      setToastMessage('Head Instruktur berhasil ditetapkan.')
    }
  }

  const handleSaveAttendanceCorrection = async (payload: {
    record: unknown
    reason: string
  }) => {
    const updated = await patchDetail({
      action: 'save_attendance_correction',
      record: payload.record,
      reason: payload.reason
    })
    if (updated) {
      setToastMessage('Koreksi presensi berhasil disimpan.')
    }
  }

  const handleToggleExcuseVerification = async (payload: {
    record: unknown
  }) => {
    const updated = await patchDetail({
      action: 'toggle_excuse_verification',
      record: payload.record
    })
    if (updated) {
      setToastMessage('Status verifikasi izin peserta diperbarui.')
    }
  }

  const handleSaveSessionSchedule = async (payload: {
    sessionId: string
    date: string
    startTime: string
    endTime: string
    location: string
    reason: string
  }) => {
    const updated = await patchDetail({
      action: 'save_session_schedule',
      ...payload
    })
    if (updated) {
      setToastMessage('Jadwal sesi pelatihan berhasil diperbarui.')
    }
  }

  const handleSaveAssessmentRecord = async (payload: { record: unknown }) => {
    const updated = await patchDetail({
      action: 'save_assessment_record',
      record: payload.record
    })
    if (updated) {
      setToastMessage('Nilai peserta berhasil disimpan.')
    }
  }

  const handleSaveAssessmentPolicy = async (payload: { policy: unknown }) => {
    const updated = await patchDetail({
      action: 'save_assessment_policy',
      policy: payload.policy
    })
    if (updated) {
      setToastMessage('Kebijakan penilaian berhasil disimpan.')
    }
  }

  const handleIssueCertificates = async (payload: {
    participantIds: string[]
    issuer: { name: string; position: string } | null
  }) => {
    const updated = await patchDetail({
      action: 'issue_certificates',
      issueCertificateParticipantIds: payload.participantIds,
      issuerName: payload.issuer?.name ?? null,
      issuerPosition: payload.issuer?.position ?? null
    })
    if (updated) {
      setToastMessage(
        `${payload.participantIds.length} sertifikat berhasil diterbitkan.`
      )
    }
  }

  const handleRevokeCertificate = async (payload: {
    participantId: string
  }) => {
    const updated = await patchDetail({
      action: 'revoke_certificate',
      revokeCertificateParticipantId: payload.participantId
    })
    if (updated) {
      setToastMessage('Sertifikat peserta berhasil dibatalkan.')
    }
  }

  const handleDeleteCertParticipant = async (payload: {
    participantId: string
  }) => {
    const updated = await patchDetail({
      action: 'delete_certificate_participant',
      deleteParticipantId: payload.participantId
    })
    if (updated) {
      setToastMessage('Peserta dihapus dari pelatihan.')
    }
  }

  const handleSaveCertParticipant = async (payload: {
    participant: unknown
  }) => {
    const updated = await patchDetail({
      action: 'update_certificate_participant',
      certificateParticipant: payload.participant
    })
    if (updated) {
      setToastMessage('Data & nilai sertifikat peserta diperbarui.')
    }
  }

  const handleSoftDeleteParticipant = async (payload: {
    participantId: string
    reason?: string
  }) => {
    try {
      const updated = await patchDetail({
        action: 'soft_delete_participant',
        participantId: payload.participantId,
        reason: payload.reason
      })
      if (updated) {
        setToastMessage('Peserta berhasil dihapus sementara (soft delete).')
      }
    } catch (err) {
      notify.error(
        err instanceof Error ? err.message : 'Gagal menghapus peserta.'
      )
      throw err
    }
  }

  const handleRestoreParticipant = async (payload: {
    participantId: string
  }) => {
    try {
      const updated = await patchDetail({
        action: 'restore_participant',
        participantId: payload.participantId
      })
      if (updated) {
        setToastMessage('Peserta berhasil dipulihkan ke daftar aktif.')
      }
    } catch (err) {
      notify.error(
        err instanceof Error ? err.message : 'Gagal memulihkan peserta.'
      )
      throw err
    }
  }

  const handleApplicantDecision = async (payload: {
    applicantId: string
    status: 'pending' | 'approved' | 'rejected' | 'waiting' | 'revision'
    reviewerName: string
    decisionNote?: string
    documents?: Array<{ id: string; status: 'pending' | 'verified' | 'invalid' | 'missing' }>
  }): Promise<void> => {
    if (payload.status === 'pending') return

    const updated = await submitApplicantDecision({
      ...payload,
      status: payload.status
    })
    if (updated) {
      setToastMessage('Keputusan seleksi pendaftar berhasil disimpan.')
    }
  }

  const handleParticipantAttendance = async (
    participantId: string,
    attendance: 'registered' | 'confirmed' | 'attended' | 'absent'
  ): Promise<void> => {
    const updated = await updateParticipantAttendance(participantId, attendance)
    if (updated) {
      setToastMessage('Status keikutsertaan peserta diperbarui.')
    }
  }

  const registeredCount = currentData.registration?.registered ?? 0
  const sessionsCount = currentData.sessionsCount ?? 0
  const instructorsCount = currentData.speakers?.length ?? 0
  const assessmentsCount = currentData.assessmentsCount ?? 0
  const certificatesCount = currentData.certificatesCount ?? 0
  const postTrainingCount = currentData.postTrainingSessionsCount ?? 0

  const renderCountBadge = (count: number) =>
    count > 0 ? (
      <Chip
        size='small'
        variant='tonal'
        label={count}
        className='ms-1.5 h-5 min-w-5 text-[11px]'
      />
    ) : undefined

  const tabContentList: Record<string, ReactNode> = {
    overview: <OverviewTab data={currentData as unknown as any} />,
    participants: (
      <ParticipantsTab
        data={currentData as unknown as any}
        busy={mutating}
        canSoftDelete={!readOnly}
        onSelectApplicantDecision={handleApplicantDecision}
        onChangeParticipantAttendance={({ participantId, attendance }) =>
          handleParticipantAttendance(participantId, attendance)
        }
        onSoftDeleteParticipant={handleSoftDeleteParticipant}
        onRestoreParticipant={handleRestoreParticipant}
      />
    ),
    sessions: (
      <SessionsTab
        data={currentData}
        busy={mutating}
        onSaveSession={handleSaveSession}
        onDeleteSession={handleDeleteSession}
      />
    ),
    instructors: (
      <InstructorsTab
        data={currentData}
        busy={mutating}
        onSaveInstructor={handleSaveInstructor}
        onDeleteInstructor={handleDeleteInstructor}
        onAssignHeadInstructor={handleAssignHeadInstructor}
      />
    ),
    attendance: (
      <AttendanceTab
        data={currentData}
        busy={mutating}
        onSaveAttendanceCorrection={handleSaveAttendanceCorrection}
        onToggleExcuseVerification={handleToggleExcuseVerification}
        onSaveSessionSchedule={handleSaveSessionSchedule}
      />
    ),
    tasks: (
      <TrainingAssignmentsWorkspace
        trainingId={currentData.id}
        readOnly={readOnly}
      />
    ),
    quizzes: <QuizArenaManagementWorkspace trainingId={currentData.id} />,
    assessment: (
      <AssessmentTab
        data={currentData}
        busy={mutating}
        onSaveAssessmentRecord={handleSaveAssessmentRecord}
        onSaveAssessmentPolicy={handleSaveAssessmentPolicy}
      />
    ),
    evaluation: <EvaluationTab data={currentData} />,
    certificates: (
      <CertificatesTab
        data={currentData}
        busy={mutating}
        onIssueCertificates={handleIssueCertificates}
        onRevokeCertificate={handleRevokeCertificate}
        onDeleteParticipant={handleDeleteCertParticipant}
        onSaveParticipant={handleSaveCertParticipant}
      />
    ),
    postTraining: <PostTrainingTab data={currentData} />,
    history: <HistoryTab data={currentData} />
  }

  return (
    <TabContext value={activeTab}>
      {(loading || mutating) && <LinearProgress className='mb-4' />}

      {error && (
        <Alert
          severity='error'
          className='mb-4'
          action={
            <Button color='inherit' size='small' onClick={() => refetch()}>
              Muat ulang
            </Button>
          }
        >
          {error}
        </Alert>
      )}

      <Grid container spacing={4} alignItems='flex-start'>
        {/* Sidebar program tetap di kiri */}
        <Grid size={{ xs: 12, md: 4, lg: 3 }}>
          <Sidebar
            data={currentData}
            busy={mutating}
            readOnly={readOnly}
            backPath={backPath}
            onRefresh={async () => {
              await refetch()
            }}
            onTogglePublish={handleTogglePublish}
            onToggleFeatured={handleToggleFeatured}
            onToggleRegistration={handleToggleRegistration}
          />
        </Grid>

        {/* Workspace di kanan */}
        <Grid size={{ xs: 12, md: 8, lg: 9 }}>
          <Grid container spacing={4}>
            <Grid size={{ xs: 12 }}>
              <div className='px-4 pt-2'>
                <CustomTabList
                  onChange={handleChange}
                  variant='scrollable'
                  scrollButtons='auto'
                  pill='true'
                  aria-label='Navigasi workspace pelatihan'
                >
                  <Tab
                    icon={<i className='tabler-layout-dashboard' />}
                    value='overview'
                    label='Overview'
                    iconPosition='start'
                  />

                  <Tab
                    icon={<i className='tabler-users' />}
                    value='participants'
                    label={
                      <span className='inline-flex items-center'>
                        Pendaftaran & Peserta
                        {renderCountBadge(registeredCount)}
                      </span>
                    }
                    iconPosition='start'
                  />

                  <Tab
                    icon={<i className='tabler-calendar-event' />}
                    value='sessions'
                    label={
                      <span className='inline-flex items-center'>
                        Jadwal & Sesi
                        {renderCountBadge(sessionsCount)}
                      </span>
                    }
                    iconPosition='start'
                  />

                  <Tab
                    icon={<i className='tabler-presentation' />}
                    value='instructors'
                    label={
                      <span className='inline-flex items-center'>
                        Instruktur & Materi
                        {renderCountBadge(instructorsCount)}
                      </span>
                    }
                    iconPosition='start'
                  />

                  <Tab
                    icon={<i className='tabler-calendar-check' />}
                    value='attendance'
                    label='Absensi'
                    iconPosition='start'
                  />

                  <Tab
                    icon={<i className='tabler-checklist' />}
                    value='tasks'
                    label='Tugas & Pengumpulan'
                    iconPosition='start'
                  />

                  <Tab
                    icon={<i className='tabler-device-gamepad-2' />}
                    value='quizzes'
                    label='Kuis & Arena'
                    iconPosition='start'
                  />

                  <Tab
                    icon={<i className='tabler-clipboard-check' />}
                    value='assessment'
                    label={
                      <span className='inline-flex items-center'>
                        Penilaian
                        {renderCountBadge(assessmentsCount)}
                      </span>
                    }
                    iconPosition='start'
                  />

                  <Tab
                    icon={<i className='tabler-message-star' />}
                    value='evaluation'
                    label='Evaluasi'
                    iconPosition='start'
                  />

                  <Tab
                    icon={<i className='tabler-certificate' />}
                    value='certificates'
                    label={
                      <span className='inline-flex items-center'>
                        Sertifikat
                        {renderCountBadge(certificatesCount)}
                      </span>
                    }
                    iconPosition='start'
                  />

                  <Tab
                    icon={<i className='tabler-trending-up' />}
                    value='postTraining'
                    label={
                      <span className='inline-flex items-center'>
                        Pasca Pelatihan
                        {renderCountBadge(postTrainingCount)}
                      </span>
                    }
                    iconPosition='start'
                  />

                  <Tab
                    icon={<i className='tabler-history' />}
                    value='history'
                    label='Riwayat & Laporan'
                    iconPosition='start'
                  />
                </CustomTabList>
              </div>
            </Grid>

            <Grid size={{ xs: 12 }}>
              <TabPanel value={activeTab} className='p-0'>
                <div className='min-w-0 p-4 sm:p-5'>
                  {tabContentList[activeTab]}
                </div>
              </TabPanel>
            </Grid>
          </Grid>
        </Grid>
      </Grid>

    </TabContext>
  )
}

export default TrainingDetailsWorkspace
