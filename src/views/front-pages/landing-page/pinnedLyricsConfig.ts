export type LyricCueItem = {
  start: number
  end: number
  text: string
}

export const DEFAULT_TRACK_DURATION_SEC = 57.1

/**
 * Pengaturan waktu kalimat lirik (dalam detik)
 * untuk audio `/sound/cinta-terbaik.mpeg` (~57.08 detik).
 */
export const DEFAULT_PINNED_LYRIC_CUES: LyricCueItem[] = [
  { start: 2.4, end: 6.0, text: 'Jujur saja ku tak mampu' },
  { start: 6.1, end: 14.4, text: 'Hilangkan wajahmu di hatiku' },
  { start: 14.5, end: 20.0, text: 'Meski malam mengganggu' },
  { start: 21.5, end: 27.5, text: 'Hilangkan senyummu di mataku' },
  { start: 28.3, end: 37.5, text: 'Ku sadari aku cinta padamu' },
  { start: 41.7, end: 49.6, text: 'Meski ku bukan yang pertama di hatimu' },
  { start: 49.8, end: 57.0, text: 'Tapi cintaku terbaik untukmu' }
]
