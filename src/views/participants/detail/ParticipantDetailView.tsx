'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'

import Link from 'next/link'
import { useRouter } from 'next/navigation'

// MUI Imports
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import CardHeader from '@mui/material/CardHeader'
import Chip from '@mui/material/Chip'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import Divider from '@mui/material/Divider'
import Grid from '@mui/material/Grid2'
import IconButton from '@mui/material/IconButton'
import LinearProgress from '@mui/material/LinearProgress'
import Skeleton from '@mui/material/Skeleton'
import Tab from '@mui/material/Tab'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'

import TabContext from '@mui/lab/TabContext'
import TabPanel from '@mui/lab/TabPanel'

// Core & Type Imports
import CustomAvatar from '@core/components/mui/Avatar'
import CustomTabList from '@core/components/mui/TabList'
import CustomTextField from '@core/components/mui/TextField'
import type { ThemeColor } from '@core/types'
import { getInitials } from '@/utils/getInitials'
import type {
  ParticipantDetailDocument,
  ParticipantDetailPayload,
  ParticipantViewerMode
} from '@/services/participant/participant-detail.service'

type Props = {
  participantId: string
  viewerRoleHint?: ParticipantViewerMode
  backTrainingId?: string | null
}

const verificationStatusMap: Record<
  'PENDING' | 'VERIFIED' | 'REJECTED',
  { label: string; color: ThemeColor; icon: string }
> = {
  VERIFIED: { label: 'Terverifikasi', color: 'success', icon: 'tabler-shield-check' },
  PENDING: { label: 'Belum Diverifikasi', color: 'warning', icon: 'tabler-clock' },
  REJECTED: { label: 'Ditolak', color: 'error', icon: 'tabler-shield-x' }
}

const docVerificationMap: Record<
  'PENDING' | 'APPROVED' | 'REJECTED',
  { label: string; color: ThemeColor }
> = {
  APPROVED: { label: 'Disetujui', color: 'success' },
  PENDING: { label: 'Menunggu Verifikasi', color: 'warning' },
  REJECTED: { label: 'Ditolak', color: 'error' }
}

const attendanceMap: Record<string, { label: string; color: ThemeColor }> = {
  REGISTERED: { label: 'Terdaftar', color: 'info' },
  ATTENDED: { label: 'Mengikuti', color: 'primary' },
  COMPLETED: { label: 'Tuntas', color: 'success' },
  ABSENT: { label: 'Tidak Hadir', color: 'error' }
}

const registrationMap: Record<string, { label: string; color: ThemeColor }> = {
  PENDING: { label: 'Menunggu', color: 'warning' },
  APPROVED: { label: 'Disetujui', color: 'success' },
  REJECTED: { label: 'Ditolak', color: 'error' },
  WAITLISTED: { label: 'Daftar Tunggu', color: 'info' },
  CANCELLED: { label: 'Dibatalkan', color: 'secondary' }
}

const accountStatusMap: Record<string, { label: string; color: ThemeColor }> = {
  ACTIVE: { label: 'Aktif', color: 'success' },
  PENDING: { label: 'Pending', color: 'warning' },
  INACTIVE: { label: 'Nonaktif', color: 'secondary' },
  SUSPENDED: { label: 'Ditangguhkan', color: 'error' }
}

function formatDate(iso?: string | null, withTime = false): string {
  if (!iso) return '-'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '-'

  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {})
  }).format(date)
}

function formatFileSize(bytes?: number | null): string {
  if (!bytes || bytes <= 0) return 'Ukuran tidak tercatat'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

function isImageDoc(doc: ParticipantDetailDocument): boolean {
  if (doc.mimeType?.startsWith('image/')) return true
  return /\.(png|jpe?g|webp|gif)$/i.test(doc.fileName || doc.fileUrl)
}

function InfoField({
  label,
  value,
  restricted = false
}: {
  label: string
  value?: string | null
  restricted?: boolean
}) {
  return (
    <div className='flex flex-col gap-0.5'>
      <Typography variant='caption' color='text.secondary'>
        {label}
      </Typography>
      {restricted ? (
        <div className='flex items-center gap-1.5 text-textDisabled'>
          <i className='tabler-lock text-sm' />
          <Typography variant='body2' color='text.disabled' className='italic'>
            Disembunyikan (Khusus Admin &amp; Pegawai)
          </Typography>
        </div>
      ) : (
        <Typography variant='body2' className='font-medium break-words'>
          {value && value.trim().length > 0 ? value : '-'}
        </Typography>
      )}
    </div>
  )
}

export default function ParticipantDetailView({
  participantId,
  viewerRoleHint = 'admin',
  backTrainingId
}: Props) {
  const router = useRouter()
  const [data, setData] = useState<ParticipantDetailPayload | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [activeTab, setActiveTab] = useState('biodata')
  const [previewDoc, setPreviewDoc] = useState<ParticipantDetailDocument | null>(null)

  // Verifikasi Akun Peserta Dialog
  const [verifyDialog, setVerifyDialog] = useState<{
    open: boolean
    status: 'VERIFIED' | 'REJECTED'
    notes: string
  }>({ open: false, status: 'VERIFIED', notes: '' })
  const [verifying, setVerifying] = useState(false)
  const [actionAlert, setActionAlert] = useState<{
    severity: 'success' | 'error'
    message: string
  } | null>(null)
  const [verifyingDocId, setVerifyingDocId] = useState<string | null>(null)

  const loadDetail = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await fetch(
        `/api/participants/${encodeURIComponent(participantId)}/detail`,
        {
          cache: 'no-store',
          credentials: 'include'
        }
      )
      const json = await res.json().catch(() => null)
      if (!res.ok || !json?.success || !json?.data) {
        throw new Error(json?.message || 'Gagal memuat detail peserta.')
      }
      setData(json.data as ParticipantDetailPayload)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan saat memuat data.')
    } finally {
      setLoading(false)
    }
  }, [participantId])

  useEffect(() => {
    void loadDetail()
  }, [loadDetail])

  const backHref = useMemo(() => {
    const mode = data?.viewer.mode ?? viewerRoleHint
    if (mode === 'staff') return '/staff/participants'
    if (mode === 'trainer') {
      return backTrainingId
        ? `/trainer/trainings/${backTrainingId}/participants`
        : '/trainer/trainings'
    }
    return '/admin/participants'
  }, [backTrainingId, data?.viewer.mode, viewerRoleHint])

  const handleSubmitParticipantVerify = async () => {
    if (!data) return
    if (verifyDialog.status === 'REJECTED' && !verifyDialog.notes.trim()) {
      setActionAlert({
        severity: 'error',
        message: 'Catatan alasan penolakan wajib diisi.'
      })
      return
    }

    setVerifying(true)
    setActionAlert(null)
    try {
      const res = await fetch(
        `/api/participants/${encodeURIComponent(data.user.id)}/verify`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            verificationStatus: verifyDialog.status,
            verificationNotes: verifyDialog.notes.trim() || undefined,
            activateAccount: verifyDialog.status === 'VERIFIED'
          })
        }
      )
      const json = await res.json().catch(() => null)
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || 'Gagal memperbarui status verifikasi.')
      }

      setVerifyDialog({ open: false, status: 'VERIFIED', notes: '' })
      setActionAlert({
        severity: 'success',
        message:
          verifyDialog.status === 'VERIFIED'
            ? 'Peserta berhasil diverifikasi dan diaktifkan.'
            : 'Verifikasi peserta ditandai ditolak.'
      })
      await loadDetail()
    } catch (err) {
      setActionAlert({
        severity: 'error',
        message: err instanceof Error ? err.message : 'Terjadi kesalahan.'
      })
    } finally {
      setVerifying(false)
    }
  }

  const handleVerifyDocument = async (
    docId: string,
    status: 'APPROVED' | 'REJECTED'
  ) => {
    if (!data) return
    setVerifyingDocId(docId)
    setActionAlert(null)
    try {
      const res = await fetch(
        `/api/participants/${encodeURIComponent(data.user.id)}/documents/${encodeURIComponent(docId)}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ verificationStatus: status })
        }
      )
      const json = await res.json().catch(() => null)
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || 'Gagal memverifikasi dokumen.')
      }
      setActionAlert({
        severity: 'success',
        message:
          status === 'APPROVED'
            ? 'Dokumen disetujui.'
            : 'Dokumen ditandai ditolak.'
      })
      await loadDetail()
    } catch (err) {
      setActionAlert({
        severity: 'error',
        message: err instanceof Error ? err.message : 'Terjadi kesalahan.'
      })
    } finally {
      setVerifyingDocId(null)
    }
  }

  if (loading) {
    return (
      <Grid container spacing={6}>
        <Grid size={{ xs: 12 }}>
          <Skeleton variant='rounded' height={64} />
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <Skeleton variant='rounded' height={460} />
        </Grid>
        <Grid size={{ xs: 12, md: 8 }}>
          <Skeleton variant='rounded' height={460} />
        </Grid>
      </Grid>
    )
  }

  if (error || !data) {
    return (
      <Card>
        <CardContent className='flex flex-col items-start gap-4 py-8'>
          <Alert severity='error' className='is-full'>
            {error || 'Data peserta tidak ditemukan.'}
          </Alert>
          <Button
            variant='tonal'
            color='secondary'
            startIcon={<i className='tabler-arrow-left' />}
            onClick={() => router.push(backHref)}
          >
            Kembali ke Daftar Peserta
          </Button>
        </CardContent>
      </Card>
    )
  }

  const { viewer, user, baseProfile, participantProfile, completeness, documents, trainings, registrations } =
    data
  const verifyMeta = verificationStatusMap[participantProfile.verificationStatus]
  const accMeta = accountStatusMap[user.status] ?? { label: user.status, color: 'secondary' as ThemeColor }
  const completenessColor: ThemeColor =
    completeness.percentage >= 85 ? 'success' : completeness.percentage >= 50 ? 'warning' : 'error'

  const profileDocs = documents.filter(d => d.source === 'profile')
  const registrationDocs = documents.filter(d => d.source === 'registration')

  const domicileDisplay = viewer.canViewSensitive
    ? [
        baseProfile.address,
        baseProfile.villageName,
        baseProfile.districtName,
        baseProfile.regencyName,
        baseProfile.provinceName,
        baseProfile.postalCode
      ]
        .filter(Boolean)
        .join(', ')
    : [baseProfile.regencyName, baseProfile.provinceName].filter(Boolean).join(', ')

  return (
    <Grid container spacing={6}>
      {/* Header */}
      <Grid size={{ xs: 12 }}>
        <div className='flex flex-wrap items-center justify-between gap-4'>
          <div className='flex items-center gap-3'>
            <Button
              component={Link}
              href={backHref}
              variant='tonal'
              color='secondary'
              size='small'
              startIcon={<i className='tabler-arrow-left' />}
            >
              Kembali
            </Button>

            <div>
              <div className='flex flex-wrap items-center gap-2'>
                <Typography variant='h4'>Detail Profil Peserta</Typography>
                {participantProfile.participantCode && (
                  <Chip
                    size='small'
                    variant='tonal'
                    color='primary'
                    label={participantProfile.participantCode}
                  />
                )}
              </div>
              <Typography variant='body2' color='text.secondary'>
                Tinjau kelengkapan biodata, dokumen persyaratan, dan riwayat pelatihan peserta.
              </Typography>
            </div>
          </div>

          <div className='flex flex-wrap items-center gap-2'>
            {(viewer.mode === 'admin' || viewer.mode === 'staff') && (
              <Button
                component={Link}
                href={`/${viewer.mode === 'staff' ? 'staff' : 'admin'}/participants/${user.id}/card`}
                variant='tonal'
                color='info'
                startIcon={<i className='tabler-id-badge-2' />}
              >
                Kartu Peserta
              </Button>
            )}

            {viewer.canVerify && participantProfile.verificationStatus !== 'VERIFIED' && (
              <Button
                variant='contained'
                color='success'
                startIcon={<i className='tabler-shield-check' />}
                onClick={() =>
                  setVerifyDialog({
                    open: true,
                    status: 'VERIFIED',
                    notes: participantProfile.verificationNotes || ''
                  })
                }
              >
                Verifikasi Peserta
              </Button>
            )}

            {viewer.canVerify && participantProfile.verificationStatus !== 'REJECTED' && (
              <Button
                variant='tonal'
                color='error'
                startIcon={<i className='tabler-shield-x' />}
                onClick={() =>
                  setVerifyDialog({
                    open: true,
                    status: 'REJECTED',
                    notes: participantProfile.verificationNotes || ''
                  })
                }
              >
                Tolak
              </Button>
            )}
          </div>
        </div>
      </Grid>

      {actionAlert && (
        <Grid size={{ xs: 12 }}>
          <Alert severity={actionAlert.severity} onClose={() => setActionAlert(null)}>
            {actionAlert.message}
          </Alert>
        </Grid>
      )}

      {!viewer.canViewSensitive && (
        <Grid size={{ xs: 12 }}>
          <Alert severity='info' icon={<i className='tabler-shield-lock' />}>
            <strong>Mode Pelatih:</strong> Informasi identitas sensitif peserta (NIK, tempat/tanggal
            lahir, status perkawinan, agama, alamat rinci, serta dokumen KTP/identitas) dilindungi
            dan hanya dapat diakses oleh Admin dan Pegawai.
          </Alert>
        </Grid>
      )}

      {/* Left Column: Summary + Completeness */}
      <Grid size={{ xs: 12, md: 4 }}>
        <div className='flex flex-col gap-6'>
          {/* Profile Summary Card */}
          <Card>
            <CardContent className='flex flex-col gap-5 pt-8'>
              <div className='flex flex-col items-center text-center gap-3'>
                <CustomAvatar
                  src={baseProfile.avatarUrl || undefined}
                  alt={user.fullName}
                  variant='rounded'
                  size={100}
                  skin='light'
                  color='primary'
                >
                  {getInitials(user.fullName)}
                </CustomAvatar>

                <div>
                  <Typography variant='h5'>{user.fullName}</Typography>
                  <Typography variant='body2' color='text.secondary'>
                    {user.email || user.username || '-'}
                  </Typography>
                </div>

                <div className='flex flex-wrap justify-center gap-2'>
                  <Chip size='small' variant='tonal' color={accMeta.color} label={accMeta.label} />
                  <Chip
                    size='small'
                    variant='tonal'
                    color={verifyMeta.color}
                    icon={<i className={verifyMeta.icon} />}
                    label={verifyMeta.label}
                  />
                </div>
              </div>

              {participantProfile.verificationNotes && (
                <Alert
                  severity={
                    participantProfile.verificationStatus === 'REJECTED' ? 'error' : 'info'
                  }
                  className='py-1'
                >
                  <Typography variant='caption'>
                    <strong>Catatan Verifikasi:</strong> {participantProfile.verificationNotes}
                  </Typography>
                </Alert>
              )}

              <Divider />

              <div className='flex flex-col gap-2.5'>
                <div className='flex items-center justify-between gap-2'>
                  <Typography variant='body2' color='text.secondary'>
                    No. HP / WhatsApp
                  </Typography>
                  <Typography variant='body2' className='font-medium'>
                    {baseProfile.phone || '-'}
                  </Typography>
                </div>

                <div className='flex items-center justify-between gap-2'>
                  <Typography variant='body2' color='text.secondary'>
                    Instansi / Usaha
                  </Typography>
                  <Typography variant='body2' className='font-medium text-end'>
                    {participantProfile.businessName || participantProfile.institution || '-'}
                  </Typography>
                </div>

                <div className='flex items-center justify-between gap-2'>
                  <Typography variant='body2' color='text.secondary'>
                    Wilayah
                  </Typography>
                  <Typography variant='body2' className='font-medium text-end'>
                    {[baseProfile.regencyName, baseProfile.provinceName]
                      .filter(Boolean)
                      .join(', ') || '-'}
                  </Typography>
                </div>

                <div className='flex items-center justify-between gap-2'>
                  <Typography variant='body2' color='text.secondary'>
                    Terdaftar Sejak
                  </Typography>
                  <Typography variant='body2' className='font-medium'>
                    {formatDate(user.createdAt)}
                  </Typography>
                </div>

                <div className='flex items-center justify-between gap-2'>
                  <Typography variant='body2' color='text.secondary'>
                    Total Pelatihan
                  </Typography>
                  <Chip
                    size='small'
                    variant='tonal'
                    color='primary'
                    label={`${trainings.length} Pelatihan`}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Completeness Card */}
          <Card>
            <CardHeader
              title='Kelengkapan Profil'
              subheader={`${completeness.completedCount} dari ${completeness.totalCount} komponen terisi`}
              action={
                <Chip
                  size='small'
                  variant='tonal'
                  color={completenessColor}
                  label={completeness.isComplete ? 'Lengkap' : `${completeness.percentage}%`}
                />
              }
            />
            <CardContent className='flex flex-col gap-4'>
              <div>
                <div className='flex items-center justify-between mb-1.5'>
                  <Typography variant='caption' color='text.secondary'>
                    Progres Kelengkapan Data
                  </Typography>
                  <Typography variant='body2' className='font-semibold'>
                    {completeness.percentage}%
                  </Typography>
                </div>
                <LinearProgress
                  variant='determinate'
                  value={completeness.percentage}
                  color={completenessColor}
                  className='bs-2 rounded'
                />
              </div>

              <Divider />

              <div className='flex flex-col gap-3'>
                {completeness.categories.map(cat => {
                  const catDone = cat.completed === cat.total
                  return (
                    <div key={cat.key} className='rounded-lg border p-3'>
                      <div className='flex items-center justify-between gap-2 mb-2'>
                        <Typography variant='body2' className='font-semibold'>
                          {cat.label}
                        </Typography>
                        <Chip
                          size='small'
                          variant='tonal'
                          color={catDone ? 'success' : 'warning'}
                          label={`${cat.completed}/${cat.total}`}
                        />
                      </div>

                      <div className='flex flex-col gap-1'>
                        {cat.items.map(item => (
                          <div
                            key={item.key}
                            className='flex items-center justify-between gap-2 text-xs'
                          >
                            <div className='flex items-center gap-1.5 min-is-0'>
                              <i
                                className={
                                  item.filled
                                    ? 'tabler-circle-check text-success text-base shrink-0'
                                    : 'tabler-circle-x text-error text-base shrink-0'
                                }
                              />
                              <span className='truncate text-textPrimary'>{item.label}</span>
                            </div>

                            {item.sensitive && !viewer.canViewSensitive && (
                              <Tooltip title='Nilai detail hanya untuk Admin/Pegawai'>
                                <i className='tabler-lock text-textDisabled text-xs shrink-0' />
                              </Tooltip>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )
                })}
              </div>
            </CardContent>
          </Card>
        </div>
      </Grid>

      {/* Right Column: Detail Tabs */}
      <Grid size={{ xs: 12, md: 8 }}>
        <TabContext value={activeTab}>
          <div className='mb-6'>
            <CustomTabList
              onChange={(_, v) => setActiveTab(v)}
              variant='scrollable'
              pill='true'
            >
              <Tab
                value='biodata'
                label='Biodata & Profil'
                icon={<i className='tabler-user-scan' />}
                iconPosition='start'
              />
              <Tab
                value='documents'
                label={`Dokumen (${documents.length})`}
                icon={<i className='tabler-files' />}
                iconPosition='start'
              />
              <Tab
                value='trainings'
                label={`Pelatihan (${trainings.length})`}
                icon={<i className='tabler-certificate' />}
                iconPosition='start'
              />
            </CustomTabList>
          </div>

          {/* Tab 1: Biodata */}
          <TabPanel value='biodata' className='p-0'>
            <div className='flex flex-col gap-6'>
              <Card>
                <CardHeader
                  title='Identitas & Domisili Peserta'
                  subheader={
                    viewer.canViewSensitive
                      ? 'Informasi pribadi dan alamat lengkap peserta'
                      : 'Data pribadi non-sensitif peserta'
                  }
                />
                <CardContent>
                  <Grid container spacing={4}>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <InfoField label='Nama Lengkap' value={user.fullName} />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <InfoField
                        label='NIK (Nomor Induk Kependudukan)'
                        value={baseProfile.nik}
                        restricted={!viewer.canViewSensitive}
                      />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <InfoField label='Email' value={user.email} />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <InfoField label='No. HP / WhatsApp' value={baseProfile.phone} />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <InfoField
                        label='Tempat & Tanggal Lahir'
                        value={
                          [baseProfile.birthPlace, formatDate(baseProfile.birthDate)]
                            .filter(v => v && v !== '-')
                            .join(', ') || '-'
                        }
                        restricted={!viewer.canViewSensitive}
                      />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <InfoField label='Jenis Kelamin' value={baseProfile.gender} />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <InfoField label='Kewarganegaraan' value={baseProfile.nationality} />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <InfoField
                        label='Status Perkawinan & Agama'
                        value={
                          [baseProfile.maritalStatus, baseProfile.religion]
                            .filter(Boolean)
                            .join(' • ') || '-'
                        }
                        restricted={!viewer.canViewSensitive}
                      />
                    </Grid>
                    <Grid size={{ xs: 12 }}>
                      <InfoField
                        label={
                          viewer.canViewSensitive
                            ? 'Alamat & Wilayah Lengkap'
                            : 'Wilayah Asal (Kota / Provinsi)'
                        }
                        value={domicileDisplay}
                      />
                    </Grid>
                  </Grid>
                </CardContent>
              </Card>

              <Card>
                <CardHeader
                  title='Pendidikan, Pekerjaan & Usaha'
                  subheader='Latar belakang akademik dan aktivitas ekonomi/UMKM peserta'
                />
                <CardContent>
                  <Grid container spacing={4}>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <InfoField label='Pendidikan Terakhir' value={participantProfile.education} />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <InfoField label='Instansi / Sekolah / Kampus' value={participantProfile.institution} />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <InfoField label='Jurusan' value={participantProfile.major} />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <InfoField label='Tahun Lulus' value={participantProfile.graduationYear} />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <InfoField label='Pekerjaan' value={participantProfile.occupation} />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <InfoField
                        label='Perusahaan / Jabatan'
                        value={
                          [participantProfile.companyName, participantProfile.position]
                            .filter(Boolean)
                            .join(' — ') || '-'
                        }
                      />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <InfoField label='Nama Usaha' value={participantProfile.businessName} />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <InfoField label='Bidang Usaha' value={participantProfile.businessField} />
                    </Grid>
                  </Grid>
                </CardContent>
              </Card>

              <Card>
                <CardHeader
                  title='Minat & Tujuan Pelatihan'
                  subheader='Preferensi topik dan motivasi mengikuti pelatihan'
                />
                <CardContent>
                  <Grid container spacing={4}>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <InfoField label='Minat Pelatihan' value={participantProfile.interest} />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <InfoField label='Tujuan Mengikuti' value={participantProfile.purpose} />
                    </Grid>
                    <Grid size={{ xs: 12 }}>
                      <InfoField label='Motivasi' value={participantProfile.motivation} />
                    </Grid>
                    <Grid size={{ xs: 12 }}>
                      <InfoField label='Catatan Tambahan' value={participantProfile.notes} />
                    </Grid>
                  </Grid>
                </CardContent>
              </Card>
            </div>
          </TabPanel>

          {/* Tab 2: Dokumen */}
          <TabPanel value='documents' className='p-0'>
            <div className='flex flex-col gap-6'>
              {data.hiddenSensitiveDocCount > 0 && !viewer.canViewSensitive && (
                <Alert severity='warning' icon={<i className='tabler-lock' />}>
                  Sebanyak <strong>{data.hiddenSensitiveDocCount} dokumen identitas sensitif</strong>{' '}
                  (seperti KTP) tidak ditampilkan pada tampilan Pelatih untuk menjaga privasi data
                  pribadi peserta.
                </Alert>
              )}

              <Card>
                <CardHeader
                  title='Dokumen Profil Peserta'
                  subheader='Dokumen yang diunggah peserta melalui halaman profil & persyaratan'
                />
                <CardContent>
                  {profileDocs.length === 0 ? (
                    <Alert severity='info' variant='outlined'>
                      Belum ada dokumen profil yang tersedia untuk ditampilkan.
                    </Alert>
                  ) : (
                    <Grid container spacing={4}>
                      {profileDocs.map(doc => {
                        const statusMeta = docVerificationMap[doc.verificationStatus]
                        const isImg = isImageDoc(doc)
                        return (
                          <Grid key={doc.id} size={{ xs: 12, sm: 6 }}>
                            <div className='rounded-lg border p-4 flex flex-col gap-3 bs-full justify-between'>
                              <div className='flex items-start gap-3'>
                                {isImg ? (
                                  <img
                                    src={doc.fileUrl}
                                    alt={doc.title}
                                    className='bs-14 is-14 rounded object-cover border shrink-0 cursor-pointer'
                                    onClick={() => setPreviewDoc(doc)}
                                  />
                                ) : (
                                  <CustomAvatar
                                    variant='rounded'
                                    skin='light'
                                    color='error'
                                    size={52}
                                  >
                                    <i className='tabler-file-type-pdf text-2xl' />
                                  </CustomAvatar>
                                )}

                                <div className='min-is-0 flex-1'>
                                  <Typography variant='subtitle2' className='truncate'>
                                    {doc.title}
                                  </Typography>
                                  <Typography
                                    variant='caption'
                                    color='text.secondary'
                                    className='block truncate'
                                    title={doc.fileName}
                                  >
                                    {doc.fileName}
                                  </Typography>
                                  <Typography variant='caption' color='text.disabled'>
                                    {formatFileSize(doc.fileSize)} • {formatDate(doc.uploadedAt)}
                                  </Typography>
                                </div>
                              </div>

                              <div className='flex flex-wrap items-center justify-between gap-2 pt-2 border-t'>
                                <Chip
                                  size='small'
                                  variant='tonal'
                                  color={statusMeta.color}
                                  label={statusMeta.label}
                                />

                                <div className='flex items-center gap-1'>
                                  <Tooltip title='Pratinjau Dokumen'>
                                    <IconButton
                                      size='small'
                                      color='primary'
                                      onClick={() => setPreviewDoc(doc)}
                                    >
                                      <i className='tabler-eye' />
                                    </IconButton>
                                  </Tooltip>

                                  <Tooltip title='Unduh / Buka Tab Baru'>
                                    <IconButton
                                      size='small'
                                      component='a'
                                      href={doc.fileUrl}
                                      target='_blank'
                                      rel='noopener noreferrer'
                                    >
                                      <i className='tabler-download' />
                                    </IconButton>
                                  </Tooltip>

                                  {doc.canVerify && doc.verificationStatus !== 'APPROVED' && (
                                    <Tooltip title='Setujui Dokumen'>
                                      <IconButton
                                        size='small'
                                        color='success'
                                        disabled={verifyingDocId === doc.id}
                                        onClick={() => handleVerifyDocument(doc.id, 'APPROVED')}
                                      >
                                        <i className='tabler-check' />
                                      </IconButton>
                                    </Tooltip>
                                  )}

                                  {doc.canVerify && doc.verificationStatus !== 'REJECTED' && (
                                    <Tooltip title='Tolak Dokumen'>
                                      <IconButton
                                        size='small'
                                        color='error'
                                        disabled={verifyingDocId === doc.id}
                                        onClick={() => handleVerifyDocument(doc.id, 'REJECTED')}
                                      >
                                        <i className='tabler-x' />
                                      </IconButton>
                                    </Tooltip>
                                  )}
                                </div>
                              </div>
                            </div>
                          </Grid>
                        )
                      })}
                    </Grid>
                  )}
                </CardContent>
              </Card>

              {registrationDocs.length > 0 && (
                <Card>
                  <CardHeader
                    title='Dokumen Pendaftaran Pelatihan'
                    subheader='Berkas yang dilampirkan saat mendaftar pada pelatihan'
                  />
                  <CardContent>
                    <div className='flex flex-col gap-3'>
                      {registrationDocs.map(doc => {
                        const statusMeta = docVerificationMap[doc.verificationStatus]
                        return (
                          <div
                            key={doc.id}
                            className='rounded-lg border p-3 flex flex-wrap items-center justify-between gap-3'
                          >
                            <div className='min-is-0 flex-1'>
                              <Typography variant='body2' className='font-semibold'>
                                {doc.title}
                              </Typography>
                              <Typography variant='caption' color='text.secondary'>
                                {doc.trainingTitle ? `${doc.trainingTitle} • ` : ''}
                                {doc.fileName} • {formatDate(doc.uploadedAt)}
                              </Typography>
                            </div>

                            <div className='flex items-center gap-2'>
                              <Chip
                                size='small'
                                variant='tonal'
                                color={statusMeta.color}
                                label={statusMeta.label}
                              />
                              <Button
                                size='small'
                                variant='tonal'
                                startIcon={<i className='tabler-eye' />}
                                onClick={() => setPreviewDoc(doc)}
                              >
                                Lihat
                              </Button>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          </TabPanel>

          {/* Tab 3: Pelatihan & Pendaftaran */}
          <TabPanel value='trainings' className='p-0'>
            <div className='flex flex-col gap-6'>
              <Card>
                <CardHeader
                  title='Riwayat Keikutsertaan Pelatihan'
                  subheader='Daftar pelatihan yang diikuti, nilai akhir, dan status sertifikat'
                />
                <CardContent>
                  {trainings.length === 0 ? (
                    <Alert severity='info' variant='outlined'>
                      Peserta belum terdaftar sebagai peserta aktif pada pelatihan mana pun.
                    </Alert>
                  ) : (
                    <div className='flex flex-col gap-3'>
                      {trainings.map(item => {
                        const attMeta = attendanceMap[item.attendanceStatus] ?? {
                          label: item.attendanceStatus,
                          color: 'secondary' as ThemeColor
                        }
                        return (
                          <div
                            key={item.id}
                            className='rounded-lg border p-4 flex flex-wrap items-center justify-between gap-4'
                          >
                            <div className='min-is-0 flex-1'>
                              <div className='flex flex-wrap items-center gap-2'>
                                <Chip
                                  size='small'
                                  variant='outlined'
                                  label={item.trainingCode}
                                />
                                <Typography variant='subtitle1' className='font-semibold'>
                                  {item.trainingTitle}
                                </Typography>
                              </div>
                              <Typography variant='caption' color='text.secondary'>
                                {item.batchLabel ? `${item.batchLabel} • ` : ''}
                                {formatDate(item.startDate)} – {formatDate(item.endDate)}
                              </Typography>
                            </div>

                            <div className='flex flex-wrap items-center gap-2'>
                              <Chip
                                size='small'
                                variant='tonal'
                                color={attMeta.color}
                                label={attMeta.label}
                              />

                              {item.finalScore !== null && (
                                <Chip
                                  size='small'
                                  variant='tonal'
                                  color={item.isPassed ? 'success' : 'warning'}
                                  label={`Nilai ${item.finalScore}${item.gradeLabel ? ` (${item.gradeLabel})` : ''}`}
                                />
                              )}

                              {item.certificateNumber && (
                                <Chip
                                  size='small'
                                  variant='tonal'
                                  color='info'
                                  icon={<i className='tabler-certificate' />}
                                  label={item.certificateNumber}
                                />
                              )}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>

              {registrations.length > 0 && (
                <Card>
                  <CardHeader
                    title='Riwayat Pendaftaran Pelatihan'
                    subheader='Pengajuan pendaftaran kelas oleh peserta'
                  />
                  <CardContent>
                    <div className='flex flex-col gap-3'>
                      {registrations.map(reg => {
                        const regMeta = registrationMap[reg.status] ?? {
                          label: reg.status,
                          color: 'secondary' as ThemeColor
                        }
                        return (
                          <div
                            key={reg.id}
                            className='rounded-lg border p-3 flex flex-wrap items-center justify-between gap-3'
                          >
                            <div>
                              <Typography variant='body2' className='font-semibold'>
                                {reg.trainingTitle}
                              </Typography>
                              <Typography variant='caption' color='text.secondary'>
                                Kode: {reg.registrationCode} • Didaftarkan{' '}
                                {formatDate(reg.registeredAt, true)}
                              </Typography>
                            </div>
                            <Chip
                              size='small'
                              variant='tonal'
                              color={regMeta.color}
                              label={regMeta.label}
                            />
                          </div>
                        )
                      })}
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          </TabPanel>
        </TabContext>
      </Grid>

      {/* Dialog Pratinjau Dokumen */}
      <Dialog
        open={Boolean(previewDoc)}
        onClose={() => setPreviewDoc(null)}
        maxWidth='md'
        fullWidth
      >
        <DialogTitle className='flex items-center justify-between gap-2'>
          <span className='truncate'>{previewDoc?.title}</span>
          <IconButton size='small' onClick={() => setPreviewDoc(null)}>
            <i className='tabler-x' />
          </IconButton>
        </DialogTitle>
        <DialogContent dividers>
          {previewDoc && isImageDoc(previewDoc) ? (
            <div className='flex justify-center bg-actionHover/30 p-3 rounded'>
              <img
                src={previewDoc.fileUrl}
                alt={previewDoc.title}
                className='max-bs-[70vh] object-contain rounded'
              />
            </div>
          ) : previewDoc ? (
            <iframe
              src={previewDoc.fileUrl}
              title={previewDoc.title}
              className='is-full bs-[70vh] rounded border'
            />
          ) : null}
        </DialogContent>
        <DialogActions>
          {previewDoc && (
            <Button
              component='a'
              href={previewDoc.fileUrl}
              target='_blank'
              rel='noopener noreferrer'
              variant='tonal'
              startIcon={<i className='tabler-external-link' />}
            >
              Buka di Tab Baru
            </Button>
          )}
          <Button variant='contained' onClick={() => setPreviewDoc(null)}>
            Tutup
          </Button>
        </DialogActions>
      </Dialog>

      {/* Dialog Verifikasi Peserta */}
      <Dialog
        open={verifyDialog.open}
        onClose={() => !verifying && setVerifyDialog(prev => ({ ...prev, open: false }))}
        maxWidth='sm'
        fullWidth
      >
        <DialogTitle>
          {verifyDialog.status === 'VERIFIED'
            ? 'Verifikasi Akun Peserta'
            : 'Tolak Verifikasi Peserta'}
        </DialogTitle>
        <DialogContent className='flex flex-col gap-4 pt-3'>
          <Typography variant='body2' color='text.secondary'>
            {verifyDialog.status === 'VERIFIED'
              ? `Apakah Anda yakin ingin memverifikasi dan mengaktifkan akun ${user.fullName}?`
              : `Berikan catatan alasan penolakan verifikasi untuk ${user.fullName}.`}
          </Typography>
          <CustomTextField
            fullWidth
            multiline
            rows={3}
            label={
              verifyDialog.status === 'REJECTED'
                ? 'Alasan Penolakan *'
                : 'Catatan Verifikasi (Opsional)'
            }
            placeholder='Tulis catatan untuk peserta...'
            value={verifyDialog.notes}
            onChange={e =>
              setVerifyDialog(prev => ({ ...prev, notes: e.target.value }))
            }
          />
        </DialogContent>
        <DialogActions>
          <Button
            variant='tonal'
            color='secondary'
            disabled={verifying}
            onClick={() => setVerifyDialog(prev => ({ ...prev, open: false }))}
          >
            Batal
          </Button>
          <Button
            variant='contained'
            color={verifyDialog.status === 'VERIFIED' ? 'success' : 'error'}
            disabled={verifying}
            onClick={handleSubmitParticipantVerify}
          >
            {verifying
              ? 'Memproses...'
              : verifyDialog.status === 'VERIFIED'
                ? 'Ya, Verifikasi'
                : 'Tolak Verifikasi'}
          </Button>
        </DialogActions>
      </Dialog>
    </Grid>
  )
}
