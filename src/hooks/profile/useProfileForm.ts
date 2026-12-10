import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'

import { normalizePhoneNumber, validateProfileForm } from '@/utils/profile'
import { DEFAULT_AVATAR, EMPTY_PROFILE_DATA, PROFILE_API } from '@/types/profile'
import type { ProfileApiPayload, ProfileData, ProfileErrors } from '@/types/profile'

type ProfileApiData = Partial<ProfileApiPayload> & {
  nip?: string | null
  nik?: string | null
  avatarUrl?: string | null
}

type ProfileGetResponse = {
  data?: ProfileApiData | null
}

type ProfilePatchResponse = {
  success?: boolean
  message?: string
  data?: ProfileApiData | null
}

type FormWithNip = ProfileData & {
  nip?: string
}

const parseJsonSafe = async <T>(response: Response): Promise<T | null> => {
  const contentType = response.headers.get('content-type') || ''

  if (!contentType.includes('application/json')) {
    const text = await response.text()

    throw new Error(
      `Respons tidak valid dari ${response.url} (status ${response.status}): ${text.slice(0, 80)}`
    )
  }

  return (await response.json()) as T
}

const mapApiToProfileData = (raw?: ProfileApiData | null): FormWithNip => ({
  ...EMPTY_PROFILE_DATA,
  fullName: raw?.fullName ?? '',
  username: raw?.username ?? '',
  email: raw?.email ?? '',
  phoneNumber: raw?.phoneNumber ?? '',
  nip: raw?.nip ?? '',
  nik: raw?.nik ?? '',
  birthPlace: raw?.birthPlace ?? '',
  birthDate: raw?.birthDate ? new Date(raw.birthDate) : null,
  gender: raw?.gender ?? '',

  provinceCode: raw?.provinceCode ?? '',
  provinceName: raw?.provinceName ?? '',
  regencyCode: raw?.regencyCode ?? '',
  regencyName: raw?.regencyName ?? '',
  districtCode: raw?.districtCode ?? '',
  districtName: raw?.districtName ?? '',
  villageCode: raw?.villageCode ?? '',
  villageName: raw?.villageName ?? '',

  address: raw?.address ?? '',
  postalCode: raw?.postalCode ?? '',

  education: raw?.education ?? '',
  institution: raw?.institution ?? '',
  graduationYear: raw?.graduationYear ?? ''
})

const mapProfileToApiPayload = (
  data: FormWithNip,
  avatar: string
): Omit<ProfileApiPayload, 'nik' | 'username'> & {
  nip: string | null
  avatar: string | null
} => {
  const { nik: _ignoredNik, username: _ignoredUsername, nip, ...editableData } = data
  const normalizedAvatar = avatar && avatar !== DEFAULT_AVATAR ? avatar : avatar || null
  const normalizedNip = typeof nip === 'string' && nip.trim() ? nip.trim() : null

  return {
    ...editableData,
    nip: normalizedNip,
    birthDate: data.birthDate ? data.birthDate.toISOString() : null,
    avatar: normalizedAvatar,
    avatarUrl: normalizedAvatar ?? undefined
  }
}

export const useProfileForm = (onResetRegions?: () => void) => {
  const [formData, setFormData] = useState<FormWithNip>(EMPTY_PROFILE_DATA)
  const [originalData, setOriginalData] = useState<FormWithNip>(EMPTY_PROFILE_DATA)

  const [imgSrc, setImgSrc] = useState(DEFAULT_AVATAR)
  const [originalImgSrc, setOriginalImgSrc] = useState(DEFAULT_AVATAR)

  const [cropOpen, setCropOpen] = useState(false)
  const [selectedImage, setSelectedImage] = useState<string | null>(null)

  const [showNik, setShowNik] = useState(false)
  const [errors, setErrors] = useState<ProfileErrors>({})
  const [formError, setFormError] = useState('')
  const [saveSuccess, setSaveSuccess] = useState(false)

  const [isLoadingProfile, setIsLoadingProfile] = useState(true)
  const [isSaving, setIsSaving] = useState(false)

  const fetchControllerRef = useRef<AbortController | null>(null)

  const clearFeedback = useCallback(() => {
    setFormError('')
    setSaveSuccess(false)
  }, [])

  const fetchProfile = useCallback(async () => {
    fetchControllerRef.current?.abort()
    const controller = new AbortController()

    fetchControllerRef.current = controller

    try {
      setIsLoadingProfile(true)
      setFormError('')

      const response = await fetch(PROFILE_API, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        cache: 'no-store',
        signal: controller.signal
      })

      if (!response.ok) {
        throw new Error(`Failed to fetch profile: ${response.status}`)
      }

      const json = await parseJsonSafe<ProfileGetResponse>(response)

      if (controller.signal.aborted) return

      const mapped = mapApiToProfileData(json?.data)
      const avatar = json?.data?.avatarUrl || DEFAULT_AVATAR

      setFormData(mapped)
      setOriginalData(mapped)
      setImgSrc(avatar)
      setOriginalImgSrc(avatar)
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return
      console.error('Failed to load profile:', error)

      if (!controller.signal.aborted) {
        setFormError('Gagal memuat data profil dari server.')
      }
    } finally {
      if (!controller.signal.aborted) {
        setIsLoadingProfile(false)
      }
    }
  }, [])

  useEffect(() => {
    fetchProfile()

    return () => {
      fetchControllerRef.current?.abort()
    }
  }, [fetchProfile])

  const isDirty = useMemo(() => {
    if (isLoadingProfile) return false

    return (
      JSON.stringify(formData) !== JSON.stringify(originalData) || imgSrc !== originalImgSrc
    )
  }, [formData, originalData, imgSrc, originalImgSrc, isLoadingProfile])

  const handleFieldChange = useCallback(
    <T extends keyof FormWithNip>(field: T, value: FormWithNip[T]) => {
      setFormData(prev => ({ ...prev, [field]: value }))
      setErrors(prev => ({ ...prev, [field]: '' }))
      clearFeedback()
    },
    [clearFeedback]
  )

  const handlePhoneChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      handleFieldChange('phoneNumber', normalizePhoneNumber(event.target.value))
    },
    [handleFieldChange]
  )

  const openCropDialog = useCallback(
    (imageDataUrl: string) => {
      setSelectedImage(imageDataUrl)
      setCropOpen(true)
      clearFeedback()
    },
    [clearFeedback]
  )

  const closeCropDialog = useCallback(() => {
    setCropOpen(false)
    setSelectedImage(null)
  }, [])

  const handleCropComplete = useCallback(
    (croppedImage: string) => {
      setImgSrc(croppedImage)
      setCropOpen(false)
      setSelectedImage(null)
      clearFeedback()
    },
    [clearFeedback]
  )

  const handleResetPhoto = useCallback(() => {
    setImgSrc(originalImgSrc)
    clearFeedback()
  }, [originalImgSrc, clearFeedback])

  const handleReset = useCallback(() => {
    setFormData(originalData)
    setImgSrc(originalImgSrc)
    setErrors({})
    clearFeedback()
    onResetRegions?.()
  }, [originalData, originalImgSrc, clearFeedback, onResetRegions])

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    clearFeedback()

    const nextErrors = validateProfileForm(formData)

    setErrors(nextErrors)

    if (Object.keys(nextErrors).length > 0) {
      setFormError('Periksa kembali data yang masih belum sesuai.')

      return
    }

    setIsSaving(true)

    try {
      const payload = mapProfileToApiPayload(formData, imgSrc)

      const response = await fetch(PROFILE_API, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json'
        },
        body: JSON.stringify(payload)
      })

      const result = await parseJsonSafe<ProfilePatchResponse>(response)

      if (!response.ok || result?.success === false) {
        throw new Error(result?.message || 'Gagal menyimpan perubahan profil.')
      }

      const nextMapped = result?.data
        ? mapApiToProfileData({
          ...formData,
          ...result.data,
          birthDate:
            result.data.birthDate !== undefined
              ? result.data.birthDate
              : formData.birthDate
                ? formData.birthDate.toISOString()
                : null
        })
        : formData

      const persistedAvatar = result?.data?.avatarUrl || imgSrc || DEFAULT_AVATAR

      setFormData(nextMapped)
      setOriginalData(nextMapped)
      setImgSrc(persistedAvatar)
      setOriginalImgSrc(persistedAvatar)
      setSaveSuccess(true)

      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('profile:updated'))
      }
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : 'Perubahan profil gagal disimpan. Silakan coba lagi.'
      )
    } finally {
      setIsSaving(false)
    }
  }

  return {
    formData,
    setFormData,
    errors,
    setErrors,
    formError,
    setFormError,
    saveSuccess,
    isLoadingProfile,
    isSaving,
    isDirty,
    imgSrc,
    originalImgSrc,
    cropOpen,
    selectedImage,
    showNik,
    setShowNik,
    clearFeedback,
    handleFieldChange,
    handlePhoneChange,
    openCropDialog,
    closeCropDialog,
    handleCropComplete,
    handleResetPhoto,
    handleReset,
    handleSubmit,
    refetchProfile: fetchProfile
  }
}
