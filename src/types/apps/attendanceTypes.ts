// ==========================================
// ENUMS & BASIC TYPES
// ==========================================

export type AttendanceStatus = 'present' | 'permission' | 'sick' | 'absent'

export type TrainingStatus = 'upcoming' | 'ongoing' | 'completed'

/**
 * Metode bagaimana kehadiran dicatat.
 * - qrcode: Peserta scan QR sendiri
 * - face_recognition: Peserta scan wajah sendiri
 * - manual_trainer: Pelatih mengabsen di kelas
 * - manual_admin: Admin mengubah/menginput manual dari dashboard
 */
export type AttendanceMethod = 'qrcode' | 'face_recognition' | 'manual_trainer' | 'manual_admin'

// ==========================================
// MASTER DATA TYPES
// ==========================================

export type AttendanceParticipant = {
  id: number
  participantCode: string
  fullName: string
  email: string
  phone?: string
  avatar?: string | null
}

export type AttendanceTrainingInfo = {
  trainingId: string
  trainingName: string
  trainingBatch?: string
  trainingStatus: TrainingStatus
  totalSessions: number // Total sesi dalam pelatihan ini
}

// ==========================================
// SESSION & AUDIT TRAIL TYPES
// ==========================================

/**
 * Log detail untuk 1 sesi kehadiran.
 * Ini adalah unit terkecil yang bisa dimanipulasi oleh Admin.
 */
export type AttendanceSessionLog = {
  sessionId: number
  sessionNumber: number
  sessionTitle: string
  sessionDate: string // ISO string
  startTime: string // HH:mm
  endTime: string // HH:mm

  // Data Kehadiran
  status: AttendanceStatus
  checkInTime: string | null
  checkOutTime: string | null

  // Metadata (Siapa & Bagaimana)
  method: AttendanceMethod
  recordedBy: string // Contoh: "Sistem QR", "Dr. Andi Wijaya", "Administrator"

  // Audit Trail
  lastUpdated: string // ISO string kapan terakhir diubah
  adminNotes?: string

  // Opsional: Riwayat perubahan spesifik untuk sesi ini
  history?: AttendanceHistoryEntry[]
}

export type AttendanceHistoryEntry = {
  id: number
  action: 'status_changed' | 'note_added' | 'checked_in'
  description: string
  previousStatus?: AttendanceStatus
  newStatus?: AttendanceStatus
  notes?: string
  changedBy: number
  changedByName: string
  changedAt: string // ISO string
}

// ==========================================
// MAIN TABLE / SUMMARY TYPES
// ==========================================

/**
 * Tipe data utama yang dirender di Tabel Utama (Summary).
 * 1 Baris = 1 Peserta dalam 1 Pelatihan.
 */
export type ParticipantTrainingSummary = {
  id: number // ID unik untuk baris tabel ini
  participant: AttendanceParticipant
  training: AttendanceTrainingInfo
  trainerName: string

  // Statistik ringkasan untuk cepat dibaca admin
  attendanceStats: {
    present: number
    permission: number
    sick: number
    absent: number
  }

  // Detail semua sesi untuk pelatihan ini
  sessions: AttendanceSessionLog[]

  // Metadata
  updatedAt: string
}
