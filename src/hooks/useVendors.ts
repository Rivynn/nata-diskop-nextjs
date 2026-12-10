'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

import type {
  MouStatus,
  VendorPayload,
  VendorStatus,
  VendorType
} from '@/types/apps/vendorTypes'

export type { VendorPayload }

export type VendorActionResult =
  | { ok: true; message: string; data?: VendorType | null }
  | { ok: false; message: string }

type UseVendorsOptions = {
  endpoint?: string
  initialData?: VendorType[]
}

const VALID_STATUSES = new Set<VendorStatus>(['PENDING', 'ACTIVE', 'INACTIVE', 'REJECTED'])

const normalizeStatus = (rawStatus: unknown, fallback: VendorStatus = 'PENDING'): VendorStatus => {
  if (typeof rawStatus !== 'string') return fallback
  const upper = rawStatus.trim().toUpperCase()

  return VALID_STATUSES.has(upper as VendorStatus) ? (upper as VendorStatus) : fallback
}

const normalizeVendor = (raw: any, index = 0): VendorType => {
  const id = Number(raw?.id ?? index + 1)
  const currentMou =
    Array.isArray(raw?.mouDocuments) && raw.mouDocuments.length > 0
      ? raw.mouDocuments[0]
      : null

  return {
    id,
    publicId: String(raw?.publicId ?? raw?.public_id ?? `vendor-${id}`),
    vendorCode: String(
      raw?.vendorCode ?? raw?.vendor_code ?? `VND-${String(id).padStart(3, '0')}`
    ),
    companyName: String(raw?.companyName ?? raw?.company_name ?? ''),
    industrySector: String(raw?.industrySector ?? raw?.industry_sector ?? ''),
    city: String(raw?.city ?? ''),
    address: raw?.address ?? null,
    contactPerson: String(raw?.contactPerson ?? raw?.contact_person ?? ''),
    contactRole: raw?.contactRole ?? raw?.contact_role ?? null,
    contactEmail: String(raw?.contactEmail ?? raw?.contact_email ?? ''),
    contactPhone: String(raw?.contactPhone ?? raw?.contact_phone ?? ''),
    logoUrl: raw?.logoUrl ?? raw?.logo_url ?? null,
    logoFileName: raw?.logoFileName ?? raw?.logo_file_name ?? null,
    status: normalizeStatus(raw?.status, 'PENDING'),
    adminNotes: raw?.adminNotes ?? raw?.admin_notes ?? null,
    approvedAt: raw?.approvedAt ?? raw?.approved_at ?? null,
    createdAt: raw?.createdAt ?? raw?.created_at,
    updatedAt: raw?.updatedAt ?? raw?.updated_at ?? new Date().toISOString(),
    mouNumber: raw?.mouNumber ?? raw?.mou_number ?? currentMou?.mouNumber ?? null,
    mouStartDate: raw?.mouStartDate ?? raw?.mou_start_date ?? currentMou?.mouStartDate ?? null,
    mouEndDate: raw?.mouEndDate ?? raw?.mou_end_date ?? currentMou?.mouEndDate ?? null,
    mouFileName: raw?.mouFileName ?? raw?.mou_file_name ?? currentMou?.fileName ?? null,
    mouFileUrl: raw?.mouFileUrl ?? raw?.mou_file_url ?? currentMou?.fileUrl ?? null,
    mouStatus: (raw?.mouStatus ?? raw?.mou_status ?? currentMou?.status ?? null) as MouStatus | null,
    mouDocuments: Array.isArray(raw?.mouDocuments) ? raw.mouDocuments : undefined
  }
}

export function useVendors(options?: UseVendorsOptions) {
  const endpoint = options?.endpoint ?? '/api/vendors'
  const initialDataLength = options?.initialData?.length ?? 0
  const hasInitialRef = useRef<boolean>(initialDataLength > 0)

  const [vendors, setVendors] = useState<VendorType[]>(options?.initialData ?? [])
  const [loading, setLoading] = useState<boolean>(!hasInitialRef.current)
  const [submitting, setSubmitting] = useState<boolean>(false)
  const [error, setError] = useState<string | null>(null)

  const vendorsRef = useRef<VendorType[]>(vendors)
  vendorsRef.current = vendors

  const fetchVendors = useCallback(
    async (fetchOptions?: { silent?: boolean; signal?: AbortSignal }) => {
      const isSilent = Boolean(fetchOptions?.silent)
      const signal = fetchOptions?.signal

      if (!isSilent) {
        setLoading(true)
      }
      setError(null)

      try {
        const res = await fetch(endpoint, {
          method: 'GET',
          headers: { Accept: 'application/json' },
          cache: 'no-store',
          signal
        })

        const json = await res.json().catch(() => null)

        if (!res.ok || json?.success === false) {
          throw new Error(json?.message || `Gagal memuat data perusahaan (${res.status})`)
        }

        const list = Array.isArray(json?.data) ? json.data : Array.isArray(json) ? json : []

        if (!signal?.aborted) {
          setVendors(list.map((item: any, idx: number) => normalizeVendor(item, idx)))
        }
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') return

        if (!signal?.aborted) {
          setError((err as Error)?.message || 'Terjadi kesalahan saat memuat data perusahaan.')
        }
      } finally {
        if (!signal?.aborted && !isSilent) {
          setLoading(false)
        }
      }
    },
    [endpoint]
  )

  useEffect(() => {
    const controller = new AbortController()

    fetchVendors({
      silent: hasInitialRef.current,
      signal: controller.signal
    })

    return () => controller.abort()
  }, [fetchVendors])

  const createVendor = useCallback(
    async (payload: VendorPayload): Promise<VendorActionResult> => {
      setSubmitting(true)

      try {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json'
          },
          body: JSON.stringify(payload)
        })

        const json = await res.json().catch(() => null)

        if (!res.ok || json?.success === false) {
          return {
            ok: false,
            message: json?.message || 'Gagal mendaftarkan perusahaan mitra.'
          }
        }

        const created = normalizeVendor(json?.data ?? json ?? payload, vendorsRef.current.length)

        setVendors(prev => [created, ...prev])

        return {
          ok: true,
          message:
            json?.message || `${created.companyName} (${created.vendorCode}) berhasil didaftarkan.`,
          data: created
        }
      } catch (err) {
        return {
          ok: false,
          message: (err as Error)?.message || 'Terjadi kesalahan jaringan saat menyimpan data.'
        }
      } finally {
        setSubmitting(false)
      }
    },
    [endpoint]
  )

  const updateVendor = useCallback(
    async (id: number, payload: Partial<VendorPayload>): Promise<VendorActionResult> => {
      setSubmitting(true)

      try {
        const res = await fetch(`${endpoint}/${id}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json'
          },
          body: JSON.stringify(payload)
        })

        const json = await res.json().catch(() => null)

        if (!res.ok || json?.success === false) {
          return {
            ok: false,
            message: json?.message || 'Gagal memperbarui data perusahaan.'
          }
        }

        const existing = vendorsRef.current.find(item => item.id === id)
        const updated = normalizeVendor(
          {
            ...existing,
            ...(json?.data && typeof json.data === 'object' ? json.data : {}),
            ...payload,
            id,
            updatedAt: (json?.data as any)?.updatedAt ?? new Date().toISOString()
          },
          0
        )

        setVendors(prev => prev.map(item => (item.id === id ? updated : item)))

        return {
          ok: true,
          message: json?.message || 'Data perusahaan mitra berhasil diperbarui.',
          data: updated
        }
      } catch (err) {
        return {
          ok: false,
          message: (err as Error)?.message || 'Terjadi kesalahan jaringan saat memperbarui data.'
        }
      } finally {
        setSubmitting(false)
      }
    },
    [endpoint]
  )

  const deleteVendor = useCallback(
    async (id: number): Promise<VendorActionResult> => {
      setSubmitting(true)

      try {
        const res = await fetch(`${endpoint}/${id}`, {
          method: 'DELETE',
          headers: { Accept: 'application/json' }
        })

        const json = await res.json().catch(() => null)

        if (!res.ok || json?.success === false) {
          return {
            ok: false,
            message: json?.message || 'Gagal menghapus data perusahaan.'
          }
        }

        setVendors(prev => prev.filter(item => item.id !== id))

        return {
          ok: true,
          message: json?.message || 'Data perusahaan berhasil dihapus.'
        }
      } catch (err) {
        return {
          ok: false,
          message: (err as Error)?.message || 'Terjadi kesalahan jaringan saat menghapus data.'
        }
      } finally {
        setSubmitting(false)
      }
    },
    [endpoint]
  )

  return {
    vendors,
    loading,
    submitting,
    error,
    refetch: () => fetchVendors({ silent: true }),
    createVendor,
    updateVendor,
    deleteVendor
  }
}
