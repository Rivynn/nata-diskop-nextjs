// ==========================================
// ENUMS & BASIC TYPES
// ==========================================

/**
 * Status penerbitan sertifikat.
 * - issued: Sertifikat sudah diterbitkan dan sah.
 * - pending: Menunggu proses (misal: menunggu pelunasan atau validasi).
 * - revoked: Sertifikat ditarik/dibatalkan karena suatu alasan.
 */
export type CertificateStatus = 'issued' | 'pending' | 'revoked'

// ==========================================
// PARTICIPANT & TRAINING TYPES
// ==========================================

export type CertificateParticipant = {
  id: number
  participantCode: string
  fullName: string
  email: string
  institution: string // Instansi/Asal Peserta
}

export type CertificateTrainingInfo = {
  trainingId: string
  trainingName: string
  trainingBatch: string
  startDate: string // ISO string tanggal mulai pelatihan
  endDate: string   // ISO string tanggal selesai pelatihan
}

// ==========================================
// MAIN TABLE TYPE
// ==========================================

/**
 * Tipe data utama untuk Tabel Manajemen Sertifikat.
 * 1 Baris = 1 Sertifikat untuk 1 Peserta di 1 Pelatihan.
 */
export type CertificateType = {
  id: number

  // Relasi Data
  participant: CertificateParticipant
  training: CertificateTrainingInfo

  // Data Sertifikat
  certificateNumber: string | null // null jika belum terbit
  status: CertificateStatus

  // Informasi Penerbitan
  issuedAt: string | null      // Kapan sertifikat diterbitkan (ISO string)
  issuedBy: string | null      // Siapa yang menerbitkan (contoh: "Administrator (Nata App)", "Hendra Gunawan (Pelatih)")
  fileUrl: string | null       // Link untuk mengunduh/mencetak file PDF sertifikat

  // Verifikasi & Audit Trail
  verificationUrl: string | null // URL unik untuk pengecekan keaslian sertifikat oleh publik
  adminNotes?: string            // Catatan internal dari Admin (alasan batal, dll)
  updatedAt: string              // Waktu terakhir data ini diubah (ISO string)
}
