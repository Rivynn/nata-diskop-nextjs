'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import type { SyntheticEvent } from 'react'
import Link from 'next/link'

import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import CircularProgress from '@mui/material/CircularProgress'
import Divider from '@mui/material/Divider'
import Grid from '@mui/material/Grid2'
import LinearProgress from '@mui/material/LinearProgress'
import Tab from '@mui/material/Tab'
import TabContext from '@mui/lab/TabContext'
import TabPanel from '@mui/lab/TabPanel'
import Typography from '@mui/material/Typography'

import Swal from 'sweetalert2'

import CustomAvatar from '@core/components/mui/Avatar'
import CustomTabList from '@core/components/mui/TabList'
import type { ThemeColor } from '@core/types'
import { getInitials } from '@/utils/getInitials'
import type { UserDetailPayload } from '@/services/user-detail.service'

type UserDetailViewProps = {
  userId: string
  viewerRoleHint?: 'admin' | 'staff'
}

const ROLE_COLOR_MAP: Record<string, ThemeColor> = {
  admin: 'error',
  pegawai: 'info',
  pelatih: 'primary',
  peserta: 'success',
  mitra: 'warning'
}

const STATUS_META: Record<string, { label: string; color: ThemeColor }> = {
  ACTIVE: { label: 'Aktif', color: 'success' },
  PENDING: { label: 'Menunggu', color: 'warning' },
  SUSPENDED: { label: 'Ditangguhkan', color: 'error' },
  INACTIVE: { label: 'Nonaktif', color: 'secondary' }
}

const DOC_STATUS_COLOR: Record<string, ThemeColor> = {
  VERIFIED: 'success',
  APPROVED: 'success',
  VALID: 'success',
  ACTIVE: 'success',
  UPLOADED: 'info',
  NEW: 'info',
  PENDING: 'warning',
  SUBMITTED: 'warning',
  REJECTED: 'error',
  REVOKED: 'secondary'
}

const formatDate = (value?: string | null, withTime = false) => {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'

  return date.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {})
  })
}

const formatBytes = (bytes: number) => {
  if (!bytes || bytes <= 0) return '—'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

const InfoRow = ({ label, value }: { label: string; value?: string | number | null }) => (
  <div className='flex items-start justify-between gap-3 py-1.5'>
    <Typography variant='body2' color='text.secondary' className='shrink-0'>
      {label}
    </Typography>
    <Typography variant='body2' fontWeight={500} className='text-right break-words'>
      {value !== null && value !== undefined && String(value).trim() !== '' ? value : '—'}
    </Typography>
  </div>
)

export default function UserDetailView({ userId, viewerRoleHint = 'admin' }: UserDetailViewProps) {
  const [data, setData] = useState<UserDetailPayload | null>(null)
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [forbiddenMessage, setForbiddenMessage] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState('profile')
  const [togglingStatus, setTogglingStatus] = useState(false)

  const backHref = viewerRoleHint === 'staff' ? '/staff/users' : '/admin/users'

  const fetchDetail = useCallback(async () => {
    try {
      setLoading(true)
      setErrorMessage(null)
      setForbiddenMessage(null)

      const res = await fetch(`/api/users/${encodeURIComponent(userId)}/detail`, {
        cache: 'no-store'
      })
      const json = await res.json()

      if (res.status === 403 || res.status === 401) {
        setForbiddenMessage(json?.message || 'Anda tidak memiliki izin mengakses halaman ini.')
        setData(null)
        return
      }

      if (!res.ok || !json?.success) {
        setErrorMessage(json?.message || 'Gagal memuat detail profil pengguna.')
        setData(null)
        return
      }

      setData(json.data as UserDetailPayload)
    } catch {
      setErrorMessage('Terjadi kesalahan jaringan saat memuat profil pengguna.')
    } finally {
      setLoading(false)
    }
  }, [userId])

  useEffect(() => {
    void fetchDetail()
  }, [fetchDetail])

  const handleTabChange = (_event: SyntheticEvent, value: string) => {
    setActiveTab(value)
  }

  const handleToggleStatus = async () => {
    if (!data || data.viewerRole !== 'admin') return
    const nextActive = !data.user.isActive

    const confirm = await Swal.fire({
      icon: 'question',
      title: nextActive ? 'Aktifkan Akun Pengguna?' : 'Nonaktifkan Akun Pengguna?',
      text: nextActive
        ? `Akun ${data.user.fullName} akan diaktifkan kembali dan dapat login.`
        : `Akun ${data.user.fullName} akan ditangguhkan sementara.`,
      ...(nextActive
        ? {}
        : {
            input: 'text',
            inputLabel: 'Alasan Penonaktifan (opsional)',
            inputPlaceholder: 'Contoh: Masa tugas berakhir atau pelanggaran kebijakan'
          }),
      showCancelButton: true,
      confirmButtonText: nextActive ? 'Ya, Aktifkan' : 'Ya, Nonaktifkan',
      cancelButtonText: 'Batal'
    })

    if (!confirm.isConfirmed) return

    try {
      setTogglingStatus(true)
      const res = await fetch(`/api/users/${encodeURIComponent(data.user.id)}/detail`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          isActive: nextActive,
          reason: typeof confirm.value === 'string' ? confirm.value : null
        })
      })
      const json = await res.json()

      if (!res.ok || !json?.success) {
        await Swal.fire({
          icon: 'error',
          title: 'Gagal',
          text: json?.message || 'Tidak dapat mengubah status akun.'
        })
        return
      }

      await Swal.fire({
        icon: 'success',
        title: 'Berhasil',
        text: json.message,
        timer: 1800,
        showConfirmButton: false
      })
      await fetchDetail()
    } finally {
      setTogglingStatus(false)
    }
  }

  const regionText = useMemo(() => {
    if (!data?.profile) return '—'
    const parts = [
      data.profile.villageName,
      data.profile.districtName,
      data.profile.regencyName,
      data.profile.provinceName
    ].filter(Boolean)

    return parts.length > 0 ? parts.join(', ') : '—'
  }, [data])

  const relatedProfileLinks = useMemo(() => {
    if (!data) return []
    const basePrefix = data.viewerRole === 'staff' ? '/staff' : '/admin'
    const links: { label: string; href: string; icon: string }[] = []

    if (data.participantProfile) {
      links.push({
        label: 'Detail Profil Peserta',
        href: `${basePrefix}/participants/${data.user.id}`,
        icon: 'tabler-user-scan'
      })
    }

    if (data.viewerRole === 'admin' && data.trainerProfile) {
      links.push({
        label: 'Panel Pelatih',
        href: `/admin/instructors/${data.trainerProfile.id}`,
        icon: 'tabler-chalkboard'
      })
    }

    if (data.viewerRole === 'admin' && data.employee) {
      links.push({
        label: 'Panel Pegawai',
        href: `/admin/employees/${data.employee.id}`,
        icon: 'tabler-id-badge-2'
      })
    }

    return links
  }, [data])

  if (loading) {
    return (
      <Card>
        <CardContent className='flex flex-col items-center justify-center gap-3 py-16'>
          <CircularProgress size={36} />
          <Typography color='text.secondary'>Memuat profil pengguna lengkap...</Typography>
        </CardContent>
      </Card>
    )
  }

  if (forbiddenMessage) {
    return (
      <Alert
        severity='error'
        variant='outlined'
        action={
          <Button component={Link} href='/' color='inherit' size='small'>
            Kembali
          </Button>
        }
      >
        {forbiddenMessage}
      </Alert>
    )
  }

  if (errorMessage || !data) {
    return (
      <Alert
        severity='error'
        action={
          <div className='flex items-center gap-2'>
            <Button component={Link} href={backHref} color='inherit' size='small'>
              Kembali
            </Button>
            <Button color='inherit' size='small' onClick={fetchDetail}>
              Coba Lagi
            </Button>
          </div>
        }
      >
        {errorMessage || 'Profil pengguna tidak ditemukan.'}
      </Alert>
    )
  }

  const statusMeta = STATUS_META[data.user.status] || {
    label: data.user.isActive ? 'Aktif' : 'Nonaktif',
    color: data.user.isActive ? ('success' as ThemeColor) : ('secondary' as ThemeColor)
  }

  const primaryColor = ROLE_COLOR_MAP[data.user.primaryRoleSlug] || 'primary'

  return (
    <Grid container spacing={6}>
      <Grid size={{ xs: 12 }}>
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <div className='flex items-center gap-3'>
            <Button
              component={Link}
              href={backHref}
              variant='tonal'
              color='secondary'
              size='small'
              startIcon={<i className='tabler-arrow-left' />}
            >
              Kembali ke Daftar Pengguna
            </Button>
            <Chip
              size='small'
              variant='tonal'
              color={data.viewerRole === 'admin' ? 'primary' : 'info'}
              icon={<i className={data.viewerRole === 'admin' ? 'tabler-shield-check' : 'tabler-eye-check'} />}
              label={
                data.viewerRole === 'admin'
                  ? 'Mode Administrator (Akses Penuh)'
                  : 'Mode Pegawai (Baca Saja)'
              }
            />
          </div>

          <div className='flex flex-wrap items-center gap-2'>
            {relatedProfileLinks.map(item => (
              <Button
                key={item.href}
                component={Link}
                href={item.href}
                variant='tonal'
                color='primary'
                size='small'
                startIcon={<i className={item.icon} />}
              >
                {item.label}
              </Button>
            ))}

            {data.viewerRole === 'admin' && !data.user.isPrimaryAdmin && (
              <Button
                variant='contained'
                color={data.user.isActive ? 'warning' : 'success'}
                size='small'
                disabled={togglingStatus}
                onClick={handleToggleStatus}
                startIcon={<i className={data.user.isActive ? 'tabler-user-off' : 'tabler-user-check'} />}
              >
                {togglingStatus
                  ? 'Memproses...'
                  : data.user.isActive
                    ? 'Nonaktifkan Akun'
                    : 'Aktifkan Akun'}
              </Button>
            )}
          </div>
        </div>
      </Grid>

      {/* KIRI: RINGKASAN PROFIL USER */}
      <Grid size={{ xs: 12, lg: 4 }}>
        <Card>
          <CardContent className='flex flex-col gap-5'>
            <div className='flex flex-col items-center text-center gap-3 pt-2'>
              {data.profile?.avatarUrl ? (
                <CustomAvatar
                  src={data.profile.avatarUrl}
                  alt={data.user.fullName}
                  variant='rounded'
                  sx={{ width: 108, height: 108 }}
                />
              ) : (
                <CustomAvatar
                  skin='light'
                  color={primaryColor}
                  variant='rounded'
                  sx={{ width: 108, height: 108, fontSize: '2.25rem' }}
                >
                  {getInitials(data.user.fullName)}
                </CustomAvatar>
              )}

              <div>
                <Typography variant='h5'>{data.user.fullName}</Typography>
                <Typography variant='body2' color='text.secondary'>
                  @{data.user.username || '—'} · #{data.user.id.slice(-6).toUpperCase()}
                </Typography>
              </div>

              <div className='flex flex-wrap items-center justify-center gap-1.5'>
                {data.roles.map(role => (
                  <Chip
                    key={role.id}
                    size='small'
                    variant='tonal'
                    color={primaryColor}
                    label={role.displayName}
                  />
                ))}
                <Chip
                  size='small'
                  variant='tonal'
                  color={statusMeta.color}
                  label={statusMeta.label}
                />
                {data.user.isPrimaryAdmin && (
                  <Chip
                    size='small'
                    color='error'
                    icon={<i className='tabler-crown text-sm' />}
                    label='Admin Utama'
                  />
                )}
              </div>
            </div>

            {data.user.statusReason && (
              <Alert severity='warning' variant='outlined'>
                Catatan Status: {data.user.statusReason}
              </Alert>
            )}

            <div className='grid grid-cols-3 gap-2'>
              <Box className='rounded-lg border border-divider p-2.5 text-center'>
                <Typography variant='h6'>{data.stats.rolesCount}</Typography>
                <Typography variant='caption' color='text.secondary'>
                  Role Aktif
                </Typography>
              </Box>
              <Box className='rounded-lg border border-divider p-2.5 text-center'>
                <Typography variant='h6'>{data.stats.documentsCount}</Typography>
                <Typography variant='caption' color='text.secondary'>
                  Dokumen
                </Typography>
              </Box>
              <Box className='rounded-lg border border-divider p-2.5 text-center'>
                <Typography variant='h6'>
                  {data.stats.participationsCount + data.stats.trainerTrainingsCount}
                </Typography>
                <Typography variant='caption' color='text.secondary'>
                  Pelatihan
                </Typography>
              </Box>
            </div>

            <Divider />

            <div>
              <Typography variant='subtitle2' className='mb-2'>
                Informasi Akun Utama
              </Typography>
              <InfoRow label='Email' value={data.user.email} />
              <InfoRow label='No. HP' value={data.profile?.phone} />
              <InfoRow label='NIK' value={data.profile?.nik} />
              <InfoRow label='NIP' value={data.user.nip || data.employee?.nip} />
              <InfoRow label='Login Terakhir' value={formatDate(data.user.lastLoginAt, true)} />
              <InfoRow label='Terdaftar' value={formatDate(data.user.createdAt, true)} />
              <InfoRow label='Sesi Aktif' value={`${data.stats.activeSessionsCount} perangkat`} />
            </div>

            <Divider />

            <div>
              <Typography variant='subtitle2' className='mb-2'>
                Autentikasi & Biometrik
              </Typography>
              <div className='flex flex-wrap gap-2'>
                <Chip
                  size='small'
                  variant='tonal'
                  color={data.user.hasPassword ? 'success' : 'secondary'}
                  icon={<i className='tabler-key text-sm' />}
                  label={data.user.hasPassword ? 'Password Aktif' : 'Tanpa Password'}
                />
                <Chip
                  size='small'
                  variant='tonal'
                  color={data.user.hasGoogleLinked ? 'info' : 'secondary'}
                  icon={<i className='tabler-brand-google text-sm' />}
                  label={data.user.hasGoogleLinked ? 'Google Terhubung' : 'Google Belum Terhubung'}
                />
                <Chip
                  size='small'
                  variant='tonal'
                  color={data.faceBiometric.enrolled ? 'success' : 'secondary'}
                  icon={<i className='tabler-face-id text-sm' />}
                  label={
                    data.faceBiometric.enrolled
                      ? `Face ID (${data.faceBiometric.sampleCount} sampel)`
                      : 'Face ID Belum Terdaftar'
                  }
                />
              </div>
            </div>
          </CardContent>
        </Card>
      </Grid>

      {/* KANAN: TAB DETAIL LENGKAP */}
      <Grid size={{ xs: 12, lg: 8 }}>
        <TabContext value={activeTab}>
          <Card>
            <CardContent>
              <CustomTabList
                onChange={handleTabChange}
                variant='scrollable'
                scrollButtons='auto'
                pill='true'
              >
                <Tab
                  value='profile'
                  label='Profil & Identitas'
                  icon={<i className='tabler-user' />}
                  iconPosition='start'
                />
                <Tab
                  value='roles'
                  label={`Role & Integrasi (${data.roles.length})`}
                  icon={<i className='tabler-shield-lock' />}
                  iconPosition='start'
                />
                <Tab
                  value='documents'
                  label={`Dokumen (${data.documents.length})`}
                  icon={<i className='tabler-files' />}
                  iconPosition='start'
                />
                <Tab
                  value='activity'
                  label='Pelatihan & Aktivitas'
                  icon={<i className='tabler-history' />}
                  iconPosition='start'
                />
              </CustomTabList>

              {/* TAB 1: PROFIL & IDENTITAS */}
              <TabPanel value='profile' className='px-0 pb-0 pt-5'>
                <div className='flex flex-col gap-5'>
                  <Box className='rounded-lg border border-divider p-4'>
                    <Typography variant='subtitle1' fontWeight={600} className='mb-3'>
                      Biodata & Domisili
                    </Typography>
                    <Grid container spacing={3}>
                      <Grid size={{ xs: 12, md: 6 }}>
                        <InfoRow label='Nama Lengkap' value={data.user.fullName} />
                        <InfoRow label='Username' value={data.user.username} />
                        <InfoRow label='NIK' value={data.profile?.nik} />
                        <InfoRow label='Tempat Lahir' value={data.profile?.birthPlace} />
                        <InfoRow label='Tanggal Lahir' value={formatDate(data.profile?.birthDate)} />
                      </Grid>
                      <Grid size={{ xs: 12, md: 6 }}>
                        <InfoRow label='Jenis Kelamin' value={data.profile?.gender} />
                        <InfoRow label='Agama' value={data.profile?.religion} />
                        <InfoRow label='Status Pernikahan' value={data.profile?.maritalStatus} />
                        <InfoRow label='Kewarganegaraan' value={data.profile?.nationality} />
                        <InfoRow label='Kode Pos' value={data.profile?.postalCode} />
                      </Grid>
                      <Grid size={{ xs: 12 }}>
                        <Divider className='my-1' />
                        <InfoRow label='Wilayah' value={regionText} />
                        <InfoRow label='Alamat Lengkap' value={data.profile?.address} />
                      </Grid>
                    </Grid>
                  </Box>

                  {data.employee && (
                    <Box className='rounded-lg border border-divider p-4'>
                      <div className='flex items-center justify-between gap-2 mb-3'>
                        <Typography variant='subtitle1' fontWeight={600}>
                          Data Kepegawaian
                        </Typography>
                        <Chip
                          size='small'
                          color={data.employee.isActive ? 'success' : 'secondary'}
                          variant='tonal'
                          label={data.employee.employmentStatus}
                        />
                      </div>
                      <Grid container spacing={3}>
                        <Grid size={{ xs: 12, md: 6 }}>
                          <InfoRow label='Kode Pegawai' value={data.employee.employeeCode} />
                          <InfoRow label='NIP' value={data.employee.nip} />
                          <InfoRow label='Tipe Pegawai' value={data.employee.employeeType} />
                          <InfoRow label='Bidang / Dept' value={data.employee.department} />
                          <InfoRow label='Unit Kerja' value={data.employee.workUnit} />
                        </Grid>
                        <Grid size={{ xs: 12, md: 6 }}>
                          <InfoRow label='Jabatan' value={data.employee.position} />
                          <InfoRow label='Pangkat / Golongan' value={[data.employee.rank, data.employee.grade].filter(Boolean).join(' / ') || '—'} />
                          <InfoRow label='Pendidikan' value={[data.employee.education, data.employee.institution].filter(Boolean).join(' - ') || '—'} />
                          <InfoRow label='Mulai Bertugas' value={formatDate(data.employee.hireDate)} />
                          <InfoRow label='Selesai Kontrak' value={formatDate(data.employee.endDate)} />
                        </Grid>
                      </Grid>
                    </Box>
                  )}

                  {data.trainerProfile && (
                    <Box className='rounded-lg border border-divider p-4'>
                      <div className='flex items-center justify-between gap-2 mb-3'>
                        <Typography variant='subtitle1' fontWeight={600}>
                          Data Instruktur / Pelatih
                        </Typography>
                        <Chip
                          size='small'
                          color={data.trainerProfile.isVerified ? 'success' : 'warning'}
                          variant='tonal'
                          label={data.trainerProfile.isVerified ? 'Terverifikasi' : 'Belum Verifikasi'}
                        />
                      </div>
                      <Grid container spacing={3}>
                        <Grid size={{ xs: 12, md: 6 }}>
                          <InfoRow label='Kode Pelatih' value={data.trainerProfile.trainerCode} />
                          <InfoRow label='Posisi / Profesi' value={data.trainerProfile.position} />
                          <InfoRow label='Pengalaman' value={data.trainerProfile.experienceYears !== null ? `${data.trainerProfile.experienceYears} tahun` : '—'} />
                          <InfoRow label='Pendidikan' value={[data.trainerProfile.education, data.trainerProfile.major].filter(Boolean).join(' - ') || '—'} />
                          <InfoRow label='Institusi' value={data.trainerProfile.institution} />
                        </Grid>
                        <Grid size={{ xs: 12, md: 6 }}>
                          <InfoRow label='Status Ikatan' value={`${data.trainerProfile.engagementType} (${data.trainerProfile.engagementStatus})`} />
                          <InfoRow label='Mitra / Vendor' value={data.trainerProfile.vendor ? `${data.trainerProfile.vendor.companyName} (${data.trainerProfile.vendor.vendorCode})` : data.trainerProfile.organizationName} />
                          <InfoRow label='Rating Rata-rata' value={`${data.trainerProfile.rating.toFixed(2)} (${data.trainerProfile.totalReviews} ulasan)`} />
                          <InfoRow label='Total Kelas Diampu' value={`${data.trainerProfile.totalTrainings} kelas (${data.trainerProfile.totalParticipants} peserta)`} />
                          <InfoRow label='Spesialisasi' value={data.trainerProfile.specialization} />
                        </Grid>
                      </Grid>
                      {data.trainerProfile.expertises.length > 0 && (
                        <div className='flex flex-wrap gap-1.5 mt-3'>
                          {data.trainerProfile.expertises.map(ex => (
                            <Chip
                              key={ex.id}
                              size='small'
                              variant='tonal'
                              color={ex.isPrimary ? 'primary' : 'default'}
                              label={ex.level ? `${ex.name} (${ex.level})` : ex.name}
                            />
                          ))}
                        </div>
                      )}
                    </Box>
                  )}

                  {data.participantProfile && (
                    <Box className='rounded-lg border border-divider p-4'>
                      <div className='flex items-center justify-between gap-2 mb-3'>
                        <Typography variant='subtitle1' fontWeight={600}>
                          Data Profil Peserta & UMKM
                        </Typography>
                        <Chip
                          size='small'
                          color={DOC_STATUS_COLOR[data.participantProfile.verificationStatus] || 'warning'}
                          variant='tonal'
                          label={`Verifikasi: ${data.participantProfile.verificationStatus}`}
                        />
                      </div>
                      <Grid container spacing={3}>
                        <Grid size={{ xs: 12, md: 6 }}>
                          <InfoRow label='Kode Peserta' value={data.participantProfile.participantCode} />
                          <InfoRow label='Pendidikan' value={[data.participantProfile.education, data.participantProfile.major].filter(Boolean).join(' - ') || '—'} />
                          <InfoRow label='Instansi / Kampus' value={data.participantProfile.institution} />
                          <InfoRow label='Pekerjaan' value={data.participantProfile.occupation} />
                          <InfoRow label='Perusahaan / Jabatan' value={[data.participantProfile.companyName, data.participantProfile.position].filter(Boolean).join(' - ') || '—'} />
                        </Grid>
                        <Grid size={{ xs: 12, md: 6 }}>
                          <InfoRow label='Nama Usaha (UMKM)' value={data.participantProfile.businessName} />
                          <InfoRow label='Bidang Usaha' value={data.participantProfile.businessField} />
                          <InfoRow label='Minat Pelatihan' value={data.participantProfile.interest} />
                          <InfoRow label='Tujuan Mengikuti' value={data.participantProfile.purpose} />
                          <InfoRow label='Diverifikasi Pada' value={formatDate(data.participantProfile.verifiedAt, true)} />
                        </Grid>
                      </Grid>
                    </Box>
                  )}

                  {data.vendorProfile && (
                    <Box className='rounded-lg border border-divider p-4'>
                      <div className='flex items-center justify-between gap-2 mb-3'>
                        <Typography variant='subtitle1' fontWeight={600}>
                          Data Perusahaan Mitra / Vendor
                        </Typography>
                        {data.vendorProfile.isPrimaryPic && (
                          <Chip size='small' color='warning' variant='tonal' label='PIC Utama' />
                        )}
                      </div>
                      <Grid container spacing={3}>
                        <Grid size={{ xs: 12, md: 6 }}>
                          <InfoRow label='Jabatan di Mitra' value={data.vendorProfile.position} />
                          <InfoRow label='Nama Perusahaan' value={data.vendorProfile.vendor?.companyName} />
                          <InfoRow label='Kode Mitra' value={data.vendorProfile.vendor?.vendorCode} />
                          <InfoRow label='Sektor Industri' value={data.vendorProfile.vendor?.industrySector} />
                        </Grid>
                        <Grid size={{ xs: 12, md: 6 }}>
                          <InfoRow label='Kota' value={data.vendorProfile.vendor?.city} />
                          <InfoRow label='Kontak PIC' value={data.vendorProfile.vendor?.contactPerson} />
                          <InfoRow label='Email Mitra' value={data.vendorProfile.vendor?.contactEmail} />
                          <InfoRow label='Telepon Mitra' value={data.vendorProfile.vendor?.contactPhone} />
                        </Grid>
                      </Grid>
                    </Box>
                  )}
                </div>
              </TabPanel>

              {/* TAB 2: ROLE, AKSES & INTEGRASI */}
              <TabPanel value='roles' className='px-0 pb-0 pt-5'>
                <div className='flex flex-col gap-5'>
                  <div>
                    <Typography variant='subtitle1' fontWeight={600} className='mb-3'>
                      Daftar Role & Hak Akses Terpasang
                    </Typography>
                    <div className='flex flex-col gap-3'>
                      {data.roles.map(role => (
                        <Box key={role.id} className='rounded-lg border border-divider p-4'>
                          <div className='flex flex-wrap items-center justify-between gap-2 mb-2'>
                            <div className='flex items-center gap-2'>
                              <Typography variant='subtitle2' fontWeight={600}>
                                {role.displayName}
                              </Typography>
                              <Chip size='small' variant='tonal' label={role.name} />
                              <Chip size='small' variant='outlined' label={`Panel: ${role.panel}`} />
                            </div>
                            <Typography variant='caption' color='text.secondary'>
                              Diberikan {formatDate(role.assignedAt, true)}
                              {role.assignedByName ? ` oleh ${role.assignedByName}` : ''}
                            </Typography>
                          </div>
                          {role.description && (
                            <Typography variant='body2' color='text.secondary' className='mb-2'>
                              {role.description}
                            </Typography>
                          )}
                          <div className='flex flex-wrap gap-1.5 mt-2'>
                            {role.permissions.length > 0 ? (
                              role.permissions.map(perm => (
                                <Chip
                                  key={perm.code}
                                  size='small'
                                  variant='tonal'
                                  color='secondary'
                                  label={`${perm.module}:${perm.action}`}
                                />
                              ))
                            ) : (
                              <Typography variant='caption' color='text.secondary'>
                                Mengikuti konfigurasi hak akses standar panel {role.panel}.
                              </Typography>
                            )}
                          </div>
                        </Box>
                      ))}
                    </div>
                  </div>

                  <Box className='rounded-lg border border-divider p-4'>
                    <Typography variant='subtitle1' fontWeight={600} className='mb-3'>
                      Integrasi Notifikasi & Biometrik Pengguna
                    </Typography>
                    <Grid container spacing={3}>
                      <Grid size={{ xs: 12, md: 6 }}>
                        <InfoRow
                          label='Email (Gmail)'
                          value={data.integrations?.gmailEnabled ? 'Aktif' : 'Nonaktif / Default'}
                        />
                        <InfoRow
                          label='Browser Push'
                          value={data.integrations?.browserEnabled ? 'Aktif' : 'Nonaktif'}
                        />
                        <InfoRow
                          label='Telegram Bot'
                          value={
                            data.integrations?.telegramConnected
                              ? `Terhubung (@${data.integrations.telegramUsername || 'telegram'})`
                              : 'Belum terhubung'
                          }
                        />
                      </Grid>
                      <Grid size={{ xs: 12, md: 6 }}>
                        <InfoRow
                          label='WhatsApp Bot'
                          value={
                            data.integrations?.whatsappConnected
                              ? `Terhubung (${data.integrations.whatsappPhone || 'Aktif'})`
                              : 'Belum terhubung'
                          }
                        />
                        <InfoRow
                          label='Discord Webhook'
                          value={
                            data.integrations?.discordConnected
                              ? `Terhubung (${data.integrations.discordChannel || 'Channel'})`
                              : 'Belum terhubung'
                          }
                        />
                        <InfoRow
                          label='Registrasi Face ID'
                          value={
                            data.faceBiometric.enrolled
                              ? `Aktif (${data.faceBiometric.sampleCount} sampel, terdaftar ${formatDate(data.faceBiometric.registeredAt)})`
                              : 'Belum terdaftar'
                          }
                        />
                      </Grid>
                    </Grid>
                  </Box>
                </div>
              </TabPanel>

              {/* TAB 3: DOKUMEN & BERKAS */}
              <TabPanel value='documents' className='px-0 pb-0 pt-5'>
                {data.documents.length === 0 ? (
                  <Alert severity='info' variant='outlined'>
                    Pengguna ini belum memiliki dokumen, media profil, atau tanda tangan digital yang tersimpan.
                  </Alert>
                ) : (
                  <div className='flex flex-col gap-3'>
                    {data.documents.map(doc => (
                      <Box
                        key={doc.id}
                        className='flex flex-wrap items-center justify-between gap-3 rounded-lg border border-divider p-3.5'
                      >
                        <div className='flex items-start gap-3 min-w-0 flex-1'>
                          <CustomAvatar skin='light' color='primary' variant='rounded' size={40}>
                            <i
                              className={
                                doc.mimeType.startsWith('image/')
                                  ? 'tabler-photo'
                                  : doc.mimeType === 'application/pdf'
                                    ? 'tabler-file-type-pdf'
                                    : 'tabler-file-description'
                              }
                            />
                          </CustomAvatar>
                          <div className='min-w-0'>
                            <div className='flex flex-wrap items-center gap-1.5'>
                              <Typography variant='subtitle2' fontWeight={600}>
                                {doc.title}
                              </Typography>
                              <Chip size='small' variant='outlined' label={doc.sourceLabel} />
                              <Chip
                                size='small'
                                variant='tonal'
                                color={DOC_STATUS_COLOR[doc.status] || 'default'}
                                label={doc.status}
                              />
                            </div>
                            <Typography variant='caption' color='text.secondary' className='block mt-0.5'>
                              {doc.fileName} · {formatBytes(doc.fileSize)} · Diunggah {formatDate(doc.createdAt, true)}
                              {doc.verifiedByName ? ` · Diverifikasi oleh ${doc.verifiedByName}` : ''}
                            </Typography>
                            {doc.notes && (
                              <Typography variant='caption' color='text.secondary' className='block'>
                                Catatan: {doc.notes}
                              </Typography>
                            )}
                          </div>
                        </div>

                        <Button
                          component='a'
                          href={doc.fileUrl}
                          target='_blank'
                          rel='noopener noreferrer'
                          size='small'
                          variant='tonal'
                          color='primary'
                          startIcon={<i className='tabler-external-link' />}
                        >
                          Buka File
                        </Button>
                      </Box>
                    ))}
                  </div>
                )}
              </TabPanel>

              {/* TAB 4: PELATIHAN & AKTIVITAS */}
              <TabPanel value='activity' className='px-0 pb-0 pt-5'>
                <div className='flex flex-col gap-5'>
                  {data.trainerAssignments.length > 0 && (
                    <Box className='rounded-lg border border-divider p-4'>
                      <Typography variant='subtitle1' fontWeight={600} className='mb-3'>
                        Kelas Diampu Sebagai Pelatih ({data.trainerAssignments.length})
                      </Typography>
                      <div className='flex flex-col gap-2.5'>
                        {data.trainerAssignments.map(item => (
                          <div
                            key={item.id}
                            className='flex flex-wrap items-center justify-between gap-2 rounded-md border border-divider p-3'
                          >
                            <div>
                              <Typography variant='subtitle2' fontWeight={600}>
                                {item.trainingTitle}
                              </Typography>
                              <Typography variant='caption' color='text.secondary'>
                                {item.trainingCode}
                                {item.batchLabel ? ` · ${item.batchLabel}` : ''} · Peran: {item.role}
                                {item.isLead ? ' (Koordinator)' : ''}
                              </Typography>
                            </div>
                            <Chip size='small' variant='tonal' color='primary' label={item.trainingStatus} />
                          </div>
                        ))}
                      </div>
                    </Box>
                  )}

                  {data.trainingParticipations.length > 0 && (
                    <Box className='rounded-lg border border-divider p-4'>
                      <Typography variant='subtitle1' fontWeight={600} className='mb-3'>
                        Riwayat Partisipasi Pelatihan ({data.trainingParticipations.length})
                      </Typography>
                      <div className='flex flex-col gap-3'>
                        {data.trainingParticipations.map(part => (
                          <div key={part.id} className='rounded-md border border-divider p-3'>
                            <div className='flex flex-wrap items-center justify-between gap-2 mb-1.5'>
                              <div>
                                <Typography variant='subtitle2' fontWeight={600}>
                                  {part.trainingTitle}
                                </Typography>
                                <Typography variant='caption' color='text.secondary'>
                                  {part.trainingCode}
                                  {part.batchLabel ? ` · ${part.batchLabel}` : ''} · Bergabung {formatDate(part.joinedAt)}
                                </Typography>
                              </div>
                              <div className='flex items-center gap-1.5'>
                                <Chip size='small' variant='tonal' color='info' label={part.status} />
                                {part.certificateNumber && (
                                  <Chip
                                    size='small'
                                    variant='tonal'
                                    color='success'
                                    icon={<i className='tabler-certificate text-sm' />}
                                    label={part.certificateNumber}
                                  />
                                )}
                              </div>
                            </div>
                            <div className='flex items-center gap-3 mt-2'>
                              <LinearProgress
                                variant='determinate'
                                value={Math.min(100, Math.max(0, part.attendancePct))}
                                sx={{ flex: 1, height: 6, borderRadius: 99 }}
                              />
                              <Typography variant='caption' color='text.secondary'>
                                Kehadiran {Math.round(part.attendancePct)}%
                                {part.score !== null ? ` · Nilai ${part.score}` : ''}
                              </Typography>
                            </div>
                          </div>
                        ))}
                      </div>
                    </Box>
                  )}

                  <Box className='rounded-lg border border-divider p-4'>
                    <Typography variant='subtitle1' fontWeight={600} className='mb-3'>
                      Riwayat Login Terakhir ({data.loginHistories.length})
                    </Typography>
                    {data.loginHistories.length === 0 ? (
                      <Typography variant='body2' color='text.secondary'>
                        Belum ada riwayat login tercatat.
                      </Typography>
                    ) : (
                      <div className='flex flex-col gap-2'>
                        {data.loginHistories.map(log => (
                          <div
                            key={log.id}
                            className='flex flex-wrap items-center justify-between gap-2 border-b border-divider pb-2 last:border-b-0 last:pb-0'
                          >
                            <div>
                              <Typography variant='body2' fontWeight={500}>
                                {log.provider} · {log.identifierAttempted}
                              </Typography>
                              <Typography variant='caption' color='text.secondary'>
                                IP: {log.ipAddress || '—'} · {formatDate(log.loggedInAt, true)}
                                {log.failureReason ? ` · ${log.failureReason}` : ''}
                              </Typography>
                            </div>
                            <Chip
                              size='small'
                              variant='tonal'
                              color={log.status === 'SUCCESS' ? 'success' : 'error'}
                              label={log.status}
                            />
                          </div>
                        ))}
                      </div>
                    )}
                  </Box>

                  <Box className='rounded-lg border border-divider p-4'>
                    <Typography variant='subtitle1' fontWeight={600} className='mb-3'>
                      Log Aktivitas Akun ({data.activityLogs.length})
                    </Typography>
                    {data.activityLogs.length === 0 ? (
                      <Typography variant='body2' color='text.secondary'>
                        Belum ada aktivitas terekam pada akun ini.
                      </Typography>
                    ) : (
                      <div className='flex flex-col gap-2.5'>
                        {data.activityLogs.map(act => (
                          <div
                            key={act.id}
                            className='flex flex-wrap items-start justify-between gap-2 border-b border-divider pb-2.5 last:border-b-0 last:pb-0'
                          >
                            <div className='min-w-0 flex-1'>
                              <Typography variant='body2' fontWeight={600}>
                                {act.activity || act.action} ·{' '}
                                <span className='font-normal text-textSecondary'>{act.module}</span>
                              </Typography>
                              <Typography variant='caption' color='text.secondary' className='block'>
                                {act.description}
                              </Typography>
                            </div>
                            <Typography variant='caption' color='text.secondary' className='shrink-0'>
                              {formatDate(act.createdAt, true)}
                            </Typography>
                          </div>
                        ))}
                      </div>
                    )}
                  </Box>
                </div>
              </TabPanel>
            </CardContent>
          </Card>
        </TabContext>
      </Grid>
    </Grid>
  )
}
