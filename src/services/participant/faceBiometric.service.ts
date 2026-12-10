import { prisma } from '@/libs/prisma'
import { euclideanDistance, findBestMatch } from '@/libs/face/matching'
import { ActivityLogService } from '@/services/activity-log.service'
import { NotificationService } from '@/services/notification.service'

const DESCRIPTOR_DIMENSION = 128
const MIN_REGISTERED_POSES = 3
const MAX_REGISTERED_POSES = 10
export const FACE_MATCH_THRESHOLD = 0.48

export type FaceBiometricStatusDTO = {
  hasRegisteredFace: boolean
  isActive: boolean
  sampleCount: number
  enrollmentCount: number
  poseLabels: string[]
  modelVersion: string | null
  registeredAt: string | null
  updatedAt: string | null
  lastMatchedAt: string | null
  descriptors: number[][]
}

function normalizeVector(raw: unknown): number[] | null {
  if (!Array.isArray(raw) || raw.length !== DESCRIPTOR_DIMENSION) return null
  const out: number[] = []
  let normSq = 0

  for (const item of raw) {
    const num = Number(item)
    if (!Number.isFinite(num)) return null
    out.push(num)
    normSq += num * num
  }

  const norm = Math.sqrt(normSq)
  if (norm <= 1e-6) return null
  return out.map(v => Number((v / norm).toFixed(6)))
}

function parseStoredDescriptors(raw: unknown): number[][] {
  if (!Array.isArray(raw)) return []
  return raw.map(normalizeVector).filter((v): v is number[] => Boolean(v))
}

function parsePoseLabels(raw: unknown): string[] {
  if (!Array.isArray(raw)) return []
  return raw.map(item => String(item ?? '').trim()).filter(Boolean)
}

export const FaceBiometricService = {
  async getStatus(userId: string): Promise<FaceBiometricStatusDTO> {
    const record = await prisma.userFaceBiometric.findUnique({
      where: { userId }
    })

    if (!record || !record.isActive) {
      return {
        hasRegisteredFace: false,
        isActive: false,
        sampleCount: 0,
        enrollmentCount: record?.enrollmentCount ?? 0,
        poseLabels: [],
        modelVersion: null,
        registeredAt: null,
        updatedAt: null,
        lastMatchedAt: null,
        descriptors: []
      }
    }

    const descriptors = parseStoredDescriptors(record.descriptors)

    return {
      hasRegisteredFace: descriptors.length > 0,
      isActive: record.isActive,
      sampleCount: descriptors.length,
      enrollmentCount: record.enrollmentCount,
      poseLabels: parsePoseLabels(record.poseLabels),
      modelVersion: record.modelVersion,
      registeredAt: record.registeredAt.toISOString(),
      updatedAt: record.updatedAt.toISOString(),
      lastMatchedAt: record.lastMatchedAt ? record.lastMatchedAt.toISOString() : null,
      descriptors
    }
  },

  async registerOrUpdate(
    userId: string,
    input: {
      descriptors: unknown
      poseLabels?: unknown
    }
  ) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, fullName: true, email: true, isActive: true, deletedAt: true }
    })

    if (!user || !user.isActive || user.deletedAt) {
      return {
        success: false as const,
        statusCode: 404,
        message: 'Akun peserta tidak ditemukan.'
      }
    }

    const rawList = Array.isArray(input.descriptors) ? input.descriptors : []
    const validDescriptors = rawList
      .slice(0, MAX_REGISTERED_POSES)
      .map(normalizeVector)
      .filter((v): v is number[] => Boolean(v))

    if (validDescriptors.length < MIN_REGISTERED_POSES) {
      return {
        success: false as const,
        statusCode: 400,
        message: `Minimal ${MIN_REGISTERED_POSES} sampel wajah berkualitas tinggi diperlukan untuk registrasi.`
      }
    }

    // Validasi bahwa sampel bukan duplikat identik (harus berasal dari pengambilan pose nyata)
    let identicalPairs = 0
    for (let i = 1; i < validDescriptors.length; i++) {
      if (euclideanDistance(validDescriptors[0], validDescriptors[i]) < 0.0005) {
        identicalPairs += 1
      }
    }
    if (identicalPairs === validDescriptors.length - 1) {
      return {
        success: false as const,
        statusCode: 400,
        message: 'Sampel wajah terlalu identik. Pastikan mengikuti panduan pose kamera secara alami.'
      }
    }

    const poseLabels = Array.isArray(input.poseLabels)
      ? input.poseLabels.slice(0, validDescriptors.length).map(v => String(v ?? '').trim())
      : []

    const existing = await prisma.userFaceBiometric.findUnique({
      where: { userId },
      select: { id: true, enrollmentCount: true }
    })

    const now = new Date()

    const saved = await prisma.userFaceBiometric.upsert({
      where: { userId },
      create: {
        userId,
        descriptors: validDescriptors,
        poseLabels,
        sampleCount: validDescriptors.length,
        enrollmentCount: 1,
        isActive: true,
        registeredAt: now
      },
      update: {
        descriptors: validDescriptors,
        poseLabels,
        sampleCount: validDescriptors.length,
        enrollmentCount: (existing?.enrollmentCount ?? 0) + 1,
        isActive: true
      }
    })

    const isReRegistration = Boolean(existing)

    void Promise.allSettled([
      ActivityLogService.record({
        userId,
        actorName: user.fullName,
        activity: isReRegistration ? 'Daftar Ulang Biometrik Wajah' : 'Registrasi Biometrik Wajah',
        action: isReRegistration ? 'update' : 'create',
        module: 'PARTICIPANT_FACE_BIOMETRIC',
        description: `Peserta ${user.fullName} ${isReRegistration ? 'memperbarui' : 'mendaftarkan'} ${validDescriptors.length} sampel pose Face ID.`,
        targetType: 'UserFaceBiometric',
        targetId: saved.id,
        targetName: user.fullName
      }),
      NotificationService.create({
        scope: 'USER',
        userId,
        category: 'SECURITY',
        title: isReRegistration ? 'Data Wajah Diperbarui' : 'Registrasi Wajah Berhasil',
        subtitle: `Face ID (${validDescriptors.length} pose) siap digunakan sebagai opsi absensi cepat pada sesi pelatihan.`,
        href: '/participant/account/settings?tab=faceId',
        avatarIcon: 'tabler-face-id',
        avatarColor: 'success'
      })
    ])

    const status = await this.getStatus(userId)
    return {
      success: true as const,
      statusCode: 200,
      message: isReRegistration
        ? 'Data wajah berhasil diperbarui.'
        : 'Registrasi wajah berhasil disimpan.',
      data: status
    }
  },

  async deleteBiometric(userId: string) {
    const existing = await prisma.userFaceBiometric.findUnique({
      where: { userId },
      select: { id: true }
    })

    if (!existing) {
      return {
        success: true as const,
        statusCode: 200,
        message: 'Tidak ada data wajah tersimpan.'
      }
    }

    await prisma.userFaceBiometric.delete({
      where: { userId }
    })

    void ActivityLogService.record({
      userId,
      activity: 'Menghapus Biometrik Wajah',
      action: 'delete',
      module: 'PARTICIPANT_FACE_BIOMETRIC',
      description: 'Peserta menghapus data registrasi Face ID dari profil.',
      targetType: 'UserFaceBiometric',
      targetId: existing.id
    })

    return {
      success: true as const,
      statusCode: 200,
      message: 'Data wajah berhasil dihapus.'
    }
  },

  async verifyAndMatchForUser(userId: string, rawProbes: unknown) {
    const record = await prisma.userFaceBiometric.findUnique({
      where: { userId }
    })

    if (!record || !record.isActive) {
      return {
        success: false as const,
        statusCode: 400,
        message: 'Kamu belum mendaftarkan data wajah (Face ID) di profil.'
      }
    }

    const stored = parseStoredDescriptors(record.descriptors)
    if (!stored.length) {
      return {
        success: false as const,
        statusCode: 400,
        message: 'Data wajah tersimpan tidak valid. Silakan daftar ulang wajah di profil.'
      }
    }

    const probeListRaw =
      Array.isArray(rawProbes) && Array.isArray(rawProbes[0])
        ? rawProbes
        : Array.isArray(rawProbes)
          ? [rawProbes]
          : []

    const probes = probeListRaw
      .slice(0, 5)
      .map(normalizeVector)
      .filter((v): v is number[] => Boolean(v))

    if (!probes.length) {
      return {
        success: false as const,
        statusCode: 400,
        message: 'Sampel wajah dari kamera tidak valid.'
      }
    }

    // Evaluasi seluruh frame probe terhadap seluruh pose terdaftar
    const results = probes.map(probe => findBestMatch(probe, stored, FACE_MATCH_THRESHOLD))
    const best = results.reduce((acc, cur) => (cur.distance < acc.distance ? cur : acc), results[0])

    // Jika ada >= 2 frame probe, minimal separuh harus cukup konsisten (<= threshold + 0.04)
    const consistentCount = results.filter(r => r.distance <= FACE_MATCH_THRESHOLD + 0.04).length
    const isConsistent = probes.length === 1 ? best.matched : best.matched && consistentCount >= Math.ceil(probes.length / 2)

    if (!isConsistent) {
      return {
        success: false as const,
        statusCode: 401,
        message: `Wajah belum cocok (kecocokan ${best.confidence}%, jarak ${best.distance}). Hadapkan wajah lurus ke kamera dengan pencahayaan cukup.`
      }
    }

    await prisma.userFaceBiometric.update({
      where: { userId },
      data: { lastMatchedAt: new Date() }
    })

    return {
      success: true as const,
      statusCode: 200,
      data: {
        matched: true,
        distance: best.distance,
        confidence: best.confidence
      }
    }
  }
}
