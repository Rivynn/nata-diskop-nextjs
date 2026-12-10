export type VendorStatus = 'PENDING' | 'ACTIVE' | 'INACTIVE' | 'REJECTED'

export type MouStatus = 'DRAFT' | 'ACTIVE' | 'EXPIRED' | 'REVOKED'

export interface VendorMouDocumentType {
  id: number
  publicId: string
  vendorId: number
  mouNumber?: string | null
  status: MouStatus
  mouStartDate?: string | null
  mouEndDate?: string | null
  fileName?: string | null
  fileUrl?: string | null
  mimeType?: string | null
  fileSize?: number | null
  isCurrent: boolean
  notes?: string | null
  createdAt?: string
  updatedAt?: string
}

export interface VendorType {
  id: number
  publicId: string
  vendorCode: string
  companyName: string
  industrySector: string
  city: string
  address?: string | null
  contactPerson: string
  contactRole?: string | null
  contactEmail: string
  contactPhone: string
  logoUrl?: string | null
  logoFileName?: string | null
  status: VendorStatus
  adminNotes?: string | null
  approvedAt?: string | null
  createdAt?: string
  updatedAt: string

  // Field ringkasan MoU aktif/terkini (bisa dipetakan dari mouDocuments[0] atau respons API)
  mouNumber?: string | null
  mouStartDate?: string | null
  mouEndDate?: string | null
  mouFileName?: string | null
  mouFileUrl?: string | null
  mouStatus?: MouStatus | null
  mouDocuments?: VendorMouDocumentType[]
}

export interface VendorPayload {
  companyName: string
  industrySector: string
  city: string
  address?: string | null
  contactPerson: string
  contactRole?: string | null
  contactEmail: string
  contactPhone: string
  logoUrl?: string | null
  logoFileName?: string | null
  status: VendorStatus
  adminNotes?: string | null
  statusReason?: string | null

  // Field MoU (opsional, untuk membuat/memperbarui dokumen MoU terkini)
  mouNumber?: string | null
  mouStartDate?: string | null
  mouEndDate?: string | null
  mouFileName?: string | null
  mouFileUrl?: string | null
  mouMimeType?: string | null
  mouFileSize?: number | null
  mouStatus?: MouStatus
}
