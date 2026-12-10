'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

import type { RegisterFormData } from '@/types/register'

export type UsernameCheckStatus =
  | 'idle'
  | 'checking'
  | 'available'
  | 'unavailable'

export type RegisterFieldErrors = Partial<
  Record<
    | 'username'
    | 'email'
    | 'phone'
    | 'password'
    | 'confirmPassword'
    | 'nik'
    | 'fullName'
    | 'birthPlace'
    | 'birthDate'
    | 'gender'
    | 'provinceCode'
    | 'regencyCode'
    | 'districtCode'
    | 'villageCode'
    | 'fullAddress'
    | 'postalCode'
    | 'education'
    | 'institution'
    | 'major'
    | 'graduationYear'
    | 'employmentStatus'
    | 'companyName'
    | 'position'
    | 'businessName'
    | 'businessField'
    | 'interest'
    | 'purpose'
    | 'motivation',
    string
  >
>

export type RegisteredParticipantData = {
  id: string
  publicId: string
  username: string | null
  email: string | null
  fullName: string
  participantCode: string | null
  verificationStatus: 'PENDING' | 'VERIFIED' | 'REJECTED'
}

export type RegisterSubmitResult = {
  ok: boolean
  message: string
  fieldErrors?: RegisterFieldErrors
  redirectTo?: string
  data?: RegisteredParticipantData
}

function serializeBirthDate(value: unknown): string | null {
  if (!value) return null

  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value.toISOString()
  }

  const parsed = new Date(String(value))

  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString()
}

export function useParticipantRegister() {
  const [usernameStatus, setUsernameStatus] =
    useState<UsernameCheckStatus>('idle')

  const [usernameMessage, setUsernameMessage] =
    useState<string | null>(null)

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<RegisterFieldErrors>({})

  const usernameAbortRef = useRef<AbortController | null>(null)
  const submitAbortRef = useRef<AbortController | null>(null)

  useEffect(() => {
    return () => {
      usernameAbortRef.current?.abort()
      submitAbortRef.current?.abort()
    }
  }, [])

  const resetUsernameCheck = useCallback(() => {
    usernameAbortRef.current?.abort()
    setUsernameStatus('idle')
    setUsernameMessage(null)
  }, [])

  const clearSubmitFeedback = useCallback(() => {
    setSubmitError(null)
    setSubmitSuccess(null)
    setFieldErrors({})
  }, [])

  const checkUsername = useCallback(
    async (
      rawUsername: string
    ): Promise<{
      available: boolean
      message?: string
    }> => {
      const cleanUsername = rawUsername.trim().toLowerCase()

      if (!cleanUsername) {
        setUsernameStatus('idle')
        setUsernameMessage('Username wajib diisi.')

        return { available: false, message: 'Username wajib diisi.' }
      }

      if (cleanUsername.length < 4) {
        const msg = 'Username minimal 4 karakter.'

        setUsernameStatus('unavailable')
        setUsernameMessage(msg)

        return { available: false, message: msg }
      }

      if (!/^[a-z0-9._]+$/.test(cleanUsername)) {
        const msg =
          'Username hanya boleh berisi huruf kecil, angka, titik, dan underscore.'

        setUsernameStatus('unavailable')
        setUsernameMessage(msg)

        return { available: false, message: msg }
      }

      usernameAbortRef.current?.abort()
      const controller = new AbortController()

      usernameAbortRef.current = controller

      setUsernameStatus('checking')
      setUsernameMessage(null)

      try {
        const res = await fetch(
          `/api/auth/check-username?username=${encodeURIComponent(cleanUsername)}`,
          {
            method: 'GET',
            headers: { Accept: 'application/json' },
            cache: 'no-store',
            signal: controller.signal
          }
        )

        const json = await res.json().catch(() => null)

        if (!res.ok || json?.success === false) {
          const msg =
            json?.message ||
            'Gagal memeriksa ketersediaan username ke server.'

          setUsernameStatus(res.status === 400 ? 'unavailable' : 'idle')
          setUsernameMessage(msg)

          return { available: false, message: msg }
        }

        const isAvailable = Boolean(json?.available)

        if (isAvailable) {
          const msg = json?.message || 'Username tersedia'

          setUsernameStatus('available')
          setUsernameMessage(msg)

          return { available: true, message: msg }
        }

        const unavailableMsg =
          json?.message ||
          'Username sudah digunakan. Silakan pilih username lain.'

        setUsernameStatus('unavailable')
        setUsernameMessage(unavailableMsg)

        return { available: false, message: unavailableMsg }
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') {
          return { available: false }
        }

        const msg = 'Tidak dapat terhubung ke server untuk mengecek username.'

        setUsernameStatus('idle')
        setUsernameMessage(msg)

        return { available: false, message: msg }
      }
    },
    []
  )

  const submitRegistration = useCallback(
    async (formData: RegisterFormData): Promise<RegisterSubmitResult> => {
      submitAbortRef.current?.abort()
      const controller = new AbortController()

      submitAbortRef.current = controller

      setIsSubmitting(true)
      setSubmitError(null)
      setSubmitSuccess(null)
      setFieldErrors({})

      try {
        const payload = {
          account: {
            username: formData.account.username.trim().toLowerCase(),
            email: formData.account.email.trim().toLowerCase(),
            phone: formData.account.phone.replace(/\D/g, ''),
            password: formData.account.password,
            passwordConfirmation: formData.account.passwordConfirmation
          },
          personal: {
            nik: formData.personal.nik.replace(/\D/g, ''),
            fullName: formData.personal.fullName.trim(),
            birthPlace: formData.personal.birthPlace.trim(),
            birthDate: serializeBirthDate(formData.personal.birthDate),
            gender: formData.personal.gender
          },
          profile: {
            provinceCode: formData.profile.provinceCode,
            regencyCode: formData.profile.regencyCode,
            districtCode: formData.profile.districtCode,
            villageCode: formData.profile.villageCode,
            fullAddress: formData.profile.fullAddress.trim(),
            postalCode: formData.profile.postalCode.trim(),
            education: formData.profile.education,
            institution: formData.profile.institution.trim(),
            major: formData.profile.major.trim(),
            graduationYear: formData.profile.graduationYear.trim(),
            employmentStatus: formData.profile.employmentStatus,
            companyName: formData.profile.companyName.trim(),
            position: formData.profile.position.trim(),
            businessName: formData.profile.businessName.trim(),
            businessField: formData.profile.businessField.trim()
          },
          purpose: {
            interest: formData.purpose.interest,
            purpose: formData.purpose.purpose,
            motivation: formData.purpose.motivation.trim()
          }
        }

        const res = await fetch('/api/auth/register-participant', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json'
          },
          body: JSON.stringify(payload),
          signal: controller.signal
        })

        const json = await res.json().catch(() => null)

        if (!res.ok || json?.success === false) {
          const mappedErrors = (json?.fieldErrors ?? {}) as RegisterFieldErrors
          const message =
            json?.message ||
            'Pendaftaran peserta gagal diproses. Periksa kembali data Anda.'

          setFieldErrors(mappedErrors)
          setSubmitError(message)

          return {
            ok: false,
            message,
            fieldErrors: mappedErrors
          }
        }

        const successMessage =
          json?.message ||
          'Registrasi peserta berhasil! Silakan masuk menggunakan akun Anda.'

        const redirectTo =
          typeof json?.redirectTo === 'string' && json.redirectTo.startsWith('/')
            ? json.redirectTo
            : '/auth/login'

        setSubmitSuccess(successMessage)

        return {
          ok: true,
          message: successMessage,
          redirectTo,
          data: json?.data as RegisteredParticipantData | undefined
        }
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') {
          return {
            ok: false,
            message: 'Permintaan pendaftaran dibatalkan.'
          }
        }

        const message =
          'Terjadi gangguan jaringan saat mengirim pendaftaran ke server.'

        setSubmitError(message)

        return {
          ok: false,
          message
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsSubmitting(false)
        }
      }
    },
    []
  )

  return {
    usernameStatus,
    usernameMessage,
    checkUsername,
    resetUsernameCheck,
    submitRegistration,
    isSubmitting,
    submitError,
    submitSuccess,
    fieldErrors,
    clearSubmitFeedback
  }
}
