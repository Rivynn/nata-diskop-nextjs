import fs from 'node:fs'
import path from 'node:path'

import {
  PrismaClient,
  QuizArenaStatus,
  QuizCategory,
  QuizLanguage,
  QuizQuestionModePolicy,
  QuizQuestionOrder,
  QuizQuestionScope,
  QuizQuestionType,
  QuizRoomMessageKind,
  QuizRoomStatus,
  type Prisma
} from '@/generated/prisma/client'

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
      let val = line.slice(eqIdx + 1).trim()
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1)
      }
      if (!process.env[key]) process.env[key] = val
    }
  }
}

type GlobalTemplateSeed = {
  title: string
  type: QuizQuestionType
  language: QuizLanguage
  prompt: string
  clue?: string | null
  points: number
  timerSeconds?: number | null
  optionsJson?: unknown
  rubricJson?: unknown
}

const SKETCH_CONCEPTS: Array<{
  word: string
  lang: QuizLanguage
  cat: string
  prompt: string
  clue: string
  variants?: string[]
}> = [
  { word: 'rantai pasok', lang: 'ID', cat: 'Logistik', prompt: 'Gambar alur barang dari pemasok, produksi, hingga pembeli!', clue: '2 kata manajemen distribusi', variants: ['supply chain'] },
  { word: 'arus kas', lang: 'ID', cat: 'Keuangan', prompt: 'Gambar uang masuk dan uang keluar kas toko!', clue: '2 kata keluar masuk uang', variants: ['cash flow'] },
  { word: 'laba bersih', lang: 'ID', cat: 'Keuangan', prompt: 'Gambar hasil untung setelah dipotong biaya operasional!', clue: '2 kata keuntungan akhir', variants: ['net profit'] },
  { word: 'titik impas', lang: 'ID', cat: 'Keuangan', prompt: 'Gambar timbangan seimbang antara modal dan penjualan!', clue: 'Singkatan terkenalnya BEP', variants: ['break even point', 'bep'] },
  { word: 'modal kerja', lang: 'ID', cat: 'Keuangan', prompt: 'Gambar dana harian untuk belanja bahan baku dan produksi!', clue: '2 kata biaya putaran usaha', variants: ['working capital'] },
  { word: 'target pasar', lang: 'ID', cat: 'Pemasaran', prompt: 'Gambar panah membidik kelompok pembeli potensial!', clue: '2 kata segmen pembeli', variants: ['target market'] },
  { word: 'kemasan produk', lang: 'ID', cat: 'Produksi', prompt: 'Gambar kotak atau botol berlabel menarik siap jual!', clue: '2 kata pembungkus barang', variants: ['packaging'] },
  { word: 'koperasi digital', lang: 'ID', cat: 'Kelembagaan', prompt: 'Gambar gedung simpan pinjam terhubung smartphone!', clue: 'Usaha bersama berbasis aplikasi', variants: ['koperasi'] },
  { word: 'nota transaksi', lang: 'ID', cat: 'Administrasi', prompt: 'Gambar struk bukti pembelian pelanggan di kasir!', clue: '2 kata bukti bayar', variants: ['struk', 'invoice'] },
  { word: 'laporan neraca', lang: 'ID', cat: 'Akuntansi', prompt: 'Gambar tabel aset di kiri dan kewajiban modal di kanan!', clue: '2 kata posisi keuangan', variants: ['balance sheet'] },
  { word: 'katalog produk', lang: 'ID', cat: 'Pemasaran', prompt: 'Gambar buku atau layar daftar barang beserta harganya!', clue: '2 kata daftar barang dagangan', variants: ['product catalog'] },
  { word: 'promosi online', lang: 'ID', cat: 'Pemasaran', prompt: 'Gambar megafon keluar dari HP menarik banyak pembeli!', clue: '2 kata iklan internet', variants: ['digital marketing'] },
  { word: 'audit stok', lang: 'ID', cat: 'Gudang', prompt: 'Gambar petugas memegang papan ceklis menghitung kardus gudang!', clue: '2 kata periksa persediaan', variants: ['stock opname'] },
  { word: 'dana darurat', lang: 'ID', cat: 'Keuangan', prompt: 'Gambar celengan berlogo kotak P3K untuk kondisi mendesak!', clue: '2 kata tabungan cadangan', variants: ['emergency fund'] },
  { word: 'riset pasar', lang: 'ID', cat: 'Strategi', prompt: 'Gambar kaca pembesar memeriksa grafik tren pembeli!', clue: '2 kata survei kebutuhan pasar', variants: ['market research'] },
  { word: 'cash flow', lang: 'EN', cat: 'Finance', prompt: 'Draw money flowing in and out of a small business wallet!', clue: '2 English words: incoming & outgoing money', variants: ['arus kas'] },
  { word: 'supply chain', lang: 'EN', cat: 'Operations', prompt: 'Draw factory, delivery truck, warehouse, and customer!', clue: '2 English words: logistics pipeline', variants: ['rantai pasok'] },
  { word: 'profit margin', lang: 'EN', cat: 'Finance', prompt: 'Draw price tag minus cost arrow showing leftover profit slice!', clue: '2 English words: percentage gain', variants: ['margin laba'] },
  { word: 'digital marketing', lang: 'EN', cat: 'Marketing', prompt: 'Draw social media icons, megaphone, and shopping cart!', clue: '2 English words: online promotion', variants: ['pemasaran digital'] },
  { word: 'customer service', lang: 'EN', cat: 'Service', prompt: 'Draw friendly staff with headset helping a smiling buyer!', clue: '2 English words: buyer support', variants: ['layanan pelanggan'] },
  { word: 'quality control', lang: 'EN', cat: 'Production', prompt: 'Draw magnifying glass checking finished items with green checkmarks!', clue: '2 English words: product inspection', variants: ['kendali mutu'] },
  { word: 'inventory', lang: 'EN', cat: 'Warehouse', prompt: 'Draw shelves stacked neatly with numbered boxes!', clue: '1 English word for stored stock goods', variants: ['persediaan', 'stok barang'] },
  { word: 'brand identity', lang: 'EN', cat: 'Branding', prompt: 'Draw recognizable logo badge, signature color palette, and slogan!', clue: '2 English words: visual reputation', variants: ['identitas merek'] },
  { word: 'business plan', lang: 'EN', cat: 'Strategy', prompt: 'Draw blueprint document with roadmap arrows and growth chart!', clue: '2 English words: company roadmap', variants: ['rencana bisnis'] },
  { word: 'sales funnel', lang: 'EN', cat: 'Sales', prompt: 'Draw wide funnel catching leads at top and coins at bottom!', clue: '2 English words: conversion stages', variants: ['corong penjualan'] },
  { word: 'invoice', lang: 'EN', cat: 'Billing', prompt: 'Draw formal payment bill paper with total amount due!', clue: '1 English word for billing bill', variants: ['faktur', 'tagihan'] },
  { word: 'packaging', lang: 'EN', cat: 'Production', prompt: 'Draw shipping box with tape, fragile icon, and sticker label!', clue: '1 English word for wrapping product', variants: ['kemasan'] },
  { word: 'e-commerce', lang: 'EN', cat: 'Digital', prompt: 'Draw laptop screen displaying storefront and delivery parcel!', clue: 'Online buying and selling platform', variants: ['toko online', 'ecommerce'] },
  { word: 'negotiation', lang: 'EN', cat: 'Communication', prompt: 'Draw two people shaking hands between speech bubbles with prices!', clue: '1 English word for deal agreement discussion', variants: ['negosiasi'] },
  { word: 'entrepreneur', lang: 'EN', cat: 'Mindset', prompt: 'Draw innovator with lightbulb idea launching a new shop!', clue: '1 English word for business founder', variants: ['wirausaha'] }
]

const GLOBAL_TEMPLATES: GlobalTemplateSeed[] = [
  // 1. MULTIPLE_CHOICE (PG Cepat — tanpa brand eksternal)
  {
    title: 'PG Cepat: Prinsip Pemisahan Kas Usaha',
    type: QuizQuestionType.MULTIPLE_CHOICE,
    language: QuizLanguage.ID,
    prompt: 'Mengapa pelaku UMKM wajib memisahkan rekening keuangan pribadi dan rekening kas usaha?',
    clue: 'Berhubungan dengan transparansi arus kas dan perhitungan laba sebenarnya.',
    points: 100,
    timerSeconds: 25,
    optionsJson: {
      choices: [
        {
          id: 'mc-1',
          text: 'Agar arus kas, margin keuntungan, dan kesehatan bisnis mudah dilacak',
          isCorrect: true,
          color: '#EA5455'
        },
        {
          id: 'mc-2',
          text: 'Supaya bebas dari kewajiban membuat laporan transaksi harian',
          isCorrect: false,
          color: '#28C76F'
        },
        {
          id: 'mc-3',
          text: 'Agar modal pribadi dapat dipakai belanja konsumtif setiap saat',
          isCorrect: false,
          color: '#FF9F43'
        },
        {
          id: 'mc-4',
          text: 'Untuk menaikkan harga jual secara otomatis tanpa menghitung HPP',
          isCorrect: false,
          color: '#00CFE8'
        }
      ]
    }
  },
  {
    title: 'PG Cepat: Komponen Utama HPP',
    type: QuizQuestionType.MULTIPLE_CHOICE,
    language: QuizLanguage.ID,
    prompt: 'Manakah komponen biaya yang termasuk langsung dalam perhitungan Harga Pokok Produksi (HPP)?',
    clue: 'Biaya yang melekat pada proses pembuatan barang.',
    points: 100,
    timerSeconds: 25,
    optionsJson: {
      choices: [
        {
          id: 'mc2-1',
          text: 'Bahan baku langsung, tenaga kerja produksi, dan overhead pabrik',
          isCorrect: true,
          color: '#EA5455'
        },
        {
          id: 'mc2-2',
          text: 'Biaya liburan keluarga pemilik usaha',
          isCorrect: false,
          color: '#28C76F'
        },
        {
          id: 'mc2-3',
          text: 'Pembelian kendaraan pribadi yang tidak dipakai operasional',
          isCorrect: false,
          color: '#FF9F43'
        },
        {
          id: 'mc2-4',
          text: 'Denda keterlambatan pribadi pemilik',
          isCorrect: false,
          color: '#00CFE8'
        }
      ]
    }
  },
  {
    title: 'PG Cepat: Indikator Titik Impas (BEP)',
    type: QuizQuestionType.MULTIPLE_CHOICE,
    language: QuizLanguage.ID,
    prompt: 'Apa kondisi keuangan yang terjadi tepat ketika sebuah usaha mencapai Break-Even Point (BEP)?',
    clue: 'Bandingkan Total Pendapatan dengan Total Biaya.',
    points: 100,
    timerSeconds: 25,
    optionsJson: {
      choices: [
        {
          id: 'mc3-1',
          text: 'Total pendapatan tepat sama dengan total biaya (laba = 0)',
          isCorrect: true,
          color: '#EA5455'
        },
        {
          id: 'mc3-2',
          text: 'Usaha mengalami kerugian sebesar seluruh biaya tetap',
          isCorrect: false,
          color: '#28C76F'
        },
        {
          id: 'mc3-3',
          text: 'Laba bersih sudah mencapai 100% dari omzet',
          isCorrect: false,
          color: '#FF9F43'
        },
        {
          id: 'mc3-4',
          text: 'Persediaan barang di gudang habis seluruhnya',
          isCorrect: false,
          color: '#00CFE8'
        }
      ]
    }
  },

  // 2. ESSAY AUTO-SCORE
  {
    title: 'Essay Auto-Score: Strategi Efisiensi HPP UMKM',
    type: QuizQuestionType.ESSAY,
    language: QuizLanguage.ID,
    prompt:
      'Jelaskan langkah konkret yang dapat dilakukan pelaku UMKM untuk menekan Harga Pokok Produksi (HPP) tanpa menurunkan kualitas produk!',
    clue: 'Sertakan poin bahan baku, pemasok, efisiensi, biaya, atau pengurangan limbah (waste).',
    points: 150,
    timerSeconds: null,
    rubricJson: {
      keywords: [
        { id: 'kw-1', phrase: 'bahan baku', weightPoints: 40, matchMode: 'CONTAINS' },
        { id: 'kw-2', phrase: 'pemasok', weightPoints: 30, matchMode: 'CONTAINS' },
        { id: 'kw-3', phrase: 'efisiensi', weightPoints: 30, matchMode: 'CONTAINS' },
        { id: 'kw-4', phrase: 'biaya', weightPoints: 25, matchMode: 'CONTAINS' },
        { id: 'kw-5', phrase: 'limbah', weightPoints: 25, matchMode: 'CONTAINS' }
      ],
      sampleAnswer:
        'Menjalin kontrak dengan pemasok bahan baku terpercaya, melakukan pembelian grosir, meningkatkan efisiensi proses kerja agar mengurangi limbah produksi, serta menekan biaya overhead.',
      manualReviewThreshold: 65
    }
  },
  {
    title: 'Essay Auto-Score: Manfaat Arus Kas Harian',
    type: QuizQuestionType.ESSAY,
    language: QuizLanguage.ID,
    prompt:
      'Mengapa pencatatan arus kas masuk dan keluar setiap hari sangat krusial bagi keberlangsungan usaha kecil?',
    clue: 'Sebutkan likuiditas, modal, kebocoran, atau pengambilan keputusan.',
    points: 150,
    timerSeconds: null,
    rubricJson: {
      keywords: [
        { id: 'kw2-1', phrase: 'arus kas', weightPoints: 35, matchMode: 'CONTAINS' },
        { id: 'kw2-2', phrase: 'kebocoran', weightPoints: 30, matchMode: 'CONTAINS' },
        { id: 'kw2-3', phrase: 'modal', weightPoints: 30, matchMode: 'CONTAINS' },
        { id: 'kw2-4', phrase: 'keputusan', weightPoints: 30, matchMode: 'CONTAINS' },
        { id: 'kw2-5', phrase: 'laba', weightPoints: 25, matchMode: 'CONTAINS' }
      ],
      sampleAnswer:
        'Pencatatan arus kas harian membantu mendeteksi kebocoran biaya, menjaga ketersediaan modal kerja, mengetahui posisi laba aktual, dan memudahkan pengambilan keputusan belanja stok.',
      manualReviewThreshold: 65
    }
  },

  // 3. WORD_BLANK (Wajib Lowercase!)
  {
    title: 'Tebak Huruf EN: co_n___',
    type: QuizQuestionType.WORD_BLANK,
    language: QuizLanguage.EN,
    prompt: 'Istilah bahasa Inggris untuk persetujuan resmi pelanggan/mitra sebelum transaksi:',
    clue: 'Diawali "co" dan berakhiran "t" (7 huruf kecil).',
    points: 100,
    timerSeconds: 30,
    optionsJson: {
      pattern: 'co_n___',
      answer: 'consent',
      acceptedVariants: ['consents']
    }
  },
  {
    title: 'Tebak Huruf ID: ko__r_s_',
    type: QuizQuestionType.WORD_BLANK,
    language: QuizLanguage.ID,
    prompt: 'Soko guru perekonomian Indonesia berlandaskan asas kekeluargaan:',
    clue: 'Lembaga simpan pinjam & usaha bersama masyarakat.',
    points: 100,
    timerSeconds: 30,
    optionsJson: {
      pattern: 'ko__r_s_',
      answer: 'koperasi',
      acceptedVariants: ['koperasi simpan pinjam']
    }
  },
  {
    title: 'Tebak Huruf EN: in_o__e',
    type: QuizQuestionType.WORD_BLANK,
    language: QuizLanguage.EN,
    prompt: 'Dokumen tagihan pembayaran resmi dalam transaksi bisnis:',
    clue: 'Sering dikirim ke klien berisi rincian harga & total.',
    points: 100,
    timerSeconds: 30,
    optionsJson: {
      pattern: 'in_o__e',
      answer: 'invoice',
      acceptedVariants: ['invoices']
    }
  },

  // 4. CARD_FLIP (Latihan Ingatan)
  {
    title: 'Card Flip Memori: Break-Even Point (BEP)',
    type: QuizQuestionType.CARD_FLIP,
    language: QuizLanguage.EN,
    prompt: 'Latih ingatan Anda mengenai istilah titik impas usaha, balik kartu untuk mengecek jawaban!',
    clue: 'Total Revenue = Total Cost',
    points: 100,
    optionsJson: {
      frontText: 'What is Break-Even Point (BEP)?',
      backText:
        'Titik impas di mana total pendapatan penjualan tepat sama dengan total biaya tetap + biaya variabel (laba = 0).',
      flipHint: 'Rumus unit: Biaya Tetap / (Harga Jual - Biaya Variabel)'
    }
  },
  {
    title: 'Card Flip Memori: Harga Pokok Produksi (HPP)',
    type: QuizQuestionType.CARD_FLIP,
    language: QuizLanguage.ID,
    prompt: 'Ingat komponen pembentuk Harga Pokok Produksi sebelum membuka sisi belakang kartu.',
    clue: '3 kelompok biaya pabrikasi utama.',
    points: 100,
    optionsJson: {
      frontText: 'Apa saja 3 komponen utama pembentuk HPP?',
      backText:
        '1) Biaya Bahan Baku Langsung, 2) Biaya Tenaga Kerja Langsung, dan 3) Biaya Overhead Produksi.',
      flipHint: 'Bahan Baku + Tenaga Kerja + Overhead'
    }
  },
  {
    title: 'Card Flip Memori: Working Capital',
    type: QuizQuestionType.CARD_FLIP,
    language: QuizLanguage.EN,
    prompt: 'Uji pemahaman istilah keuangan berbahasa Inggris tentang perputaran dana harian.',
    clue: 'Current Assets - Current Liabilities',
    points: 100,
    optionsJson: {
      frontText: 'Apa arti dari Working Capital (Modal Kerja)?',
      backText:
        'Dana bersih jangka pendek (Aset Lancar dikurangi Liabilitas Lancar) untuk membiayai operasional harian usaha.',
      flipHint: 'Menjaga kelancaran belanja bahan & gaji bulanan.'
    }
  },

  // 5. GARTIC_CONCEPT / ARENA SKETSA KONSEP (30+ Bank Konsep ID & EN)
  ...SKETCH_CONCEPTS.map(item => ({
    title: `Sketsa Konsep (${item.lang}): ${item.word}`,
    type: QuizQuestionType.GARTIC_CONCEPT,
    language: item.lang,
    prompt: item.prompt,
    clue: item.clue,
    points: 120,
    timerSeconds: 60,
    optionsJson: {
      targetWord: item.word.toLowerCase(),
      acceptedVariants: (item.variants ?? []).map(v => v.toLowerCase()),
      categoryHint: item.cat,
      drawDurationSec: 60
    }
  }))
]

export async function seedQuizzesDemo(prisma: PrismaClient, options?: { adminUserId?: string }) {
  console.log('🌱 Starting Quiz & Interactive Sketch Arena demo seeding...')

  const [adminUser, staffUser, demoParticipant] = await Promise.all([
    options?.adminUserId
      ? prisma.user.findUnique({ where: { id: options.adminUserId }, select: { id: true } })
      : prisma.user.findFirst({ where: { isPrimaryAdmin: true, deletedAt: null }, select: { id: true } }),
    prisma.user.findUnique({ where: { email: 'staff@nata.com' }, select: { id: true, fullName: true } }),
    prisma.user.findUnique({ where: { email: 'participant@nata.com' }, select: { id: true, fullName: true } })
  ])

  const authorId = staffUser?.id ?? adminUser?.id ?? null

  // Bersihkan judul lama yang menyebut brand eksternal jika sempat terbuat
  await prisma.quizQuestionTemplate.updateMany({
    where: { deletedAt: null, title: { contains: 'Kahoot' } },
    data: { title: 'PG Cepat: Prinsip Pemisahan Kas Usaha' }
  })
  await prisma.quizQuestionTemplate.updateMany({
    where: { deletedAt: null, title: { contains: 'Gartic' } },
    data: { deletedAt: new Date() }
  })
  await prisma.quizArena.updateMany({
    where: { deletedAt: null, title: { contains: 'Gartic' } },
    data: { deletedAt: new Date() }
  })

  const savedGlobals: Array<{ id: string; title: string | null; tpl: GlobalTemplateSeed }> = []

  for (const tpl of GLOBAL_TEMPLATES) {
    const existing = await prisma.quizQuestionTemplate.findFirst({
      where: {
        scope: QuizQuestionScope.GLOBAL,
        title: tpl.title,
        deletedAt: null
      },
      select: { id: true }
    })

    const saved = existing
      ? await prisma.quizQuestionTemplate.update({
          where: { id: existing.id },
          data: {
            type: tpl.type,
            language: tpl.language,
            prompt: tpl.prompt,
            clue: tpl.clue ?? null,
            points: tpl.points,
            timerSeconds: tpl.timerSeconds ?? null,
            optionsJson: (tpl.optionsJson ?? null) as Prisma.InputJsonValue,
            rubricJson: (tpl.rubricJson ?? null) as Prisma.InputJsonValue,
            updatedById: authorId
          },
          select: { id: true, title: true }
        })
      : await prisma.quizQuestionTemplate.create({
          data: {
            scope: QuizQuestionScope.GLOBAL,
            trainingId: null,
            type: tpl.type,
            language: tpl.language,
            title: tpl.title,
            prompt: tpl.prompt,
            clue: tpl.clue ?? null,
            points: tpl.points,
            timerSeconds: tpl.timerSeconds ?? null,
            optionsJson: (tpl.optionsJson ?? null) as Prisma.InputJsonValue,
            rubricJson: (tpl.rubricJson ?? null) as Prisma.InputJsonValue,
            createdById: authorId,
            updatedById: authorId
          },
          select: { id: true, title: true }
        })

    savedGlobals.push({ id: saved.id, title: saved.title, tpl })
  }

  const targetTrainings = await prisma.training.findMany({
    where: {
      code: { in: ['TRN-BJB-2026-01', 'TRN-BJB-2026-02'] },
      deletedAt: null
    },
    select: { id: true, code: true, title: true }
  })

  for (const training of targetTrainings) {
    const clonedByType: Record<QuizQuestionType, string[]> = {
      MULTIPLE_CHOICE: [],
      ESSAY: [],
      WORD_BLANK: [],
      CARD_FLIP: [],
      GARTIC_CONCEPT: []
    }

    for (const g of savedGlobals) {
      const existingScoped = await prisma.quizQuestionTemplate.findFirst({
        where: {
          scope: QuizQuestionScope.TRAINING_SCOPED,
          trainingId: training.id,
          sourceTemplateId: g.id,
          deletedAt: null
        },
        select: { id: true, type: true }
      })

      const scoped = existingScoped
        ? existingScoped
        : await prisma.quizQuestionTemplate.create({
            data: {
              scope: QuizQuestionScope.TRAINING_SCOPED,
              trainingId: training.id,
              sourceTemplateId: g.id,
              type: g.tpl.type,
              language: g.tpl.language,
              title: g.tpl.title,
              prompt: g.tpl.prompt,
              clue: g.tpl.clue ?? null,
              points: g.tpl.points,
              timerSeconds: g.tpl.timerSeconds ?? null,
              optionsJson: (g.tpl.optionsJson ?? null) as Prisma.InputJsonValue,
              rubricJson: (g.tpl.rubricJson ?? null) as Prisma.InputJsonValue,
              createdById: authorId,
              updatedById: authorId
            },
            select: { id: true, type: true }
          })

      clonedByType[scoped.type].push(scoped.id)
    }

    const ensureConsistentArena = async (params: {
      title: string
      description: string
      category: QuizCategory
      consistentType: QuizQuestionType
      questionOrder: QuizQuestionOrder
      templateIds: string[]
      passingScore: number
      createDemoRoom?: boolean
    }) => {
      if (params.templateIds.length === 0) return

      const existing = await prisma.quizArena.findFirst({
        where: { trainingId: training.id, title: params.title, deletedAt: null },
        select: { id: true }
      })

      const arenaId = existing
        ? existing.id
        : (
            await prisma.quizArena.create({
              data: {
                trainingId: training.id,
                title: params.title,
                description: params.description,
                category: params.category,
                status: QuizArenaStatus.OPEN,
                language: QuizLanguage.ID,
                questionModePolicy: QuizQuestionModePolicy.CONSISTENT,
                consistentType: params.consistentType,
                questionOrder: params.questionOrder,
                streakBonusEnabled: true,
                allowRetry: true,
                passingScore: params.passingScore,
                createdById: authorId,
                updatedById: authorId,
                items: {
                  create: params.templateIds.map((tplId, idx) => ({
                    questionTemplateId: tplId,
                    orderIndex: idx
                  }))
                }
              },
              select: { id: true }
            })
          ).id

      if (params.createDemoRoom && demoParticipant) {
        const roomCode = training.code === 'TRN-BJB-2026-02' ? 'SKT-2026' : 'SKT-2025'
        const existsRoom = await prisma.quizArenaRoom.findUnique({
          where: { roomCode },
          select: { id: true }
        })

        if (!existsRoom) {
          await prisma.quizArenaRoom.create({
            data: {
              quizArenaId: arenaId,
              roomCode,
              name: `Room Mabar Kelas — ${training.code}`,
              hostUserId: demoParticipant.id,
              status: QuizRoomStatus.WAITING,
              isSoloDemo: false,
              maxPlayers: 12,
              totalRounds: 4,
              drawDurationSec: 60,
              players: {
                create: { userId: demoParticipant.id }
              },
              messages: {
                create: {
                  userId: null,
                  kind: QuizRoomMessageKind.SYSTEM,
                  content: `👋 Room "${roomCode}" siap! Gabung dengan peserta lain atau tekan Mode Demo Sendiri untuk mulai menggambar.`
                }
              }
            }
          })
        }
      }
    }

    // 1. Konsisten PG Cepat (Berurutan)
    await ensureConsistentArena({
      title: `Kuis Pilihan Ganda Cepat — ${training.code}`,
      description:
        'Kuis evaluasi fokus Pilihan Ganda Cepat berurutan dengan bonus kecepatan dan streak api.',
      category: QuizCategory.EVALUATION,
      consistentType: QuizQuestionType.MULTIPLE_CHOICE,
      questionOrder: QuizQuestionOrder.SEQUENTIAL,
      templateIds: clonedByType.MULTIPLE_CHOICE,
      passingScore: 70
    })

    // 2. Konsisten Essay Auto-Score
    await ensureConsistentArena({
      title: `Evaluasi Essay Pemahaman — ${training.code}`,
      description:
        'Evaluasi Essay otomatis berbasis rubrik kata kunci dengan dukungan review manual Pegawai/Admin.',
      category: QuizCategory.EVALUATION,
      consistentType: QuizQuestionType.ESSAY,
      questionOrder: QuizQuestionOrder.SEQUENTIAL,
      templateIds: clonedByType.ESSAY,
      passingScore: 70
    })

    // 3. Konsisten Card Flip Latihan Ingatan (Acak)
    await ensureConsistentArena({
      title: `Latihan Ingatan Card Flip — ${training.code}`,
      description:
        'Dek kartu bolak-balik interaktif ID/EN untuk melatih daya ingat istilah bisnis & akuntansi.',
      category: QuizCategory.FUN_ARENA,
      consistentType: QuizQuestionType.CARD_FLIP,
      questionOrder: QuizQuestionOrder.RANDOM,
      templateIds: clonedByType.CARD_FLIP,
      passingScore: 60
    })

    // 4. Konsisten Arena Sketsa & Tebak Konsep Mabar Real-Time (30 Bank Konsep ID/EN)
    await ensureConsistentArena({
      title: `Arena Sketsa & Tebak Konsep ID/EN — ${training.code}`,
      description:
        'Arena mabar real-time bersama peserta lain! Buat room atau gabung kode room, penggambar menggambar di kanvas, peserta lain menebak & mengobrol di ruang chat.',
      category: QuizCategory.FUN_ARENA,
      consistentType: QuizQuestionType.GARTIC_CONCEPT,
      questionOrder: QuizQuestionOrder.RANDOM,
      templateIds: clonedByType.GARTIC_CONCEPT,
      passingScore: 50,
      createDemoRoom: true
    })
  }

  console.log(
    `✅ Seeded ${savedGlobals.length} Global Templates (termasuk ${SKETCH_CONCEPTS.length} konsep sketsa ID/EN) & Arena Konsisten untuk ${targetTrainings.length} pelatihan.`
  )
}

const isDirectRun =
  typeof process !== 'undefined' &&
  Array.isArray(process.argv) &&
  process.argv.some(arg => arg.replace(/\\/g, '/').endsWith('prisma/seed/seed-quizzes-demo.ts'))

if (isDirectRun) {
  loadEnvIfNeeded()
  const standalonePrisma = new PrismaClient()

  seedQuizzesDemo(standalonePrisma)
    .then(() => {
      console.log('🎉 Quiz & Sketch Arena standalone seeding finished.')
    })
    .catch(err => {
      console.error('❌ Quiz & Sketch Arena seeding failed:', err)
      process.exit(1)
    })
    .finally(async () => {
      await standalonePrisma.$disconnect()
    })
}
