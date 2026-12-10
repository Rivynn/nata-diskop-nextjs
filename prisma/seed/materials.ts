import { fakerID_ID as faker } from '@faker-js/faker'

import {
  TrainingMaterialType,
  TrainingSessionStatus,
  type PrismaClient
} from '@/generated/prisma/client'

type MaterialSeedItem = {
  order: number
  type: TrainingMaterialType
  title: string
  description?: string | null
  instructorName: string
  startTime: string
  endTime: string
}

type SessionSeedItem = {
  sessionNumber: number
  title: string
  description?: string | null
  sessionDate: Date
  location?: string | null
  status: TrainingSessionStatus
  materials: MaterialSeedItem[]
}

type TrainingMaterialSeedGroup = {
  trainingCode: string
  sessions: SessionSeedItem[]
}

const getDurationMinutes = (startTime: string, endTime: string) => {
  const [sh, sm] = startTime.split(':').map(Number)
  const [eh, em] = endTime.split(':').map(Number)

  if ([sh, sm, eh, em].some(Number.isNaN)) return 0
  return Math.max(0, eh * 60 + em - (sh * 60 + sm))
}

const BASE_MATERIAL_SEEDS: TrainingMaterialSeedGroup[] = [
  {
    trainingCode: 'TRG-2026-01',
    sessions: [
      {
        sessionNumber: 1,
        title: 'Pengenalan Aplikasi Web & Arsitektur API',
        description: 'Pembukaan kelas, alur kerja pengembangan web modern, dan perancangan REST API.',
        sessionDate: new Date('2026-08-05T08:00:00.000Z'),
        location: 'Laboratorium Komputer — Banjarbaru',
        status: TrainingSessionStatus.COMPLETED,
        materials: [
          {
            order: 1,
            type: TrainingMaterialType.TOPIC,
            title: 'Registrasi & Pembukaan',
            description: 'Pengisian daftar hadir dan orientasi kelas.',
            instructorName: 'Panitia',
            startTime: '08:00',
            endTime: '08:30'
          },
          {
            order: 2,
            type: TrainingMaterialType.TOPIC,
            title: 'Arsitektur Klien-Server & REST API',
            description: 'Konsep endpoint, HTTP method, status code, dan format JSON.',
            instructorName: 'Ahmad Fauzan',
            startTime: '08:30',
            endTime: '10:30'
          },
          {
            order: 3,
            type: TrainingMaterialType.BREAK,
            title: 'ISHOMA',
            description: 'Istirahat, sholat, dan makan siang.',
            instructorName: '-',
            startTime: '12:00',
            endTime: '13:00'
          },
          {
            order: 4,
            type: TrainingMaterialType.TOPIC,
            title: 'Praktik Penyusunan Endpoint & Validasi',
            description: 'Latihan membuat endpoint CRUD dan validasi input.',
            instructorName: 'Herman Saputra',
            startTime: '13:00',
            endTime: '15:00'
          }
        ]
      },
      {
        sessionNumber: 2,
        title: 'Basis Data Relasional & Integrasi Backend',
        description: 'Perancangan relasi tabel, query terstruktur, dan pengujian API.',
        sessionDate: new Date('2026-08-07T08:00:00.000Z'),
        location: 'Laboratorium Komputer — Banjarbaru',
        status: TrainingSessionStatus.COMPLETED,
        materials: [
          {
            order: 1,
            type: TrainingMaterialType.TOPIC,
            title: 'Perancangan Skema Relasional & Relasi Tabel',
            description: 'One-to-many, many-to-many, dan indeks dasar.',
            instructorName: 'Herman Saputra',
            startTime: '08:30',
            endTime: '10:30'
          },
          {
            order: 2,
            type: TrainingMaterialType.TOPIC,
            title: 'Review Arsitektur & Debugging API',
            description: 'Evaluasi struktur proyek peserta dan penanganan error.',
            instructorName: 'Ahmad Fauzan',
            startTime: '10:45',
            endTime: '12:00'
          }
        ]
      }
    ]
  },
  {
    trainingCode: 'TRG-2026-02',
    sessions: [
      {
        sessionNumber: 1,
        title: 'Normalisasi & Manajemen Basis Data',
        description: 'Pemodelan data terstruktur dan praktik query.',
        sessionDate: new Date('2026-08-18T08:00:00.000Z'),
        location: 'Ruang Pelatihan Vokasi Lt. 2',
        status: TrainingSessionStatus.COMPLETED,
        materials: [
          {
            order: 1,
            type: TrainingMaterialType.TOPIC,
            title: 'Normalisasi Data & Integritas Relasi',
            description: 'Menyusun struktur tabel yang rapi dan bebas duplikasi.',
            instructorName: 'Herman Saputra',
            startTime: '08:30',
            endTime: '10:30'
          },
          {
            order: 2,
            type: TrainingMaterialType.TOPIC,
            title: 'Keamanan Query & Manajemen Transaksi',
            description: 'Praktik keamanan dasar dan pengujian alur data.',
            instructorName: 'Ahmad Fauzan',
            startTime: '10:45',
            endTime: '12:30'
          }
        ]
      }
    ]
  },
  {
    trainingCode: 'TRG-2026-03',
    sessions: [
      {
        sessionNumber: 1,
        title: 'Model Bisnis & Validasi Pasar UMKM',
        description: 'Penyusunan Business Model Canvas dan pemetaan pelanggan.',
        sessionDate: new Date('2026-10-15T08:30:00.000Z'),
        location: 'Aula Inkubasi Bisnis Banjarbaru',
        status: TrainingSessionStatus.ONGOING,
        materials: [
          {
            order: 1,
            type: TrainingMaterialType.TOPIC,
            title: 'Business Model Canvas untuk UMKM',
            description: 'Memetakan nilai produk, segmen pasar, dan sumber pendapatan.',
            instructorName: 'Siti Rahma',
            startTime: '08:30',
            endTime: '10:30'
          },
          {
            order: 2,
            type: TrainingMaterialType.TOPIC,
            title: 'Struktur Biaya & Harga Pokok Usaha',
            description: 'Menghitung komponen biaya produksi dan margin usaha.',
            instructorName: 'Nadia Putri',
            startTime: '10:45',
            endTime: '12:00'
          }
        ]
      }
    ]
  }
]

export async function seedMaterials(
  prisma: PrismaClient,
  fillRemainingTrainings = true
) {
  const trainings = await prisma.training.findMany({
    where: { deletedAt: null },
    select: { id: true, code: true, title: true, startDate: true },
    orderBy: { code: 'asc' }
  })

  if (trainings.length === 0) {
    console.log('⚠️ Skipped materials seed: no trainings found')
    return
  }

  const trainingByCode = new Map(trainings.map(t => [t.code, t]))
  const seededTrainingIds = new Set<string>()
  let totalMaterialsCount = 0

  const groups: TrainingMaterialSeedGroup[] = [...BASE_MATERIAL_SEEDS]

  if (fillRemainingTrainings) {
    for (const training of trainings) {
      if (groups.some(g => g.trainingCode === training.code)) continue

      const baseDate = training.startDate ?? new Date('2026-10-01T08:00:00.000Z')
      const day2 = new Date(baseDate.getTime() + 2 * 24 * 60 * 60 * 1000)

      groups.push({
        trainingCode: training.code,
        sessions: [
          {
            sessionNumber: 1,
            title: `Sesi 1 — Pengantar ${training.title.split('—')[0].trim()}`,
            description: faker.lorem.sentence(),
            sessionDate: baseDate,
            location: 'Ruang Pelatihan Utama',
            status: TrainingSessionStatus.SCHEDULED,
            materials: [
              {
                order: 1,
                type: TrainingMaterialType.TOPIC,
                title: 'Pembukaan & Pengantar Materi',
                description: 'Pengenalan ruang lingkup dan tujuan pelatihan.',
                instructorName: 'Instruktur Utama',
                startTime: '08:30',
                endTime: '10:00'
              },
              {
                order: 2,
                type: TrainingMaterialType.TOPIC,
                title: 'Praktik & Studi Kasus Terarah',
                description: 'Latihan penerapan konsep pada kasus nyata.',
                instructorName: 'Instruktur Pendamping',
                startTime: '10:15',
                endTime: '12:00'
              }
            ]
          },
          {
            sessionNumber: 2,
            title: `Sesi 2 — Pendalaman & Evaluasi`,
            description: faker.lorem.sentence(),
            sessionDate: day2,
            location: 'Ruang Pelatihan Utama',
            status: TrainingSessionStatus.SCHEDULED,
            materials: [
              {
                order: 1,
                type: TrainingMaterialType.TOPIC,
                title: 'Review Hasil Praktik & Tanya Jawab',
                description: 'Pembahasan kendala peserta dan umpan balik.',
                instructorName: 'Instruktur Utama',
                startTime: '09:00',
                endTime: '11:00'
              }
            ]
          }
        ]
      })
    }
  }

  for (const group of groups) {
    const training = trainingByCode.get(group.trainingCode)
    if (!training) continue

    seededTrainingIds.add(training.id)

    // Bersihkan sesi lama milik pelatihan ini agar idempotent saat seed dijalankan ulang
    await prisma.trainingSession.deleteMany({
      where: { trainingId: training.id }
    })

    for (const s of group.sessions) {
      await prisma.trainingSession.create({
        data: {
          trainingId: training.id,
          sessionNumber: s.sessionNumber,
          title: s.title,
          description: s.description ?? null,
          sessionDate: s.sessionDate,
          location: s.location ?? null,
          status: s.status,
          materials: {
            create: s.materials.map(m => {
              totalMaterialsCount += 1
              return {
                order: m.order,
                type: m.type,
                title: m.title,
                description: m.description ?? null,
                instructorName: m.instructorName,
                startTime: m.startTime,
                endTime: m.endTime,
                durationMinutes: getDurationMinutes(m.startTime, m.endTime)
              }
            })
          }
        }
      })
    }
  }

  console.log(
    `✅ Seeded ${totalMaterialsCount} training materials across ${seededTrainingIds.size} trainings`
  )
}
