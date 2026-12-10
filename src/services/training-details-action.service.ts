export type ManualParticipantPayload = {
  mode?: 'existing' | 'create'
  userId?: string
  fullName: string
  email?: string
  phone?: string
  password?: string
  institution?: string
  notes?: string
}

export type CertificateSettingsPayload = {
  available: boolean
  issuer?: string
  note?: string
  passingScore?: number
}

export type PartnerSettingsPayload = {
  isCollaborative: boolean
  vendorId?: number | null
  partnerId?: number | string | null
  companyName?: string
  collaborationType?: string
  description?: string
  companyWebsite?: string
}

export type SessionMaterialItem = {
  id: string
  sessionId?: string
  sessionTitle?: string
  title: string
  description?: string
  instructorName?: string
  instructorId?: string | null
  startTime: string
  endTime: string
}

type ApiResponse<T = unknown> = {
  success?: boolean
  message?: string
  data?: T
}

const requestJson = async <T>(
  url: string,
  init: RequestInit
): Promise<ApiResponse<T>> => {
  const res = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init.headers ?? {})
    }
  })

  const payload = (await res.json().catch(() => null)) as ApiResponse<T> | null

  if (!res.ok) {
    throw new Error(payload?.message || `Permintaan gagal (${res.status}).`)
  }

  return payload ?? { success: true }
}

const patchDetailEndpoint = async (
  trainingId: string,
  body: Record<string, unknown>
) => {
  return requestJson(`/api/admin/trainings/${encodeURIComponent(trainingId)}/detail`, {
    method: 'PATCH',
    body: JSON.stringify(body)
  })
}

export const trainingDetailActionsService = {
  async addManualParticipant(
    trainingId: string,
    payload: ManualParticipantPayload
  ) {
    return requestJson(
      `/api/admin/trainings/${encodeURIComponent(trainingId)}/participants`,
      {
        method: 'POST',
        body: JSON.stringify(payload)
      }
    )
  },

  async updateOutcomes(trainingId: string, outcomes: string[]) {
    return patchDetailEndpoint(trainingId, {
      action: 'update_outcomes',
      outcomes
    })
  },

  async updateInstructors(trainingId: string, speakerIds: string[]) {
    return patchDetailEndpoint(trainingId, {
      action: 'update_instructors',
      speakerIds
    })
  },

  async updateMaterials(
    trainingId: string,
    materials: SessionMaterialItem[]
  ) {
    return patchDetailEndpoint(trainingId, {
      action: 'update_materials',
      materials
    })
  },

  async updateCertificate(
    trainingId: string,
    certificate: CertificateSettingsPayload
  ) {
    return patchDetailEndpoint(trainingId, {
      action: 'update_certificate_settings',
      certificate
    })
  },

  async updatePartner(trainingId: string, partner: PartnerSettingsPayload) {
    const resolvedVendorId =
      partner.vendorId ??
      (partner.partnerId != null ? Number(partner.partnerId) : null)

    return patchDetailEndpoint(trainingId, {
      action: 'update_partner',
      partner: {
        ...partner,
        vendorId:
          resolvedVendorId && Number.isFinite(resolvedVendorId)
            ? resolvedVendorId
            : null
      }
    })
  }
}
