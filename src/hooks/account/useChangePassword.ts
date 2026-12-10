import { useCallback, useState } from 'react'
import type { FormEvent } from 'react'

import { INITIAL_PASSWORD_FORM, PASSWORD_API } from '@/types/password'
import type { PasswordForm, PasswordFormErrors } from '@/types/password'

type ChangePasswordResponse = {
  success?: boolean
  message?: string
  errors?: Record<string, string[]>
}

const validateClientForm = (values: PasswordForm): PasswordFormErrors => {
  const nextErrors: PasswordFormErrors = {}

  if (!values.currentPassword) {
    nextErrors.currentPassword = 'Kata sandi saat ini wajib diisi.'
  }

  if (!values.newPassword) {
    nextErrors.newPassword = 'Kata sandi baru wajib diisi.'
  } else if (values.newPassword.length < 8) {
    nextErrors.newPassword = 'Kata sandi baru minimal 8 karakter.'
  } else if (!/[a-z]/.test(values.newPassword) || !/[A-Z]/.test(values.newPassword)) {
    nextErrors.newPassword = 'Kata sandi baru harus mengandung huruf besar dan huruf kecil.'
  } else if (!/[\d\W_]/.test(values.newPassword)) {
    nextErrors.newPassword = 'Kata sandi baru harus mengandung angka atau karakter khusus.'
  } else if (values.currentPassword && values.newPassword === values.currentPassword) {
    nextErrors.newPassword = 'Kata sandi baru harus berbeda dari kata sandi saat ini.'
  }

  if (!values.confirmPassword) {
    nextErrors.confirmPassword = 'Konfirmasi kata sandi baru wajib diisi.'
  } else if (values.confirmPassword !== values.newPassword) {
    nextErrors.confirmPassword = 'Konfirmasi kata sandi tidak cocok dengan kata sandi baru.'
  }

  return nextErrors
}

const mapServerErrors = (json: ChangePasswordResponse): PasswordFormErrors => {
  const mapped: PasswordFormErrors = {}

  if (json.errors?.currentPassword?.[0]) {
    mapped.currentPassword = json.errors.currentPassword[0]
  }

  if (json.errors?.newPassword?.[0]) {
    mapped.newPassword = json.errors.newPassword[0]
  }

  if (json.errors?.confirmPassword?.[0]) {
    mapped.confirmPassword = json.errors.confirmPassword[0]
  }

  const hasFieldError = Boolean(mapped.currentPassword || mapped.newPassword || mapped.confirmPassword)

  if (!hasFieldError && json.message) {
    const lower = json.message.toLowerCase()

    if (lower.includes('konfirmasi')) {
      mapped.confirmPassword = json.message
    } else if (lower.includes('baru') || lower.includes('sandi baru')) {
      mapped.newPassword = json.message
    } else {
      mapped.currentPassword = json.message
    }
  }

  return mapped
}

export const useChangePassword = () => {
  const [formData, setFormData] = useState<PasswordForm>(INITIAL_PASSWORD_FORM)
  const [errors, setErrors] = useState<PasswordFormErrors>({})
  const [formError, setFormError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleChange = useCallback((field: keyof PasswordForm, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }))
    setErrors(prev => {
      const next = { ...prev }

      delete next[field]

      return next
    })
    setFormError('')
    setSuccessMessage('')
  }, [])

  const handleReset = useCallback(() => {
    setFormData(INITIAL_PASSWORD_FORM)
    setErrors({})
    setFormError('')
    setSuccessMessage('')
  }, [])

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setFormError('')
    setSuccessMessage('')

    const clientErrors = validateClientForm(formData)

    setErrors(clientErrors)

    if (Object.keys(clientErrors).length > 0) {
      return
    }

    setIsSubmitting(true)

    try {
      const response = await fetch(PASSWORD_API, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json'
        },
        body: JSON.stringify(formData)
      })

      const contentType = response.headers.get('content-type') || ''

      if (!contentType.includes('application/json')) {
        throw new Error(`Respons tidak valid (${response.status}).`)
      }

      const json = (await response.json()) as ChangePasswordResponse

      if (!response.ok || json.success === false) {
        const serverErrors = mapServerErrors(json)

        if (Object.keys(serverErrors).length > 0) {
          setErrors(serverErrors)

          return
        }

        throw new Error(json.message || 'Gagal memperbarui kata sandi.')
      }

      setFormData(INITIAL_PASSWORD_FORM)
      setErrors({})
      setSuccessMessage(json.message || 'Kata sandi berhasil diperbarui.')
    } catch (err) {
      const fallbackMsg = err instanceof Error ? err.message : 'Gagal memperbarui kata sandi.'

      setErrors({ currentPassword: fallbackMsg })
      setFormError(fallbackMsg)
    } finally {
      setIsSubmitting(false)
    }
  }

  return {
    formData,
    errors,
    formError,
    successMessage,
    isSubmitting,
    handleChange,
    handleReset,
    handleSubmit
  }
}
