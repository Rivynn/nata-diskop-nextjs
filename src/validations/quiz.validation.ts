import { z } from 'zod'

export const quizQuestionScopeEnum = z.enum(['GLOBAL', 'TRAINING_SCOPED'])
export const quizQuestionTypeEnum = z.enum([
  'MULTIPLE_CHOICE',
  'ESSAY',
  'WORD_BLANK',
  'CARD_FLIP',
  'GARTIC_CONCEPT'
])
export const quizLanguageEnum = z.enum(['ID', 'EN'])
export const quizCategoryEnum = z.enum(['EVALUATION', 'FUN_ARENA'])
export const quizArenaStatusEnum = z.enum(['OPEN', 'LOCKED'])
export const quizQuestionModePolicyEnum = z.enum(['CONSISTENT', 'MIXED'])
export const quizQuestionOrderEnum = z.enum(['SEQUENTIAL', 'RANDOM'])

export const multipleChoiceOptionSchema = z.object({
  id: z.string().trim().min(1),
  text: z.string().trim().min(1, 'Teks opsi jawaban wajib diisi.').max(300),
  isCorrect: z.boolean().default(false),
  color: z.string().trim().max(30).optional()
})

export const essayKeywordSchema = z.object({
  id: z.string().trim().min(1),
  phrase: z.string().trim().min(1, 'Kata kunci / frasa wajib diisi.').max(150),
  weightPoints: z.number().min(0).max(1000),
  matchMode: z.enum(['CONTAINS', 'EXACT']).default('CONTAINS')
})

export const essayRubricSchema = z.object({
  keywords: z.array(essayKeywordSchema).min(1, 'Minimal 1 kata kunci rubrik essay.'),
  sampleAnswer: z.string().trim().max(2000).optional().nullable(),
  minWords: z.number().int().min(0).max(1000).optional(),
  manualReviewThreshold: z.number().min(0).max(100).optional()
})

export const wordBlankOptionsSchema = z
  .object({
    pattern: z.string().trim().min(2, 'Pola tebak kata wajib diisi (misal: co_n___).').max(120),
    answer: z.string().trim().min(2, 'Kata jawaban wajib diisi.').max(120),
    acceptedVariants: z.array(z.string().trim().min(1).max(120)).optional()
  })
  .transform(val => ({
    ...val,
    pattern: val.pattern.toLowerCase(),
    answer: val.answer.toLowerCase()
  }))

export const cardFlipOptionsSchema = z.object({
  frontText: z.string().trim().min(1, 'Sisi depan kartu wajib diisi.').max(500),
  backText: z.string().trim().min(1, 'Sisi belakang kartu wajib diisi.').max(1000),
  flipHint: z.string().trim().max(300).optional().nullable()
})

export const garticConceptOptionsSchema = z.object({
  targetWord: z.string().trim().min(2, 'Kata konsep yang ditebak wajib diisi.').max(120),
  acceptedVariants: z.array(z.string().trim().min(1).max(120)).optional(),
  categoryHint: z.string().trim().max(120).optional().nullable(),
  drawDurationSec: z.number().int().min(15).max(300).default(60)
})

export const quizTemplateInputSchema = z
  .object({
    scope: quizQuestionScopeEnum.default('GLOBAL'),
    trainingId: z.string().trim().min(1).optional().nullable(),
    type: quizQuestionTypeEnum,
    language: quizLanguageEnum.default('ID'),
    title: z.string().trim().max(180).optional().nullable(),
    prompt: z.string().trim().min(1, 'Pertanyaan / instruksi soal wajib diisi.').max(3000),
    clue: z.string().trim().max(500).optional().nullable(),
    points: z.number().int().min(1).max(1000).default(100),
    timerSeconds: z.number().int().min(5).max(600).optional().nullable(),
    tags: z.array(z.string().trim().min(1).max(50)).optional().nullable(),
    optionsJson: z.unknown().optional().nullable(),
    rubricJson: z.unknown().optional().nullable()
  })
  .superRefine((val, ctx) => {
    if (val.scope === 'TRAINING_SCOPED' && !val.trainingId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['trainingId'],
        message: 'Pelatihan wajib dipilih untuk soal khusus pelatihan.'
      })
    }

    if (val.type === 'MULTIPLE_CHOICE') {
      const parsed = z
        .object({
          choices: z.array(multipleChoiceOptionSchema).min(2, 'Minimal 2 pilihan jawaban.')
        })
        .safeParse(val.optionsJson)

      if (!parsed.success) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['optionsJson'],
          message: parsed.error.issues[0]?.message || 'Format pilihan ganda tidak valid.'
        })
      } else if (!parsed.data.choices.some(c => c.isCorrect)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['optionsJson'],
          message: 'Pilih minimal 1 kunci jawaban yang benar.'
        })
      }
    } else if (val.type === 'ESSAY') {
      const parsed = essayRubricSchema.safeParse(val.rubricJson)
      if (!parsed.success) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['rubricJson'],
          message: parsed.error.issues[0]?.message || 'Rubrik kata kunci essay wajib diisi.'
        })
      }
    } else if (val.type === 'WORD_BLANK') {
      const parsed = wordBlankOptionsSchema.safeParse(val.optionsJson)
      if (!parsed.success) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['optionsJson'],
          message: parsed.error.issues[0]?.message || 'Konfigurasi pola tebak kata tidak valid.'
        })
      }
    } else if (val.type === 'CARD_FLIP') {
      const parsed = cardFlipOptionsSchema.safeParse(val.optionsJson)
      if (!parsed.success) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['optionsJson'],
          message: parsed.error.issues[0]?.message || 'Konten depan/belakang kartu wajib diisi.'
        })
      }
    } else if (val.type === 'GARTIC_CONCEPT') {
      const parsed = garticConceptOptionsSchema.safeParse(val.optionsJson)
      if (!parsed.success) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['optionsJson'],
          message: parsed.error.issues[0]?.message || 'Kata konsep arena gambar wajib diisi.'
        })
      }
    }
  })

export const cloneTemplateSchema = z.object({
  templateId: z.string().trim().min(1, 'ID template sumber wajib diisi.'),
  targetTrainingId: z.string().trim().min(1, 'ID pelatihan tujuan wajib diisi.'),
  quizArenaId: z.string().trim().min(1).optional().nullable()
})

export const quizArenaCreateSchema = z.object({
  trainingId: z.string().trim().min(1, 'Pelatihan wajib dipilih.'),
  title: z.string().trim().min(2, 'Judul kuis / arena wajib diisi.').max(180),
  description: z.string().trim().max(2000).optional().nullable(),
  category: quizCategoryEnum.default('EVALUATION'),
  status: quizArenaStatusEnum.default('OPEN'),
  language: quizLanguageEnum.default('ID'),
  questionModePolicy: quizQuestionModePolicyEnum.default('CONSISTENT'),
  consistentType: quizQuestionTypeEnum.optional().nullable(),
  questionOrder: quizQuestionOrderEnum.default('SEQUENTIAL'),
  streakBonusEnabled: z.boolean().default(true),
  allowRetry: z.boolean().default(true),
  passingScore: z.number().int().min(0).max(100).default(70),
  maxAttempts: z.number().int().min(1).max(100).optional().nullable(),
  templateIds: z.array(z.string().trim().min(1)).optional()
})

export const quizArenaUpdateSchema = z.object({
  title: z.string().trim().min(2).max(180).optional(),
  description: z.string().trim().max(2000).optional().nullable(),
  category: quizCategoryEnum.optional(),
  status: quizArenaStatusEnum.optional(),
  language: quizLanguageEnum.optional(),
  questionModePolicy: quizQuestionModePolicyEnum.optional(),
  consistentType: quizQuestionTypeEnum.optional().nullable(),
  questionOrder: quizQuestionOrderEnum.optional(),
  streakBonusEnabled: z.boolean().optional(),
  allowRetry: z.boolean().optional(),
  passingScore: z.number().int().min(0).max(100).optional(),
  maxAttempts: z.number().int().min(1).max(100).optional().nullable(),
  orderedTemplateIds: z.array(z.string().trim().min(1)).optional()
})

export const submitQuizAttemptSchema = z.object({
  durationSeconds: z.number().int().min(0).max(7200).optional().default(0),
  answers: z
    .array(
      z.object({
        quizItemId: z.string().trim().min(1),
        selectedOptionId: z.string().trim().optional().nullable(),
        essayText: z.string().max(10000).optional().nullable(),
        wordGuess: z.string().max(200).optional().nullable(),
        cardMastered: z.boolean().optional().nullable(),
        cardsFlippedCount: z.number().int().min(0).max(100).optional().nullable(),
        garticGuess: z.string().max(200).optional().nullable(),
        drawingSnapshotUrl: z.string().max(1000000).optional().nullable(),
        elapsedSeconds: z.number().min(0).max(3600).optional().nullable()
      })
    )
    .min(1, 'Minimal 1 jawaban dikirim.')
})

export const createArenaRoomSchema = z.object({
  name: z.string().trim().min(2, 'Nama room wajib diisi.').max(140),
  isSoloDemo: z.boolean().default(false),
  maxPlayers: z.number().int().min(1).max(30).default(12),
  totalRounds: z.number().int().min(1).max(15).default(4),
  drawDurationSec: z.number().int().min(20).max(180).default(60)
})

export const sendRoomChatSchema = z.object({
  content: z.string().trim().min(1, 'Pesan atau tebakan tidak boleh kosong.').max(400)
})

export const updateRoomCanvasSchema = z.object({
  dataUrl: z.string().max(1200000).nullable()
})

export const reviewQuizAnswerSchema = z.object({
  manualScore: z.number().min(0).max(2000),
  reviewerNote: z.string().trim().max(1000).optional().nullable(),
  markReviewed: z.boolean().default(true)
})

export const garticCanvasUpdateSchema = z.object({
  promptId: z.string().trim().min(1).optional().nullable(),
  dataUrl: z.string().max(1200000).nullable()
})

export const garticGuessSchema = z.object({
  quizItemId: z.string().trim().min(1),
  guessText: z.string().trim().min(1, 'Masukkan tebakan konsep.').max(150),
  drawingSnapshotUrl: z.string().max(1000000).optional().nullable()
})

export type QuizTemplateInput = z.infer<typeof quizTemplateInputSchema>
export type CloneTemplateInput = z.infer<typeof cloneTemplateSchema>
export type QuizArenaCreateInput = z.infer<typeof quizArenaCreateSchema>
export type QuizArenaUpdateInput = z.infer<typeof quizArenaUpdateSchema>
export type SubmitQuizAttemptInput = z.infer<typeof submitQuizAttemptSchema>
export type ReviewQuizAnswerInput = z.infer<typeof reviewQuizAnswerSchema>
