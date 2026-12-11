'use client'

import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react'
import { useRouter } from 'next/navigation'
import { notify } from '@/libs/toast'

/* ============================================================
   TYPES
============================================================ */

export type UsernameStatus = 'idle' | 'checking' | 'available' | 'unavailable'
export type EngagementType = 'permanent' | 'contract' | 'unattached'
export type EngagementStatus = 'active' | 'inactive' | 'ended'
export type DocumentKey = 'ktp' | 'ijazah' | 'kompetensi' | 'pelatihan'
export type DocumentStatus = 'new' | 'verified' | 'rejected'

export type RegionOption = {
  code: string
  name: string
}

export type OrganizationOption = {
  key: string
  id: number
  source: 'vendor' | 'organization'
  name: string
  type: string
  city: string
}

export type ExpertiseOption = {
  id: number
  name: string
  color?: string
}

export type InstructorSlotDocument = {
  id: string
  key: DocumentKey
  title: string
  description: string
  file: File | null
  fileUrl?: string
  fileName: string
  fileSize: number
  fileType: string
  status: DocumentStatus
  existing: boolean
}

export type InstructorAdditionalDocument = {
  id: string
  title: string
  file: File | null
  fileUrl?: string
  fileName: string
  fileSize: number
  fileType: string
  existing: boolean
}

export type InstructorFormValues = {
  // Account
  avatarSrc: string
  originalAvatarSrc: string
  username: string
  email: string
  password: string
  passwordConfirmation: string

  // Personal & Contact
  fullName: string
  nik: string
  birthPlace: string
  birthDate: Date | null
  gender: string
  nationality: string
  maritalStatus: string
  religion: string
  phone: string
  address: string

  // Region
  province: string
  regency: string
  district: string
  village: string
  postalCode: string

  // Professional & Profile Promotion / Bio
  education: string
  institution: string
  major: string
  graduationYear: string
  position: string
  experienceYears: string
  specialization: string
  description: string
  bio: string
  isVerified: boolean
  selectedExpertise: ExpertiseOption[]

  // Engagement
  engagementType: EngagementType
  organization: OrganizationOption | null
  startDate: Date | null
  endDate: Date | null
  status: EngagementStatus
}

export type InstructorFormErrors = Partial<
  Record<keyof InstructorFormValues | 'username' | 'password' | 'passwordConfirmation', string>
>

export const DEFAULT_AVATAR = '/images/avatars/default.png'
export const MAX_AVATAR_SIZE = 3 * 1024 * 1024 // 3 MB
export const MAX_DOCUMENT_SIZE = 5 * 1024 * 1024 // 5 MB

export const DEFAULT_RELIGION_OPTIONS = [
  'ISLAM',
  'KRISTEN',
  'KATOLIK',
  'HINDU',
  'BUDDHA',
  'KONGHUCU'
]

export const DOCUMENT_SLOT_CONFIG: {
  key: DocumentKey
  title: string
  description: string
  icon: string
  color: 'primary' | 'info' | 'success' | 'warning'
}[] = [
  {
    key: 'ktp',
    title: 'KTP',
    description: 'Dokumen identitas resmi pelatih.',
    icon: 'tabler-id',
    color: 'primary'
  },
  {
    key: 'ijazah',
    title: 'Ijazah Terakhir',
    description: 'Bukti pendidikan terakhir yang dimiliki.',
    icon: 'tabler-school',
    color: 'info'
  },
  {
    key: 'kompetensi',
    title: 'Sertifikat Kompetensi',
    description: 'Bukti kompetensi atau sertifikasi profesi.',
    icon: 'tabler-certificate',
    color: 'success'
  },
  {
    key: 'pelatihan',
    title: 'Sertifikat Pelatihan',
    description: 'Sertifikat pelatihan yang relevan.',
    icon: 'tabler-certificate-2',
    color: 'warning'
  }
]

const REGION_API = '/api/regions'

async function fetchRegions(endpoint: string, signal?: AbortSignal): Promise<RegionOption[]> {
  const res = await fetch(`${REGION_API}/${endpoint}`, {
    headers: { Accept: 'application/json' },
    signal
  })
  if (!res.ok) throw new Error(`Region fetch failed: ${res.status}`)
  const json = await res.json()
  return json.data ?? []
}

function toIsoDateOnly(date: Date | null): string | null {
  if (!date || Number.isNaN(date.getTime())) return null
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/* ============================================================
   MAIN HOOK
============================================================ */

export function useInstructorForm({
                                    mode,
                                    instructorId
                                  }: {
  mode: 'create' | 'edit'
  instructorId?: string
}) {
  const router = useRouter()
  const isEdit = mode === 'edit'

  /* ----------------------------------------------------------
     GLOBAL LOADING & FEEDBACK STATE
  ---------------------------------------------------------- */
  const [loadingInitial, setLoadingInitial] = useState<boolean>(true)
  const [submitting, setSubmitting] = useState<boolean>(false)
  const [deleting, setDeleting] = useState<boolean>(false)
  const [submitError, setSubmitError] = useState<string>('')
  const [submitSuccess, setSubmitSuccess] = useState<string>('')

  /* ----------------------------------------------------------
     MASTER OPTIONS (SEKALI FETCH)
  ---------------------------------------------------------- */
  const [organizationOptions, setOrganizationOptions] = useState<OrganizationOption[]>([])
  const [expertiseOptions, setExpertiseOptions] = useState<ExpertiseOption[]>([])
  const [religionOptions, setReligionOptions] = useState<string[]>(DEFAULT_RELIGION_OPTIONS)

  /* ----------------------------------------------------------
     FORM VALUES & ERRORS
  ---------------------------------------------------------- */
  const [values, setValues] = useState<InstructorFormValues>({
    avatarSrc: DEFAULT_AVATAR,
    originalAvatarSrc: DEFAULT_AVATAR,
    username: '',
    email: '',
    password: '',
    passwordConfirmation: '',

    fullName: '',
    nik: '',
    birthPlace: '',
    birthDate: null,
    gender: '',
    nationality: 'Indonesia',
    maritalStatus: '',
    religion: '',
    phone: '',
    address: '',

    province: '',
    regency: '',
    district: '',
    village: '',
    postalCode: '',

    education: '',
    institution: '',
    major: '',
    graduationYear: '',
    position: '',
    experienceYears: '',
    specialization: '',
    description: '',
    bio: '',
    isVerified: false,
    selectedExpertise: [],

    engagementType: 'permanent',
    organization: null,
    startDate: null,
    endDate: null,
    status: 'active'
  })

  const [errors, setErrors] = useState<InstructorFormErrors>({})

  /* ----------------------------------------------------------
     ACCOUNT SUB-STATES (CROP, USERNAME CHECK, PASSWORD UI)
  ---------------------------------------------------------- */
  const [cropOpen, setCropOpen] = useState(false)
  const [selectedImage, setSelectedImage] = useState<string | null>(null)
  const [usernameStatus, setUsernameStatus] = useState<UsernameStatus>('idle')
  const [usernameError, setUsernameError] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showPasswordConfirmation, setShowPasswordConfirmation] = useState(false)

  /* ----------------------------------------------------------
     DOCUMENTS STATE
  ---------------------------------------------------------- */
  const [documents, setDocuments] = useState<
    Partial<Record<DocumentKey, InstructorSlotDocument>>
  >({})
  const [additionalDocuments, setAdditionalDocuments] = useState<
    InstructorAdditionalDocument[]
  >([])
  const [previewDocument, setPreviewDocument] = useState<
    InstructorSlotDocument | InstructorAdditionalDocument | null
  >(null)
  const [additionalError, setAdditionalError] = useState('')

  /* ----------------------------------------------------------
     REGION CASCADE STATES
  ---------------------------------------------------------- */
  const [provinces, setProvinces] = useState<RegionOption[]>([])
  const [regencies, setRegencies] = useState<RegionOption[]>([])
  const [districts, setDistricts] = useState<RegionOption[]>([])
  const [villages, setVillages] = useState<RegionOption[]>([])

  const [loadingProvinces, setLoadingProvinces] = useState(false)
  const [loadingRegencies, setLoadingRegencies] = useState(false)
  const [loadingDistricts, setLoadingDistricts] = useState(false)
  const [loadingVillages, setLoadingVillages] = useState(false)

  const regenciesAbortRef = useRef<AbortController | null>(null)
  const districtsAbortRef = useRef<AbortController | null>(null)
  const villagesAbortRef = useRef<AbortController | null>(null)

  /* ==========================================================
     1. SINGLE INITIAL FETCH (OPTIONS + PROVINCES + EDIT DATA)
  ========================================================== */
  useEffect(() => {
    let active = true
    const controller = new AbortController()

    const bootstrap = async () => {
      setLoadingInitial(true)
      setLoadingProvinces(true)

      try {
        const [optionsRes, provincesData, detailRes] = await Promise.all([
          fetch('/api/admin/instructors?options=1', {
            cache: 'no-store',
            credentials: 'include',
            signal: controller.signal
          }),
          fetchRegions('provinces', controller.signal).catch(() => [] as RegionOption[]),
          isEdit && instructorId
            ? fetch(`/api/admin/instructors/${encodeURIComponent(instructorId)}?mode=form`, {
              cache: 'no-store',
              credentials: 'include',
              signal: controller.signal
            })
            : Promise.resolve(null)
        ])

        if (!active) return

        setProvinces(provincesData)
        setLoadingProvinces(false)

        let loadedOrgs: OrganizationOption[] = []
        let loadedExpertises: ExpertiseOption[] = []

        if (optionsRes.ok) {
          const optJson = await optionsRes.json()
          loadedOrgs = (optJson?.data?.organizations || []).map(
            (o: Partial<OrganizationOption> & { id: number; name: string }, idx: number) => ({
              key: o.key || `${o.source || 'org'}-${o.id}-${idx}`,
              id: Number(o.id),
              source: o.source === 'vendor' ? 'vendor' : 'organization',
              name: o.name,
              type: o.type || 'Instansi / Mitra',
              city: o.city || '-'
            })
          )
          setOrganizationOptions(loadedOrgs)

          loadedExpertises = optJson?.data?.expertises || []
          setExpertiseOptions(loadedExpertises)

          const apiReligions = optJson?.data?.religionOptions || optJson?.data?.religions
          if (Array.isArray(apiReligions) && apiReligions.length > 0) {
            setReligionOptions(apiReligions.map((r: unknown) => String(r)))
          }
        }

        if (isEdit && detailRes) {
          const detailJson = await detailRes.json().catch(() => null)
          if (!detailRes.ok || !detailJson?.success || !detailJson.data) {
            setSubmitError(detailJson?.message || 'Gagal memuat data pelatih.')
            setLoadingInitial(false)
            return
          }

          const d = detailJson.data
          const mappedExpertises = loadedExpertises.filter(exp =>
            (d.expertiseIds as number[])?.includes(exp.id)
          )

          const matchedOrg = d.organization
            ? loadedOrgs.find(
            o =>
              Number(o.id) === Number(d.organization.id) &&
              (!d.organization.source || o.source === d.organization.source)
          ) || {
            key: `${d.organization.source || 'org'}-${d.organization.id}`,
            id: Number(d.organization.id),
            source: (d.organization.source === 'vendor' ? 'vendor' : 'organization') as
              | 'vendor'
              | 'organization',
            name: d.organization.name,
            type: d.organization.type || 'Instansi / Mitra',
            city: d.organization.city || '-'
          }
            : null

          setValues({
            avatarSrc: d.avatarUrl || DEFAULT_AVATAR,
            originalAvatarSrc: d.avatarUrl || DEFAULT_AVATAR,
            username: d.username || '',
            email: d.email || '',
            password: '',
            passwordConfirmation: '',

            fullName: d.fullName || '',
            nik: d.nik || '',
            birthPlace: d.birthPlace || '',
            birthDate: d.birthDate ? new Date(d.birthDate) : null,
            gender: d.gender || '',
            nationality: d.nationality || 'Indonesia',
            maritalStatus: d.maritalStatus || '',
            religion: d.religion || d.profile?.religion || '',
            phone: d.phone || '',
            address: d.address || '',

            province: d.province || '',
            regency: d.regency || '',
            district: d.district || '',
            village: d.village || '',
            postalCode: d.postalCode || '',

            education: d.education || '',
            institution: d.institution || '',
            major: d.major || '',
            graduationYear: d.graduationYear || '',
            position: d.position || '',
            experienceYears:
              d.experienceYears !== null && d.experienceYears !== undefined
                ? String(d.experienceYears)
                : '',
            specialization: d.specialization || '',
            description: d.description || '',
            bio: d.bio || '',
            isVerified: Boolean(d.isVerified),
            selectedExpertise: mappedExpertises,

            engagementType: d.engagementType || 'permanent',
            organization: matchedOrg,
            startDate: d.startDate ? new Date(d.startDate) : null,
            endDate: d.endDate ? new Date(d.endDate) : null,
            status: d.status || 'active'
          })

          if (d.username) {
            setUsernameStatus('available')
          }

          // Hydrate dokumen tersimpan
          const slotMap: Partial<Record<DocumentKey, InstructorSlotDocument>> = {}
          const extraList: InstructorAdditionalDocument[] = []

          for (const doc of d.documents || []) {
            if (doc.key === 'additional') {
              extraList.push({
                id: doc.id,
                title: doc.title,
                file: null,
                fileUrl: doc.fileUrl,
                fileName: doc.fileName,
                fileSize: doc.fileSize,
                fileType: doc.mimeType,
                existing: true
              })
            } else {
              const slotCfg = DOCUMENT_SLOT_CONFIG.find(c => c.key === doc.key)
              slotMap[doc.key as DocumentKey] = {
                id: doc.id,
                key: doc.key,
                title: doc.title || slotCfg?.title || doc.key,
                description: doc.description || slotCfg?.description || '',
                file: null,
                fileUrl: doc.fileUrl,
                fileName: doc.fileName,
                fileSize: doc.fileSize,
                fileType: doc.mimeType,
                status: doc.status || 'new',
                existing: true
              }
            }
          }

          setDocuments(slotMap)
          setAdditionalDocuments(extraList)

          // Preload dropdown wilayah berjenjang jika tersimpan
          const [regData, distData, villData] = await Promise.all([
            d.province
              ? fetchRegions(`regencies/${encodeURIComponent(d.province)}`, controller.signal).catch(
                () => []
              )
              : Promise.resolve([]),
            d.regency
              ? fetchRegions(`districts/${encodeURIComponent(d.regency)}`, controller.signal).catch(
                () => []
              )
              : Promise.resolve([]),
            d.district
              ? fetchRegions(`villages/${encodeURIComponent(d.district)}`, controller.signal).catch(
                () => []
              )
              : Promise.resolve([])
          ])

          if (active) {
            setRegencies(regData)
            setDistricts(distData)
            setVillages(villData)
          }
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return
        if (active) {
          setSubmitError('Gagal memuat data awal formulir pelatih.')
        }
      } finally {
        if (active) {
          setLoadingProvinces(false)
          setLoadingInitial(false)
        }
      }
    }

    void bootstrap()

    return () => {
      active = false
      controller.abort()
    }
  }, [instructorId, isEdit])

  /* ==========================================================
     GENERIC FIELD UPDATE
  ========================================================== */
  const updateField = useCallback(
    <K extends keyof InstructorFormValues>(field: K, value: InstructorFormValues[K]) => {
      setValues(prev => ({ ...prev, [field]: value }))
      setErrors(prev => (prev[field] ? { ...prev, [field]: undefined } : prev))
    },
    []
  )

  /* ==========================================================
     ACCOUNT HANDLERS (AVATAR, USERNAME, PASSWORD)
  ========================================================== */
  const handleAvatarChange = useCallback((event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      const msg = 'Format foto profil harus JPG, PNG, atau WebP.'
      setSubmitError(msg)
      notify.error(msg)
      event.target.value = ''
      return
    }

    if (file.size > MAX_AVATAR_SIZE) {
      const msg = 'Ukuran foto profil maksimal 3 MB.'
      setSubmitError(msg)
      notify.error(msg)
      event.target.value = ''
      return
    }

    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setSelectedImage(reader.result)
        setCropOpen(true)
      }
    }
    reader.readAsDataURL(file)
    event.target.value = ''
  }, [])

  const handleCropComplete = useCallback(
    (croppedImage: string) => {
      updateField('avatarSrc', croppedImage)
      setCropOpen(false)
      setSelectedImage(null)
    },
    [updateField]
  )

  const handleCropClose = useCallback(() => {
    setCropOpen(false)
    setSelectedImage(null)
  }, [])

  const handleResetAvatar = useCallback(() => {
    updateField('avatarSrc', values.originalAvatarSrc)
  }, [updateField, values.originalAvatarSrc])

  const handleUsernameChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      if (isEdit) return

      const clean = event.target.value
        .toLowerCase()
        .replace(/\s/g, '')
        .replace(/[^a-z0-9._]/g, '')

      updateField('username', clean)
      setUsernameStatus('idle')
      setUsernameError('')
    },
    [isEdit, updateField]
  )

  const checkUsernameAvailability = useCallback(async () => {
    if (isEdit) return true

    const clean = values.username.trim().toLowerCase()
    if (!clean) {
      setUsernameError('Username wajib diisi.')
      setUsernameStatus('unavailable')
      return false
    }
    if (clean.length < 4 || clean.length > 20) {
      setUsernameError('Username harus 4–20 karakter.')
      setUsernameStatus('unavailable')
      return false
    }
    if (!/^[a-z0-9._]+$/.test(clean)) {
      setUsernameError('Username hanya boleh huruf kecil, angka, titik, dan underscore.')
      setUsernameStatus('unavailable')
      return false
    }

    setUsernameError('')
    setUsernameStatus('checking')

    try {
      const res = await fetch(
        `/api/admin/instructors/check-username?username=${encodeURIComponent(clean)}`,
        { cache: 'no-store', credentials: 'include' }
      )
      const json = await res.json()

      if (res.ok && json.available) {
        setUsernameStatus('available')
        setUsernameError('')
        return true
      }

      setUsernameStatus('unavailable')
      setUsernameError(json.message || 'Username sudah digunakan.')
      return false
    } catch {
      setUsernameStatus('unavailable')
      setUsernameError('Gagal memeriksa ketersediaan username.')
      return false
    }
  }, [isEdit, values.username])

  const passwordStrength = (() => {
    const pwd = values.password
    if (!pwd) return 0
    let s = 0
    if (pwd.length >= 8) s++
    if (/[A-Z]/.test(pwd)) s++
    if (/[a-z]/.test(pwd)) s++
    if (/\d/.test(pwd)) s++
    if (/[^A-Za-z0-9]/.test(pwd)) s++
    return s
  })()

  const passwordStrengthLabel =
    passwordStrength <= 1
      ? 'Lemah'
      : passwordStrength === 2
        ? 'Cukup'
        : passwordStrength === 3
          ? 'Baik'
          : 'Kuat'

  const passwordMatch =
    values.passwordConfirmation.length > 0 &&
    values.password === values.passwordConfirmation

  const passwordMismatch =
    values.passwordConfirmation.length > 0 &&
    values.password !== values.passwordConfirmation

  /* ==========================================================
     REGION CASCADE HANDLERS
  ========================================================== */
  const handleProvinceChange = useCallback(async (provinceCode: string) => {
    setValues(prev => ({
      ...prev,
      province: provinceCode,
      regency: '',
      district: '',
      village: '',
      postalCode: ''
    }))
    setRegencies([])
    setDistricts([])
    setVillages([])

    regenciesAbortRef.current?.abort()
    if (!provinceCode) {
      setLoadingRegencies(false)
      return
    }

    const controller = new AbortController()
    regenciesAbortRef.current = controller

    try {
      setLoadingRegencies(true)
      const data = await fetchRegions(
        `regencies/${encodeURIComponent(provinceCode)}`,
        controller.signal
      )
      if (!controller.signal.aborted) setRegencies(data)
    } catch (err) {
      if (!(err instanceof DOMException && err.name === 'AbortError')) {
        setErrors(prev => ({ ...prev, regency: 'Gagal memuat kabupaten / kota.' }))
      }
    } finally {
      if (!controller.signal.aborted) setLoadingRegencies(false)
    }
  }, [])

  const handleRegencyChange = useCallback(async (regencyCode: string) => {
    setValues(prev => ({
      ...prev,
      regency: regencyCode,
      district: '',
      village: '',
      postalCode: ''
    }))
    setDistricts([])
    setVillages([])

    districtsAbortRef.current?.abort()
    if (!regencyCode) {
      setLoadingDistricts(false)
      return
    }

    const controller = new AbortController()
    districtsAbortRef.current = controller

    try {
      setLoadingDistricts(true)
      const data = await fetchRegions(
        `districts/${encodeURIComponent(regencyCode)}`,
        controller.signal
      )
      if (!controller.signal.aborted) setDistricts(data)
    } catch (err) {
      if (!(err instanceof DOMException && err.name === 'AbortError')) {
        setErrors(prev => ({ ...prev, district: 'Gagal memuat kecamatan.' }))
      }
    } finally {
      if (!controller.signal.aborted) setLoadingDistricts(false)
    }
  }, [])

  const handleDistrictChange = useCallback(async (districtCode: string) => {
    setValues(prev => ({
      ...prev,
      district: districtCode,
      village: '',
      postalCode: ''
    }))
    setVillages([])

    villagesAbortRef.current?.abort()
    if (!districtCode) {
      setLoadingVillages(false)
      return
    }

    const controller = new AbortController()
    villagesAbortRef.current = controller

    try {
      setLoadingVillages(true)
      const data = await fetchRegions(
        `villages/${encodeURIComponent(districtCode)}`,
        controller.signal
      )
      if (!controller.signal.aborted) setVillages(data)
    } catch (err) {
      if (!(err instanceof DOMException && err.name === 'AbortError')) {
        setErrors(prev => ({ ...prev, village: 'Gagal memuat kelurahan / desa.' }))
      }
    } finally {
      if (!controller.signal.aborted) setLoadingVillages(false)
    }
  }, [])

  /* ==========================================================
     ENGAGEMENT HANDLERS
  ========================================================== */
  const handleEngagementTypeChange = useCallback((value: EngagementType) => {
    setValues(prev => ({
      ...prev,
      engagementType: value,
      organization: value === 'unattached' ? null : prev.organization,
      startDate: value === 'unattached' ? null : prev.startDate,
      endDate: value === 'contract' ? prev.endDate : null
    }))
    setErrors(prev => ({
      ...prev,
      engagementType: undefined,
      organization: undefined,
      startDate: undefined,
      endDate: undefined
    }))
  }, [])

  /* ==========================================================
     DOCUMENT HANDLERS
  ========================================================== */
  const handleSelectSlotDocument = useCallback((key: DocumentKey, file: File) => {
    const cfg = DOCUMENT_SLOT_CONFIG.find(item => item.key === key)
    if (!cfg) return

    setDocuments(prev => ({
      ...prev,
      [key]: {
        id: `${key}-${Date.now()}`,
        key,
        title: cfg.title,
        description: cfg.description,
        file,
        fileName: file.name,
        fileSize: file.size,
        fileType: file.type,
        status: 'new',
        existing: false
      }
    }))
  }, [])

  const handleRemoveSlotDocument = useCallback((key: DocumentKey) => {
    setDocuments(prev => {
      const next = { ...prev }
      delete next[key]
      return next
    })
  }, [])

  const handleAddAdditionalFiles = useCallback((files: File[]) => {
    setAdditionalError('')
    const valid = files.filter(f => f.size <= MAX_DOCUMENT_SIZE)
    if (!valid.length && files.length) {
      setAdditionalError('Ukuran file maksimal 5 MB (format PDF, JPG, atau PNG).')
      return
    }

    setAdditionalDocuments(prev => [
      ...prev,
      ...valid.map(file => ({
        id: `additional-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        title: 'Dokumen Pendukung',
        file,
        fileName: file.name,
        fileSize: file.size,
        fileType: file.type,
        existing: false
      }))
    ])
  }, [])

  const handleRemoveAdditionalDocument = useCallback((id: string) => {
    setAdditionalDocuments(prev => prev.filter(doc => doc.id !== id))
  }, [])

  /* ==========================================================
     VALIDATION & SUBMIT (CREATE / EDIT)
  ========================================================== */
  const validateAll = useCallback(async (): Promise<boolean> => {
    const nextErrors: InstructorFormErrors = {}

    if (!isEdit) {
      const usernameOk =
        usernameStatus === 'available' ? true : await checkUsernameAvailability()
      if (!usernameOk) {
        nextErrors.username = 'Username tidak valid atau sudah digunakan.'
      }

      if (values.password.length < 8) {
        nextErrors.password = 'Kata sandi minimal 8 karakter.'
      }
      if (values.password !== values.passwordConfirmation) {
        nextErrors.passwordConfirmation = 'Konfirmasi kata sandi tidak cocok.'
      }
    }

    if (!values.fullName.trim() || values.fullName.trim().length < 3) {
      nextErrors.fullName = 'Nama lengkap minimal 3 karakter.'
    }

    if (values.nik && !/^\d{16}$/.test(values.nik)) {
      nextErrors.nik = 'NIK harus terdiri dari 16 digit.'
    }

    if (values.engagementType === 'contract') {
      if (!values.startDate) {
        nextErrors.startDate = 'Tanggal mulai wajib diisi untuk keterikatan kontrak.'
      }
      if (!values.endDate) {
        nextErrors.endDate = 'Tanggal berakhir wajib diisi untuk keterikatan kontrak.'
      }
      if (values.startDate && values.endDate && values.endDate < values.startDate) {
        nextErrors.endDate = 'Tanggal berakhir tidak boleh sebelum tanggal mulai.'
      }
    }

    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      const msg = 'Mohon periksa kembali isian formulir yang ditandai merah.'
      setSubmitError(msg)
      notify.warning(msg)
      return false
    }

    return true
  }, [checkUsernameAvailability, isEdit, usernameStatus, values])

  const submitForm = useCallback(async () => {
    setSubmitError('')
    setSubmitSuccess('')

    const valid = await validateAll()
    if (!valid) return

    setSubmitting(true)
    try {
      const selectedProvince = provinces.find(p => p.code === values.province)
      const selectedRegency = regencies.find(r => r.code === values.regency)
      const selectedDistrict = districts.find(d => d.code === values.district)
      const selectedVillage = villages.find(v => v.code === values.village)

      const isAvatarChanged = values.avatarSrc !== values.originalAvatarSrc

      const jsonPayload = {
        ...(!isEdit
          ? {
            username: values.username.trim().toLowerCase(),
            email: values.email.trim().toLowerCase(),
            password: values.password,
            passwordConfirmation: values.passwordConfirmation
          }
          : {
            email: values.email.trim().toLowerCase() || undefined
          }),
        avatarDataUrl:
          isAvatarChanged && values.avatarSrc.startsWith('data:image/')
            ? values.avatarSrc
            : undefined,
        avatarUrl: values.avatarSrc,

        fullName: values.fullName.trim(),
        nik: values.nik,
        birthPlace: values.birthPlace,
        birthDate: toIsoDateOnly(values.birthDate),
        gender: values.gender,
        nationality: values.nationality,
        maritalStatus: values.maritalStatus,
        religion: values.religion || null,
        phone: values.phone,
        address: values.address,

        province: values.province,
        provinceName: selectedProvince?.name || '',
        regency: values.regency,
        regencyName: selectedRegency?.name || '',
        district: values.district,
        districtName: selectedDistrict?.name || '',
        village: values.village,
        villageName: selectedVillage?.name || '',
        postalCode: values.postalCode,

        education: values.education,
        institution: values.institution,
        major: values.major,
        graduationYear: values.graduationYear,
        position: values.position,
        experienceYears: values.experienceYears,
        specialization: values.specialization.trim(),
        description: values.description.trim(),
        bio: values.bio.trim(),
        isVerified: values.isVerified,
        expertiseIds: values.selectedExpertise.map(e => e.id),

        engagementType: values.engagementType,
        organizationId: values.organization?.id ?? null,
        organizationSource: values.organization?.source ?? null,
        organizationName: values.organization?.name ?? null,
        startDate: toIsoDateOnly(values.startDate),
        endDate: toIsoDateOnly(values.endDate),
        status: values.status,

        retainedSlotKeys: (Object.keys(documents) as DocumentKey[]).filter(
          key => documents[key]?.existing && !documents[key]?.file
        ),
        retainedAdditionalIds: additionalDocuments
          .filter(doc => doc.existing && !doc.file)
          .map(doc => doc.id)
      }

      const formData = new FormData()
      formData.append('payload', JSON.stringify(jsonPayload))

      for (const key of ['ktp', 'ijazah', 'kompetensi', 'pelatihan'] as DocumentKey[]) {
        const doc = documents[key]
        if (doc?.file) {
          formData.append(`doc_${key}`, doc.file)
        }
      }

      for (const doc of additionalDocuments) {
        if (doc.file) {
          formData.append('doc_additional', doc.file)
        }
      }

      const endpoint =
        isEdit && instructorId
          ? `/api/admin/instructors/${encodeURIComponent(instructorId)}`
          : '/api/admin/instructors'

      const res = await fetch(endpoint, {
        method: isEdit ? 'PATCH' : 'POST',
        credentials: 'include',
        body: formData
      })

      const json = await res.json().catch(() => null)
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || 'Gagal menyimpan data pelatih.')
      }

      const successText = isEdit
        ? 'Perubahan data pelatih berhasil disimpan.'
        : 'Data pelatih baru berhasil ditambahkan.'
      setSubmitSuccess(successText)
      notify.success(successText)

      const targetId = json.data?.id || instructorId
      router.push(targetId ? `/admin/instructors/${targetId}` : '/admin/instructors')
      router.refresh()
    } catch (err) {
      const errText = err instanceof Error ? err.message : 'Terjadi kesalahan saat menyimpan.'
      setSubmitError(errText)
      notify.error(errText)
    } finally {
      setSubmitting(false)
    }
  }, [
    additionalDocuments,
    districts,
    documents,
    instructorId,
    isEdit,
    provinces,
    regencies,
    router,
    validateAll,
    values,
    villages
  ])

  /* ==========================================================
     DELETE INSTRUCTOR ACTION
  ========================================================== */
  const deleteInstructor = useCallback(
    async (targetId?: string) => {
      const idToDelete = targetId || instructorId
      if (!idToDelete) return false

      setDeleting(true)
      setSubmitError('')

      try {
        const res = await fetch(
          `/api/admin/instructors/${encodeURIComponent(idToDelete)}`,
          {
            method: 'DELETE',
            credentials: 'include'
          }
        )
        const json = await res.json().catch(() => null)
        if (!res.ok || !json?.success) {
          throw new Error(json?.message || 'Gagal menghapus data pelatih.')
        }

        notify.success('Data pelatih berhasil dihapus.')
        router.push('/admin/instructors')
        router.refresh()
        return true
      } catch (err) {
        const errText = err instanceof Error ? err.message : 'Gagal menghapus pelatih.'
        setSubmitError(errText)
        notify.error(errText)
        return false
      } finally {
        setDeleting(false)
      }
    },
    [instructorId, router]
  )

  return {
    mode,
    isEdit,
    instructorId,
    loadingInitial,
    submitting,
    deleting,
    submitError,
    setSubmitError,
    submitSuccess,

    // Master options
    organizationOptions,
    expertiseOptions,
    religionOptions,

    // Values & Errors
    values,
    errors,
    setErrors,
    updateField,

    // Account helpers
    cropOpen,
    selectedImage,
    handleAvatarChange,
    handleCropComplete,
    handleCropClose,
    handleResetAvatar,
    usernameStatus,
    usernameError,
    handleUsernameChange,
    checkUsernameAvailability,
    showPassword,
    setShowPassword,
    showPasswordConfirmation,
    setShowPasswordConfirmation,
    passwordStrength,
    passwordStrengthLabel,
    passwordMatch,
    passwordMismatch,

    // Region helpers
    provinces,
    regencies,
    districts,
    villages,
    loadingProvinces,
    loadingRegencies,
    loadingDistricts,
    loadingVillages,
    handleProvinceChange,
    handleRegencyChange,
    handleDistrictChange,

    // Engagement helpers
    handleEngagementTypeChange,

    // Document helpers
    documents,
    additionalDocuments,
    previewDocument,
    setPreviewDocument,
    additionalError,
    handleSelectSlotDocument,
    handleRemoveSlotDocument,
    handleAddAdditionalFiles,
    handleRemoveAdditionalDocument,

    // Actions
    submitForm,
    deleteInstructor
  }
}

export type UseInstructorFormReturn = ReturnType<typeof useInstructorForm>
