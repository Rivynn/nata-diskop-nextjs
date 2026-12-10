'use client'

import { useMemo, useState } from 'react'

import Link from 'next/link'

import Alert from '@mui/material/Alert'
import Avatar from '@mui/material/Avatar'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Checkbox from '@mui/material/Checkbox'
import Chip from '@mui/material/Chip'
import Collapse from '@mui/material/Collapse'
import Divider from '@mui/material/Divider'
import FormControlLabel from '@mui/material/FormControlLabel'
import Grid from '@mui/material/Grid2'
import LinearProgress from '@mui/material/LinearProgress'
import MenuItem from '@mui/material/MenuItem'
import Typography from '@mui/material/Typography'

import CustomTextField from '@core/components/mui/TextField'
import type {
  PublicRegistrationContextDTO,
  PublicRegistrationFieldKey,
  SavedParticipantDocDTO
} from '@/services/public/public-registration.service'

type Props = {
  slug: string
  initialData: PublicRegistrationContextDTO
}

const EDUCATION_OPTIONS = [
  { value: 'SD/MI', label: 'SD / Sederajat' },
  { value: 'SMP/MTs', label: 'SMP / Sederajat' },
  { value: 'SMA/SMK/MA', label: 'SMA / SMK / MA' },
  { value: 'D1/D2/D3', label: 'Diploma (D1–D3)' },
  { value: 'D4/S1', label: 'Sarjana (D4 / S1)' },
  { value: 'S2', label: 'Magister (S2)' },
  { value: 'S3', label: 'Doktor (S3)' }
]

const QUICK_OCCUPATIONS = [
  'Pelaku UMKM / Wirausaha',
  'Karyawan Swasta',
  'Pelajar / Mahasiswa',
  'Pencari Kerja',
  'ASN / Pegawai Pemerintah'
]

const METHOD_LABEL: Record<string, string> = {
  OFFLINE: 'Tatap Muka (Offline)',
  ONLINE: 'Daring (Online)',
  HYBRID: 'Hybrid'
}

const LEVEL_LABEL: Record<string, string> = {
  BEGINNER: 'Pemula',
  INTERMEDIATE: 'Menengah',
  ADVANCED: 'Lanjutan',
  ALL_LEVEL: 'Semua Level'
}

function formatDateRangeId(startIso: string | null, endIso: string | null): string {
  if (!startIso) return 'Jadwal diumumkan kemudian'
  const fmt = new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  })

  const start = fmt.format(new Date(startIso))

  if (!endIso) return start
  const end = fmt.format(new Date(endIso))

  return start === end ? start : `${start} – ${end}`
}

function formatBytes(bytes: number): string {
  if (!bytes) return ''
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`

  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export default function TrainingRegisterView({ slug, initialData }: Props) {
  const [data, setData] = useState<PublicRegistrationContextDTO>(initialData)

  const registerPath = `/trainings/${encodeURIComponent(data.training.slug || slug)}/register`
  const loginHref = `/auth/login?callbackUrl=${encodeURIComponent(registerPath)}`
  const registerAccountHref = `/auth/register?callbackUrl=${encodeURIComponent(registerPath)}`

  const initialValues = data.profileReadiness?.values

  const [fullName, setFullName] = useState(initialValues?.fullName ?? '')
  const [phone, setPhone] = useState(initialValues?.phone ?? '')
  const [nik, setNik] = useState(initialValues?.nik ?? '')
  const [address, setAddress] = useState(initialValues?.address ?? '')
  const [education, setEducation] = useState(initialValues?.education ?? '')
  const institution = initialValues?.institution ?? ''
  const [occupation, setOccupation] = useState(initialValues?.occupation ?? '')
  const [businessName, setBusinessName] = useState(initialValues?.businessName ?? '')
  const [businessField, setBusinessField] = useState(initialValues?.businessField ?? '')
  const [motivation, setMotivation] = useState(initialValues?.motivation ?? '')
  const [notes, setNotes] = useState('')

  const [showEditProfile, setShowEditProfile] = useState(false)
  const [showMotivationBox, setShowMotivationBox] = useState(
    !initialValues?.motivation
  )
  const [showExtraDoc, setShowExtraDoc] = useState(false)

  // File replacements/uploads keyed by docKey ('ktp' | 'ijazah' | 'sertifikat')
  const [pendingFiles, setPendingFiles] = useState<Record<string, File | null>>({})
  const [replaceExistingMap, setReplaceExistingMap] = useState<Record<string, boolean>>({})
  const [extraDocFile, setExtraDocFile] = useState<File | null>(null)
  const [extraDocTitle, setExtraDocTitle] = useState('Dokumen Tambahan')

  // Checklist persetujuan persyaratan non-dokumen
  const [checkedReqIds, setCheckedReqIds] = useState<Record<string, boolean>>({})
  const [acceptedTerms, setAcceptedTerms] = useState(false)

  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [submittedResult, setSubmittedResult] = useState<{
    registrationCode: string
    registrationStatus: string
    message: string
  } | null>(null)

  const savedDocByKey = useMemo(() => {
    const map = new Map<string, SavedParticipantDocDTO>()

    for (const doc of data.profileReadiness?.savedDocuments ?? []) {
      if (!map.has(doc.docKey)) {
        map.set(doc.docKey, doc)
      }
    }

    return map
  }, [data.profileReadiness?.savedDocuments])

  const docRequirements = useMemo(
    () => data.parsedRequirements.filter(item => item.kind === 'document' && item.docKey),
    [data.parsedRequirements]
  )

  const checkRequirements = useMemo(
    () => data.parsedRequirements.filter(item => item.kind === 'check'),
    [data.parsedRequirements]
  )

  const missingFieldSet = useMemo(
    () => new Set<PublicRegistrationFieldKey>(data.profileReadiness?.missingFields ?? []),
    [data.profileReadiness?.missingFields]
  )

  const shouldRenderField = (key: PublicRegistrationFieldKey) => {
    if (showEditProfile) return true

    return missingFieldSet.has(key)
  }

  const allChecklistChecked = useMemo(() => {
    if (checkRequirements.length === 0) return true

    return checkRequirements.every(req => Boolean(checkedReqIds[req.id]))
  }, [checkRequirements, checkedReqIds])

  const isEntrepreneurSelected = /umkm|wirausaha|usaha|pedagang|bisnis/i.test(occupation)

  const quotaPct = useMemo(() => {
    if (data.training.quota <= 0) return 0

    return Math.min(Math.round((data.training.registeredCount / data.training.quota) * 100), 100)
  }, [data.training.quota, data.training.registeredCount])

  const handleFilePick = (docKey: string, file: File | null) => {
    setErrorMessage(null)

    if (file && file.size > 5 * 1024 * 1024) {
      setErrorMessage(`Ukuran file "${file.name}" melebihi batas maksimal 5 MB.`)

      return
    }

    setPendingFiles(prev => ({ ...prev, [docKey]: file }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMessage(null)

    if (!allChecklistChecked || !acceptedTerms) {
      setErrorMessage(
        'Harap centang seluruh poin persyaratan pelatihan dan pernyataan persetujuan.'
      )

      return
    }

    if (!fullName.trim() || !phone.trim() || !/^\d{16}$/.test(nik.trim()) || !address.trim() || !education.trim() || !occupation.trim()) {
      setShowEditProfile(true)
      setErrorMessage(
        'Pastikan Nama Lengkap, No. HP, NIK (16 digit), Alamat, Pendidikan, dan Pekerjaan telah terisi dengan benar.'
      )

      return
    }

    // Validasi dokumen wajib (entah dari profil tersimpan atau unggahan baru)
    const reusedDocIds: string[] = []

    for (const reqItem of docRequirements) {
      const key = reqItem.docKey!
      const newFile = pendingFiles[key]
      const savedDoc = savedDocByKey.get(key)
      const replacing = Boolean(replaceExistingMap[key])

      if (newFile) {
        continue
      }

      if (savedDoc && !replacing) {
        reusedDocIds.push(savedDoc.id)
        continue
      }

      if (reqItem.required) {
        setErrorMessage(`Harap unggah dokumen "${reqItem.docLabel || reqItem.text}".`)

        return
      }
    }

    setSubmitting(true)

    try {
      const formData = new FormData()

      formData.append('fullName', fullName.trim())
      formData.append('phone', phone.trim())
      formData.append('nik', nik.trim())
      formData.append('address', address.trim())
      formData.append('education', education.trim())
      if (institution.trim()) formData.append('institution', institution.trim())
      formData.append('occupation', occupation.trim())
      if (businessName.trim()) formData.append('businessName', businessName.trim())
      if (businessField.trim()) formData.append('businessField', businessField.trim())
      if (motivation.trim()) formData.append('motivation', motivation.trim())
      if (notes.trim()) formData.append('notes', notes.trim())
      formData.append('acceptedRequirements', 'true')
      formData.append('reusedDocIds', JSON.stringify(reusedDocIds))

      for (const reqItem of docRequirements) {
        const key = reqItem.docKey!
        const file = pendingFiles[key]

        if (file) {
          formData.append(`doc_${key}`, file)
        }
      }

      if (extraDocFile) {
        formData.append('doc_additional', extraDocFile)
        formData.append('doc_additional_title', extraDocTitle.trim() || extraDocFile.name)
      }

      const res = await fetch(
        `/api/public/trainings/${encodeURIComponent(data.training.slug || slug)}/register`,
        {
          method: 'POST',
          body: formData,
          credentials: 'include'
        }
      )

      const json = await res.json().catch(() => null)

      if (!res.ok || !json?.success) {
        setErrorMessage(json?.message || 'Gagal mengirim pendaftaran pelatihan.')
        setSubmitting(false)

        return
      }

      setSubmittedResult({
        registrationCode: json.data?.registrationCode ?? '-',
        registrationStatus: json.data?.registrationStatus ?? 'PENDING',
        message: json.message
      })

      // Refresh context di latar agar state selaras
      const refreshRes = await fetch(
        `/api/public/trainings/${encodeURIComponent(data.training.slug || slug)}/register`,
        { cache: 'no-store', credentials: 'include' }
      )
      const refreshJson = await refreshRes.json().catch(() => null)

      if (refreshRes.ok && refreshJson?.success && refreshJson.data) {
        setData(refreshJson.data)
      }
    } catch {
      setErrorMessage('Terjadi gangguan jaringan saat mengirim pendaftaran.')
    } finally {
      setSubmitting(false)
    }
  }

  const { training, eligibility, actor, existingEnrollment, otherActiveTraining, profileReadiness } =
    data

  return (
    <div className='mx-auto w-full max-w-[1220px] px-4 py-6 sm:px-6 lg:py-8'>
      {/* Header Navigation */}
      <div className='mb-6 flex flex-wrap items-center justify-between gap-3'>
        <div className='flex items-center gap-3'>
          <Button
            component={Link}
            href='/trainings'
            variant='outlined'
            color='secondary'
            size='small'
            startIcon={<i className='tabler-arrow-left' />}
          >
            Katalog Pelatihan
          </Button>
          <div className='hidden text-xs text-textDisabled sm:block'>/</div>
          <Typography variant='caption' color='text.secondary' className='hidden sm:block'>
            Pendaftaran Program Pelatihan
          </Typography>
        </div>

        <div className='flex items-center gap-2'>
          {actor ? (
            <Chip
              size='small'
              color='primary'
              variant='tonal'
              icon={<i className='tabler-user-check text-sm' />}
              label={`Login sebagai ${actor.fullName}`}
            />
          ) : (
            <Chip
              size='small'
              variant='outlined'
              icon={<i className='tabler-user-question text-sm' />}
              label='Mode Pengunjung (Belum Login)'
            />
          )}
        </div>
      </div>

      {/* Main Two-Column Grid */}
      <div className='grid grid-cols-1 items-start gap-6 lg:grid-cols-[1fr_1.45fr]'>
        {/* LEFT COLUMN: Info Pelatihan & Persyaratan */}
        <div className='flex flex-col gap-5'>
          <Card variant='outlined' className='overflow-hidden rounded-2xl'>
            {training.coverUrl ? (
              <div className='relative aspect-[16/9] w-full overflow-hidden bg-actionHover'>
                <img
                  src={training.coverUrl}
                  alt={training.title}
                  className='h-full w-full object-cover'
                />
                <div className='absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent' />
                <div className='absolute bottom-3 left-4 right-4 flex flex-wrap items-center gap-1.5'>
                  {training.categoryName ? (
                    <Chip
                      size='small'
                      label={training.categoryName}
                      className='bg-white/90 font-semibold text-gray-900'
                    />
                  ) : null}
                  <Chip
                    size='small'
                    color={eligibility.willWaitlist ? 'warning' : eligibility.canSubmit ? 'success' : 'default'}
                    label={
                      eligibility.willWaitlist
                        ? 'Daftar Tunggu Tersedia'
                        : eligibility.canSubmit
                          ? 'Pendaftaran Dibuka'
                          : 'Pendaftaran Ditutup'
                    }
                  />
                </div>
              </div>
            ) : (
              <div className='bg-gradient-to-br from-primary/15 via-primary/5 to-transparent p-5'>
                <div className='flex flex-wrap items-center gap-2'>
                  {training.categoryName ? (
                    <Chip size='small' color='primary' variant='tonal' label={training.categoryName} />
                  ) : null}
                  <Chip
                    size='small'
                    color={eligibility.willWaitlist ? 'warning' : eligibility.canSubmit ? 'success' : 'default'}
                    label={
                      eligibility.willWaitlist
                        ? 'Daftar Tunggu Tersedia'
                        : eligibility.canSubmit
                          ? 'Pendaftaran Dibuka'
                          : 'Pendaftaran Ditutup'
                    }
                  />
                </div>
              </div>
            )}

            <CardContent className='flex flex-col gap-4 p-5'>
              <div>
                <div className='mb-1 flex flex-wrap items-center gap-2'>
                  <Chip size='small' variant='outlined' label={training.code} />
                  {training.batchLabel ? (
                    <Chip size='small' variant='tonal' color='info' label={training.batchLabel} />
                  ) : null}
                </div>
                <Typography variant='h5' className='mt-2 font-bold leading-snug'>
                  {training.title}
                </Typography>
                <Typography variant='body2' color='text.secondary' className='mt-1.5'>
                  {training.shortDescription}
                </Typography>
              </div>

              <Divider />

              <div className='grid grid-cols-1 gap-2.5 text-sm sm:grid-cols-2 lg:grid-cols-1'>
                <div className='flex items-start gap-2.5'>
                  <i className='tabler-calendar-event mt-0.5 text-lg text-primary' />
                  <div>
                    <Typography variant='caption' color='text.secondary' className='block'>
                      Jadwal Pelaksanaan
                    </Typography>
                    <Typography variant='body2' className='font-medium'>
                      {formatDateRangeId(training.startDate, training.endDate)}
                    </Typography>
                  </div>
                </div>

                <div className='flex items-start gap-2.5'>
                  <i className='tabler-device-laptop mt-0.5 text-lg text-primary' />
                  <div>
                    <Typography variant='caption' color='text.secondary' className='block'>
                      Metode & Tingkat
                    </Typography>
                    <Typography variant='body2' className='font-medium'>
                      {METHOD_LABEL[training.method] ?? training.method} ·{' '}
                      {LEVEL_LABEL[training.level] ?? training.level}
                    </Typography>
                  </div>
                </div>

                {training.firstSessionLocation ? (
                  <div className='flex items-start gap-2.5'>
                    <i className='tabler-map-pin mt-0.5 text-lg text-primary' />
                    <div>
                      <Typography variant='caption' color='text.secondary' className='block'>
                        Lokasi / Sesi
                      </Typography>
                      <Typography variant='body2' className='font-medium'>
                        {training.firstSessionLocation} ({training.sessionsCount} Sesi)
                      </Typography>
                    </div>
                  </div>
                ) : null}

                {training.instructors.length > 0 ? (
                  <div className='flex items-center gap-2.5 pt-1'>
                    <Avatar
                      src={training.instructors[0].avatarUrl ?? undefined}
                      sx={{ width: 32, height: 32 }}
                    >
                      {training.instructors[0].fullName.slice(0, 1).toUpperCase()}
                    </Avatar>
                    <div className='min-w-0'>
                      <Typography variant='caption' color='text.secondary' className='block'>
                        Instruktur Utama
                      </Typography>
                      <Typography variant='body2' className='truncate font-medium'>
                        {training.instructors[0].fullName}
                      </Typography>
                    </div>
                  </div>
                ) : null}
              </div>

              {/* Quota Progress */}
              <div className='rounded-xl border border-divider bg-actionHover/40 p-3.5'>
                <div className='mb-1.5 flex items-center justify-between text-xs'>
                  <span className='font-medium text-textSecondary'>Ketersediaan Kuota</span>
                  <span className='font-semibold'>
                    {training.quota > 0
                      ? `${training.registeredCount} / ${training.quota} peserta`
                      : `${training.registeredCount} peserta terdaftar`}
                  </span>
                </div>
                {training.quota > 0 ? (
                  <>
                    <LinearProgress
                      variant='determinate'
                      value={quotaPct}
                      color={eligibility.isFull ? 'warning' : 'primary'}
                      className='h-2 rounded-full'
                    />
                    <Typography variant='caption' color='text.secondary' className='mt-1.5 block'>
                      {eligibility.isFull
                        ? training.waitingListEnabled
                          ? 'Kuota utama penuh — pendaftar baru masuk daftar tunggu.'
                          : 'Kuota peserta sudah penuh.'
                        : `Tersisa ${training.remainingQuota} slot peserta.`}
                    </Typography>
                  </>
                ) : null}
              </div>
            </CardContent>
          </Card>

          {/* Persyaratan Pelatihan Card */}
          <Card variant='outlined' className='rounded-2xl'>
            <CardContent className='flex flex-col gap-3.5 p-5'>
              <div className='flex items-center justify-between gap-2'>
                <div className='flex items-center gap-2'>
                  <div className='flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary'>
                    <i className='tabler-list-check text-lg' />
                  </div>
                  <div>
                    <Typography variant='subtitle1' className='font-bold'>
                      Persyaratan Pelatihan
                    </Typography>
                    <Typography variant='caption' color='text.secondary'>
                      Periksa kelengkapan sebelum mendaftar
                    </Typography>
                  </div>
                </div>
              </div>

              <Divider />

              <div className='flex flex-col gap-2.5'>
                {data.parsedRequirements.map(req => {
                  const satisfiedDoc =
                    req.kind === 'document' && req.docKey
                      ? savedDocByKey.get(req.docKey)
                      : undefined

                  return (
                    <div
                      key={req.id}
                      className='flex items-start justify-between gap-3 rounded-xl border border-divider/80 p-3'
                    >
                      <div className='flex items-start gap-2.5'>
                        <i
                          className={`${
                            satisfiedDoc
                              ? 'tabler-circle-check-filled text-success'
                              : req.kind === 'document'
                                ? 'tabler-file-certificate text-primary'
                                : 'tabler-check text-textSecondary'
                          } mt-0.5 text-lg shrink-0`}
                        />
                        <div>
                          <Typography variant='body2' className='font-medium'>
                            {req.text}
                          </Typography>
                          {req.kind === 'document' && req.docLabel ? (
                            <Typography variant='caption' color='text.secondary' className='block'>
                              Dokumen: {req.docLabel}
                            </Typography>
                          ) : null}
                        </div>
                      </div>

                      {data.isAuthenticated && req.kind === 'document' ? (
                        <Chip
                          size='small'
                          color={satisfiedDoc ? 'success' : 'warning'}
                          variant='tonal'
                          label={satisfiedDoc ? 'Tersedia di Profil' : 'Perlu Unggah'}
                          className='shrink-0'
                        />
                      ) : null}
                    </div>
                  )
                })}
              </div>

              {training.benefits.length > 0 ? (
                <>
                  <Divider className='my-1' />
                  <div>
                    <Typography variant='caption' color='text.secondary' className='mb-2 block font-semibold uppercase tracking-wide'>
                      Manfaat yang Didapat
                    </Typography>
                    <div className='flex flex-wrap gap-1.5'>
                      {training.benefits.map((benefit, idx) => (
                        <Chip
                          key={idx}
                          size='small'
                          variant='outlined'
                          icon={<i className='tabler-sparkles text-sm text-primary' />}
                          label={benefit}
                        />
                      ))}
                    </div>
                  </div>
                </>
              ) : null}
            </CardContent>
          </Card>
        </div>

        {/* RIGHT COLUMN: Guest Guard / Eligibility Status / Non-Redundant Smart Form */}
        <div>
          {/* CASE 1: SUBMIT SUKSES */}
          {submittedResult ? (
            <Card variant='outlined' className='rounded-2xl border-success/40'>
              <CardContent className='flex flex-col items-center gap-4 p-8 text-center'>
                <div className='flex h-16 w-16 items-center justify-center rounded-full bg-success/15 text-success'>
                  <i className='tabler-circle-check text-4xl' />
                </div>
                <div>
                  <Chip
                    size='small'
                    color={submittedResult.registrationStatus === 'WAITLISTED' ? 'warning' : 'success'}
                    label={
                      submittedResult.registrationStatus === 'WAITLISTED'
                        ? 'Masuk Daftar Tunggu'
                        : 'Menunggu Verifikasi'
                    }
                    className='mb-2'
                  />
                  <Typography variant='h5' className='font-bold'>
                    Pendaftaran Berhasil Dikirim!
                  </Typography>
                  <Typography variant='body2' color='text.secondary' className='mt-1'>
                    {submittedResult.message}
                  </Typography>
                </div>

                <div className='w-full max-w-sm rounded-xl border border-divider bg-actionHover/40 p-4'>
                  <Typography variant='caption' color='text.secondary'>
                    Kode Pendaftaran Anda
                  </Typography>
                  <Typography variant='h6' className='mt-0.5 font-mono font-bold text-primary'>
                    {submittedResult.registrationCode}
                  </Typography>
                </div>

                <div className='flex flex-wrap justify-center gap-3 pt-2'>
                  <Button
                    component={Link}
                    href='/participant/registrations'
                    variant='contained'
                    color='primary'
                    startIcon={<i className='tabler-clipboard-check' />}
                  >
                    Pantau Status Pendaftaran
                  </Button>
                  <Button
                    component={Link}
                    href='/trainings'
                    variant='outlined'
                    color='secondary'
                  >
                    Kembali ke Katalog
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : !data.isAuthenticated ? (
            /* CASE 2: PENGUNJUNG / GUEST -> ARAHKAN BUAT AKUN ATAU LOGIN DULU */
            <Card variant='outlined' className='rounded-2xl'>
              <CardContent className='flex flex-col gap-5 p-6 sm:p-7'>
                <div className='flex items-start gap-3.5'>
                  <div className='flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary'>
                    <i className='tabler-user-plus text-2xl' />
                  </div>
                  <div>
                    <Chip size='small' color='primary' variant='tonal' label='Akun Peserta Diperlukan' className='mb-1.5' />
                    <Typography variant='h5' className='font-bold'>
                      Buat Akun Terlebih Dahulu untuk Mendaftar
                    </Typography>
                    <Typography variant='body2' color='text.secondary' className='mt-1'>
                      Agar biodata, KTP/dokumen persyaratan, absensi, dan sertifikat Anda tersimpan aman dan tidak perlu mengisi ulang di pelatihan berikutnya.
                    </Typography>
                  </div>
                </div>

                {!eligibility.canSubmit && eligibility.closedReason ? (
                  <Alert severity='warning' variant='outlined'>
                    {eligibility.closedReason} Anda tetap bisa membuat akun peserta terlebih dahulu untuk pelatihan berikutnya.
                  </Alert>
                ) : null}

                <div className='grid grid-cols-1 gap-3 rounded-xl border border-divider bg-actionHover/35 p-4 sm:grid-cols-3'>
                  <div className='flex items-start gap-2.5'>
                    <div className='flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-white'>
                      1
                    </div>
                    <div>
                      <Typography variant='body2' className='font-semibold'>
                        Buat / Masuk Akun
                      </Typography>
                      <Typography variant='caption' color='text.secondary'>
                        Daftar akun peserta DISKOP satu kali saja
                      </Typography>
                    </div>
                  </div>
                  <div className='flex items-start gap-2.5'>
                    <div className='flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-bold text-primary'>
                      2
                    </div>
                    <div>
                      <Typography variant='body2' className='font-semibold'>
                        Kembali Otomatis
                      </Typography>
                      <Typography variant='caption' color='text.secondary'>
                        Setelah login langsung diarahkan ke halaman ini
                      </Typography>
                    </div>
                  </div>
                  <div className='flex items-start gap-2.5'>
                    <div className='flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-bold text-primary'>
                      3
                    </div>
                    <div>
                      <Typography variant='body2' className='font-semibold'>
                        Konfirmasi 1 Klik
                      </Typography>
                      <Typography variant='caption' color='text.secondary'>
                        Hanya lengkapi dokumen yang belum ada
                      </Typography>
                    </div>
                  </div>
                </div>

                <div className='flex flex-col gap-3 sm:flex-row'>
                  <Button
                    component={Link}
                    href={registerAccountHref}
                    variant='contained'
                    color='primary'
                    size='large'
                    fullWidth
                    startIcon={<i className='tabler-user-plus' />}
                  >
                    Buat Akun Peserta
                  </Button>
                  <Button
                    component={Link}
                    href={loginHref}
                    variant='outlined'
                    color='primary'
                    size='large'
                    fullWidth
                    startIcon={<i className='tabler-login-2' />}
                  >
                    Sudah Punya Akun? Masuk
                  </Button>
                </div>

                <Typography variant='caption' color='text.secondary' className='text-center'>
                  Setelah membuat akun atau masuk, Anda akan langsung kembali ke pelatihan{' '}
                  <strong>{training.title}</strong>.
                </Typography>
              </CardContent>
            </Card>
          ) : actor?.roleBlockedReason ? (
            /* CASE 3: ROLE NON-PESERTA */
            <Card variant='outlined' className='rounded-2xl'>
              <CardContent className='flex flex-col gap-4 p-6'>
                <Alert severity='info' variant='outlined'>
                  {actor.roleBlockedReason}
                </Alert>
                <div className='flex flex-wrap gap-3'>
                  {actor.portalHref ? (
                    <Button component={Link} href={actor.portalHref} variant='contained'>
                      Buka Panel Saya
                    </Button>
                  ) : null}
                  <Button component={Link} href='/trainings' variant='outlined' color='secondary'>
                    Kembali ke Katalog
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : existingEnrollment?.isActive ? (
            /* CASE 4: SUDAH TERDAFTAR DI PELATIHAN INI */
            <Card variant='outlined' className='rounded-2xl border-primary/30'>
              <CardContent className='flex flex-col gap-4 p-6'>
                <div className='flex items-start gap-3'>
                  <div className='flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary'>
                    <i className='tabler-clipboard-check text-2xl' />
                  </div>
                  <div>
                    <Typography variant='h6' className='font-bold'>
                      Anda Sudah Terdaftar pada Pelatihan Ini
                    </Typography>
                    <Typography variant='body2' color='text.secondary'>
                      Status pendaftaran: <strong>{existingEnrollment.registrationStatus ?? existingEnrollment.attendanceStatus}</strong>
                      {existingEnrollment.registrationCode
                        ? ` · Kode: ${existingEnrollment.registrationCode}`
                        : ''}
                    </Typography>
                  </div>
                </div>

                <div className='flex flex-wrap gap-3'>
                  <Button
                    component={Link}
                    href='/participant/registrations'
                    variant='contained'
                    startIcon={<i className='tabler-list-details' />}
                  >
                    Lihat Status Pendaftaran
                  </Button>
                  {existingEnrollment.registrationStatus === 'APPROVED' ? (
                    <Button
                      component={Link}
                      href={`/participant/trainings/${training.id}/learning`}
                      variant='outlined'
                      color='success'
                      startIcon={<i className='tabler-book-2' />}
                    >
                      Buka Ruang Belajar
                    </Button>
                  ) : null}
                </div>
              </CardContent>
            </Card>
          ) : otherActiveTraining ? (
            /* CASE 5: TERKUNCI OLEH PELATIHAN AKTIF LAIN */
            <Card variant='outlined' className='rounded-2xl'>
              <CardContent className='flex flex-col gap-4 p-6'>
                <Alert severity='warning' variant='outlined'>
                  Anda masih terdaftar aktif pada pelatihan{' '}
                  <strong>{otherActiveTraining.title}</strong>. Selesaikan pelatihan tersebut terlebih
                  dahulu sebelum mendaftar pelatihan baru.
                </Alert>
                <div className='flex flex-wrap gap-3'>
                  <Button
                    component={Link}
                    href={`/participant/trainings/${otherActiveTraining.id}/learning`}
                    variant='contained'
                    startIcon={<i className='tabler-school' />}
                  >
                    Buka Pelatihan Aktif
                  </Button>
                  <Button component={Link} href='/participant/registrations' variant='outlined'>
                    Cek Pendaftaran Saya
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : !eligibility.canSubmit ? (
            /* CASE 6: PENDAFTARAN DITUTUP / KUOTA PENUH */
            <Card variant='outlined' className='rounded-2xl'>
              <CardContent className='flex flex-col gap-4 p-6'>
                <Alert severity='error' variant='outlined'>
                  {eligibility.closedReason || 'Pendaftaran pelatihan ini sedang tidak tersedia.'}
                </Alert>
                <Button component={Link} href='/trainings' variant='outlined' className='self-start'>
                  Cari Pelatihan Lainnya
                </Button>
              </CardContent>
            </Card>
          ) : (
            /* CASE 7: FORM PENDAFTARAN SMART ANTI-REDUNDANSI */
            <Card variant='outlined' className='rounded-2xl'>
              <CardContent className='p-6'>
                <form onSubmit={handleSubmit} className='flex flex-col gap-5'>
                  <div className='flex flex-wrap items-start justify-between gap-2'>
                    <div>
                      <Typography variant='h5' className='font-bold'>
                        Formulir Pendaftaran Cepat
                      </Typography>
                      <Typography variant='body2' color='text.secondary'>
                        Data yang sudah tersimpan di profil Anda otomatis digunakan — cukup lengkapi yang belum ada.
                      </Typography>
                    </div>
                    {eligibility.willWaitlist ? (
                      <Chip size='small' color='warning' label='Mode Daftar Tunggu' />
                    ) : null}
                  </div>

                  {errorMessage ? (
                    <Alert severity='error' onClose={() => setErrorMessage(null)}>
                      {errorMessage}
                    </Alert>
                  ) : null}

                  {/* Section 1: Ringkasan Data Profil Tersimpan (Zero Redundancy) */}
                  {profileReadiness && profileReadiness.completedItems.length > 0 ? (
                    <div className='rounded-xl border border-success/30 bg-success/5 p-4'>
                      <div className='mb-3 flex flex-wrap items-center justify-between gap-2'>
                        <div className='flex items-center gap-2'>
                          <i className='tabler-shield-check text-lg text-success' />
                          <Typography variant='subtitle2' className='font-bold text-success'>
                            Data Profil Tersimpan (Otomatis Digunakan)
                          </Typography>
                        </div>
                        <Button
                          type='button'
                          size='small'
                          variant='text'
                          onClick={() => setShowEditProfile(prev => !prev)}
                          startIcon={
                            <i className={showEditProfile ? 'tabler-chevron-up' : 'tabler-edit'} />
                          }
                        >
                          {showEditProfile ? 'Tutup Edit' : 'Ubah Data'}
                        </Button>
                      </div>

                      <div className='grid grid-cols-1 gap-2 sm:grid-cols-2'>
                        {profileReadiness.completedItems.map(item => (
                          <div
                            key={item.key}
                            className='rounded-lg bg-backgroundPaper px-3 py-2 border border-divider/60'
                          >
                            <Typography variant='caption' color='text.secondary' className='block'>
                              {item.label}
                            </Typography>
                            <Typography variant='body2' className='truncate font-medium'>
                              {item.value}
                            </Typography>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  {/* Section 2: Hanya tampilkan input untuk field yang belum lengkap (atau saat mode edit dibuka) */}
                  {(missingFieldSet.size > 0 || showEditProfile) ? (
                    <div className='flex flex-col gap-3 rounded-xl border border-divider p-4'>
                      <div className='flex items-center gap-2'>
                        <i className='tabler-user-edit text-lg text-primary' />
                        <Typography variant='subtitle2' className='font-bold'>
                          {missingFieldSet.size > 0
                            ? 'Lengkapi Data yang Masih Kosong'
                            : 'Perbarui Data Profil'}
                        </Typography>
                      </div>

                      <Grid container spacing={3}>
                        {shouldRenderField('fullName') ? (
                          <Grid size={{ xs: 12, sm: 6 }}>
                            <CustomTextField
                              fullWidth
                              required
                              label='Nama Lengkap'
                              value={fullName}
                              onChange={e => setFullName(e.target.value)}
                            />
                          </Grid>
                        ) : null}

                        {shouldRenderField('phone') ? (
                          <Grid size={{ xs: 12, sm: 6 }}>
                            <CustomTextField
                              fullWidth
                              required
                              label='No. HP / WhatsApp'
                              placeholder='08xxxxxxxxxx'
                              value={phone}
                              onChange={e => setPhone(e.target.value)}
                            />
                          </Grid>
                        ) : null}

                        {shouldRenderField('nik') ? (
                          <Grid size={{ xs: 12, sm: 6 }}>
                            <CustomTextField
                              fullWidth
                              required
                              label='NIK (16 Digit)'
                              placeholder='6372xxxxxxxxxxxx'
                              value={nik}
                              onChange={e =>
                                setNik(e.target.value.replace(/\D/g, '').slice(0, 16))
                              }
                            />
                          </Grid>
                        ) : null}

                        {shouldRenderField('education') ? (
                          <Grid size={{ xs: 12, sm: 6 }}>
                            <CustomTextField
                              select
                              fullWidth
                              required
                              label='Pendidikan Terakhir'
                              value={education}
                              onChange={e => setEducation(e.target.value)}
                            >
                              <MenuItem value=''>Pilih pendidikan</MenuItem>
                              {EDUCATION_OPTIONS.map(opt => (
                                <MenuItem key={opt.value} value={opt.value}>
                                  {opt.label}
                                </MenuItem>
                              ))}
                            </CustomTextField>
                          </Grid>
                        ) : null}

                        {shouldRenderField('occupation') ? (
                          <Grid size={{ xs: 12 }}>
                            <CustomTextField
                              fullWidth
                              required
                              label='Status Pekerjaan / Usaha'
                              placeholder='Contoh: Pelaku UMKM / Wirausaha, Karyawan Swasta'
                              value={occupation}
                              onChange={e => setOccupation(e.target.value)}
                            />
                            <div className='mt-1.5 flex flex-wrap gap-1.5'>
                              {QUICK_OCCUPATIONS.map(label => (
                                <Chip
                                  key={label}
                                  size='small'
                                  label={label}
                                  variant={occupation === label ? 'filled' : 'outlined'}
                                  color={occupation === label ? 'primary' : 'default'}
                                  onClick={() => setOccupation(label)}
                                  className='cursor-pointer'
                                />
                              ))}
                            </div>
                          </Grid>
                        ) : null}

                        {(isEntrepreneurSelected || (showEditProfile && businessName)) ? (
                          <>
                            <Grid size={{ xs: 12, sm: 6 }}>
                              <CustomTextField
                                fullWidth
                                label='Nama Usaha / UMKM (Opsional)'
                                placeholder='Contoh: Kopi Banua'
                                value={businessName}
                                onChange={e => setBusinessName(e.target.value)}
                              />
                            </Grid>
                            <Grid size={{ xs: 12, sm: 6 }}>
                              <CustomTextField
                                fullWidth
                                label='Bidang Usaha (Opsional)'
                                placeholder='Kuliner, Fashion, Jasa, dll'
                                value={businessField}
                                onChange={e => setBusinessField(e.target.value)}
                              />
                            </Grid>
                          </>
                        ) : null}

                        {shouldRenderField('address') ? (
                          <Grid size={{ xs: 12 }}>
                            <CustomTextField
                              fullWidth
                              required
                              multiline
                              minRows={2}
                              label='Alamat Domisili Saat Ini'
                              placeholder='Jalan, RT/RW, Kelurahan, Kecamatan, Kota'
                              value={address}
                              onChange={e => setAddress(e.target.value)}
                            />
                          </Grid>
                        ) : null}
                      </Grid>
                    </div>
                  ) : null}

                  {/* Section 3: Dokumen Persyaratan (Reuse otomatis jika sudah ada di profil!) */}
                  <div className='flex flex-col gap-3 rounded-xl border border-divider p-4'>
                    <div className='flex items-center justify-between gap-2'>
                      <div className='flex items-center gap-2'>
                        <i className='tabler-files text-lg text-primary' />
                        <div>
                          <Typography variant='subtitle2' className='font-bold'>
                            Dokumen Persyaratan
                          </Typography>
                          <Typography variant='caption' color='text.secondary'>
                            Dokumen dari profil Anda otomatis dilampirkan jika sudah tersedia
                          </Typography>
                        </div>
                      </div>
                    </div>

                    {docRequirements.map(reqItem => {
                      const key = reqItem.docKey!
                      const existingDoc = savedDocByKey.get(key)
                      const pickedFile = pendingFiles[key]
                      const isReplacing = Boolean(replaceExistingMap[key])

                      return (
                        <div
                          key={reqItem.id}
                          className='rounded-xl border border-divider/80 bg-actionHover/25 p-3.5'
                        >
                          <div className='mb-2 flex flex-wrap items-center justify-between gap-2'>
                            <div>
                              <Typography variant='body2' className='font-semibold'>
                                {reqItem.docLabel || 'Dokumen Persyaratan'}
                              </Typography>
                              <Typography variant='caption' color='text.secondary'>
                                {reqItem.text}
                              </Typography>
                            </div>
                            {existingDoc && !isReplacing && !pickedFile ? (
                              <Chip
                                size='small'
                                color='success'
                                variant='tonal'
                                label='Otomatis dari Profil'
                              />
                            ) : (
                              <Chip size='small' color='warning' variant='tonal' label='Wajib' />
                            )}
                          </div>

                          {existingDoc && !isReplacing && !pickedFile ? (
                            <div className='flex flex-wrap items-center justify-between gap-2 rounded-lg border border-success/30 bg-backgroundPaper px-3 py-2'>
                              <div className='flex min-w-0 items-center gap-2'>
                                <i className='tabler-file-check text-lg text-success shrink-0' />
                                <div className='min-w-0'>
                                  <Typography variant='body2' className='truncate font-medium'>
                                    {existingDoc.fileName}
                                  </Typography>
                                  <Typography variant='caption' color='text.secondary'>
                                    {formatBytes(existingDoc.fileSize)} · Tersimpan di Profil
                                  </Typography>
                                </div>
                              </div>
                              <div className='flex items-center gap-1'>
                                <Button
                                  size='small'
                                  variant='text'
                                  href={existingDoc.fileUrl}
                                  target='_blank'
                                  rel='noreferrer'
                                >
                                  Lihat
                                </Button>
                                <Button
                                  size='small'
                                  variant='outlined'
                                  color='secondary'
                                  onClick={() =>
                                    setReplaceExistingMap(prev => ({ ...prev, [key]: true }))
                                  }
                                >
                                  Ganti File
                                </Button>
                              </div>
                            </div>
                          ) : (
                            <div className='flex flex-col gap-2'>
                              <label className='flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-dashed border-primary/50 bg-backgroundPaper px-3.5 py-2.5 transition hover:border-primary'>
                                <div className='flex min-w-0 items-center gap-2.5'>
                                  <i className='tabler-cloud-upload text-xl text-primary shrink-0' />
                                  <div className='min-w-0'>
                                    <Typography variant='body2' className='truncate font-medium'>
                                      {pickedFile
                                        ? pickedFile.name
                                        : `Pilih file ${reqItem.docLabel || key.toUpperCase()} (PDF/JPG/PNG, maks 5 MB)`}
                                    </Typography>
                                    {pickedFile ? (
                                      <Typography variant='caption' color='text.secondary'>
                                        {formatBytes(pickedFile.size)} — juga akan disimpan ke Profil Anda
                                      </Typography>
                                    ) : null}
                                  </div>
                                </div>
                                <Chip
                                  size='small'
                                  label={pickedFile ? 'Ubah' : 'Pilih File'}
                                  color='primary'
                                  variant='tonal'
                                />
                                <input
                                  type='file'
                                  hidden
                                  accept='.pdf,.jpg,.jpeg,.png,.webp'
                                  onChange={e =>
                                    handleFilePick(key, e.target.files?.[0] ?? null)
                                  }
                                />
                              </label>
                              {existingDoc && isReplacing ? (
                                <Button
                                  size='small'
                                  variant='text'
                                  className='self-start'
                                  onClick={() => {
                                    setReplaceExistingMap(prev => ({ ...prev, [key]: false }))
                                    handleFilePick(key, null)
                                  }}
                                >
                                  Gunakan file tersimpan ({existingDoc.fileName})
                                </Button>
                              ) : null}
                            </div>
                          )}
                        </div>
                      )
                    })}

                    {/* Dokumen Pendukung Tambahan Opsional */}
                    <div>
                      <Button
                        type='button'
                        size='small'
                        variant='text'
                        onClick={() => setShowExtraDoc(prev => !prev)}
                        startIcon={
                          <i className={showExtraDoc ? 'tabler-minus' : 'tabler-plus'} />
                        }
                      >
                        {showExtraDoc
                          ? 'Tutup Dokumen Tambahan'
                          : 'Lampiran Tambahan (Opsional)'}
                      </Button>

                      <Collapse in={showExtraDoc}>
                        <div className='mt-2 flex flex-col gap-2 rounded-xl border border-divider p-3'>
                          <CustomTextField
                            fullWidth
                            size='small'
                            label='Nama Dokumen Tambahan'
                            value={extraDocTitle}
                            onChange={e => setExtraDocTitle(e.target.value)}
                          />
                          <Button
                            component='label'
                            variant='outlined'
                            size='small'
                            startIcon={<i className='tabler-upload' />}
                            className='self-start'
                          >
                            {extraDocFile ? extraDocFile.name : 'Unggah Dokumen Tambahan'}
                            <input
                              type='file'
                              hidden
                              accept='.pdf,.jpg,.jpeg,.png,.webp'
                              onChange={e => setExtraDocFile(e.target.files?.[0] ?? null)}
                            />
                          </Button>
                        </div>
                      </Collapse>
                    </div>
                  </div>

                  {/* Section 4: Konfirmasi Syarat & Motivasi Singkat */}
                  <div className='flex flex-col gap-2.5 rounded-xl border border-divider p-4'>
                    <Typography variant='subtitle2' className='font-bold'>
                      Konfirmasi Persyaratan Pelatihan
                    </Typography>

                    {checkRequirements.length > 0 ? (
                      <div className='flex flex-col gap-1'>
                        {checkRequirements.map(req => (
                          <FormControlLabel
                            key={req.id}
                            control={
                              <Checkbox
                                checked={Boolean(checkedReqIds[req.id])}
                                onChange={e =>
                                  setCheckedReqIds(prev => ({
                                    ...prev,
                                    [req.id]: e.target.checked
                                  }))
                                }
                              />
                            }
                            label={
                              <Typography variant='body2'>
                                Saya memenuhi syarat: <strong>{req.text}</strong>
                              </Typography>
                            }
                          />
                        ))}
                      </div>
                    ) : null}

                    <FormControlLabel
                      control={
                        <Checkbox
                          checked={acceptedTerms}
                          onChange={e => setAcceptedTerms(e.target.checked)}
                        />
                      }
                      label={
                        <Typography variant='body2'>
                          Saya menyatakan data dan dokumen yang dilampirkan adalah benar serta bersedia mengikuti seluruh rangkaian pelatihan.
                        </Typography>
                      }
                    />

                    <div>
                      <Button
                        type='button'
                        size='small'
                        variant='text'
                        onClick={() => setShowMotivationBox(prev => !prev)}
                        startIcon={<i className='tabler-message-circle-plus' />}
                      >
                        {showMotivationBox
                          ? 'Sembunyikan Catatan / Motivasi'
                          : 'Tambahkan Motivasi atau Catatan (Opsional)'}
                      </Button>
                      <Collapse in={showMotivationBox}>
                        <div className='mt-2 flex flex-col gap-2.5'>
                          <CustomTextField
                            fullWidth
                            multiline
                            minRows={2}
                            label='Motivasi Mengikuti Pelatihan (Opsional)'
                            placeholder='Ceritakan secara singkat tujuan atau harapan Anda mengikuti pelatihan ini'
                            value={motivation}
                            onChange={e => setMotivation(e.target.value)}
                          />
                          <CustomTextField
                            fullWidth
                            label='Catatan untuk Panitia (Opsional)'
                            placeholder='Opsional, misal kendala jadwal atau kebutuhan khusus'
                            value={notes}
                            onChange={e => setNotes(e.target.value)}
                          />
                        </div>
                      </Collapse>
                    </div>
                  </div>

                  <Button
                    type='submit'
                    variant='contained'
                    color='primary'
                    size='large'
                    disabled={submitting}
                    startIcon={
                      <i
                        className={
                          submitting ? 'tabler-loader-2 animate-spin' : 'tabler-send-2'
                        }
                      />
                    }
                  >
                    {submitting
                      ? 'Mengirim Pendaftaran...'
                      : eligibility.willWaitlist
                        ? 'Kirim Pendaftaran (Daftar Tunggu)'
                        : 'Kirim Pendaftaran Pelatihan'}
                  </Button>
                </form>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
