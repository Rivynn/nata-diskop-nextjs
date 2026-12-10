import { useCallback, useEffect, useRef, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'

export type GeneralFormData = {
  applicationName: string
  institutionName: string
  email: string
  phoneNumber: string
  address: string
  description: string
  logoUrl: string
}

export type GeneralFormErrors = Partial<Record<keyof GeneralFormData, string>>

export const GENERAL_SETTINGS_API = '/api/admin/settings/general'
export const GENERAL_LOGO_UPLOAD_API = '/api/admin/settings/general/logo'
export const DEFAULT_GENERAL_LOGO = '/images/logos/diskop-favicon.png'

export const DEFAULT_GENERAL_FORM: GeneralFormData = {
  applicationName: 'DISKOP',
  institutionName: 'Dinas Koperasi, Usaha Mikro, Perdagangan dan Perindustrian',
  email: 'diskop@banjarbarukota.go.id',
  phoneNumber: '0511-xxxxxxx',
  address: 'Kota Banjarbaru, Kalimantan Selatan',
  description:
    'Platform pelatihan dan pengembangan kompetensi yang dikelola oleh Pemerintah Kota Banjarbaru.',
  logoUrl: DEFAULT_GENERAL_LOGO
}

type GeneralApiResponse = {
  success?: boolean
  message?: string
  data?: Partial<GeneralFormData>
}

export const useGeneralSettings = () => {
  const [formData, setFormData] = useState<GeneralFormData>(DEFAULT_GENERAL_FORM)
  const [savedData, setSavedData] = useState<GeneralFormData>(DEFAULT_GENERAL_FORM)
  const [errors, setErrors] = useState<GeneralFormErrors>({})

  // Harus selalu '' agar <input type="file" /> tidak memicu InvalidStateError
  const [fileInput, setFileInput] = useState('')
  const [uploadedFileName, setUploadedFileName] = useState('')
  const [imgSrc, setImgSrc] = useState(DEFAULT_GENERAL_LOGO)

  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [isUploadingLogo, setIsUploadingLogo] = useState(false)
  const [saveSuccess, setSaveSuccess] = useState(false)
  const [saveError, setSaveError] = useState('')

  const controllerRef = useRef<AbortController | null>(null)

  const applyServerSettings = useCallback((raw?: Partial<GeneralFormData>) => {
    const merged: GeneralFormData = {
      applicationName: raw?.applicationName ?? DEFAULT_GENERAL_FORM.applicationName,
      institutionName: raw?.institutionName ?? DEFAULT_GENERAL_FORM.institutionName,
      email: raw?.email ?? DEFAULT_GENERAL_FORM.email,
      phoneNumber: raw?.phoneNumber ?? DEFAULT_GENERAL_FORM.phoneNumber,
      address: raw?.address ?? DEFAULT_GENERAL_FORM.address,
      description: raw?.description ?? DEFAULT_GENERAL_FORM.description,
      logoUrl: raw?.logoUrl?.trim() ? raw.logoUrl.trim() : DEFAULT_GENERAL_LOGO
    }

    setFormData(merged)
    setSavedData(merged)
    setImgSrc(merged.logoUrl)
    setFileInput('')
    setUploadedFileName('')
  }, [])

  const fetchSettings = useCallback(async () => {
    controllerRef.current?.abort()
    const controller = new AbortController()

    controllerRef.current = controller

    try {
      setIsLoading(true)

      const response = await fetch(GENERAL_SETTINGS_API, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        signal: controller.signal
      })

      const contentType = response.headers.get('content-type') || ''

      if (!contentType.includes('application/json')) return

      const json = (await response.json()) as GeneralApiResponse

      if (controller.signal.aborted || !response.ok || json.success === false) return

      if (json.data) {
        applyServerSettings(json.data)
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return
      console.error('Failed to load general settings:', err)
    } finally {
      if (!controller.signal.aborted) {
        setIsLoading(false)
      }
    }
  }, [applyServerSettings])

  useEffect(() => {
    fetchSettings()

    return () => {
      controllerRef.current?.abort()
    }
  }, [fetchSettings])

  const handleFormChange = useCallback((field: keyof GeneralFormData, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }))

    setErrors(prev => ({
      ...prev,
      [field]: undefined
    }))

    setSaveSuccess(false)
    setSaveError('')
  }, [])

  const validateForm = useCallback(() => {
    const newErrors: GeneralFormErrors = {}

    if (!formData.applicationName.trim()) {
      newErrors.applicationName = 'Nama aplikasi wajib diisi.'
    }

    if (!formData.institutionName.trim()) {
      newErrors.institutionName = 'Nama instansi wajib diisi.'
    }

    if (!formData.email.trim()) {
      newErrors.email = 'Email resmi wajib diisi.'
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      newErrors.email = 'Format email tidak valid.'
    }

    if (!formData.phoneNumber.trim()) {
      newErrors.phoneNumber = 'Nomor telepon wajib diisi.'
    }

    if (!formData.address.trim()) {
      newErrors.address = 'Alamat wajib diisi.'
    }

    if (!formData.description.trim()) {
      newErrors.description = 'Deskripsi wajib diisi.'
    }

    setErrors(newErrors)

    return Object.keys(newErrors).length === 0
  }, [formData])

  const handleFileInputChange = useCallback(async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]

    event.target.value = ''
    setFileInput('')

    if (!file) return

    setSaveSuccess(false)
    setSaveError('')

    if (file.size > 800 * 1024) {
      setSaveError('Ukuran logo maksimal 800KB.')

      return
    }

    const allowedTypes = ['image/png', 'image/jpeg', 'image/svg+xml']

    if (!allowedTypes.includes(file.type)) {
      setSaveError('Format logo harus PNG, JPG, JPEG, atau SVG.')

      return
    }

    const reader = new FileReader()

    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImgSrc(reader.result)
      }
    }
    reader.readAsDataURL(file)

    setIsUploadingLogo(true)

    try {
      const uploadBody = new FormData()

      uploadBody.append('file', file)

      const response = await fetch(GENERAL_LOGO_UPLOAD_API, {
        method: 'POST',
        body: uploadBody
      })

      const json = (await response.json().catch(() => null)) as {
        success?: boolean
        message?: string
        data?: { url?: string }
      } | null

      if (!response.ok || json?.success === false || !json?.data?.url) {
        throw new Error(json?.message || 'Gagal mengunggah logo.')
      }

      setFormData(prev => ({
        ...prev,
        logoUrl: json.data!.url!
      }))
      setImgSrc(json.data.url)
      setUploadedFileName(file.name)
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Gagal mengunggah logo.')
    } finally {
      setIsUploadingLogo(false)
    }
  }, [])

  const handleFileInputReset = useCallback(() => {
    setFileInput('')
    setUploadedFileName('')
    setImgSrc(DEFAULT_GENERAL_LOGO)
    setFormData(prev => ({
      ...prev,
      logoUrl: DEFAULT_GENERAL_LOGO
    }))
    setSaveError('')
    setSaveSuccess(false)
  }, [])

  const handleReset = useCallback(() => {
    setFormData(savedData)
    setErrors({})
    setFileInput('')
    setUploadedFileName('')
    setImgSrc(savedData.logoUrl || DEFAULT_GENERAL_LOGO)
    setSaveSuccess(false)
    setSaveError('')
  }, [savedData])

  const handleSubmit = useCallback(
    async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault()

      setSaveSuccess(false)
      setSaveError('')

      if (!validateForm()) return

      try {
        setIsSaving(true)

        const response = await fetch(GENERAL_SETTINGS_API, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json'
          },
          body: JSON.stringify({
            ...formData,
            logoUrl: imgSrc.startsWith('data:') ? savedData.logoUrl : formData.logoUrl
          })
        })

        const json = (await response.json().catch(() => null)) as GeneralApiResponse | null

        if (!response.ok || json?.success === false) {
          throw new Error(json?.message || 'Perubahan gagal disimpan. Silakan coba lagi.')
        }

        if (json?.data) {
          applyServerSettings(json.data)
        } else {
          setSavedData(formData)
        }

        setSaveSuccess(true)
      } catch (err) {
        setSaveError(
          err instanceof Error ? err.message : 'Perubahan gagal disimpan. Silakan coba lagi.'
        )
      } finally {
        setIsSaving(false)
      }
    },
    [validateForm, formData, imgSrc, savedData.logoUrl, applyServerSettings]
  )

  return {
    formData,
    errors,
    fileInput,
    uploadedFileName,
    imgSrc,
    isLoading,
    isSaving: isSaving || isUploadingLogo,
    isUploadingLogo,
    saveSuccess,
    saveError,
    handleFormChange,
    handleFileInputChange,
    handleFileInputReset,
    handleReset,
    handleSubmit
  }
}
