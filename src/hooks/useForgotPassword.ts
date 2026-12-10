'use client'

import { useCallback, useState } from 'react'

type UseForgotPasswordOptions = {
  endpoint?: string
}

export type ForgotPasswordResult =
  | { ok: true; message: string }
  | { ok: false; message: string }

export function useForgotPassword(options?: UseForgotPasswordOptions) {
  const endpoint = options?.endpoint ?? '/api/auth/forgot-password'

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  const clearFeedback = useCallback(() => {
    setError(null)
    setSuccessMessage(null)
  }, [])

  const requestPasswordReset = useCallback(
    async (rawEmail: string): Promise<ForgotPasswordResult> => {
      const email = rawEmail.trim()

      setLoading(true)
      setError(null)
      setSuccessMessage(null)

      try {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email })
        })

        const json = await res.json().catch(() => null)

        if (!res.ok || json?.success === false) {
          const msg = json?.message || `Gagal memproses permintaan (${res.status}).`

          setError(msg)

          return { ok: false, message: msg }
        }

        const msg =
          json?.message ||
          'Jika email terdaftar dan aktif, instruksi reset password telah dikirimkan ke alamat email tersebut.'

        setSuccessMessage(msg)

        return { ok: true, message: msg }
      } catch (err) {
        const msg = (err as Error)?.message || 'Terjadi kesalahan jaringan. Silakan coba lagi.'

        setError(msg)

        return { ok: false, message: msg }
      } finally {
        setLoading(false)
      }
    },
    [endpoint]
  )

  return {
    loading,
    error,
    successMessage,
    clearFeedback,
    requestPasswordReset
  }
}
