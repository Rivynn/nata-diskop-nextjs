import type {
  CertificateStatus,
  CertificateType
} from '@/types/apps/certificateTypes'

export type CertificateStats = {
  total: number
  issued: number
  pending: number
  revoked: number
}

export type CertificateListResponse = {
  items: CertificateType[]
  stats: CertificateStats
}

export type CertificateQueryParams = {
  status?: CertificateStatus | 'all'
  trainingId?: string
  issuedBy?: string
  search?: string
}

export function calculateCertificateStats(
  items: CertificateType[]
): CertificateStats {
  return {
    total: items.length,
    issued: items.filter(item => item.status === 'issued').length,
    pending: items.filter(item => item.status === 'pending').length,
    revoked: items.filter(item => item.status === 'revoked').length
  }
}

async function parseResponse<T>(res: Response): Promise<T> {
  const text = await res.text()
  const json = text ? JSON.parse(text) : null

  if (!res.ok) {
    const message =
      json?.message || json?.error || `Request gagal (${res.status})`
    throw new Error(message)
  }

  return (json?.data ?? json) as T
}

function buildQueryString(params?: CertificateQueryParams): string {
  if (!params) return ''
  const searchParams = new URLSearchParams()

  if (params.status && params.status !== 'all') {
    searchParams.set('status', params.status)
  }
  if (params.trainingId && params.trainingId !== 'all') {
    searchParams.set('trainingId', params.trainingId)
  }
  if (params.issuedBy && params.issuedBy !== 'all') {
    searchParams.set('issuedBy', params.issuedBy)
  }
  if (params.search?.trim()) {
    searchParams.set('search', params.search.trim())
  }

  const qs = searchParams.toString()
  return qs ? `?${qs}` : ''
}

export const certificateService = {
  async list(params?: CertificateQueryParams): Promise<CertificateListResponse> {
    const res = await fetch(`/api/certificates${buildQueryString(params)}`, {
      cache: 'no-store'
    })
    const payload = await parseResponse<
      CertificateListResponse | CertificateType[]
    >(res)

    if (Array.isArray(payload)) {
      return {
        items: payload,
        stats: calculateCertificateStats(payload)
      }
    }

    const items = Array.isArray(payload?.items) ? payload.items : []
    return {
      items,
      stats: payload?.stats ?? calculateCertificateStats(items)
    }
  },

  async issue(
    id: number | string,
    payload?: { issuedBy?: string; adminNotes?: string }
  ): Promise<CertificateType> {
    const res = await fetch(`/api/certificates/${id}/issue`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload ?? {})
    })
    return parseResponse<CertificateType>(res)
  },

  async revoke(
    id: number | string,
    reason: string
  ): Promise<CertificateType> {
    const res = await fetch(`/api/certificates/${id}/revoke`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason, adminNotes: reason })
    })
    return parseResponse<CertificateType>(res)
  },

  async updateNote(
    id: number | string,
    adminNotes: string
  ): Promise<CertificateType> {
    const res = await fetch(`/api/certificates/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ adminNotes })
    })
    return parseResponse<CertificateType>(res)
  }
}
