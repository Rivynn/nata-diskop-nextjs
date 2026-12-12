import fs from 'node:fs'
import path from 'node:path'

import {
  AssessmentStatus,
  AssignmentCategory,
  AssignmentCommentScope,
  AssignmentSubmissionStatus,
  ParticipantAttendanceStatus,
  PrismaClient,
  TrainingInstructorRole,
  TrainingStatus
} from '@/generated/prisma/client'

const DEMO_TRAINER_EMAIL = 'trainer@nata.com'
const DEMO_PARTICIPANT_EMAIL = 'participant@nata.com'

const SAMPLE_PDF_URL = '/api/uploads/assignments/demo-panduan-tugas.pdf'
const SAMPLE_IMAGE_URL = '/api/uploads/assignments/demo-hasil-praktik.png'

type AssignmentTemplate = {
  title: string
  description: string
  category: AssignmentCategory
  weightPercent: number
  sessionIndex: number
  isPublished?: boolean
  attachSample?: 'pdf' | 'image'
  dueOffsetDays: number
}

function loadEnvIfNeeded() {
  if (process.env.DATABASE_URL) return

  for (const fileName of ['.env.local', '.env']) {
    const filePath = path.join(process.cwd(), fileName)

    if (!fs.existsSync(filePath)) continue
    const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/)

    for (const rawLine of lines) {
      const line = rawLine.trim()

      if (!line || line.startsWith('#')) continue
      const eqIdx = line.indexOf('=')

      if (eqIdx === -1) continue
      const key = line.slice(0, eqIdx).trim()
      let val = line.slice(idxValStart(eqIdx)).trim()

      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1)
      }

      if (!process.env[key]) {
        process.env[key] = val
      }
    }
  }
}

function idxValStart(eqIdx: number) {
  return eqIdx + 1
}

function round2(n: number): number {
  return Math.round(n * 100) / 100
}

function computeGradeLabel(score: number | null, passingScore: number) {
  if (score === null) return { isPassed: false, gradeLabel: null }
  const isPassed = score >= passingScore
  const gradeLabel =
    score >= 90
      ? 'A'
      : score >= 85
        ? 'B+'
        : score >= 80
          ? 'B'
          : score >= 75
            ? 'C+'
            : score >= 70
              ? 'C'
              : score >= 60
                ? 'D'
                : 'E'

  return { isPassed, gradeLabel }
}

function computeAutoGlobalFinalScore(input: {
  effectiveTaskScore: number | null
  examScore: number | null
  practiceScore: number | null
}): number | null {
  const { effectiveTaskScore, examScore, practiceScore } = input

  if (effectiveTaskScore === null && examScore === null && practiceScore === null) return null
  if (examScore === null && practiceScore === null) return effectiveTaskScore

  const weighted =
    (effectiveTaskScore ?? 0) * 0.3 + (examScore ?? 0) * 0.3 + (practiceScore ?? 0) * 0.4

  return round2(Math.min(100, Math.max(0, weighted)))
}

function hashSeed(input: string): number {
  let h = 2166136261

  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }

  return Math.abs(h >>> 0)
}

function ensureDemoUploadFiles(): {
  pdfSize: number
  imageSize: number
} {
  const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'assignments')

  fs.mkdirSync(uploadDir, { recursive: true })

  const pdfPath = path.join(uploadDir, 'demo-panduan-tugas.pdf')

  if (!fs.existsSync(pdfPath)) {
    const minimalPdf = `%PDF-1.4
1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj
2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj
3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj
4 0 obj << /Length 96 >> stream
BT /F1 14 Tf 50 760 Td (Lembar Kerja & Panduan Tugas Pelatihan DISKOP Banjarbaru) Tj ET
endstream
endobj
5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj
xref
0 6
0000000000 65535 f 
0000000009 00000 n 
0000000058 00000 n 
0000000115 00000 n 
0000000241 00000 n 
0000000387 00000 n 
trailer << /Size 6 /Root 1 0 R >>
startxref
455
%%EOF
`

    fs.writeFileSync(pdfPath, minimalPdf, 'utf8')
  }

  const imagePath = path.join(uploadDir, 'demo-hasil-praktik.png')

  if (!fs.existsSync(imagePath)) {
    const existingLogo = path.join(
      process.cwd(),
      'public',
      'uploads',
      'chat',
      '1796899461195-j61pgy-nata-app_logo.png'
    )

    if (fs.existsSync(existingLogo)) {
      fs.copyFileSync(existingLogo, imagePath)
    } else {
      // 1x1 PNG minimal valid fallback
      const pngBase64 =
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='

      fs.writeFileSync(imagePath, Buffer.from(pngBase64, 'base64'))
    }
  }

  return {
    pdfSize: fs.statSync(pdfPath).size,
    imageSize: fs.statSync(imagePath).size
  }
}

function buildTemplatesForTraining(code: string, title: string): AssignmentTemplate[] {
  const lower = `${code} ${title}`.toLowerCase()

  if (code === 'TRN-BJB-2026-01') {
    return [
      {
        title: 'Pemetaan Alur Proses & Kebutuhan Bahan Baku UMKM',
        description:
          'Buat ringkasan diagram alur proses produksi usaha Anda beserta daftar bahan baku utama dan pemasoknya (format PDF/foto catatan kerja).',
        category: AssignmentCategory.SMALL_TASK,
        weightPercent: 15,
        sessionIndex: 0,
        attachSample: 'pdf',
        dueOffsetDays: -40
      },
      {
        title: 'Kuis Klasifikasi Biaya Tetap & Biaya Variabel',
        description:
          'Identifikasi komponen biaya operasional bulanan dan kelompokkan ke biaya tetap serta biaya variabel per unit produk.',
        category: AssignmentCategory.QUIZ,
        weightPercent: 15,
        sessionIndex: 0,
        dueOffsetDays: -35
      },
      {
        title: 'Simulasi Perhitungan HPP & Titik Impas (BEP)',
        description:
          'Unggah lembar perhitungan Harga Pokok Produksi (HPP), margin keuntungan yang disarankan, serta estimasi unit BEP bulanan.',
        category: AssignmentCategory.PRACTICE,
        weightPercent: 20,
        sessionIndex: 1,
        attachSample: 'image',
        dueOffsetDays: -28
      },
      {
        title: 'Projek Akhir: Rencana Produksi & SOP Efisiensi Usaha',
        description:
          'Susun dokumen final Rencana Produksi & Standard Operating Procedure (SOP) pengendalian mutu yang siap diterapkan di unit usaha.',
        category: AssignmentCategory.FINAL_PROJECT,
        weightPercent: 50,
        sessionIndex: 1,
        attachSample: 'pdf',
        dueOffsetDays: -20
      }
    ]
  }

  if (code === 'TRN-BJB-2026-02') {
    return [
      {
        title: 'Rekapitulasi Arus Kas Harian 7 Hari Terakhir',
        description:
          'Catat seluruh pemasukan dan pengeluaran kas usaha selama 7 hari beruntun lengkap dengan bukti transaksi.',
        category: AssignmentCategory.SMALL_TASK,
        weightPercent: 15,
        sessionIndex: 0,
        attachSample: 'pdf',
        dueOffsetDays: -5
      },
      {
        title: 'Kuis Pemisahan Keuangan Pribadi & Kas Usaha',
        description:
          'Selesaikan studi kasus pemisahan rekening usaha, penentuan gaji pemilik, dan pos dana darurat usaha mikro.',
        category: AssignmentCategory.QUIZ,
        weightPercent: 15,
        sessionIndex: 0,
        dueOffsetDays: -2
      },
      {
        title: 'Praktik Penyusunan Laporan Laba Rugi Bulanan',
        description:
          'Susun laporan laba rugi sederhana berdasarkan data penjualan dan HPP usaha selama 1 bulan berjalan (PDF atau tangkapan layar tabel).',
        category: AssignmentCategory.PRACTICE,
        weightPercent: 20,
        sessionIndex: 1,
        attachSample: 'image',
        dueOffsetDays: 3
      },
      {
        title: 'Projek Akhir: Proyeksi Arus Kas & Alokasi Modal 6 Bulan',
        description:
          'Rancang proyeksi arus kas 6 bulan ke depan termasuk rencana efisiensi biaya dan target pertumbuhan omzet minimal 15%.',
        category: AssignmentCategory.FINAL_PROJECT,
        weightPercent: 50,
        sessionIndex: 1,
        attachSample: 'pdf',
        dueOffsetDays: 10
      },
      {
        title: 'Draf Bonus: Review Kesiapan Pengajuan KUR Daerah',
        description:
          'Tugas tambahan opsional (draf persiapan instruktur sebelum dipublikasikan ke kelas).',
        category: AssignmentCategory.SMALL_TASK,
        weightPercent: 0,
        sessionIndex: 1,
        isPublished: false,
        dueOffsetDays: 14
      }
    ]
  }

  if (lower.includes('web') || lower.includes('rest api') || lower.includes('basis data')) {
    return [
      {
        title: 'Desain Skema Relasi Entitas (ERD) & Kontrak Endpoint',
        description:
          'Unggah diagram ERD serta daftar endpoint REST API (method, path, payload, status code) dalam format PDF atau gambar.',
        category: AssignmentCategory.SMALL_TASK,
        weightPercent: 15,
        sessionIndex: 0,
        attachSample: 'image',
        dueOffsetDays: -12
      },
      {
        title: 'Kuis Validasi Input, Autentikasi JWT & Keamanan Query',
        description:
          'Analisis celah validasi serta mekanisme perlindungan SQL injection dan autentikasi token pada studi kasus API.',
        category: AssignmentCategory.QUIZ,
        weightPercent: 15,
        sessionIndex: 0,
        dueOffsetDays: -8
      },
      {
        title: 'Praktik Integrasi CRUD Endpoint & Uji Postman Collection',
        description:
          'Kirimkan tangkapan layar hasil pengujian endpoint CRUD beserta ringkasan respons HTTP 200/201/400.',
        category: AssignmentCategory.PRACTICE,
        weightPercent: 20,
        sessionIndex: 1,
        attachSample: 'image',
        dueOffsetDays: -3
      },
      {
        title: 'Projek Akhir: Mini Aplikasi Web Layanan Koperasi & API',
        description:
          'Kumpulkan dokumentasi arsitektur, screenshot antarmuka akhir, dan ringkasan pengujian fitur utama aplikasi.',
        category: AssignmentCategory.FINAL_PROJECT,
        weightPercent: 50,
        sessionIndex: 1,
        attachSample: 'pdf',
        dueOffsetDays: 7
      }
    ]
  }

  if (lower.includes('keuangan') || lower.includes('akuntansi') || lower.includes('pembukuan') || lower.includes('pembiayaan')) {
    return [
      {
        title: 'Identifikasi Pos Akun & Bukti Transaksi Usaha',
        description:
          'Kelompokkan minimal 10 transaksi riil ke dalam pos aset, kewajiban, pendapatan, dan beban operasional.',
        category: AssignmentCategory.SMALL_TASK,
        weightPercent: 15,
        sessionIndex: 0,
        attachSample: 'pdf',
        dueOffsetDays: -10
      },
      {
        title: 'Kuis Analisis Rasio Keuangan & Arus Kas Dasar',
        description:
          'Jawab studi kasus mengenai margin laba bersih, perputaran persediaan, dan kesehatan kas jangka pendek.',
        category: AssignmentCategory.QUIZ,
        weightPercent: 15,
        sessionIndex: 0,
        dueOffsetDays: -6
      },
      {
        title: 'Praktik Penyusunan Neraca & Laba Rugi Sederhana',
        description:
          'Unggah hasil penyusunan laporan neraca awal dan laba rugi periode berjalan beserta catatan rekonsiliasi.',
        category: AssignmentCategory.PRACTICE,
        weightPercent: 20,
        sessionIndex: 1,
        attachSample: 'image',
        dueOffsetDays: 2
      },
      {
        title: 'Projek Akhir: Proposal Rencana Keuangan & Kesiapan Pembiayaan',
        description:
          'Susun dokumen final laporan keuangan 3 bulan terakhir dan rencana penggunaan modal kerja untuk evaluasi instruktur.',
        category: AssignmentCategory.FINAL_PROJECT,
        weightPercent: 50,
        sessionIndex: 1,
        attachSample: 'pdf',
        dueOffsetDays: 9
      }
    ]
  }

  if (lower.includes('marketing') || lower.includes('konten') || lower.includes('kemasan') || lower.includes('ekspor')) {
    return [
      {
        title: 'Audit Profil Produk, Segmentasi & Value Proposition',
        description:
          'Buat ringkasan persona pelanggan utama dan keunggulan unik produk UMKM dalam 1 halaman PDF.',
        category: AssignmentCategory.SMALL_TASK,
        weightPercent: 15,
        sessionIndex: 0,
        attachSample: 'pdf',
        dueOffsetDays: -9
      },
      {
        title: 'Kuis Strategi Kata Kunci SEO & Copywriting Penawaran',
        description:
          'Susun 5 variasi hook promosi dan kata kunci lokal yang relevan untuk produk unggulan Anda.',
        category: AssignmentCategory.QUIZ,
        weightPercent: 15,
        sessionIndex: 0,
        dueOffsetDays: -5
      },
      {
        title: 'Praktik Mockup Desain Kemasan & Konten Promosi',
        description:
          'Unggah visual desain label/kemasan atau materi konten promosi produk yang sudah mengikuti standar informasi produk.',
        category: AssignmentCategory.PRACTICE,
        weightPercent: 20,
        sessionIndex: 1,
        attachSample: 'image',
        dueOffsetDays: 3
      },
      {
        title: 'Projek Akhir: Kalender Kampanye Pemasaran 30 Hari',
        description:
          'Rancang strategi kampanye peluncuran produk lengkap dengan target konversi, kanal distribusi, dan proyeksi biaya iklan.',
        category: AssignmentCategory.FINAL_PROJECT,
        weightPercent: 50,
        sessionIndex: 1,
        attachSample: 'pdf',
        dueOffsetDays: 10
      }
    ]
  }

  if (lower.includes('k3') || lower.includes('keselamatan')) {
    return [
      {
        title: 'Observasi Potensi Bahaya di Area Kerja (HIRA Ringkas)',
        description:
          'Identifikasi minimal 5 titik potensi risiko kerja beserta tingkat keparahan dan langkah mitigasinya.',
        category: AssignmentCategory.SMALL_TASK,
        weightPercent: 15,
        sessionIndex: 0,
        attachSample: 'pdf',
        dueOffsetDays: -9
      },
      {
        title: 'Kuis Standar Penggunaan APD & Prosedur Tanggap Darurat',
        description:
          'Selesaikan evaluasi pemahaman rambu K3, jenis APAR sesuai kelas kebakaran, dan alur evakuasi.',
        category: AssignmentCategory.QUIZ,
        weightPercent: 15,
        sessionIndex: 0,
        dueOffsetDays: -5
      },
      {
        title: 'Praktik Checklist Inspeksi Harian K3 & Ergonomi',
        description:
          'Unggah hasil pengisian formulir inspeksi kelayakan peralatan serta dokumentasi foto penataan area kerja.',
        category: AssignmentCategory.PRACTICE,
        weightPercent: 20,
        sessionIndex: 1,
        attachSample: 'image',
        dueOffsetDays: 2
      },
      {
        title: 'Projek Akhir: Dokumen SOP Keselamatan Kerja Unit Usaha',
        description:
          'Susun dokumen SOP Keselamatan & Kesehatan Kerja terpadu siap tempel beserta protokol penanganan insiden.',
        category: AssignmentCategory.FINAL_PROJECT,
        weightPercent: 50,
        sessionIndex: 1,
        attachSample: 'pdf',
        dueOffsetDays: 8
      }
    ]
  }

  // Default UMKM / Kewirausahaan / Manajemen Umum
  return [
    {
      title: 'Pemetaan Masalah & Peluang Usaha di Sekitar Peserta',
      description:
        'Tuliskan analisis ringkas kondisi usaha saat ini, kendala utama operasional, dan peluang pasar lokal.',
      category: AssignmentCategory.SMALL_TASK,
      weightPercent: 15,
      sessionIndex: 0,
      attachSample: 'pdf',
      dueOffsetDays: -10
    },
    {
      title: 'Kuis Evaluasi Konsep Inti Pelatihan',
      description:
        'Jawab rangkaian pertanyaan studi kasus untuk memastikan pemahaman prinsip dasar materi sesi awal.',
      category: AssignmentCategory.QUIZ,
      weightPercent: 15,
      sessionIndex: 0,
      dueOffsetDays: -6
    },
    {
      title: 'Praktik Penyusunan Lembar Kerja Implementasi',
      description:
        'Unggah bukti penerapan konsep pelatihan pada studi kasus usaha berupa tabel kerja atau dokumentasi visual.',
      category: AssignmentCategory.PRACTICE,
      weightPercent: 20,
      sessionIndex: 1,
      attachSample: 'image',
      dueOffsetDays: 3
    },
    {
      title: 'Projek Akhir: Rencana Aksi Pengembangan Usaha 90 Hari',
      description:
        'Susun dokumen projek akhir berisi target terukur, langkah implementasi mingguan, dan indikator keberhasilan usaha.',
      category: AssignmentCategory.FINAL_PROJECT,
      weightPercent: 50,
      sessionIndex: 1,
      attachSample: 'pdf',
      dueOffsetDays: 10
    }
  ]
}

const FEEDBACK_EXCELLENT = [
  'Hasil pengerjaan sangat rapi, analisis mendalam, dan langsung dapat diaplikasikan.',
  'Struktur dokumen lengkap, perhitungan akurat, serta memenuhi seluruh rubrik penilaian.',
  'Penyajian data sistematis dan solusi yang diusulkan sangat relevan dengan kondisi usaha.'
]

const FEEDBACK_GOOD = [
  'Pekerjaan sudah baik dan sesuai arahan modul, pertahankan ketelitian pada rincian angka.',
  'Konsep utama sudah dipahami dengan baik, tambahkan ringkasan eksekutif pada tugas berikutnya.'
]

const FEEDBACK_REVISION = [
  'Mohon lengkapi rincian perhitungan biaya tetap serta lampirkan bukti pendukung yang lebih jelas.',
  'Bagian kesimpulan dan proyeksi angka masih perlu diperjelas; silakan unggah ulang versi revisi.'
]

export async function seedAssignmentsDemo(
  prisma: PrismaClient,
  options?: { adminUserId?: string }
) {
  console.log('🌱 Starting assessment & assignments demo seeding...')

  const { pdfSize, imageSize } = ensureDemoUploadFiles()

  const [adminUser, trainerUser, participantUser] = await Promise.all([
    options?.adminUserId
      ? prisma.user.findUnique({
          where: { id: options.adminUserId },
          select: { id: true, fullName: true }
        })
      : prisma.user.findFirst({
          where: { isPrimaryAdmin: true, deletedAt: null },
          select: { id: true, fullName: true }
        }),
    prisma.user.findUnique({
      where: { email: DEMO_TRAINER_EMAIL },
      select: {
        id: true,
        fullName: true,
        trainerProfile: { select: { id: true } }
      }
    }),
    prisma.user.findUnique({
      where: { email: DEMO_PARTICIPANT_EMAIL },
      select: { id: true, fullName: true }
    })
  ])

  const defaultGraderId = trainerUser?.id ?? adminUser?.id ?? null

  // Pastikan TRN-BJB-2026-01, TRN-BJB-2026-02, dan 1 pelatihan teknologi (TRG-2026-08 bila kosong instruktur)
  // terhubung ke trainer@nata.com & participant@nata.com agar akun demo langsung penuh data
  if (trainerUser?.trainerProfile?.id && participantUser) {
    const demoCodes = ['TRN-BJB-2026-01', 'TRN-BJB-2026-02', 'TRG-2026-08']

    const demoTrainings = await prisma.training.findMany({
      where: { code: { in: demoCodes }, deletedAt: null },
      select: {
        id: true,
        code: true,
        status: true,
        instructors: { select: { id: true, trainerProfileId: true } }
      }
    })

    for (const dt of demoTrainings) {
      const hasDemoTrainer = dt.instructors.some(
        i => i.trainerProfileId === trainerUser.trainerProfile!.id
      )

      if (!hasDemoTrainer && (dt.code !== 'TRG-2026-08' || dt.instructors.length === 0)) {
        await prisma.trainingInstructor.upsert({
          where: {
            trainingId_trainerProfileId: {
              trainingId: dt.id,
              trainerProfileId: trainerUser.trainerProfile.id
            }
          },
          update: { role: TrainingInstructorRole.HEAD, isLead: true },
          create: {
            trainingId: dt.id,
            trainerProfileId: trainerUser.trainerProfile.id,
            role: TrainingInstructorRole.HEAD,
            isLead: true
          }
        })
      }

      await prisma.trainingParticipant.upsert({
        where: {
          trainingId_userId: {
            trainingId: dt.id,
            userId: participantUser.id
          }
        },
        update: {},
        create: {
          trainingId: dt.id,
          userId: participantUser.id,
          attendanceStatus:
            dt.status === TrainingStatus.COMPLETED
              ? ParticipantAttendanceStatus.COMPLETED
              : ParticipantAttendanceStatus.ATTENDED
        }
      })
    }
  }

  const trainings = await prisma.training.findMany({
    where: {
      deletedAt: null,
      status: {
        in: [TrainingStatus.COMPLETED, TrainingStatus.ONGOING, TrainingStatus.OPEN]
      }
    },
    orderBy: { createdAt: 'asc' },
    include: {
      sessions: {
        orderBy: { sessionNumber: 'asc' },
        select: { id: true, sessionNumber: true, sessionDate: true }
      },
      instructors: {
        orderBy: [{ isLead: 'desc' }, { assignedAt: 'asc' }],
        select: {
          isLead: true,
          trainerProfile: { select: { userId: true } }
        }
      },
      participants: {
        include: {
          user: { select: { id: true, email: true, fullName: true } },
          sessionAttendances: { select: { status: true } }
        }
      }
    }
  })

  let totalAssignmentsUpserted = 0
  let totalSubmissionsUpserted = 0
  let totalAssessmentsSynced = 0

  const baseNow = new Date()

  for (const training of trainings) {
    const actorUserId =
      training.instructors.find(i => i.isLead)?.trainerProfile?.userId ??
      training.instructors[0]?.trainerProfile?.userId ??
      defaultGraderId

    const templates = buildTemplatesForTraining(training.code, training.title)
    const assignmentRecords: Array<{
      id: string
      title: string
      category: AssignmentCategory
      weightPercent: number
      maxScore: number
      isPublished: boolean
    }> = []

    for (const tpl of templates) {
      const targetSession =
        training.sessions[Math.min(tpl.sessionIndex, Math.max(0, training.sessions.length - 1))] ??
        null

      const dueDate = new Date(baseNow.getTime() + tpl.dueOffsetDays * 24 * 60 * 60 * 1000)
      const isPublished = tpl.isPublished !== false

      const attachmentFields =
        tpl.attachSample === 'pdf'
          ? {
              attachmentUrl: SAMPLE_PDF_URL,
              attachmentName: 'Panduan-Tugas-Pelatihan.pdf',
              attachmentMime: 'application/pdf',
              attachmentSize: pdfSize
            }
          : tpl.attachSample === 'image'
            ? {
                attachmentUrl: SAMPLE_IMAGE_URL,
                attachmentName: 'Contoh-Format-Hasil-Praktik.png',
                attachmentMime: 'image/png',
                attachmentSize: imageSize
              }
            : {
                attachmentUrl: null,
                attachmentName: null,
                attachmentMime: null,
                attachmentSize: null
              }

      const existing = await prisma.trainingAssignment.findFirst({
        where: {
          trainingId: training.id,
          title: tpl.title
        },
        select: { id: true }
      })

      const saved = existing
        ? await prisma.trainingAssignment.update({
            where: { id: existing.id },
            data: {
              sessionId: targetSession?.id ?? null,
              description: tpl.description,
              category: tpl.category,
              weightPercent: tpl.weightPercent,
              maxScore: 100,
              dueDate,
              isPublished,
              allowResubmit: true,
              ...attachmentFields,
              updatedById: actorUserId
            },
            select: {
              id: true,
              title: true,
              category: true,
              weightPercent: true,
              maxScore: true,
              isPublished: true
            }
          })
        : await prisma.trainingAssignment.create({
            data: {
              trainingId: training.id,
              sessionId: targetSession?.id ?? null,
              title: tpl.title,
              description: tpl.description,
              category: tpl.category,
              weightPercent: tpl.weightPercent,
              maxScore: 100,
              dueDate,
              isPublished,
              allowResubmit: true,
              ...attachmentFields,
              createdById: actorUserId,
              updatedById: actorUserId
            },
            select: {
              id: true,
              title: true,
              category: true,
              weightPercent: true,
              maxScore: true,
              isPublished: true
            }
          })

      assignmentRecords.push({
        id: saved.id,
        title: saved.title,
        category: saved.category,
        weightPercent: Number(saved.weightPercent),
        maxScore: saved.maxScore,
        isPublished: saved.isPublished
      })
      totalAssignmentsUpserted++
    }

    // Untuk pelatihan OPEN belum ada pengumpulan/penilaian
    if (training.status === TrainingStatus.OPEN || !training.assessmentEnabled) {
      continue
    }

    const publishedAssignments = assignmentRecords.filter(a => a.isPublished)
    const passingScore = training.passingScore ?? 75
    const totalSessions = training.sessions.length

    for (let pIdx = 0; pIdx < training.participants.length; pIdx++) {
      const participant = training.participants[pIdx]
      const isDemoParticipant = participant.user.email === DEMO_PARTICIPANT_EMAIL
      const isCompletedTraining = training.status === TrainingStatus.COMPLETED

      const weightedInputs: Array<{ id: string; weightPercent: number; maxScore: number; score: number | null }> = []

      for (let aIdx = 0; aIdx < publishedAssignments.length; aIdx++) {
        const assignment = publishedAssignments[aIdx]
        const seedVal = hashSeed(`${training.code}:${participant.user.email}:${assignment.title}`)

        let subStatus: AssignmentSubmissionStatus | null = null
        let score: number | null = null
        let notes = `Lampiran hasil pengerjaan ${assignment.title} oleh ${participant.user.fullName}.`
        let feedback: string | null = null

        if (isDemoParticipant && training.code === 'TRN-BJB-2026-01') {
          const demoScores = [90, 86, 92, 94]

          subStatus = AssignmentSubmissionStatus.GRADED
          score = demoScores[aIdx] ?? 89
          feedback = FEEDBACK_EXCELLENT[aIdx % FEEDBACK_EXCELLENT.length]
        } else if (isDemoParticipant && training.code === 'TRN-BJB-2026-02') {
          if (aIdx === 0) {
            subStatus = AssignmentSubmissionStatus.GRADED
            score = 88
            feedback = 'Catatan arus kas harian sangat rapi dan bukti pengeluaran lengkap.'
          } else if (aIdx === 1) {
            subStatus = AssignmentSubmissionStatus.GRADED
            score = 84
            feedback = 'Pemisahan kas usaha dan pribadi sudah tepat.'
          } else if (aIdx === 2) {
            subStatus = AssignmentSubmissionStatus.SUBMITTED
            score = null
            notes = 'Berikut draf laporan laba rugi bulanan saya untuk diperiksa instruktur.'
            feedback = null
          } else {
            // Projek akhir sengaja masih PENDING agar peserta demo bisa test kumpul file
            subStatus = null
          }
        } else if (isDemoParticipant) {
          subStatus = AssignmentSubmissionStatus.GRADED
          score = 85 + (aIdx % 3) * 3
          feedback = FEEDBACK_EXCELLENT[aIdx % FEEDBACK_EXCELLENT.length]
        } else if (isCompletedTraining) {
          // Pada kelas COMPLETED mayoritas peserta sudah dinilai, sebagian kecil variasi nilai
          const tier = seedVal % 10

          subStatus = AssignmentSubmissionStatus.GRADED

          if (tier <= 3) {
            score = 85 + (seedVal % 12)
            feedback = FEEDBACK_EXCELLENT[seedVal % FEEDBACK_EXCELLENT.length]
          } else if (tier <= 7) {
            score = 74 + (seedVal % 11)
            feedback = FEEDBACK_GOOD[seedVal % FEEDBACK_GOOD.length]
          } else {
            score = 58 + (seedVal % 15)
            feedback = 'Perlu peningkatan pada ketelitian analisis dan kelengkapan dokumen.'
          }
        } else {
          // Kelas ONGOING: sebar variasi status GRADED, SUBMITTED, REVISION_REQUESTED, dan PENDING
          const roll = (pIdx + aIdx * 2) % 10

          if (aIdx === publishedAssignments.length - 1 && roll >= 5) {
            subStatus = null // Belum kumpul projek akhir
          } else if (roll <= 4) {
            subStatus = AssignmentSubmissionStatus.GRADED
            score = 75 + (seedVal % 20)
            feedback =
              score >= 86
                ? FEEDBACK_EXCELLENT[seedVal % FEEDBACK_EXCELLENT.length]
                : FEEDBACK_GOOD[seedVal % FEEDBACK_GOOD.length]
          } else if (roll <= 7) {
            subStatus = AssignmentSubmissionStatus.SUBMITTED
            score = null
          } else if (roll === 8) {
            subStatus = AssignmentSubmissionStatus.REVISION_REQUESTED
            score = 62
            feedback = FEEDBACK_REVISION[seedVal % FEEDBACK_REVISION.length]
          } else {
            subStatus = null
          }
        }

        if (subStatus !== null) {
          const useImage = aIdx % 2 === 1
          const submittedAt = new Date(baseNow.getTime() - (15 - aIdx * 2) * 24 * 60 * 60 * 1000)
          const gradedAt =
            subStatus === AssignmentSubmissionStatus.GRADED ||
            subStatus === AssignmentSubmissionStatus.REVISION_REQUESTED
              ? new Date(submittedAt.getTime() + 18 * 60 * 60 * 1000)
              : null

          await prisma.trainingAssignmentSubmission.upsert({
            where: {
              assignmentId_participantId: {
                assignmentId: assignment.id,
                participantId: participant.id
              }
            },
            update: {
              notes,
              fileUrl: useImage ? SAMPLE_IMAGE_URL : SAMPLE_PDF_URL,
              fileName: useImage
                ? `tugas-${aIdx + 1}-${participant.user.fullName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`
                : `tugas-${aIdx + 1}-${participant.user.fullName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.pdf`,
              fileMime: useImage ? 'image/png' : 'application/pdf',
              fileSize: useImage ? imageSize : pdfSize,
              score,
              feedback,
              status: subStatus,
              submittedAt,
              gradedAt,
              gradedById: gradedAt ? actorUserId : null
            },
            create: {
              assignmentId: assignment.id,
              participantId: participant.id,
              notes,
              fileUrl: useImage ? SAMPLE_IMAGE_URL : SAMPLE_PDF_URL,
              fileName: useImage
                ? `tugas-${aIdx + 1}-${participant.user.fullName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`
                : `tugas-${aIdx + 1}-${participant.user.fullName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.pdf`,
              fileMime: useImage ? 'image/png' : 'application/pdf',
              fileSize: useImage ? imageSize : pdfSize,
              score,
              feedback,
              status: subStatus,
              submittedAt,
              gradedAt,
              gradedById: gradedAt ? actorUserId : null
            }
          })
          totalSubmissionsUpserted++
        }

        weightedInputs.push({
          id: assignment.id,
          weightPercent: assignment.weightPercent,
          maxScore: assignment.maxScore,
          score
        })
      }

      // Hitung akumulasi nilai tugas terbobot (persis seperti TrainingAssignmentsService)
      const totalWeight = weightedInputs.reduce((sum, x) => sum + Math.max(0, x.weightPercent), 0)
      let anyGraded = false
      let weightedSum = 0

      weightedInputs.forEach(item => {
        if (item.score !== null) anyGraded = true
        const normPct =
          totalWeight > 0
            ? (Math.max(0, item.weightPercent) / totalWeight) * 100
            : 100 / Math.max(1, weightedInputs.length)
        const normScore =
          item.score !== null
            ? item.maxScore > 0 && item.maxScore !== 100
              ? (item.score / item.maxScore) * 100
              : item.score
            : 0

        weightedSum += (normScore * normPct) / 100
      })

      const autoTaskScore = anyGraded ? round2(Math.min(100, Math.max(0, weightedSum))) : null

      // Hitung kehadiran sesi bila tersedia
      let attendanceScore = 88

      if (totalSessions > 0 && participant.sessionAttendances.length > 0) {
        const presentOrLate = participant.sessionAttendances.filter(
          a => a.status === 'PRESENT' || a.status === 'LATE'
        ).length
        const excused = participant.sessionAttendances.filter(a => a.status === 'EXCUSED').length

        attendanceScore = round2(((presentOrLate + excused * 0.5) / totalSessions) * 100)
      }

      const existingAssessment = await prisma.trainingAssessment.findUnique({
        where: {
          trainingId_participantId: {
            trainingId: training.id,
            participantId: participant.id
          }
        }
      })

      const pSeed = hashSeed(`${training.code}:${participant.user.email}:assessment`)

      // Contoh manual task score vs auto task score & manual final override pada beberapa peserta
      const showcaseManualTask =
        !isDemoParticipant && isCompletedTraining && pIdx > 0 && pIdx % 9 === 0 && autoTaskScore !== null
      const manualTaskScore = showcaseManualTask
        ? round2(Math.min(100, (autoTaskScore ?? 80) + 3))
        : null
      const effectiveTaskScore = manualTaskScore ?? autoTaskScore

      let examScore: number | null =
        existingAssessment?.examScore !== null && existingAssessment?.examScore !== undefined
          ? Number(existingAssessment.examScore)
          : null
      let practiceScore: number | null =
        existingAssessment?.practiceScore !== null &&
        existingAssessment?.practiceScore !== undefined
          ? Number(existingAssessment.practiceScore)
          : null

      if (isDemoParticipant && training.code === 'TRN-BJB-2026-01') {
        examScore = 88
        practiceScore = 93
      } else if (isDemoParticipant && training.code === 'TRN-BJB-2026-02') {
        // Kelas berjalan: ujian/praktik belum diisi penuh agar komponen tugas dominan terlihat
        examScore = null
        practiceScore = null
      } else if (isCompletedTraining) {
        if (examScore === null || examScore === 0) {
          examScore = 72 + (pSeed % 22)
        }

        if (practiceScore === null || practiceScore === 0) {
          practiceScore = 76 + ((pSeed >> 3) % 21)
        }
      } else if (pIdx % 3 === 0) {
        examScore = examScore ?? 78 + (pSeed % 16)
        practiceScore = practiceScore ?? 80 + ((pSeed >> 2) % 15)
      }

      const computedFinalScore = computeAutoGlobalFinalScore({
        effectiveTaskScore,
        examScore,
        practiceScore
      })

      // Berikan showcase Manual Pelatih pada ~15% peserta di kelas COMPLETED + TRG-2026-08 demo
      const showcaseManualFinal =
        (isDemoParticipant && training.code === 'TRG-2026-08') ||
        (!isDemoParticipant && isCompletedTraining && pIdx > 0 && pIdx % 7 === 0)

      const finalScoreSource = showcaseManualFinal && computedFinalScore !== null ? 'MANUAL' : 'AUTO'
      const manualFinalScore =
        finalScoreSource === 'MANUAL' && computedFinalScore !== null
          ? round2(Math.min(100, computedFinalScore + 4))
          : null
      const manualOverrideReason =
        finalScoreSource === 'MANUAL'
          ? 'Penyesuaian nilai akhir pelatih atas partisipasi aktif presentasi & ketuntasan praktik lapangan.'
          : null

      const finalScore =
        finalScoreSource === 'MANUAL' && manualFinalScore !== null
          ? manualFinalScore
          : computedFinalScore

      const { isPassed, gradeLabel } = computeGradeLabel(finalScore, passingScore)

      let status: AssessmentStatus = AssessmentStatus.DRAFT

      if (finalScore !== null) {
        if (isCompletedTraining || (examScore !== null && practiceScore !== null)) {
          status = isPassed
            ? AssessmentStatus.PASSED
            : finalScore >= passingScore - 10
              ? AssessmentStatus.REMEDIAL
              : AssessmentStatus.FAILED
        } else {
          status = AssessmentStatus.DRAFT
        }
      }

      const feedback =
        existingAssessment?.feedback ??
        (status === AssessmentStatus.PASSED
          ? 'Penilaian tugas terbobot dan praktik memenuhi standar kelulusan dengan baik.'
          : status === AssessmentStatus.REMEDIAL
            ? 'Sebagian komponen tugas dan evaluasi masih perlu perbaikan untuk memenuhi KKM.'
            : status === AssessmentStatus.FAILED
              ? 'Nilai akhir belum memenuhi batas kelulusan pelatihan.'
              : 'Rekap sementara berasal dari tugas terbobot yang sudah dikumpulkan dan dinilai.')

      await prisma.trainingAssessment.upsert({
        where: {
          trainingId_participantId: {
            trainingId: training.id,
            participantId: participant.id
          }
        },
        update: {
          attendanceScore,
          taskScore: effectiveTaskScore,
          autoTaskScore,
          manualTaskScore,
          examScore,
          practiceScore,
          finalScore,
          manualFinalScore,
          finalScoreSource,
          manualOverrideReason,
          gradeLabel,
          isPassed: status === AssessmentStatus.PASSED,
          status,
          feedback,
          gradedById: actorUserId,
          gradedAt: status === AssessmentStatus.DRAFT ? null : baseNow
        },
        create: {
          trainingId: training.id,
          participantId: participant.id,
          attendanceScore,
          taskScore: effectiveTaskScore,
          autoTaskScore,
          manualTaskScore,
          examScore,
          practiceScore,
          finalScore,
          manualFinalScore,
          finalScoreSource,
          manualOverrideReason,
          gradeLabel,
          isPassed: status === AssessmentStatus.PASSED,
          status,
          feedback,
          gradedById: actorUserId,
          gradedAt: status === AssessmentStatus.DRAFT ? null : baseNow
        }
      })

      totalAssessmentsSynced++
    }

    // Seed Komentar Kelas & Komentar Pribadi contoh (khusus TRN-BJB-2026-01, TRN-BJB-2026-02, TRG-2026-08)
    if (
      publishedAssignments.length > 0 &&
      (training.code === 'TRN-BJB-2026-01' ||
        training.code === 'TRN-BJB-2026-02' ||
        training.code === 'TRG-2026-08')
    ) {
      const demoPart = training.participants.find(
        p => p.user.email === DEMO_PARTICIPANT_EMAIL
      )
      const trainerAuthorId = actorUserId ?? defaultGraderId

      for (const pub of publishedAssignments) {
        const existingClassCount = await prisma.trainingAssignmentComment.count({
          where: { assignmentId: pub.id, scope: AssignmentCommentScope.CLASS }
        })

        if (existingClassCount === 0 && trainerAuthorId) {
          await prisma.trainingAssignmentComment.create({
            data: {
              assignmentId: pub.id,
              participantId: null,
              authorUserId: trainerAuthorId,
              scope: AssignmentCommentScope.CLASS,
              isReturnNote: false,
              content: `Silakan unggah berkas dalam format PDF atau foto resolusi jelas (maksimal 5 MB). Jika ada kendala teknis pada "${pub.title}", diskusikan di sini.`
            }
          })

          if (demoPart) {
            await prisma.trainingAssignmentComment.create({
              data: {
                assignmentId: pub.id,
                participantId: null,
                authorUserId: demoPart.user.id,
                scope: AssignmentCommentScope.CLASS,
                isReturnNote: false,
                content:
                  'Siap Bapak/Ibu instruktur, terima kasih atas panduannya. Format lampiran sudah sangat membantu.'
              }
            })
          }
        }
      }

      if (demoPart && trainerAuthorId && training.code === 'TRN-BJB-2026-02') {
        const firstTask = publishedAssignments[0]
        const existingPriv = await prisma.trainingAssignmentComment.count({
          where: {
            assignmentId: firstTask.id,
            participantId: demoPart.id,
            scope: AssignmentCommentScope.PRIVATE
          }
        })

        if (existingPriv === 0) {
          await prisma.trainingAssignmentComment.createMany({
            data: [
              {
                assignmentId: firstTask.id,
                participantId: demoPart.id,
                authorUserId: demoPart.user.id,
                scope: AssignmentCommentScope.PRIVATE,
                isReturnNote: false,
                content:
                  'Izin konfirmasi instruktur, apakah nota belanja harian boleh digabung dalam 1 PDF?'
              },
              {
                assignmentId: firstTask.id,
                participantId: demoPart.id,
                authorUserId: trainerAuthorId,
                scope: AssignmentCommentScope.PRIVATE,
                isReturnNote: false,
                content:
                  'Boleh sekali, gabungkan berurutan per tanggal agar mudah diperiksa. Kerja bagus!'
              }
            ]
          })
        }
      }

      // Seed return note comment for any REVISION_REQUESTED submissions in this training
      const revisionSubs = await prisma.trainingAssignmentSubmission.findMany({
        where: {
          assignmentId: { in: publishedAssignments.map(a => a.id) },
          status: AssignmentSubmissionStatus.REVISION_REQUESTED
        },
        select: {
          assignmentId: true,
          participantId: true,
          feedback: true
        }
      })

      for (const rev of revisionSubs) {
        if (!trainerAuthorId) continue
        const existsReturnNote = await prisma.trainingAssignmentComment.count({
          where: {
            assignmentId: rev.assignmentId,
            participantId: rev.participantId,
            scope: AssignmentCommentScope.PRIVATE,
            isReturnNote: true
          }
        })

        if (existsReturnNote === 0) {
          await prisma.trainingAssignmentComment.create({
            data: {
              assignmentId: rev.assignmentId,
              participantId: rev.participantId,
              authorUserId: trainerAuthorId,
              scope: AssignmentCommentScope.PRIVATE,
              isReturnNote: true,
              content:
                rev.feedback ||
                'Mohon lengkapi perhitungan biaya operasional dan unggah ulang berkas revisi.'
            }
          })
        }
      }
    }
  }

  console.log(
    `✅ Demo assignments & assessments seeded: ${totalAssignmentsUpserted} tugas, ${totalSubmissionsUpserted} pengumpulan, ${totalAssessmentsSynced} rekap penilaian (terhubung ke ${DEMO_TRAINER_EMAIL} & ${DEMO_PARTICIPANT_EMAIL}).`
  )
}

const isDirectRun =
  typeof process !== 'undefined' &&
  Array.isArray(process.argv) &&
  process.argv.some(arg =>
    arg.replace(/\\/g, '/').endsWith('prisma/seed/seed-assignments-demo.ts')
  )

if (isDirectRun) {
  loadEnvIfNeeded()
  const standalonePrisma = new PrismaClient()

  seedAssignmentsDemo(standalonePrisma)
    .then(() => {
      console.log('🎉 Assignments & assessment demo standalone seeding finished.')
    })
    .catch(err => {
      console.error('❌ Assignments & assessment demo seeding failed:', err)
      process.exit(1)
    })
    .finally(async () => {
      await standalonePrisma.$disconnect()
    })
}
