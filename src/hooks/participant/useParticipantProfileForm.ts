'use client'

import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react'

export type ParticipantRegionOption = {
  code: string
  name: string
}

export type ParticipantDocKey = 'ktp' | 'ijazah' | 'sertifikat'

export type ParticipantDocSlot = {
  id: string
  key: ParticipantDocKey
  title: string
  description: string
  file: File | null
  fileUrl?: string
  fileName: string
  fileSize: number
  fileType: string
  existing: boolean
}

export type ParticipantAdditionalDoc = {
  id: string
  title: string
  file: File | null
  fileUrl?: string
  fileName: string
  fileSize: number
  fileType: string
  existing: boolean
}

export type ParticipantProfileFormValues = {
  // Akun & Foto Profil
  avatarSrc: string
  originalAvatarSrc: string
  fullName: string
  email: string
  username: string
  participantCode: string
  verificationStatus: 'PENDING' | 'VERIFIED' | 'REJECTED'
  verificationNotes: string

  // Identitas Pribadi
  nik: string
  phone: string
  birthPlace: string
  birthDate: Date | null
  gender: string
  nationality: string
  maritalStatus: string
  religion: string

  // Wilayah Bertahap (Wajib dipilih berurutan)
  province: string
  provinceName: string
  regency: string
  regencyName: string
  district: string
  districtName: string
  village: string
  villageName: string
  postalCode: string
  address: string

  // Pendidikan, Pekerjaan & Usaha
  education: string
  institution: string
  major: string
  graduationYear: string
  occupation: string
  companyName: string
  position: string
  businessName: string
  businessField: string

  // Minat & Tujuan Pelatihan
  interest: string
  purpose: string
  motivation: string
  notes: string
}

export type ParticipantProfileFormErrors = Partial<
  Record<
    | 'fullName'
    | 'nik'
    | 'phone'
    | 'birthDate'
    | 'graduationYear'
    | 'province'
    | 'regency'
    | 'district'
    | 'village',
    string
  >
>

export const PARTICIPANT_DEFAULT_AVATAR = '/images/avatars/default.png'
export const PARTICIPANT_MAX_AVATAR_SIZE = 3 * 1024 * 1024 // 3 MB
export const PARTICIPANT_MAX_DOC_SIZE = 5 * 1024 * 1024 // 5 MB

export const PARTICIPANT_DOC_SLOTS: {
  key: ParticipantDocKey
  title: string
  description: string
  icon: string
  color: 'primary' | 'info' | 'success'
}[] = [
  {
    key: 'ktp',
    title: 'Foto / Scan KTP',
    description: 'Identitas resmi peserta (JPG, PNG, atau PDF).',
    icon: 'tabler-id',
    color: 'primary'
  },
  {
    key: 'ijazah',
    title: 'Ijazah Terakhir',
    description: 'Bukti pendidikan terakhir peserta.',
    icon: 'tabler-school',
    color: 'info'
  },
  {
    key: 'sertifikat',
    title: 'Sertifikat Pendukung',
    description: 'Sertifikat kompetensi atau pelatihan relevan.',
    icon: 'tabler-certificate',
    color: 'success'
  }
]

const REGION_API = '/api/regions'

async function fetchRegionList(
  endpoint: string,
  signal?: AbortSignal
): Promise<ParticipantRegionOption[]> {
  const res = await fetch(`${REGION_API}/${endpoint}`, {
    headers: { Accept: 'application/json' },
    signal
  })
  if (!res.ok) throw new Error(`Gagal memuat wilayah (${res.status})`)
  const json = await res.json()
  return Array.isArray(json?.data) ? json.data : []
}

function toIsoDateOnly(date: Date | null): string | null {
  if (!date || Number.isNaN(date.getTime())) return null
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function useParticipantProfileForm() {
  const [loadingInitial, setLoadingInitial] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [submitSuccess, setSubmitSuccess] = useState('')

  const [values, setValues] = useState<ParticipantProfileFormValues>({
    avatarSrc: PARTICIPANT_DEFAULT_AVATAR,
    originalAvatarSrc: PARTICIPANT_DEFAULT_AVATAR,
    fullName: '',
    email: '',
    username: '',
    participantCode: '',
    verificationStatus: 'PENDING',
    verificationNotes: '',

    nik: '',
    phone: '',
    birthPlace: '',
    birthDate: null,
    gender: '',
    nationality: 'Indonesia',
    maritalStatus: '',
    religion: '',

    province: '',
    provinceName: '',
    regency: '',
    regencyName: '',
    district: '',
    districtName: '',
    village: '',
    villageName: '',
    postalCode: '',
    address: '',

    education: '',
    institution: '',
    major: '',
    graduationYear: '',
    occupation: '',
    companyName: '',
    position: '',
    businessName: '',
    businessField: '',

    interest: '',
    purpose: '',
    motivation: '',
    notes: ''
  })

  const [errors, setErrors] = useState<ParticipantProfileFormErrors>({})

  // Cropper & Dokumen
  const [cropOpen, setCropOpen] = useState(false)
  const [selectedImage, setSelectedImage] = useState<string | null>(null)
  const [documents, setDocuments] = useState<
    Partial<Record<ParticipantDocKey, ParticipantDocSlot>>
  >({})
  const [additionalDocuments, setAdditionalDocuments] = useState<
    ParticipantAdditionalDoc[]
  >([])
  const [additionalError, setAdditionalError] = useState('')
  const [removedDocIds, setRemovedDocIds] = useState<string[]>([])
  const [removedSlotKeys, setRemovedSlotKeys] = useState<ParticipantDocKey[]>([])
  const [previewDoc, setPreviewDoc] = useState<
    ParticipantDocSlot | ParticipantAdditionalDoc | null
  >(null)

  const applyServerDocuments = useCallback(
    (
      serverDocs?: {
        id: string
        key: 'ktp' | 'ijazah' | 'sertifikat' | 'additional'
        title: string
        fileUrl: string
        fileName: string
        fileSize: number
        mimeType: string
      }[]
    ) => {
      if (!Array.isArray(serverDocs)) return

      const nextSlots: Partial<Record<ParticipantDocKey, ParticipantDocSlot>> = {}
      const nextAdditional: ParticipantAdditionalDoc[] = []

      for (const doc of serverDocs) {
        if (doc.key === 'ktp' || doc.key === 'ijazah' || doc.key === 'sertifikat') {
          if (!nextSlots[doc.key]) {
            const cfg = PARTICIPANT_DOC_SLOTS.find(s => s.key === doc.key)
            nextSlots[doc.key] = {
              id: doc.id,
              key: doc.key,
              title: doc.title || cfg?.title || doc.key.toUpperCase(),
              description: cfg?.description || '',
              file: null,
              fileUrl: doc.fileUrl,
              fileName: doc.fileName,
              fileSize: doc.fileSize,
              fileType: doc.mimeType,
              existing: true
            }
          }
        } else {
          nextAdditional.push({
            id: doc.id,
            title: doc.title || 'Dokumen Pendukung Lainnya',
            file: null,
            fileUrl: doc.fileUrl,
            fileName: doc.fileName,
            fileSize: doc.fileSize,
            fileType: doc.mimeType,
            existing: true
          })
        }
      }

      setDocuments(nextSlots)
      setAdditionalDocuments(nextAdditional)
      setRemovedDocIds([])
      setRemovedSlotKeys([])
    },
    []
  )

  // Wilayah Bertahap
  const [provinces, setProvinces] = useState<ParticipantRegionOption[]>([])
  const [regencies, setRegencies] = useState<ParticipantRegionOption[]>([])
  const [districts, setDistricts] = useState<ParticipantRegionOption[]>([])
  const [villages, setVillages] = useState<ParticipantRegionOption[]>([])

  const [loadingProvinces, setLoadingProvinces] = useState(false)
  const [loadingRegencies, setLoadingRegencies] = useState(false)
  const [loadingDistricts, setLoadingDistricts] = useState(false)
  const [loadingVillages, setLoadingVillages] = useState(false)

  const regenciesAbortRef = useRef<AbortController | null>(null)
  const districtsAbortRef = useRef<AbortController | null>(null)
  const villagesAbortRef = useRef<AbortController | null>(null)

  useEffect(() => {
    let active = true
    const controller = new AbortController()

    const bootstrap = async () => {
      setLoadingInitial(true)
      setLoadingProvinces(true)

      try {
        const [profileRes, provList] = await Promise.all([
          fetch('/api/participant/profile', {
            cache: 'no-store',
            credentials: 'include',
            signal: controller.signal
          }),
          fetchRegionList('provinces', controller.signal).catch(() => [])
        ])

        if (!active) return
        setProvinces(provList)
        setLoadingProvinces(false)

        if (profileRes.ok) {
          const json = await profileRes.json().catch(() => null)
          const d = json?.data

          if (d) {
            const avatar = d.baseProfile?.avatarUrl || PARTICIPANT_DEFAULT_AVATAR
            const provCode = d.baseProfile?.provinceCode || ''
            const regCode = d.baseProfile?.regencyCode || ''
            const distCode = d.baseProfile?.districtCode || ''
            const villCode = d.baseProfile?.villageCode || ''

            setValues({
              avatarSrc: avatar,
              originalAvatarSrc: avatar,
              fullName: d.user?.fullName || '',
              email: d.user?.email || '',
              username: d.user?.username || '',
              participantCode: d.participantProfile?.participantCode || '',
              verificationStatus: d.participantProfile?.verificationStatus || 'PENDING',
              verificationNotes: d.participantProfile?.verificationNotes || '',

              nik: d.baseProfile?.nik || '',
              phone: d.baseProfile?.phone || '',
              birthPlace: d.baseProfile?.birthPlace || '',
              birthDate: d.baseProfile?.birthDate ? new Date(d.baseProfile.birthDate) : null,
              gender: d.baseProfile?.gender || '',
              nationality: d.baseProfile?.nationality || 'Indonesia',
              maritalStatus: d.baseProfile?.maritalStatus || '',
              religion: d.baseProfile?.religion || '',

              province: provCode,
              provinceName: d.baseProfile?.provinceName || '',
              regency: regCode,
              regencyName: d.baseProfile?.regencyName || '',
              district: distCode,
              districtName: d.baseProfile?.districtName || '',
              village: villCode,
              villageName: d.baseProfile?.villageName || '',
              postalCode: d.baseProfile?.postalCode || '',
              address: d.baseProfile?.address || '',

              education: d.participantProfile?.education || '',
              institution: d.participantProfile?.institution || '',
              major: d.participantProfile?.major || '',
              graduationYear: d.participantProfile?.graduationYear || '',
              occupation: d.participantProfile?.occupation || '',
              companyName: d.participantProfile?.companyName || '',
              position: d.participantProfile?.position || '',
              businessName: d.participantProfile?.businessName || '',
              businessField: d.participantProfile?.businessField || '',

              interest: d.participantProfile?.interest || '',
              purpose: d.participantProfile?.purpose || '',
              motivation: d.participantProfile?.motivation || '',
              notes: d.participantProfile?.notes || ''
            })

            applyServerDocuments(d.documents)

            const [regData, distData, villData] = await Promise.all([
              provCode
                ? fetchRegionList(`regencies/${encodeURIComponent(provCode)}`, controller.signal).catch(
                  () => []
                )
                : Promise.resolve([]),
              regCode
                ? fetchRegionList(`districts/${encodeURIComponent(regCode)}`, controller.signal).catch(
                  () => []
                )
                : Promise.resolve([]),
              distCode
                ? fetchRegionList(`villages/${encodeURIComponent(distCode)}`, controller.signal).catch(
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
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return
        if (active) setSubmitError('Gagal memuat data biodata peserta.')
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
  }, [applyServerDocuments])

  const updateField = useCallback(
    <K extends keyof ParticipantProfileFormValues>(
      field: K,
      value: ParticipantProfileFormValues[K]
    ) => {
      setSubmitSuccess('')
      setValues(prev => ({ ...prev, [field]: value }))
      setErrors(prev =>
        prev[field as keyof ParticipantProfileFormErrors] ? { ...prev, [field]: undefined } : prev
      )
    },
    []
  )

  const handleAvatarChange = useCallback((event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setSubmitError('Format foto profil harus JPG, PNG, atau WebP.')
      event.target.value = ''
      return
    }
    if (file.size > PARTICIPANT_MAX_AVATAR_SIZE) {
      setSubmitError('Ukuran foto profil maksimal 3 MB.')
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
    (croppedDataUrl: string) => {
      updateField('avatarSrc', croppedDataUrl)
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

  // Wilayah Bertahap: Provinsi -> Kab/Kota -> Kecamatan -> Kelurahan/Desa
  const handleProvinceChange = useCallback(
    async (provinceCode: string) => {
      const provObj = provinces.find(p => p.code === provinceCode)
      setValues(prev => ({
        ...prev,
        province: provinceCode,
        provinceName: provObj?.name || '',
        regency: '',
        regencyName: '',
        district: '',
        districtName: '',
        village: '',
        villageName: ''
      }))
      setErrors(prev => ({
        ...prev,
        province: undefined,
        regency: undefined,
        district: undefined,
        village: undefined
      }))
      setRegencies([])
      setDistricts([])
      setVillages([])

      regenciesAbortRef.current?.abort()
      if (!provinceCode) return

      const controller = new AbortController()
      regenciesAbortRef.current = controller
      try {
        setLoadingRegencies(true)
        const list = await fetchRegionList(
          `regencies/${encodeURIComponent(provinceCode)}`,
          controller.signal
        )
        if (!controller.signal.aborted) setRegencies(list)
      } finally {
        if (!controller.signal.aborted) setLoadingRegencies(false)
      }
    },
    [provinces]
  )

  const handleRegencyChange = useCallback(
    async (regencyCode: string) => {
      const regObj = regencies.find(r => r.code === regencyCode)
      setValues(prev => ({
        ...prev,
        regency: regencyCode,
        regencyName: regObj?.name || '',
        district: '',
        districtName: '',
        village: '',
        villageName: ''
      }))
      setErrors(prev => ({
        ...prev,
        regency: undefined,
        district: undefined,
        village: undefined
      }))
      setDistricts([])
      setVillages([])

      districtsAbortRef.current?.abort()
      if (!regencyCode) return

      const controller = new AbortController()
      districtsAbortRef.current = controller
      try {
        setLoadingDistricts(true)
        const list = await fetchRegionList(
          `districts/${encodeURIComponent(regencyCode)}`,
          controller.signal
        )
        if (!controller.signal.aborted) setDistricts(list)
      } finally {
        if (!controller.signal.aborted) setLoadingDistricts(false)
      }
    },
    [regencies]
  )

  const handleDistrictChange = useCallback(
    async (districtCode: string) => {
      const distObj = districts.find(d => d.code === districtCode)
      setValues(prev => ({
        ...prev,
        district: districtCode,
        districtName: distObj?.name || '',
        village: '',
        villageName: ''
      }))
      setErrors(prev => ({
        ...prev,
        district: undefined,
        village: undefined
      }))
      setVillages([])

      villagesAbortRef.current?.abort()
      if (!districtCode) return

      const controller = new AbortController()
      villagesAbortRef.current = controller
      try {
        setLoadingVillages(true)
        const list = await fetchRegionList(
          `villages/${encodeURIComponent(districtCode)}`,
          controller.signal
        )
        if (!controller.signal.aborted) setVillages(list)
      } finally {
        if (!controller.signal.aborted) setLoadingVillages(false)
      }
    },
    [districts]
  )

  const handleVillageChange = useCallback(
    (villageCode: string) => {
      const villObj = villages.find(v => v.code === villageCode)
      setValues(prev => ({
        ...prev,
        village: villageCode,
        villageName: villObj?.name || ''
      }))
      setErrors(prev => ({ ...prev, village: undefined }))
    },
    [villages]
  )

  // Dokumen Slot & Pendukung
  const handleSelectDocSlot = useCallback((key: ParticipantDocKey, file: File) => {
    const cfg = PARTICIPANT_DOC_SLOTS.find(s => s.key === key)
    if (!cfg) return
    setRemovedSlotKeys(prev => prev.filter(k => k !== key))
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
        existing: false
      }
    }))
  }, [])

  const handleRemoveDocSlot = useCallback((key: ParticipantDocKey) => {
    setDocuments(prev => {
      const current = prev[key]
      if (current?.existing) {
        setRemovedSlotKeys(keys => (keys.includes(key) ? keys : [...keys, key]))
        setRemovedDocIds(ids => (ids.includes(current.id) ? ids : [...ids, current.id]))
      }
      const next = { ...prev }
      delete next[key]
      return next
    })
  }, [])

  const handleAddAdditionalDocs = useCallback((files: File[]) => {
    setAdditionalError('')
    const valid = files.filter(f => f.size <= PARTICIPANT_MAX_DOC_SIZE)
    if (!valid.length && files.length) {
      setAdditionalError('Ukuran dokumen maksimal 5 MB.')
      return
    }
    setAdditionalDocuments(prev => [
      ...prev,
      ...valid.map(file => ({
        id: `extra-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        title: 'Dokumen Tambahan',
        file,
        fileName: file.name,
        fileSize: file.size,
        fileType: file.type,
        existing: false
      }))
    ])
  }, [])

  const handleRemoveAdditionalDoc = useCallback((id: string) => {
    setAdditionalDocuments(prev => {
      const target = prev.find(d => d.id === id)
      if (target?.existing) {
        setRemovedDocIds(ids => (ids.includes(id) ? ids : [...ids, id]))
      }
      return prev.filter(d => d.id !== id)
    })
  }, [])

  const validateAll = useCallback((): boolean => {
    const next: ParticipantProfileFormErrors = {}

    if (!values.fullName.trim() || values.fullName.trim().length < 2) {
      next.fullName = 'Nama lengkap wajib diisi.'
    }
    if (values.nik && !/^\d{16}$/.test(values.nik)) {
      next.nik = 'NIK harus 16 digit angka.'
    }

    // Validasi bertahap wilayah
    if (!values.province) {
      next.province = 'Pilih provinsi terlebih dahulu.'
    } else if (!values.regency) {
      next.regency = 'Pilih kabupaten / kota.'
    } else if (!values.district) {
      next.district = 'Pilih kecamatan.'
    } else if (!values.village) {
      next.village = 'Pilih kelurahan / desa.'
    }

    setErrors(next)
    if (Object.keys(next).length > 0) {
      setSubmitError('Lengkapi field wajib dan pilih wilayah secara bertahap.')
      return false
    }
    return true
  }, [values])

  const submitForm = useCallback(async () => {
    setSubmitError('')
    setSubmitSuccess('')
    if (!validateAll()) return

    setSubmitting(true)
    try {
      const provObj = provinces.find(p => p.code === values.province)
      const regObj = regencies.find(r => r.code === values.regency)
      const distObj = districts.find(d => d.code === values.district)
      const villObj = villages.find(v => v.code === values.village)

      const isAvatarChanged = values.avatarSrc !== values.originalAvatarSrc
      const hasNewBase64Avatar =
        isAvatarChanged && values.avatarSrc.startsWith('data:image/')

      const jsonPayload = {
        fullName: values.fullName.trim(),
        avatarDataUrl: hasNewBase64Avatar ? values.avatarSrc : undefined,
        avatarUrl: hasNewBase64Avatar ? values.originalAvatarSrc : values.avatarSrc,

        nik: values.nik,
        phone: values.phone,
        birthPlace: values.birthPlace,
        birthDate: toIsoDateOnly(values.birthDate),
        gender: values.gender,
        nationality: values.nationality,
        maritalStatus: values.maritalStatus,
        religion: values.religion,
        provinceCode: values.province,
        provinceName: provObj?.name || values.provinceName,
        regencyCode: values.regency,
        regencyName: regObj?.name || values.regencyName,
        districtCode: values.district,
        districtName: distObj?.name || values.districtName,
        villageCode: values.village,
        villageName: villObj?.name || values.villageName,
        postalCode: values.postalCode,
        address: values.address,
        education: values.education,
        institution: values.institution,
        major: values.major,
        graduationYear: values.graduationYear,
        occupation: values.occupation,
        companyName: values.companyName,
        position: values.position,
        businessName: values.businessName,
        businessField: values.businessField,
        interest: values.interest,
        purpose: values.purpose,
        motivation: values.motivation,
        notes: values.notes,
        removedDocIds,
        removedSlotKeys
      }

      const formData = new FormData()
      formData.append('payload', JSON.stringify(jsonPayload))

      for (const slot of PARTICIPANT_DOC_SLOTS) {
        const doc = documents[slot.key]
        if (doc?.file) {
          formData.append(`doc_${slot.key}`, doc.file)
        }
      }

      for (const doc of additionalDocuments) {
        if (doc.file) {
          formData.append('doc_additional', doc.file)
        }
      }

      const res = await fetch('/api/participant/profile', {
        method: 'PATCH',
        credentials: 'include',
        body: formData
      })

      const json = await res.json().catch(() => null)
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || 'Gagal menyimpan biodata peserta.')
      }

      const savedAvatarUrl =
        json.data?.baseProfile?.avatarUrl ||
        (!hasNewBase64Avatar ? values.avatarSrc : values.originalAvatarSrc)

      setValues(prev => ({
        ...prev,
        avatarSrc: savedAvatarUrl,
        originalAvatarSrc: savedAvatarUrl
      }))
      applyServerDocuments(json.data?.documents)
      setSubmitSuccess('Biodata peserta berhasil diperbarui.')
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Terjadi kesalahan saat menyimpan.')
    } finally {
      setSubmitting(false)
    }
  }, [
    additionalDocuments,
    applyServerDocuments,
    districts,
    documents,
    provinces,
    regencies,
    removedDocIds,
    removedSlotKeys,
    validateAll,
    values,
    villages
  ])

  return {
    loadingInitial,
    submitting,
    submitError,
    setSubmitError,
    submitSuccess,
    values,
    errors,
    setErrors,
    updateField,
    cropOpen,
    selectedImage,
    handleAvatarChange,
    handleCropComplete,
    handleCropClose,
    handleResetAvatar,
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
    handleVillageChange,
    documents,
    additionalDocuments,
    additionalError,
    previewDoc,
    setPreviewDoc,
    handleSelectDocSlot,
    handleRemoveDocSlot,
    handleAddAdditionalDocs,
    handleRemoveAdditionalDoc,
    submitForm
  }
}

export type UseParticipantProfileFormReturn = ReturnType<typeof useParticipantProfileForm>
