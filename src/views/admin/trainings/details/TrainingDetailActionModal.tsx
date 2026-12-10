'use client'

import { useEffect, useState } from 'react'

import Alert from '@mui/material/Alert'
import Autocomplete from '@mui/material/Autocomplete'
import Avatar from '@mui/material/Avatar'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Checkbox from '@mui/material/Checkbox'
import Chip from '@mui/material/Chip'
import CircularProgress from '@mui/material/CircularProgress'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import Divider from '@mui/material/Divider'
import FormControlLabel from '@mui/material/FormControlLabel'
import IconButton from '@mui/material/IconButton'
import Stack from '@mui/material/Stack'
import Switch from '@mui/material/Switch'
import TextField from '@mui/material/TextField'
import ToggleButton from '@mui/material/ToggleButton'
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup'
import Typography from '@mui/material/Typography'

import type { TrainingRecord } from '@/types/admin/trainingTypes'
import type { DetailActionModalType } from '@/hooks/training/useTrainingDetailActions'
import type {
  CertificateSettingsPayload,
  ManualParticipantPayload,
  PartnerSettingsPayload,
  SessionMaterialItem
} from '@/services/training-details-action.service'

type Props = {
  action: DetailActionModalType
  data: TrainingRecord
  saving?: boolean
  onClose: () => void
  onSubmitParticipant: (payload: ManualParticipantPayload) => Promise<void> | void
  onSubmitOutcomes: (outcomes: string[]) => Promise<void> | void
  onSubmitInstructors: (speakerIds: string[]) => Promise<void> | void
  onSubmitMaterials: (materials: SessionMaterialItem[]) => Promise<void> | void
  onSubmitCertificate: (payload: CertificateSettingsPayload) => Promise<void> | void
  onSubmitPartner: (payload: PartnerSettingsPayload) => Promise<void> | void
}

type DbUserCandidate = {
  id: string
  fullName: string
  email: string
  phone?: string
  avatarUrl?: string
  participantCode?: string | null
  institution?: string
  roles?: string[]
}

type SpeakerItem = {
  id: string
  name: string
  avatarUrl?: string | null
  position?: string
  organization?: string
  expertise?: string[]
}

type VendorOption = {
  id: number
  companyName: string
  collaborationType?: string
  companyWebsite?: string
  description?: string
}

const modalMeta: Record<
  Exclude<DetailActionModalType, null>,
  { title: string; subtitle: string; icon: string }
> = {
  participant: {
    title: 'Tambah Peserta Pelatihan',
    subtitle: 'Pilih akun pengguna dari database atau buatkan akun peserta baru.',
    icon: 'tabler-user-plus'
  },
  advantages: {
    title: 'Keunggulan Pelatihan',
    subtitle: 'Kelola poin manfaat & capaian utama pelatihan ini.',
    icon: 'tabler-sparkles'
  },
  instructors: {
    title: 'Kelola Instruktur Pelatihan',
    subtitle: 'Pilih pengajar terdaftar dari database profil pelatih.',
    icon: 'tabler-presentation'
  },
  materials: {
    title: 'Kelola Materi Pelatihan',
    subtitle: 'Atur agenda materi beserta jam pelaksanaan tiap topik.',
    icon: 'tabler-book-2'
  },
  certificate: {
    title: 'Pengaturan Sertifikat',
    subtitle: 'Tentukan ketersediaan sertifikat, penerbit, dan skor kelulusan.',
    icon: 'tabler-certificate'
  },
  partner: {
    title: 'Kelola Mitra Pelatihan',
    subtitle: 'Hubungkan program pelatihan dengan vendor atau mitra kerja sama.',
    icon: 'tabler-building-community'
  }
}

const extractMaterialsFromRecord = (
  data: TrainingRecord
): SessionMaterialItem[] => {
  const recRoot = data as unknown as Record<string, unknown>
  const sessions = Array.isArray(recRoot.sessions) ? recRoot.sessions : []

  const collected: SessionMaterialItem[] = []

  sessions.forEach((sess, sIdx) => {
    const rec = (sess ?? {}) as Record<string, unknown>
    const sessionId = String(rec.id ?? `session-${sIdx}`)
    const sessionTitle = String(rec.title ?? rec.name ?? `Sesi ${sIdx + 1}`)
    const mats = Array.isArray(rec.materials) ? rec.materials : []

    mats.forEach((m, mIdx) => {
      const mRec = (m ?? {}) as Record<string, unknown>
      collected.push({
        id: String(mRec.id ?? `mat-${sIdx}-${mIdx}`),
        sessionId,
        sessionTitle,
        title: String(mRec.title ?? mRec.name ?? ''),
        description: String(mRec.description ?? ''),
        startTime: String(mRec.startTime ?? '08:00'),
        endTime: String(mRec.endTime ?? '10:00')
      })
    })
  })

  if (collected.length > 0) return collected

  return [
    {
      id: `mat-${Date.now()}`,
      title: '',
      description: '',
      startTime: '08:00',
      endTime: '10:00'
    }
  ]
}

const TrainingDetailActionModal = ({
  action,
  data,
  saving = false,
  onClose,
  onSubmitParticipant,
  onSubmitOutcomes,
  onSubmitInstructors,
  onSubmitMaterials,
  onSubmitCertificate,
  onSubmitPartner
}: Props) => {
  const [errorMsg, setErrorMsg] = useState('')

  // 1. Peserta (DB Picker default | Create New User optional)
  const [participantMode, setParticipantMode] = useState<'existing' | 'create'>(
    'existing'
  )
  const [dbUsers, setDbUsers] = useState<DbUserCandidate[]>([])
  const [loadingDbUsers, setLoadingDbUsers] = useState(false)
  const [userSearch, setUserSearch] = useState('')
  const [selectedDbUser, setSelectedDbUser] = useState<DbUserCandidate | null>(
    null
  )

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [phone, setPhone] = useState('')
  const [institution, setInstitution] = useState('')
  const [notes, setNotes] = useState('')

  // 2. Keunggulan (benefits / outcomes)
  const [outcomes, setOutcomes] = useState<string[]>([])

  // 3. Instruktur (trainerProfileId)
  const [availableSpeakers, setAvailableSpeakers] = useState<SpeakerItem[]>([])
  const [loadingSpeakers, setLoadingSpeakers] = useState(false)
  const [selectedSpeakers, setSelectedSpeakers] = useState<SpeakerItem[]>([])

  // 4. Materi sesi
  const [materials, setMaterials] = useState<SessionMaterialItem[]>([])

  // 5. Sertifikat
  const [certAvailable, setCertAvailable] = useState(false)
  const [certIssuer, setCertIssuer] = useState('')
  const [certPassingScore, setCertPassingScore] = useState<number>(75)

  // 6. Mitra (Vendor)
  const [isCollaborative, setIsCollaborative] = useState(false)
  const [vendors, setVendors] = useState<VendorOption[]>([])
  const [loadingVendors, setLoadingVendors] = useState(false)
  const [selectedVendorId, setSelectedVendorId] = useState<number | null>(null)
  const [companyName, setCompanyName] = useState('')
  const [collaborationType, setCollaborationType] = useState('')
  const [partnerDesc, setPartnerDesc] = useState('')
  const [companyWebsite, setCompanyWebsite] = useState('')

  useEffect(() => {
    if (!action) return
    setErrorMsg('')

    const rawRecord = data as unknown as Record<string, unknown>

    if (action === 'participant') {
      setParticipantMode('existing')
      setSelectedDbUser(null)
      setUserSearch('')
      setFullName('')
      setEmail('')
      setPassword('')
      setPhone('')
      setInstitution('')
      setNotes('')
      return
    }

    if (action === 'advantages') {
      const sourceList =
        Array.isArray(data.outcomes) && data.outcomes.length > 0
          ? data.outcomes
          : Array.isArray(rawRecord.benefits)
            ? rawRecord.benefits.map(String)
            : []

      setOutcomes(sourceList.length > 0 ? [...sourceList] : [''])
      return
    }

    if (action === 'instructors') {
      const current: SpeakerItem[] = (data.speakers ?? []).map(s => {
        const sRec = s as unknown as Record<string, unknown>
        return {
          id: String(sRec.trainerProfileId ?? s.id ?? ''),
          name: s.name,
          avatarUrl: s.avatar,
          position: s.position ?? undefined,
          organization: s.organization ?? undefined,
          expertise: s.expertise
        }
      })

      setSelectedSpeakers(current)
      setAvailableSpeakers(current)
      setLoadingSpeakers(true)

      fetch('/api/admin/trainings/options', { cache: 'no-store' })
        .then(res => res.json())
        .then(json => {
          const list = Array.isArray(json?.data?.instructors)
            ? json.data.instructors
            : []
          const mapped: SpeakerItem[] = list
            .map((item: Record<string, unknown>) => ({
              id: String(item.id ?? ''),
              name: String(item.fullName ?? ''),
              avatarUrl: item.avatarUrl ? String(item.avatarUrl) : null,
              position: item.position ? String(item.position) : undefined,
              organization: item.organizationName
                ? String(item.organizationName)
                : undefined,
              expertise: Array.isArray(item.expertise)
                ? item.expertise.map(String)
                : []
            }))
            .filter((i: SpeakerItem) => Boolean(i.id && i.name))

          if (mapped.length > 0) {
            setAvailableSpeakers(mapped)
          }
        })
        .catch(() => undefined)
        .finally(() => setLoadingSpeakers(false))
      return
    }

    if (action === 'materials') {
      setMaterials(extractMaterialsFromRecord(data))
      return
    }

    if (action === 'certificate') {
      const certObj =
        (data.certificate as Record<string, unknown> | undefined) ?? {}
      const enabledFlag =
        typeof certObj.available === 'boolean'
          ? certObj.available
          : typeof rawRecord.certificateEnabled === 'boolean'
            ? rawRecord.certificateEnabled
            : true

      setCertAvailable(enabledFlag)
      setCertIssuer(String(certObj.issuer ?? 'DISKOP Kota Banjarbaru'))
      setCertPassingScore(
        typeof certObj.passingScore === 'number' ? certObj.passingScore : 75
      )
      return
    }

    if (action === 'partner') {
      const partnerObj =
        (data.partner as Record<string, unknown> | undefined) ?? {}
      const collabFlag =
        typeof partnerObj.isCollaborative === 'boolean'
          ? partnerObj.isCollaborative
          : typeof rawRecord.isCollaborative === 'boolean'
            ? rawRecord.isCollaborative
            : false

      const initialVendorId =
        partnerObj.vendorId != null
          ? Number(partnerObj.vendorId)
          : partnerObj.partnerId != null
            ? Number(partnerObj.partnerId)
            : rawRecord.vendorId != null
              ? Number(rawRecord.vendorId)
              : null

      setIsCollaborative(collabFlag)
      setSelectedVendorId(
        initialVendorId && !Number.isNaN(initialVendorId)
          ? initialVendorId
          : null
      )
      setCompanyName(String(partnerObj.companyName ?? ''))
      setCollaborationType(String(partnerObj.collaborationType ?? ''))
      setPartnerDesc(String(partnerObj.description ?? ''))
      setCompanyWebsite(String(partnerObj.companyWebsite ?? ''))
      setLoadingVendors(true)

      fetch('/api/admin/trainings/options', { cache: 'no-store' })
        .then(res => res.json())
        .then(json => {
          const list = Array.isArray(json?.data?.partners)
            ? json.data.partners
            : []
          const mapped: VendorOption[] = list
            .map((item: Record<string, unknown>) => ({
              id: Number(item.id),
              companyName: String(item.companyName ?? ''),
              collaborationType: item.industrySector
                ? String(item.industrySector)
                : undefined,
              description: item.address ? String(item.address) : undefined
            }))
            .filter(
              (v: VendorOption) =>
                Number.isInteger(v.id) && v.id > 0 && Boolean(v.companyName)
            )
          setVendors(mapped)
        })
        .catch(() => undefined)
        .finally(() => setLoadingVendors(false))
    }
  }, [action, data])

  // Debounced DB user candidate search for participant modal
  useEffect(() => {
    if (action !== 'participant' || participantMode !== 'existing') return
    let active = true
    const timer = setTimeout(async () => {
      setLoadingDbUsers(true)
      try {
        const res = await fetch(
          `/api/admin/trainings/${encodeURIComponent(data.id)}/participants?q=${encodeURIComponent(
            userSearch.trim()
          )}`,
          { cache: 'no-store' }
        )
        const json = await res.json().catch(() => null)
        if (active && Array.isArray(json?.data)) {
          setDbUsers(json.data)
        }
      } catch {
        // ignore network hiccup
      } finally {
        if (active) setLoadingDbUsers(false)
      }
    }, 220)

    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [action, participantMode, userSearch, data.id])

  const handleSave = async () => {
    setErrorMsg('')

    if (action === 'participant') {
      if (participantMode === 'existing') {
        if (!selectedDbUser?.id) {
          setErrorMsg('Pilih pengguna dari database terlebih dahulu.')
          return
        }
        await onSubmitParticipant({
          mode: 'existing',
          userId: selectedDbUser.id,
          fullName: selectedDbUser.fullName,
          email: selectedDbUser.email,
          institution: institution.trim() || selectedDbUser.institution || undefined,
          notes: notes.trim() || undefined
        })
        return
      }

      if (!fullName.trim() || !email.trim()) {
        setErrorMsg('Nama lengkap dan email peserta baru wajib diisi.')
        return
      }
      await onSubmitParticipant({
        mode: 'create',
        fullName: fullName.trim(),
        email: email.trim(),
        password: password.trim() || undefined,
        phone: phone.trim() || undefined,
        institution: institution.trim() || undefined,
        notes: notes.trim() || undefined
      })
      return
    }

    if (action === 'advantages') {
      const cleaned = outcomes.map(item => item.trim()).filter(Boolean)
      if (cleaned.length === 0) {
        setErrorMsg('Tambahkan minimal satu keunggulan pelatihan.')
        return
      }
      await onSubmitOutcomes(cleaned)
      return
    }

    if (action === 'instructors') {
      if (selectedSpeakers.length === 0) {
        setErrorMsg('Pilih minimal satu instruktur.')
        return
      }
      await onSubmitInstructors(selectedSpeakers.map(s => s.id))
      return
    }

    if (action === 'materials') {
      const valid = materials.filter(m => m.title.trim())
      if (valid.length === 0) {
        setErrorMsg('Isi minimal satu judul materi.')
        return
      }
      await onSubmitMaterials(
        valid.map(m => ({ ...m, title: m.title.trim() }))
      )
      return
    }

    if (action === 'certificate') {
      await onSubmitCertificate({
        available: certAvailable,
        issuer: certIssuer.trim() || undefined,
        passingScore: certPassingScore
      })
      return
    }

    if (action === 'partner') {
      await onSubmitPartner({
        isCollaborative,
        vendorId: isCollaborative ? selectedVendorId : null,
        partnerId: isCollaborative ? selectedVendorId : null,
        companyName: isCollaborative ? companyName.trim() || undefined : undefined,
        collaborationType: isCollaborative
          ? collaborationType.trim() || undefined
          : undefined,
        description: isCollaborative ? partnerDesc.trim() || undefined : undefined,
        companyWebsite: isCollaborative
          ? companyWebsite.trim() || undefined
          : undefined
      })
    }
  }

  const meta = action ? modalMeta[action] : null

  return (
    <Dialog open={Boolean(action)} onClose={onClose} fullWidth maxWidth='sm'>
      <DialogTitle className='flex items-start gap-3 pb-3'>
        <Avatar
          variant='rounded'
          className='bs-11 is-11 bg-primaryLight text-primary'
        >
          <i className={`${meta?.icon || 'tabler-settings-2'} text-xl`} />
        </Avatar>

        <Box className='min-w-0 flex-1'>
          <Typography variant='h6' className='font-semibold'>
            {meta?.title || 'Aksi Pelatihan'}
          </Typography>
          {meta?.subtitle && (
            <Typography variant='body2' color='text.secondary'>
              {meta.subtitle}
            </Typography>
          )}
        </Box>

        <IconButton
          size='small'
          aria-label='Tutup dialog'
          disabled={saving}
          onClick={onClose}
        >
          <i className='tabler-x text-xl' />
        </IconButton>
      </DialogTitle>

      <Divider />

      <DialogContent>
        <Stack spacing={3} sx={{ pt: 2 }}>
          {errorMsg && <Alert severity='error'>{errorMsg}</Alert>}

          {action === 'participant' && (
            <>
              <ToggleButtonGroup
                exclusive
                fullWidth
                size='small'
                color='primary'
                value={participantMode}
                onChange={(_, val) => {
                  if (val) setParticipantMode(val)
                  setErrorMsg('')
                }}
              >
                <ToggleButton value='existing'>
                  <i className='tabler-database-search me-1.5 text-base' />
                  Pilih dari Database User
                </ToggleButton>
                <ToggleButton value='create'>
                  <i className='tabler-user-plus me-1.5 text-base' />
                  Buat Akun Peserta Baru
                </ToggleButton>
              </ToggleButtonGroup>

              {participantMode === 'existing' ? (
                <>
                  <Autocomplete
                    options={dbUsers}
                    loading={loadingDbUsers}
                    value={selectedDbUser}
                    onChange={(_, newValue) => {
                      setSelectedDbUser(newValue)
                      if (newValue?.institution) {
                        setInstitution(newValue.institution)
                      }
                    }}
                    onInputChange={(_, value, reason) => {
                      if (reason === 'input') {
                        setUserSearch(value)
                      }
                    }}
                    filterOptions={x => x}
                    getOptionLabel={option =>
                      `${option.fullName} (${option.email})`
                    }
                    isOptionEqualToValue={(a, b) => a.id === b.id}
                    noOptionsText={
                      loadingDbUsers
                        ? 'Mencari pengguna di database...'
                        : 'Tidak ada pengguna yang tersedia (atau semua sudah terdaftar).'
                    }
                    renderOption={(props, option) => {
                      const { key, ...rest } = props
                      return (
                        <li key={key} {...rest}>
                          <Box className='flex w-full items-center gap-3 py-1'>
                            <Avatar
                              src={option.avatarUrl || undefined}
                              className='bs-9 is-9'
                            >
                              {option.fullName.charAt(0).toUpperCase()}
                            </Avatar>
                            <Box className='min-w-0 flex-1'>
                              <Typography
                                variant='body2'
                                className='font-semibold'
                              >
                                {option.fullName}
                              </Typography>
                              <Typography
                                variant='caption'
                                color='text.secondary'
                                className='block truncate'
                              >
                                {option.email}
                                {option.institution
                                  ? ` • ${option.institution}`
                                  : ''}
                              </Typography>
                            </Box>
                            {option.participantCode && (
                              <Chip
                                size='small'
                                variant='tonal'
                                label={option.participantCode}
                              />
                            )}
                          </Box>
                        </li>
                      )
                    }}
                    renderInput={params => (
                      <TextField
                        {...params}
                        label='Cari Akun Pengguna / Peserta'
                        placeholder='Ketik nama, email, atau instansi...'
                        fullWidth
                        slotProps={{
                          input: {
                            ...params.InputProps,
                            endAdornment: (
                              <>
                                {loadingDbUsers ? (
                                  <CircularProgress color='inherit' size={18} />
                                ) : null}
                                {params.InputProps.endAdornment}
                              </>
                            )
                          }
                        }}
                      />
                    )}
                  />

                  {selectedDbUser && (
                    <Box className='rounded-xl border border-divider bg-actionHover/40 p-3.5'>
                      <Box className='flex items-center gap-3'>
                        <Avatar
                          src={selectedDbUser.avatarUrl || undefined}
                          className='bs-11 is-11'
                        >
                          {selectedDbUser.fullName.charAt(0).toUpperCase()}
                        </Avatar>
                        <Box className='min-w-0 flex-1'>
                          <Typography variant='subtitle2' className='font-semibold'>
                            {selectedDbUser.fullName}
                          </Typography>
                          <Typography
                            variant='caption'
                            color='text.secondary'
                            className='block'
                          >
                            {selectedDbUser.email}
                            {selectedDbUser.phone
                              ? ` • ${selectedDbUser.phone}`
                              : ''}
                          </Typography>
                        </Box>
                        {(selectedDbUser.roles ?? []).slice(0, 2).map(role => (
                          <Chip
                            key={role}
                            size='small'
                            variant='tonal'
                            color='primary'
                            label={role}
                          />
                        ))}
                      </Box>
                    </Box>
                  )}

                  <TextField
                    fullWidth
                    label='Instansi / Unit Kerja / UMKM (Opsional)'
                    placeholder='Perbarui instansi jika diperlukan'
                    value={institution}
                    onChange={e => setInstitution(e.target.value)}
                  />
                  <TextField
                    fullWidth
                    multiline
                    minRows={2}
                    label='Catatan Pendaftaran'
                    value={notes}
                    onChange={e => setNotes(e.target.value)}
                  />
                </>
              ) : (
                <>
                  <Alert severity='info' className='py-1.5'>
                    Akun baru akan langsung dibuatkan role <strong>Peserta</strong>{' '}
                    dan didaftarkan ke pelatihan ini.
                  </Alert>
                  <TextField
                    fullWidth
                    required
                    label='Nama Lengkap Peserta'
                    value={fullName}
                    onChange={e => setFullName(e.target.value)}
                  />
                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                    <TextField
                      fullWidth
                      required
                      type='email'
                      label='Email Login'
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                    />
                    <TextField
                      fullWidth
                      type='password'
                      label='Kata Sandi Awal (Opsional)'
                      placeholder='Min. 6 karakter (auto jika kosong)'
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                    />
                  </Stack>
                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                    <TextField
                      fullWidth
                      label='No. Telepon / WhatsApp'
                      value={phone}
                      onChange={e => setPhone(e.target.value)}
                    />
                    <TextField
                      fullWidth
                      label='Instansi / Unit Kerja / UMKM'
                      value={institution}
                      onChange={e => setInstitution(e.target.value)}
                    />
                  </Stack>
                  <TextField
                    fullWidth
                    multiline
                    minRows={2}
                    label='Catatan'
                    value={notes}
                    onChange={e => setNotes(e.target.value)}
                  />
                </>
              )}
            </>
          )}

          {action === 'advantages' && (
            <>
              {outcomes.map((item, idx) => (
                <Stack key={idx} direction='row' spacing={1.5} alignItems='center'>
                  <TextField
                    fullWidth
                    label={`Keunggulan ${idx + 1}`}
                    value={item}
                    onChange={e => {
                      const next = [...outcomes]
                      next[idx] = e.target.value
                      setOutcomes(next)
                    }}
                  />
                  <IconButton
                    color='error'
                    disabled={outcomes.length === 1}
                    onClick={() =>
                      setOutcomes(outcomes.filter((_, i) => i !== idx))
                    }
                  >
                    <i className='tabler-trash' />
                  </IconButton>
                </Stack>
              ))}
              <Box>
                <Button
                  size='small'
                  variant='tonal'
                  startIcon={<i className='tabler-plus' />}
                  onClick={() => setOutcomes([...outcomes, ''])}
                >
                  Tambah Keunggulan
                </Button>
              </Box>
            </>
          )}

          {action === 'instructors' && (
            <Autocomplete
              multiple
              disableCloseOnSelect
              options={availableSpeakers}
              loading={loadingSpeakers}
              value={selectedSpeakers}
              onChange={(_, val) => setSelectedSpeakers(val)}
              getOptionLabel={opt => opt.name}
              isOptionEqualToValue={(a, b) => String(a.id) === String(b.id)}
              noOptionsText={
                loadingSpeakers
                  ? 'Memuat instruktur dari database...'
                  : 'Belum ada profil instruktur tersedia.'
              }
              renderOption={(props, option, { selected }) => {
                const { key, ...rest } = props
                return (
                  <li key={key} {...rest}>
                    <Checkbox checked={selected} sx={{ mr: 1 }} />
                    <Avatar
                      src={option.avatarUrl || undefined}
                      className='me-2.5 bs-8 is-8'
                    >
                      {option.name.charAt(0).toUpperCase()}
                    </Avatar>
                    <Box className='min-w-0 flex-1'>
                      <Typography variant='body2' className='font-semibold'>
                        {option.name}
                      </Typography>
                      <Typography
                        variant='caption'
                        color='text.secondary'
                        className='block truncate'
                      >
                        {[option.position, option.organization]
                          .filter(Boolean)
                          .join(' • ') || 'Instruktur Database'}
                      </Typography>
                    </Box>
                  </li>
                )
              }}
              renderInput={params => (
                <TextField
                  {...params}
                  label='Pilih Instruktur dari Database'
                  placeholder='Cari nama instruktur...'
                  slotProps={{
                    input: {
                      ...params.InputProps,
                      endAdornment: (
                        <>
                          {loadingSpeakers ? (
                            <CircularProgress color='inherit' size={18} />
                          ) : null}
                          {params.InputProps.endAdornment}
                        </>
                      )
                    }
                  }}
                />
              )}
            />
          )}

          {action === 'materials' && (
            <>
              {materials.map((mat, idx) => (
                <Box
                  key={mat.id}
                  sx={{
                    p: 2,
                    border: '1px solid',
                    borderColor: 'divider',
                    borderRadius: 2
                  }}
                >
                  <Stack spacing={2}>
                    <Stack
                      direction='row'
                      justifyContent='space-between'
                      alignItems='center'
                    >
                      <Typography variant='subtitle2'>
                        Materi {idx + 1}
                        {mat.sessionTitle ? ` (${mat.sessionTitle})` : ''}
                      </Typography>
                      <IconButton
                        size='small'
                        color='error'
                        disabled={materials.length === 1}
                        onClick={() =>
                          setMaterials(materials.filter((_, i) => i !== idx))
                        }
                      >
                        <i className='tabler-trash text-lg' />
                      </IconButton>
                    </Stack>

                    <TextField
                      fullWidth
                      required
                      label='Judul Materi'
                      value={mat.title}
                      onChange={e => {
                        const next = [...materials]
                        next[idx] = { ...mat, title: e.target.value }
                        setMaterials(next)
                      }}
                    />

                    <TextField
                      fullWidth
                      multiline
                      minRows={2}
                      label='Deskripsi Singkat'
                      value={mat.description ?? ''}
                      onChange={e => {
                        const next = [...materials]
                        next[idx] = { ...mat, description: e.target.value }
                        setMaterials(next)
                      }}
                    />

                    <Stack direction='row' spacing={2}>
                      <TextField
                        fullWidth
                        type='time'
                        label='Jam Mulai'
                        value={mat.startTime}
                        slotProps={{ inputLabel: { shrink: true } }}
                        onChange={e => {
                          const next = [...materials]
                          next[idx] = { ...mat, startTime: e.target.value }
                          setMaterials(next)
                        }}
                      />
                      <TextField
                        fullWidth
                        type='time'
                        label='Jam Selesai'
                        value={mat.endTime}
                        slotProps={{ inputLabel: { shrink: true } }}
                        onChange={e => {
                          const next = [...materials]
                          next[idx] = { ...mat, endTime: e.target.value }
                          setMaterials(next)
                        }}
                      />
                    </Stack>
                  </Stack>
                </Box>
              ))}

              <Box>
                <Button
                  size='small'
                  variant='tonal'
                  startIcon={<i className='tabler-plus' />}
                  onClick={() =>
                    setMaterials([
                      ...materials,
                      {
                        id: `mat-${Date.now()}-${materials.length}`,
                        title: '',
                        description: '',
                        startTime: '08:00',
                        endTime: '10:00'
                      }
                    ])
                  }
                >
                  Tambah Materi
                </Button>
              </Box>
            </>
          )}

          {action === 'certificate' && (
            <>
              <FormControlLabel
                control={
                  <Switch
                    checked={certAvailable}
                    onChange={e => setCertAvailable(e.target.checked)}
                  />
                }
                label='Sertifikat Tersedia untuk Peserta'
              />

              <TextField
                fullWidth
                label='Penerbit Sertifikat'
                value={certIssuer}
                onChange={e => setCertIssuer(e.target.value)}
                disabled={!certAvailable}
              />

              <TextField
                fullWidth
                type='number'
                label='Nilai Minimum Kelulusan (SKM)'
                value={certPassingScore}
                onChange={e =>
                  setCertPassingScore(
                    Math.min(100, Math.max(0, Number(e.target.value) || 0))
                  )
                }
                inputProps={{ min: 0, max: 100 }}
                disabled={!certAvailable}
                helperText='Peserta yang mencapai skor akhir minimal ini siap diterbitkan sertifikat.'
              />
            </>
          )}

          {action === 'partner' && (
            <>
              <FormControlLabel
                control={
                  <Switch
                    checked={isCollaborative}
                    onChange={e => setIsCollaborative(e.target.checked)}
                  />
                }
                label='Pelatihan Kolaborasi dengan Mitra'
              />

              {isCollaborative && (
                <>
                  <Autocomplete
                    options={vendors}
                    loading={loadingVendors}
                    value={vendors.find(v => v.id === selectedVendorId) ?? null}
                    onChange={(_, val) => {
                      setSelectedVendorId(val ? val.id : null)
                      if (val) {
                        setCompanyName(val.companyName)
                        if (val.collaborationType) {
                          setCollaborationType(val.collaborationType)
                        }
                        if (val.description) {
                          setPartnerDesc(val.description)
                        }
                      }
                    }}
                    getOptionLabel={v => v.companyName}
                    isOptionEqualToValue={(a, b) => a.id === b.id}
                    noOptionsText={
                      loadingVendors
                        ? 'Memuat vendor...'
                        : 'Tidak ada mitra terdaftar.'
                    }
                    renderInput={params => (
                      <TextField
                        {...params}
                        label='Pilih Vendor / Mitra Terdaftar'
                        placeholder='Cari mitra dari database...'
                      />
                    )}
                  />

                  <TextField
                    fullWidth
                    label='Nama Mitra / Instansi'
                    value={companyName}
                    onChange={e => setCompanyName(e.target.value)}
                  />
                  <TextField
                    fullWidth
                    label='Jenis Kerja Sama / Sektor'
                    value={collaborationType}
                    onChange={e => setCollaborationType(e.target.value)}
                  />
                  <TextField
                    fullWidth
                    label='Website Mitra'
                    value={companyWebsite}
                    onChange={e => setCompanyWebsite(e.target.value)}
                  />
                  <TextField
                    fullWidth
                    multiline
                    minRows={2}
                    label='Keterangan Kolaborasi / Promosi'
                    value={partnerDesc}
                    onChange={e => setPartnerDesc(e.target.value)}
                  />
                </>
              )}
            </>
          )}
        </Stack>
      </DialogContent>

      <Divider />

      <DialogActions sx={{ px: 3, py: 2.5 }}>
        <Button
          color='secondary'
          variant='tonal'
          disabled={saving}
          onClick={onClose}
          startIcon={<i className='tabler-x' />}
        >
          Batal
        </Button>
        <Button
          variant='contained'
          disabled={saving}
          onClick={handleSave}
          startIcon={
            saving ? (
              <CircularProgress size={16} color='inherit' />
            ) : (
              <i className='tabler-device-floppy' />
            )
          }
        >
          {saving ? 'Menyimpan...' : 'Simpan'}
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export default TrainingDetailActionModal
