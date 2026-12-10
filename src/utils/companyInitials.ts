const LEGAL_PREFIXES = new Set(['pt', 'cv', 'ud', 'pd', 'tbk', 'perum', 'persero', 'firma', 'fa'])

/**
 * Menghasilkan inisial perusahaan maksimal 3 karakter.
 * Mengabaikan awalan badan usaha (PT, CV, UD, dll.) jika masih ada kata inti,
 * lalu mengambil huruf depan tiap kata (atau huruf pertama jika hanya 1 kata inti), max 3 karakter.
 */
export const getCompanyInitials = (companyName?: string | null): string => {
  const cleaned = String(companyName ?? '')
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .trim()

  if (!cleaned) return 'CMP'

  const rawWords = cleaned.split(/\s+/).filter(Boolean)
  const coreWords = rawWords.filter((word, index) => {
    const lower = word.toLowerCase()
    // Pertahankan awalan badan usaha jika memang seluruh nama hanya 1 kata
    if (rawWords.length === 1) return true
    // Buang awalan badan usaha di posisi awal
    if (index === 0 && LEGAL_PREFIXES.has(lower)) return false
    // Buang akhiran badan usaha seperti Tbk di akhir
    if (index === rawWords.length - 1 && LEGAL_PREFIXES.has(lower)) return false

    return true
  })

  const targetWords = coreWords.length > 0 ? coreWords : rawWords

  if (targetWords.length === 1) {
    return targetWords[0].slice(0, 3).toUpperCase()
  }

  return targetWords
    .slice(0, 3)
    .map(w => w[0])
    .join('')
    .toUpperCase()
}
