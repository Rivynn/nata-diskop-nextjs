import { Prisma, type MouStatus, type VendorStatus } from '@/generated/prisma'
import { prisma } from '@/libs/prisma'
import type { VendorPayload, VendorType } from '@/types/apps/vendorTypes'

export const VALID_VENDOR_STATUSES = new Set<VendorStatus>([
  'PENDING',
  'ACTIVE',
  'INACTIVE',
  'REJECTED'
])

const VALID_MOU_STATUSES = new Set<MouStatus>(['DRAFT', 'ACTIVE', 'EXPIRED', 'REVOKED'])

export class VendorServiceError extends Error {
  statusCode: number

  constructor(message: string, statusCode = 400) {
    super(message)
    this.name = 'VendorServiceError'
    this.statusCode = statusCode
  }
}

export type VendorListQuery = {
  search?: string
  status?: string
  sector?: string
}

const parseOptionalDate = (value?: string | null): Date | null => {
  if (!value || typeof value !== 'string') return null
  const trimmed = value.trim()
  if (!trimmed) return null
  const parsed = new Date(trimmed)

  return Number.isNaN(parsed.getTime()) ? null : parsed
}

const normalizeVendorStatus = (status?: string | null, fallback: VendorStatus = 'PENDING'): VendorStatus => {
  if (!status) return fallback
  const upper = status.trim().toUpperCase()

  return VALID_VENDOR_STATUSES.has(upper as VendorStatus) ? (upper as VendorStatus) : fallback
}

const normalizeMouStatus = (status: string | undefined | null, vendorStatus: VendorStatus): MouStatus => {
  if (status) {
    const upper = status.trim().toUpperCase()
    if (VALID_MOU_STATUSES.has(upper as MouStatus)) {
      return upper as MouStatus
    }
  }

  return vendorStatus === 'ACTIVE' ? 'ACTIVE' : 'DRAFT'
}

const formatVendorDto = (vendor: any): VendorType => {
  const currentMou =
    Array.isArray(vendor.mouDocuments) && vendor.mouDocuments.length > 0
      ? vendor.mouDocuments[0]
      : null

  return {
    id: vendor.id,
    publicId: vendor.publicId,
    vendorCode: vendor.vendorCode,
    companyName: vendor.companyName,
    industrySector: vendor.industrySector,
    city: vendor.city,
    address: vendor.address ?? null,
    contactPerson: vendor.contactPerson,
    contactRole: vendor.contactRole ?? null,
    contactEmail: vendor.contactEmail,
    contactPhone: vendor.contactPhone,
    logoUrl: vendor.logoUrl ?? null,
    logoFileName: vendor.logoFileName ?? null,
    status: vendor.status,
    adminNotes: vendor.adminNotes ?? null,
    approvedAt: vendor.approvedAt ? vendor.approvedAt.toISOString() : null,
    createdAt: vendor.createdAt ? vendor.createdAt.toISOString() : undefined,
    updatedAt: vendor.updatedAt ? vendor.updatedAt.toISOString() : new Date().toISOString(),
    mouNumber: currentMou?.mouNumber ?? null,
    mouStartDate: currentMou?.mouStartDate ? currentMou.mouStartDate.toISOString() : null,
    mouEndDate: currentMou?.mouEndDate ? currentMou.mouEndDate.toISOString() : null,
    mouFileName: currentMou?.fileName ?? null,
    mouFileUrl: currentMou?.fileUrl ?? null,
    mouStatus: currentMou?.status ?? null,
    mouDocuments: vendor.mouDocuments ?? []
  }
}

const generateNextVendorCode = async (tx: Prisma.TransactionClient): Promise<string> => {
  const latest = await tx.vendor.findFirst({
    orderBy: { id: 'desc' },
    select: { id: true }
  })

  let counter = (latest?.id ?? 0) + 1
  let code = `VND-${String(counter).padStart(3, '0')}`

  while (await tx.vendor.findUnique({ where: { vendorCode: code }, select: { id: true } })) {
    counter += 1
    code = `VND-${String(counter).padStart(3, '0')}`
  }

  return code
}

const findVendorRecord = async (tx: Prisma.TransactionClient | typeof prisma, idParam: string) => {
  const numericId = Number(idParam)
  const isValidNumericId = Number.isInteger(numericId) && numericId > 0

  return tx.vendor.findFirst({
    where: {
      deletedAt: null,
      OR: [...(isValidNumericId ? [{ id: numericId }] : []), { publicId: idParam }]
    },
    include: {
      mouDocuments: {
        where: { deletedAt: null, isCurrent: true },
        orderBy: { id: 'desc' },
        take: 1
      }
    }
  })
}

export const vendorService = {
  async listVendors(query: VendorListQuery = {}): Promise<VendorType[]> {
    const search = (query.search ?? '').trim()
    const statusParam = (query.status ?? '').trim().toUpperCase()
    const sector = (query.sector ?? '').trim()

    const where: Prisma.VendorWhereInput = {
      deletedAt: null
    }

    if (statusParam && statusParam !== 'ALL') {
      if (!VALID_VENDOR_STATUSES.has(statusParam as VendorStatus)) {
        throw new VendorServiceError('Filter status vendor tidak valid.', 400)
      }
      where.status = statusParam as VendorStatus
    }

    if (sector && sector !== 'ALL') {
      where.industrySector = sector
    }

    if (search) {
      where.OR = [
        { vendorCode: { contains: search } },
        { companyName: { contains: search } },
        { industrySector: { contains: search } },
        { city: { contains: search } },
        { contactPerson: { contains: search } },
        { contactEmail: { contains: search } },
        { contactPhone: { contains: search } }
      ]
    }

    const rows = await prisma.vendor.findMany({
      where,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      include: {
        mouDocuments: {
          where: { deletedAt: null, isCurrent: true },
          orderBy: { id: 'desc' },
          take: 1
        }
      }
    })

    return rows.map(formatVendorDto)
  },

  async getVendorById(idParam: string): Promise<VendorType> {
    const record = await findVendorRecord(prisma, idParam)

    if (!record) {
      throw new VendorServiceError('Data perusahaan mitra tidak ditemukan.', 404)
    }

    return formatVendorDto(record)
  },

  async createVendor(input: VendorPayload, actorId?: string | null): Promise<VendorType> {
    const companyName = String(input.companyName ?? '').trim()
    const industrySector = String(input.industrySector ?? '').trim()
    const city = String(input.city ?? '').trim()
    const contactPerson = String(input.contactPerson ?? '').trim()
    const contactEmail = String(input.contactEmail ?? '').trim()
    const contactPhone = String(input.contactPhone ?? '').trim()

    if (!companyName || !industrySector || !city || !contactPerson || !contactEmail || !contactPhone) {
      throw new VendorServiceError(
        'Nama perusahaan, bidang usaha, kota, dan kontak penanggung jawab wajib diisi.',
        400
      )
    }

    const status = normalizeVendorStatus(input.status, 'PENDING')
    const mouNumber = input.mouNumber ? String(input.mouNumber).trim() || null : null
    const mouStartDate = parseOptionalDate(input.mouStartDate)
    const mouEndDate = parseOptionalDate(input.mouEndDate)
    const mouFileName = input.mouFileName ? String(input.mouFileName).trim() || null : null
    const mouFileUrl = input.mouFileUrl ? String(input.mouFileUrl).trim() || null : null
    const hasMouData = Boolean(mouNumber || mouStartDate || mouEndDate || mouFileName || mouFileUrl)
    const mouStatus = normalizeMouStatus(input.mouStatus, status)

    const created = await prisma.$transaction(async tx => {
      const vendorCode = await generateNextVendorCode(tx)
      const now = new Date()

      const vendor = await tx.vendor.create({
        data: {
          vendorCode,
          companyName,
          industrySector,
          city,
          address: input.address ? String(input.address).trim() || null : null,
          contactPerson,
          contactRole: input.contactRole ? String(input.contactRole).trim() || null : null,
          contactEmail,
          contactPhone,
          logoUrl: input.logoUrl ? String(input.logoUrl).trim() || null : null,
          logoFileName: input.logoFileName ? String(input.logoFileName).trim() || null : null,
          status,
          adminNotes: input.adminNotes ? String(input.adminNotes).trim() || null : null,
          approvedAt: status === 'ACTIVE' ? now : null,
          createdById: actorId ?? null,
          updatedById: actorId ?? null,
          approvedById: status === 'ACTIVE' ? (actorId ?? null) : null
        }
      })

      if (hasMouData) {
        await tx.vendorMouDocument.create({
          data: {
            vendorId: vendor.id,
            mouNumber,
            status: mouStatus,
            mouStartDate,
            mouEndDate,
            fileName: mouFileName,
            fileUrl: mouFileUrl,
            mimeType: input.mouMimeType ?? null,
            fileSize: typeof input.mouFileSize === 'number' ? input.mouFileSize : null,
            isCurrent: true,
            notes: input.adminNotes ? String(input.adminNotes).trim() || null : null,
            uploadedById: actorId ?? null,
            updatedById: actorId ?? null
          }
        })
      }

      await tx.vendorStatusHistory.create({
        data: {
          vendorId: vendor.id,
          fromStatus: null,
          toStatus: status,
          reason: input.statusReason
            ? String(input.statusReason).trim()
            : 'Pendaftaran awal perusahaan mitra',
          changedById: actorId ?? null
        }
      })

      await tx.activityLog.create({
        data: {
          userId: actorId ?? null,
          action: 'CREATE',
          auditAction: 'CREATE',
          module: 'VENDOR',
          activity: `Mendaftarkan perusahaan mitra ${vendor.companyName}`,
          description: `Menambahkan vendor ${vendor.vendorCode} (${vendor.companyName}) dengan status ${vendor.status}.`,
          targetType: 'Vendor',
          targetId: String(vendor.id),
          targetName: vendor.companyName,
          newValues: {
            vendorCode: vendor.vendorCode,
            companyName: vendor.companyName,
            status: vendor.status
          }
        }
      })

      return findVendorRecord(tx, String(vendor.id))
    })

    if (!created) {
      throw new VendorServiceError('Gagal mengambil data perusahaan setelah disimpan.', 500)
    }

    return formatVendorDto(created)
  },

  async updateVendor(
    idParam: string,
    input: Partial<VendorPayload>,
    actorId?: string | null
  ): Promise<{ vendor: VendorType; statusChanged: boolean }> {
    const existing = await findVendorRecord(prisma, idParam)

    if (!existing) {
      throw new VendorServiceError('Data perusahaan mitra tidak ditemukan.', 404)
    }

    const nextStatus = input.status ? normalizeVendorStatus(input.status, existing.status) : existing.status
    const statusChanged = nextStatus !== existing.status
    const now = new Date()

    const updated = await prisma.$transaction(async tx => {
      const updateData: Prisma.VendorUpdateInput = {
        ...(input.companyName !== undefined
          ? { companyName: String(input.companyName).trim() }
          : {}),
        ...(input.industrySector !== undefined
          ? { industrySector: String(input.industrySector).trim() }
          : {}),
        ...(input.city !== undefined ? { city: String(input.city).trim() } : {}),
        ...(input.address !== undefined
          ? { address: input.address ? String(input.address).trim() : null }
          : {}),
        ...(input.contactPerson !== undefined
          ? { contactPerson: String(input.contactPerson).trim() }
          : {}),
        ...(input.contactRole !== undefined
          ? { contactRole: input.contactRole ? String(input.contactRole).trim() : null }
          : {}),
        ...(input.contactEmail !== undefined
          ? { contactEmail: String(input.contactEmail).trim() }
          : {}),
        ...(input.contactPhone !== undefined
          ? { contactPhone: String(input.contactPhone).trim() }
          : {}),
        ...(input.logoUrl !== undefined
          ? { logoUrl: input.logoUrl ? String(input.logoUrl).trim() : null }
          : {}),
        ...(input.logoFileName !== undefined
          ? { logoFileName: input.logoFileName ? String(input.logoFileName).trim() : null }
          : {}),
        ...(input.adminNotes !== undefined
          ? { adminNotes: input.adminNotes ? String(input.adminNotes).trim() : null }
          : {}),
        status: nextStatus,
        updatedById: actorId ?? null,
        ...(nextStatus === 'ACTIVE' && !existing.approvedAt
          ? { approvedAt: now, approvedById: actorId ?? null }
          : {})
      }

      await tx.vendor.update({
        where: { id: existing.id },
        data: updateData
      })

      const hasMouField =
        input.mouNumber !== undefined ||
        input.mouStartDate !== undefined ||
        input.mouEndDate !== undefined ||
        input.mouFileName !== undefined ||
        input.mouFileUrl !== undefined

      if (hasMouField) {
        const currentMou = existing.mouDocuments?.[0]
        const mouNumber =
          input.mouNumber !== undefined
            ? input.mouNumber
              ? String(input.mouNumber).trim()
              : null
            : (currentMou?.mouNumber ?? null)
        const mouStartDate =
          input.mouStartDate !== undefined
            ? parseOptionalDate(input.mouStartDate)
            : (currentMou?.mouStartDate ?? null)
        const mouEndDate =
          input.mouEndDate !== undefined
            ? parseOptionalDate(input.mouEndDate)
            : (currentMou?.mouEndDate ?? null)
        const mouFileName =
          input.mouFileName !== undefined
            ? input.mouFileName
              ? String(input.mouFileName).trim()
              : null
            : (currentMou?.fileName ?? null)
        const mouFileUrl =
          input.mouFileUrl !== undefined
            ? input.mouFileUrl
              ? String(input.mouFileUrl).trim()
              : null
            : (currentMou?.fileUrl ?? null)

        if (currentMou) {
          await tx.vendorMouDocument.update({
            where: { id: currentMou.id },
            data: {
              mouNumber,
              mouStartDate,
              mouEndDate,
              fileName: mouFileName,
              fileUrl: mouFileUrl,
              updatedById: actorId ?? null
            }
          })
        } else if (mouNumber || mouStartDate || mouEndDate || mouFileName || mouFileUrl) {
          await tx.vendorMouDocument.create({
            data: {
              vendorId: existing.id,
              mouNumber,
              mouStartDate,
              mouEndDate,
              fileName: mouFileName,
              fileUrl: mouFileUrl,
              status: normalizeMouStatus(input.mouStatus, nextStatus),
              isCurrent: true,
              uploadedById: actorId ?? null,
              updatedById: actorId ?? null
            }
          })
        }
      }

      if (statusChanged) {
        await tx.vendorStatusHistory.create({
          data: {
            vendorId: existing.id,
            fromStatus: existing.status,
            toStatus: nextStatus,
            reason: input.statusReason
              ? String(input.statusReason).trim()
              : input.adminNotes
                ? String(input.adminNotes).trim()
                : `Perubahan status dari ${existing.status} ke ${nextStatus}`,
            changedById: actorId ?? null
          }
        })
      }

      await tx.activityLog.create({
        data: {
          userId: actorId ?? null,
          action: statusChanged ? 'STATUS_CHANGE' : 'UPDATE',
          auditAction: statusChanged ? 'STATUS_CHANGE' : 'UPDATE',
          module: 'VENDOR',
          activity: `Memperbarui data perusahaan ${existing.companyName}`,
          description: statusChanged
            ? `Status ${existing.vendorCode} diubah dari ${existing.status} menjadi ${nextStatus}.`
            : `Memperbarui profil/catatan ${existing.vendorCode} (${existing.companyName}).`,
          targetType: 'Vendor',
          targetId: String(existing.id),
          targetName: existing.companyName,
          oldValues: { status: existing.status, adminNotes: existing.adminNotes },
          newValues: { status: nextStatus, adminNotes: input.adminNotes ?? existing.adminNotes }
        }
      })

      return findVendorRecord(tx, String(existing.id))
    })

    if (!updated) {
      throw new VendorServiceError('Gagal memuat data perusahaan setelah diperbarui.', 500)
    }

    return {
      vendor: formatVendorDto(updated),
      statusChanged
    }
  },

  async softDeleteVendor(idParam: string, actorId?: string | null): Promise<VendorType> {
    const existing = await findVendorRecord(prisma, idParam)

    if (!existing) {
      throw new VendorServiceError('Data perusahaan mitra tidak ditemukan.', 404)
    }

    await prisma.$transaction(async tx => {
      await tx.vendor.update({
        where: { id: existing.id },
        data: {
          deletedAt: new Date(),
          deletedById: actorId ?? null
        }
      })

      await tx.activityLog.create({
        data: {
          userId: actorId ?? null,
          action: 'DELETE',
          auditAction: 'DELETE',
          module: 'VENDOR',
          activity: `Menghapus perusahaan mitra ${existing.companyName}`,
          description: `Soft-delete vendor ${existing.vendorCode} (${existing.companyName}).`,
          targetType: 'Vendor',
          targetId: String(existing.id),
          targetName: existing.companyName
        }
      })
    })

    return formatVendorDto(existing)
  }
}
