// ==========================================
// ENUMS & BASIC TYPES
// ==========================================

/**
 * Status kelulusan peserta.
 * - passed: Nilai memenuhi standar minimal (Lulus)
 * - failed: Nilai di bawah standar (Belum Lulus)
 * - pending: Masih ada komponen yang belum dinilai
 */
export type AssessmentStatus = 'passed' | 'failed' | 'pending'

/**
 * Jenis komponen penilaian.
 * Digunakan untuk mapping kolom di tabel utama (Kehadiran, Teori, Praktik, Tugas).
 */
export type ComponentType = 'attendance' | 'theory' | 'practical' | 'assignment'

// ==========================================
// COMPONENT TYPES
// ==========================================

/**
 * Satu komponen penilaian (misal: Kehadiran, Teori, Praktik, Tugas).
 */
export type AssessmentComponent = {
  id: number | string
  name: string
  type: ComponentType
  weight?: number // Bobot persen (0-100) jika dihitung tertimbang
  score: number | null // Nilai 0-100. null jika belum dinilai.
}

// ==========================================
// PARTICIPANT & TRAINING TYPES
// ==========================================

export type AssessmentParticipant = {
  id: number | string
  participantCode: string
  fullName: string
  email: string
  phone?: string
  institution?: string
  avatar?: string | null
}

export type AssessmentTrainingInfo = {
  trainingId: string
  trainingName: string
  trainingBatch: string
  status: 'upcoming' | 'ongoing' | 'completed' | string
  startDate?: string // Tanggal mulai pelatihan (ISO string)
  endDate?: string // Tanggal selesai pelatihan (ISO string)
  passingScore?: number
}

// ==========================================
// MAIN TABLE TYPE
// ==========================================

/**
 * Tipe data utama untuk Tabel Rekap Nilai.
 * 1 Baris = 1 Peserta dalam 1 Pelatihan.
 */
export type ParticipantAssessment = {
  id: number | string

  // Relasi
  participant: AssessmentParticipant
  training: AssessmentTrainingInfo
  trainerName: string

  // Detail Nilai
  components: AssessmentComponent[]
  finalScore: number | null // Nilai rata-rata atau tertimbang
  letterGrade: string | null // A, B, C, D, atau E
  status: AssessmentStatus

  // Audit Trail & Catatan
  adminNotes?: string // Catatan penting dari Admin
  updatedAt: string // Kapan terakhir kali nilai/data ini diubah (ISO string)
  lastUpdatedBy: string // Siapa yang terakhir mengubah
}
