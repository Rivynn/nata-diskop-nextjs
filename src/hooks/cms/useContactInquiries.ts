'use client'

import { useCallback, useEffect, useState } from 'react'

import type {
  BanPayload,
  BanTargetType,
  ContactInquiryItem,
  InquiryStatus
} from '@/views/cms/contact-inquiries/ContactInquiryTable'

type UseContactInquiriesOptions = {
  initialData?: ContactInquiryItem[]
  initialCanDelete?: boolean
  endpoint?: string
  inquiryId?: string
  autoFetch?: boolean
}

export type SubmitInquiryPayload = {
  fullName: string
  email: string
  message: string
  honeypot?: string | null
}

export type SubmitInquiryResult =
  | { ok: true; message: string; data: ContactInquiryItem | null }
  | { ok: false; message: string }

function triggerNotificationSync() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('notifications:refresh'))
  }
}

function computeLocalBanExpiresAt(duration: BanPayload['duration']): string | null {
  const nowMs = Date.now()
  switch (duration) {
    case '24H':
      return new Date(nowMs + 24 * 60 * 60 * 1000).toISOString()
    case '7D':
      return new Date(nowMs + 7 * 24 * 60 * 60 * 1000).toISOString()
    case '30D':
      return new Date(nowMs + 30 * 24 * 60 * 60 * 1000).toISOString()
    case 'PERMANENT':
    case 'NONE':
    default:
      return null
  }
}

export function useContactInquiries(options?: UseContactInquiriesOptions) {
  const endpoint = options?.endpoint ?? '/api/cms/contact-inquiries'
  const inquiryId = options?.inquiryId?.trim() || undefined
  const autoFetch = options?.autoFetch ?? true
  const hasInitial = Array.isArray(options?.initialData)

  const [inquiries, setInquiries] = useState<ContactInquiryItem[]>(options?.initialData ?? [])
  const [canDelete, setCanDelete] = useState<boolean>(Boolean(options?.initialCanDelete))
  const [loading, setLoading] = useState<boolean>(autoFetch && !hasInitial)
  const [submitting, setSubmitting] = useState<boolean>(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const fetchInquiries = useCallback(
    async (signal?: AbortSignal, overrideInquiryId?: string) => {
      setLoading(true)
      setErrorMessage(null)

      try {
        const targetId = overrideInquiryId !== undefined ? overrideInquiryId : inquiryId
        const url = targetId
          ? `${endpoint}?id=${encodeURIComponent(targetId)}`
          : endpoint

        const res = await fetch(url, {
          method: 'GET',
          cache: 'no-store',
          signal
        })

        const json = await res.json().catch(() => null)

        if (!res.ok || json?.success === false) {
          throw new Error(json?.message || `Gagal memuat pesan masuk (${res.status})`)
        }

        const list: ContactInquiryItem[] = Array.isArray(json?.data) ? json.data : []

        setInquiries(list)
        setCanDelete(Boolean(json?.canDelete))
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') return
        setErrorMessage((err as Error)?.message || 'Terjadi kesalahan saat memuat pesan masuk.')
      } finally {
        if (!signal?.aborted) {
          setLoading(false)
        }
      }
    },
    [endpoint, inquiryId]
  )

  useEffect(() => {
    if (!autoFetch || hasInitial) return

    const controller = new AbortController()
    void fetchInquiries(controller.signal)

    return () => controller.abort()
  }, [autoFetch, hasInitial, fetchInquiries])

  const submitInquiry = useCallback(
    async (payload: SubmitInquiryPayload): Promise<SubmitInquiryResult> => {
      setSubmitting(true)

      try {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        })

        const json = await res.json().catch(() => null)

        if (!res.ok || json?.success === false) {
          return {
            ok: false,
            message: json?.message || 'Gagal mengirim pesan.'
          }
        }

        const createdItem: ContactInquiryItem | null = json?.data ?? null

        if (createdItem) {
          setInquiries(prev => [createdItem, ...prev])
        }

        triggerNotificationSync()

        return {
          ok: true,
          message: json?.message || 'Pesan Anda berhasil dikirim. Tim DISKOP akan menindaklanjutinya.',
          data: createdItem
        }
      } catch (err) {
        return {
          ok: false,
          message: (err as Error)?.message || 'Terjadi kesalahan saat mengirim pesan.'
        }
      } finally {
        setSubmitting(false)
      }
    },
    [endpoint]
  )

  const patchInquiry = useCallback(
    async (
      id: string,
      payload: { status?: InquiryStatus; adminNotes?: string | null }
    ): Promise<{ ok: boolean; message: string }> => {
      try {
        const res = await fetch(`${endpoint}/${encodeURIComponent(id)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        })

        const json = await res.json().catch(() => null)

        if (!res.ok || json?.success === false) {
          return {
            ok: false,
            message: json?.message || 'Gagal memperbarui status atau catatan pesan.'
          }
        }

        const updatedItem: ContactInquiryItem | null = json?.data ?? null

        setInquiries(prev =>
          prev.map(item =>
            item.id === id
              ? updatedItem
                ? { ...item, ...updatedItem }
                : {
                  ...item,
                  ...(payload.status ? { status: payload.status } : {}),
                  ...(payload.adminNotes !== undefined ? { adminNotes: payload.adminNotes } : {}),
                  updatedAt: new Date().toISOString()
                }
              : item
          )
        )

        triggerNotificationSync()

        return { ok: true, message: json?.message || 'Perubahan berhasil disimpan.' }
      } catch (err) {
        return {
          ok: false,
          message: (err as Error)?.message || 'Terjadi kesalahan jaringan.'
        }
      }
    },
    [endpoint]
  )

  const markAsSpam = useCallback(
    async (item: ContactInquiryItem): Promise<{ ok: boolean; message: string }> => {
      try {
        const res = await fetch(`${endpoint}/${encodeURIComponent(item.id)}/spam`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: item.email, ipAddress: item.ipAddress ?? null })
        })

        if (res.status === 404 || res.status === 405) {
          return patchInquiry(item.id, { status: 'SPAM' })
        }

        const json = await res.json().catch(() => null)

        if (!res.ok || json?.success === false) {
          return {
            ok: false,
            message: json?.message || 'Gagal menandai pesan sebagai spam.'
          }
        }

        setInquiries(prev =>
          prev.map(row =>
            row.id === item.id
              ? {
                ...row,
                ...(json?.data ?? {}),
                status: 'SPAM',
                updatedAt: new Date().toISOString()
              }
              : row
          )
        )

        triggerNotificationSync()

        return { ok: true, message: json?.message || 'Pesan ditandai sebagai spam.' }
      } catch (err) {
        return {
          ok: false,
          message: (err as Error)?.message || 'Terjadi kesalahan jaringan.'
        }
      }
    },
    [endpoint, patchInquiry]
  )

  const banSender = useCallback(
    async (
      item: ContactInquiryItem,
      payload: BanPayload
    ): Promise<{ ok: boolean; message: string }> => {
      try {
        const res = await fetch(`${endpoint}/ban`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            inquiryId: item.id,
            target: payload.target,
            email: payload.email ?? item.email,
            ipAddress: payload.ipAddress ?? item.ipAddress ?? null,
            duration: payload.duration,
            reason: payload.reason ?? null
          })
        })

        const json = await res.json().catch(() => null)

        if (!res.ok || json?.success === false) {
          return {
            ok: false,
            message: json?.message || 'Gagal memblokir pengirim.'
          }
        }

        const fallbackExpiresAt = computeLocalBanExpiresAt(payload.duration)
        const expiresAt: string | null =
          json?.data?.expiresAt !== undefined ? json.data.expiresAt : fallbackExpiresAt

        setInquiries(prev =>
          prev.map(row =>
            row.id === item.id
              ? {
                ...row,
                status: 'SPAM',
                isBanned: true,
                bannedEmail:
                  payload.target === 'EMAIL' || payload.target === 'BOTH'
                    ? true
                    : row.bannedEmail,
                bannedIp:
                  payload.target === 'IP' || payload.target === 'BOTH' ? true : row.bannedIp,
                banExpiresAt: expiresAt,
                updatedAt: new Date().toISOString()
              }
              : row
          )
        )

        triggerNotificationSync()

        return { ok: true, message: json?.message || 'Pengirim berhasil diblokir.' }
      } catch (err) {
        return {
          ok: false,
          message: (err as Error)?.message || 'Terjadi kesalahan jaringan.'
        }
      }
    },
    [endpoint]
  )

  const unbanSender = useCallback(
    async (
      item: ContactInquiryItem,
      target: BanTargetType
    ): Promise<{ ok: boolean; message: string }> => {
      try {
        const res = await fetch(`${endpoint}/unban`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            inquiryId: item.id,
            target,
            email: item.email,
            ipAddress: item.ipAddress ?? null
          })
        })

        const json = await res.json().catch(() => null)

        if (!res.ok || json?.success === false) {
          return {
            ok: false,
            message: json?.message || 'Gagal membuka blokir pengirim.'
          }
        }

        setInquiries(prev =>
          prev.map(row =>
            row.id === item.id
              ? {
                ...row,
                isBanned: false,
                bannedEmail: target === 'EMAIL' || target === 'BOTH' ? false : row.bannedEmail,
                bannedIp: target === 'IP' || target === 'BOTH' ? false : row.bannedIp,
                banExpiresAt: null,
                updatedAt: new Date().toISOString()
              }
              : row
          )
        )

        triggerNotificationSync()

        return { ok: true, message: json?.message || 'Blokir pengirim berhasil dibuka.' }
      } catch (err) {
        return {
          ok: false,
          message: (err as Error)?.message || 'Terjadi kesalahan jaringan.'
        }
      }
    },
    [endpoint]
  )

  const resetInquiry = useCallback(
    async (id: string): Promise<{ ok: boolean; message: string }> => {
      return patchInquiry(id, {
        status: 'NEW',
        adminNotes: null
      })
    },
    [patchInquiry]
  )

  const deleteInquiry = useCallback(
    async (id: string): Promise<{ ok: boolean; message: string }> => {
      try {
        const res = await fetch(`${endpoint}/${encodeURIComponent(id)}`, {
          method: 'DELETE'
        })

        const json = await res.json().catch(() => null)

        if (!res.ok || json?.success === false) {
          return {
            ok: false,
            message: json?.message || 'Gagal menghapus pesan masuk.'
          }
        }

        setInquiries(prev => prev.filter(item => item.id !== id))
        triggerNotificationSync()

        return { ok: true, message: json?.message || 'Pesan masuk berhasil dihapus.' }
      } catch (err) {
        return {
          ok: false,
          message: (err as Error)?.message || 'Terjadi kesalahan jaringan.'
        }
      }
    },
    [endpoint]
  )

  return {
    inquiries,
    setInquiries,
    canDelete,
    loading,
    submitting,
    errorMessage,
    refetchInquiries: (overrideId?: string) => fetchInquiries(undefined, overrideId),
    submitInquiry,
    patchInquiry,
    markAsSpam,
    banSender,
    unbanSender,
    resetInquiry,
    deleteInquiry
  }
}
