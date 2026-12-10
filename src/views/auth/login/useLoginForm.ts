'use client'

import { useState } from 'react'

import { useRouter } from 'next/navigation'

import { getDashboardUrlByRole } from '@/libs/role-redirect'

export type SubmitPhase = 'idle' | 'submitting' | 'redirecting'

interface ApiErrorPayload {
  message?: string
  field?: string
}

export const useLoginForm = () => {
  const router = useRouter()

  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [rememberMe, setRememberMe] = useState(false)
  const [isPasswordShown, setIsPasswordShown] = useState(false)

  const [identifierError, setIdentifierError] = useState('')
  const [passwordError, setPasswordError] = useState('')
  const [formError, setFormError] = useState('')
  const [submitPhase, setSubmitPhase] = useState<SubmitPhase>('idle')
  const [googleLoading, setGoogleLoading] = useState(false)

  const isBusy = submitPhase !== 'idle'

  const handleIdentifierChange = (value: string) => {
    setIdentifier(value)
    if (identifierError && value.trim()) setIdentifierError('')
    if (formError) setFormError('')
  }

  const handlePasswordChange = (value: string) => {
    setPassword(value)
    if (passwordError && value.trim()) setPasswordError('')
    if (formError) setFormError('')
  }

  const togglePasswordVisibility = () => setIsPasswordShown(prev => !prev)

  const validateInputs = () => {
    setIdentifierError('')
    setPasswordError('')
    setFormError('')

    if (!identifier.trim()) {
      setIdentifierError('Username, email, atau NIP wajib diisi.')
      return false
    }

    if (!password.trim()) {
      setPasswordError('Password wajib diisi.')
      return false
    }

    return true
  }

  const handleApiError = (status: number, result: ApiErrorPayload) => {
    const message = result.message || 'Kredensial tidak valid.'

    if (status === 400 || status === 401 || status === 403) {
      if (result.field === 'password') {
        setPasswordError(message)
      } else {
        setIdentifierError(message)
      }
      return
    }

    setFormError(result.message || 'Terjadi kesalahan pada server.')
  }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isBusy || !validateInputs()) return

    setSubmitPhase('submitting')

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: identifier.trim(),
          password,
          rememberMe
        })
      })

      const result = await response.json()

      if (!response.ok) {
        handleApiError(response.status, result)
        setSubmitPhase('idle')
        return
      }

      setSubmitPhase('redirecting')
      const targetUrl = result.data?.redirectTo || getDashboardUrlByRole(result.data?.roles ?? [])
      router.push(targetUrl)
      router.refresh()
    } catch {
      setFormError('Gagal terhubung ke server. Periksa koneksi Anda.')
      setSubmitPhase('idle')
    }
  }

  const handleGoogleLogin = () => {
    if (googleLoading || isBusy) return
    setGoogleLoading(true)

    setTimeout(() => {
      setGoogleLoading(false)
      console.log('Google login triggered')
    }, 1800)
  }

  return {
    identifier,
    password,
    rememberMe,
    isPasswordShown,
    identifierError,
    passwordError,
    formError,
    submitPhase,
    googleLoading,
    isBusy,
    setRememberMe,
    handleIdentifierChange,
    handlePasswordChange,
    togglePasswordVisibility,
    handleSubmit,
    handleGoogleLogin
  }
}
