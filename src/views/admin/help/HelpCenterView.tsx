'use client'

import { useMemo, useState } from 'react'

// MUI Imports
import Accordion from '@mui/material/Accordion'
import AccordionDetails from '@mui/material/AccordionDetails'
import AccordionSummary from '@mui/material/AccordionSummary'
import Alert from '@mui/material/Alert'
import Avatar from '@mui/material/Avatar'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import Divider from '@mui/material/Divider'
import Grid from '@mui/material/Grid2'
import InputAdornment from '@mui/material/InputAdornment'
import Typography from '@mui/material/Typography'

// Component Imports
import CustomTextField from '@core/components/mui/TextField'
import Link from '@components/Link'

export type HelpCategoryId = 'all' | 'instructors' | 'vendors' | 'access' | 'system'

export type HelpGuideItem = {
  id: string
  category: Exclude<HelpCategoryId, 'all'>
  title: string
  summary: string
  steps: string[]
  actionLabel?: string
  actionHref?: string
}

export type FaqItem = {
  id: string
  category: Exclude<HelpCategoryId, 'all'>
  question: string
  answer: string
}

export type HelpAccountItem = {
  id: string
  accountName: string
  roleLabel: string
  avatarUrl?: string
  summary: string
  highlights?: string[]
  videoUrl?: string | null
  videoTitle?: string | null
  videoDuration?: string | null
  ctaLabel?: string
  ctaHref?: string
}

type HelpCenterViewProps = {
  guides?: HelpGuideItem[]
  faqs?: FaqItem[]
  accounts?: HelpAccountItem[]
}

const CATEGORIES: {
  id: HelpCategoryId
  title: string
  subtitle: string
  icon: string
  color: 'primary' | 'success' | 'warning' | 'info'
}[] = [
  {
    id: 'instructors',
    title: 'Pelatih & Keahlian',
    subtitle: 'Verifikasi dokumen, keahlian utama, & penanggung jawab pelatihan',
    icon: 'tabler-school',
    color: 'primary'
  },
  {
    id: 'vendors',
    title: 'Vendor & MoU',
    subtitle: 'Persetujuan mitra perusahaan & masa berlaku kerja sama',
    icon: 'tabler-building-store',
    color: 'success'
  },
  {
    id: 'access',
    title: 'Hak Akses & Audit',
    subtitle: 'Pengaturan role, permission (action:subject), & log aktivitas',
    icon: 'tabler-shield-lock',
    color: 'warning'
  },
  {
    id: 'system',
    title: 'Integrasi & CMS',
    subtitle: 'Notifikasi Telegram/WhatsApp, tanda tangan, & landing page',
    icon: 'tabler-settings',
    color: 'info'
  }
]

const DEFAULT_GUIDES: HelpGuideItem[] = [
  {
    id: 'guide-trainer-expertise',
    category: 'instructors',
    title: 'Mengelola SDM Pelatih, Keahlian & Penanggung Jawab Pelatihan',
    summary:
      'Setiap pelatih dapat memiliki beberapa bidang keahlian dan dihubungkan ke perusahaan mitra (vendor) secara opsional.',
    steps: [
      'Buka menu SDM Pelatih atau Master Keahlian untuk melihat daftar kompetensi yang tersedia.',
      'Jika suatu keahlian berstatus "Butuh Pelatih", klik tombol tersebut untuk menugaskan pelatih langsung dari modal.',
      'Pada setiap jadwal pelatihan yang melibatkan lebih dari satu pelatih, pastikan hanya satu pelatih yang ditandai sebagai Penanggung Jawab Utama.'
    ],
    actionLabel: 'Buka Keahlian Pelatih',
    actionHref: '/admin/instructors/expertise'
  },
  {
    id: 'guide-vendor-mou',
    category: 'vendors',
    title: 'Alur Persetujuan Mitra Perusahaan (Vendor) & Dokumen MoU',
    summary:
      'Mitra baru berstatus PENDING hingga ditinjau dan disetujui oleh Admin atau Pegawai operasional.',
    steps: [
      'Periksa kelengkapan profil perusahaan, kontak PIC, dan sektor industri pada daftar Vendor.',
      'Unggah dokumen MoU aktif beserta tanggal mulai dan tanggal berakhir kerja sama.',
      'Ubah status vendor menjadi ACTIVE setelah dokumen diverifikasi agar dapat ditautkan ke akun PIC dan pelatih.'
    ],
    actionLabel: 'Kelola Data Vendor',
    actionHref: '/admin/vendors'
  },
  {
    id: 'guide-rbac-audit',
    category: 'access',
    title: 'Pengaturan Role, Permission & Pemantauan Log Aktivitas',
    summary:
      'Sistem menggunakan RBAC dinamis berbasis pasangan action dan subject serta mencatat seluruh perubahan penting.',
    steps: [
      'Gunakan format "action:subject" (contoh: manage:trainings atau view:reports) saat menambah permission baru.',
      'Tetapkan permission ke masing-masing Role sesuai panel tujuan (ADMIN, TRAINER, VENDOR, PARTICIPANT).',
      'Gunakan menu Log Aktivitas untuk memeriksa detail perubahan data (Sebelum & Sesudah), IP address, perangkat, dan browser pengguna.'
    ],
    actionLabel: 'Buka Log Aktivitas',
    actionHref: '/admin/access/activity'
  },
  {
    id: 'guide-system-cms',
    category: 'system',
    title: 'Konfigurasi Notifikasi Integrasi & Konten Halaman Depan',
    summary:
      'Atur pengiriman notifikasi otomatis serta tampilkan atau sembunyikan bagian landing page tanpa mengubah kode.',
    steps: [
      'Masuk ke Pengaturan Sistem untuk mengaktifkan channel Email, Telegram Bot, WhatsApp, atau Webhook Discord.',
      'Pada pengaturan Landing Page CMS, gunakan sakelar visibilitas untuk mengatur section Hero, Pelatihan Unggulan, FAQ, dan Kontak.',
      'Pantau pesan masuk dari pengunjung melalui daftar Contact Inquiry dan perbarui status tindak lanjutnya.'
    ],
    actionLabel: 'Pengaturan Sistem',
    actionHref: '/admin/settings'
  }
]

const DEFAULT_FAQS: FaqItem[] = [
  {
    id: 'faq-1',
    category: 'instructors',
    question: 'Mengapa bidang keahlian tidak bisa dihapus?',
    answer:
      'Untuk menjaga integritas riwayat data, keahlian yang masih terhubung dengan satu atau lebih pelatih tidak dapat dihapus. Lepaskan terlebih dahulu keterkaitan pelatih dari keahlian tersebut sebelum menghapusnya.'
  },
  {
    id: 'faq-2',
    category: 'instructors',
    question: 'Apakah pelatih wajib terhubung ke Vendor?',
    answer:
      'Tidak wajib, tetapi sangat disarankan bagi pelatih yang berada di bawah naungan lembaga atau perusahaan mitra. Pelatih independen tetap dapat didaftarkan tanpa memilih vendor.'
  },
  {
    id: 'faq-3',
    category: 'access',
    question: 'Bagaimana cara melihat IP Address dan perubahan data pada Log Aktivitas?',
    answer:
      'Klik tombol detail pada baris aktivitas di menu Log Aktivitas. Pada panel detail yang muncul, klik ikon mata di sebelah IP Address untuk menampilkan alamat IP lengkap serta lihat bagian Perubahan Data untuk membandingkan nilai sebelum dan sesudah.'
  },
  {
    id: 'faq-4',
    category: 'vendors',
    question: 'Apa yang terjadi jika masa berlaku MoU vendor berakhir?',
    answer:
      'Status dokumen MoU perlu diperbarui ke EXPIRED dan tim admin disarankan mengunggah dokumen perpanjangan baru dengan menandai dokumen terbaru sebagai MoU aktif.'
  }
]

const DEFAULT_ACCOUNTS: HelpAccountItem[] = [
  {
    id: 'acc-admin',
    accountName: 'Akun Administrator',
    roleLabel: 'Akses Penuh Sistem',
    summary:
      'Mengelola pengguna, peran (RBAC), konfigurasi sistem, persetujuan mitra, serta memantau log aktivitas dan keamanan aplikasi.',
    highlights: [
      'Atur hak akses role & permission secara granular',
      'Pantau riwayat login, perubahan data, dan detail perangkat',
      'Kelola integrasi notifikasi & pengaturan umum aplikasi'
    ],
    videoUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    videoTitle: 'Ringkasan Alur Kelola Hak Akses & Audit Admin',
    videoDuration: '04:15',
    ctaLabel: 'Kelola Hak Akses',
    ctaHref: '/admin/access/roles'
  },
  {
    id: 'acc-trainer',
    accountName: 'Akun Pelatih / Instruktur',
    roleLabel: 'Pengampu & Penanggung Jawab Kelas',
    summary:
      'Menangani sesi pelatihan sesuai penugasan, melengkapi dokumen kompetensi, serta berkolaborasi dengan tim pelatihan.',
    highlights: [
      'Satu pelatihan dapat memiliki beberapa pelatih dengan satu penanggung jawab utama',
      'Keahlian pelatih tersinkronisasi dengan kebutuhan program pelatihan',
      'Penilaian & ulasan membantu menjaga kualitas pengajaran'
    ],
    videoUrl: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ',
    videoTitle: 'Panduan Singkat Peran Pelatih & Kompetensi',
    videoDuration: '03:40',
    ctaLabel: 'Lihat SDM Pelatih',
    ctaHref: '/admin/instructors'
  },
  {
    id: 'acc-vendor',
    accountName: 'Akun Mitra Perusahaan (Vendor)',
    roleLabel: 'Kemitraan & Kerja Sama',
    summary:
      'Mewakili perusahaan mitra yang bekerja sama dalam penyediaan pelatihan, tenaga ahli, atau dukungan program.',
    highlights: [
      'Terhubung dengan profil perusahaan & dokumen MoU aktif',
      'Dapat menaungi pelatih mitra untuk program tertentu',
      'Status kemitraan dipantau secara berkala oleh admin'
    ],
    videoUrl: null,
    videoTitle: 'Panduan Kemitraan Vendor & MoU',
    ctaLabel: 'Lihat Daftar Vendor',
    ctaHref: '/admin/vendors'
  },
  {
    id: 'acc-participant',
    accountName: 'Akun Peserta Pelatihan',
    roleLabel: 'Penerima Manfaat Program',
    summary:
      'Mengikuti program pelatihan, memperbarui profil peserta, serta memantau perkembangan dan riwayat kegiatan pelatihan.',
    highlights: [
      'Profil peserta terpisah dan rapi sesuai data pendaftaran',
      'Mendapatkan informasi dan notifikasi terkait jadwal kegiatan',
      'Dapat memberikan umpan balik terhadap pelatihan yang diikuti'
    ],
    videoUrl: 'https://www.youtube.com/watch?v=jNQXAC9IVRw',
    videoTitle: 'Pengenalan Alur Peserta di Platform',
    videoDuration: '02:50'
  }
]

function getYouTubeEmbedUrl(url?: string | null): string | null {
  if (!url || !url.trim()) return null

  try {
    const parsed = new URL(url.trim())
    const host = parsed.hostname.replace(/^www\./, '')

    if (host === 'youtu.be') {
      const id = parsed.pathname.split('/').filter(Boolean)[0]
      return id ? `https://www.youtube.com/embed/${id}` : null
    }

    if (host === 'youtube.com' || host === 'm.youtube.com') {
      if (parsed.pathname === '/watch') {
        const id = parsed.searchParams.get('v')
        return id ? `https://www.youtube.com/embed/${id}` : null
      }
      if (parsed.pathname.startsWith('/embed/')) {
        const id = parsed.pathname.split('/embed/')[1]?.split('/')[0]
        return id ? `https://www.youtube.com/embed/${id}` : null
      }
    }

    return null
  } catch {
    return null
  }
}

function getInitials(name?: string) {
  const clean = String(name ?? '').trim()

  if (!clean) return 'AK'

  const parts = clean.split(/\s+/).filter(Boolean)

  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()

  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

const HelpCenterView = ({
                          guides = DEFAULT_GUIDES,
                          faqs = DEFAULT_FAQS,
                          accounts = DEFAULT_ACCOUNTS
                        }: HelpCenterViewProps) => {
  const [search, setSearch] = useState('')
  const [activeCategory, setActiveCategory] = useState<HelpCategoryId>('all')
  const [expandedFaq, setExpandedFaq] = useState<string | false>(faqs[0]?.id ?? false)

  const [selectedAccountId, setSelectedAccountId] = useState<string>(accounts[0]?.id ?? '')
  const [expandedAccountId, setExpandedAccountId] = useState<string | false>(accounts[0]?.id ?? false)

  const filteredGuides = useMemo(() => {
    const q = search.trim().toLowerCase()

    return guides.filter(item => {
      const matchCategory = activeCategory === 'all' || item.category === activeCategory
      const matchQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.steps.some(step => step.toLowerCase().includes(q))

      return matchCategory && matchQuery
    })
  }, [guides, search, activeCategory])

  const filteredFaqs = useMemo(() => {
    const q = search.trim().toLowerCase()

    return faqs.filter(item => {
      const matchCategory = activeCategory === 'all' || item.category === activeCategory
      const matchQuery =
        !q || item.question.toLowerCase().includes(q) || item.answer.toLowerCase().includes(q)

      return matchCategory && matchQuery
    })
  }, [faqs, search, activeCategory])

  const activeAccount = useMemo(() => {
    return accounts.find(acc => acc.id === selectedAccountId) ?? accounts[0] ?? null
  }, [accounts, selectedAccountId])

  const embedUrl = useMemo(() => getYouTubeEmbedUrl(activeAccount?.videoUrl), [activeAccount?.videoUrl])

  return (
    <div className='flex flex-col gap-6'>
      {/* Hero Banner */}
      <Card
        sx={{
          border: '1px solid var(--mui-palette-divider)',
          background:
            'linear-gradient(135deg, color-mix(in srgb, var(--mui-palette-primary-main) 10%, var(--mui-palette-background-paper)) 0%, var(--mui-palette-background-paper) 70%)'
        }}
      >
        <CardContent className='flex flex-col items-center text-center py-10 px-6 gap-4'>
          <Chip
            size='small'
            variant='tonal'
            color='primary'
            icon={<i className='tabler-lifebuoy text-base' />}
            label='Dokumentasi & Panduan Admin'
          />

          <div className='max-is-[640px]'>
            <Typography variant='h4' className='font-semibold mbe-1.5'>
              Pusat Bantuan Operasional
            </Typography>
            <Typography variant='body2' color='text.secondary'>
              Temukan panduan pengelolaan pelatihan, verifikasi pelatih, kemitraan vendor, pengaturan
              hak akses, dan audit sistem DISKOP Kota Banjarbaru.
            </Typography>
          </div>

          <CustomTextField
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder='Cari panduan, fitur, atau kendala (mis. MoU, permission, pelatih)...'
            className='is-full max-is-[540px]'
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position='start'>
                    <i className='tabler-search text-textSecondary' />
                  </InputAdornment>
                ),
                endAdornment: search ? (
                  <InputAdornment position='end'>
                    <Button size='small' color='secondary' onClick={() => setSearch('')}>
                      Reset
                    </Button>
                  </InputAdornment>
                ) : undefined
              }
            }}
          />
        </CardContent>
      </Card>

      {/* Kategori Cepat */}
      <Grid container spacing={4}>
        {CATEGORIES.map(cat => {
          const isSelected = activeCategory === cat.id

          return (
            <Grid size={{ xs: 12, sm: 6, lg: 3 }} key={cat.id}>
              <Card
                onClick={() => setActiveCategory(prev => (prev === cat.id ? 'all' : cat.id))}
                className='h-full cursor-pointer transition-all'
                sx={{
                  border: isSelected
                    ? `1.5px solid var(--mui-palette-${cat.color}-main)`
                    : '1px solid var(--mui-palette-divider)',
                  transform: isSelected ? 'translateY(-2px)' : 'none',
                  '&:hover': {
                    borderColor: `var(--mui-palette-${cat.color}-main)`,
                    transform: 'translateY(-2px)'
                  }
                }}
              >
                <CardContent className='flex flex-col gap-3'>
                  <div className='flex items-center justify-between'>
                    <Box
                      className='flex items-center justify-center rounded-lg bs-10 is-10'
                      sx={{
                        backgroundColor: `var(--mui-palette-${cat.color}-lightOpacity)`,
                        color: `var(--mui-palette-${cat.color}-main)`
                      }}
                    >
                      <i className={`${cat.icon} text-xl`} />
                    </Box>

                    {isSelected && (
                      <Chip size='small' color={cat.color} variant='tonal' label='Aktif' />
                    )}
                  </div>

                  <div>
                    <Typography variant='h6' className='font-semibold mbe-1'>
                      {cat.title}
                    </Typography>
                    <Typography variant='body2' color='text.secondary'>
                      {cat.subtitle}
                    </Typography>
                  </div>
                </CardContent>
              </Card>
            </Grid>
          )
        })}
      </Grid>

      {/* Panduan per Akun: Dropdown Kiri + Penjelasan & Video Kanan */}
      {activeAccount && (
        <div className='flex flex-col gap-3'>
          <div>
            <Typography variant='h5' className='font-semibold'>
              Panduan Berdasarkan Akun
            </Typography>
            <Typography variant='body2' color='text.secondary'>
              Pilih jenis akun pada dropdown di kiri untuk melihat penjelasan peran dan video panduan di kanan
            </Typography>
          </div>

          <Grid container spacing={6} alignItems='flex-start'>
            <Grid size={{ xs: 12, lg: 5 }}>
              <Card sx={{ border: '1px solid var(--mui-palette-divider)' }}>
                <CardContent className='flex flex-col gap-2.5'>
                  {accounts.map(acc => {
                    const isSelected = acc.id === activeAccount.id
                    const isExpanded = expandedAccountId === acc.id

                    return (
                      <Accordion
                        key={acc.id}
                        expanded={isExpanded}
                        onChange={(_, nextExpanded) => {
                          setExpandedAccountId(nextExpanded ? acc.id : false)
                          setSelectedAccountId(acc.id)
                        }}
                        disableGutters
                        elevation={0}
                        sx={{
                          border: '1px solid',
                          borderColor: isSelected
                            ? 'var(--mui-palette-primary-main)'
                            : 'var(--mui-palette-divider)',
                          borderRadius: '10px !important',
                          backgroundColor: isSelected
                            ? 'color-mix(in srgb, var(--mui-palette-primary-main) 4%, var(--mui-palette-background-paper))'
                            : 'var(--mui-palette-background-paper)',
                          '&:before': { display: 'none' }
                        }}
                      >
                        <AccordionSummary expandIcon={<i className='tabler-chevron-down' />}>
                          <div className='flex items-center gap-3 min-is-0 pe-2'>
                            <Avatar
                              src={acc.avatarUrl || undefined}
                              alt={acc.accountName}
                              className='bs-9 is-9 shrink-0 text-sm font-semibold'
                              sx={{
                                bgcolor: 'var(--mui-palette-primary-lightOpacity)',
                                color: 'var(--mui-palette-primary-main)'
                              }}
                            >
                              {!acc.avatarUrl && getInitials(acc.accountName)}
                            </Avatar>

                            <div className='min-is-0'>
                              <Typography variant='subtitle2' className='font-semibold truncate'>
                                {acc.accountName}
                              </Typography>
                              <Typography variant='caption' color='text.secondary' className='block truncate'>
                                {acc.roleLabel}
                              </Typography>
                            </div>
                          </div>
                        </AccordionSummary>

                        <AccordionDetails className='pt-0 pb-3.5 px-4'>
                          <Typography variant='body2' color='text.secondary' className='mbe-3'>
                            {acc.summary}
                          </Typography>

                          <div className='flex items-center justify-between gap-2'>
                            {acc.videoUrl ? (
                              <Chip
                                size='small'
                                variant='tonal'
                                color='info'
                                icon={<i className='tabler-video text-sm' />}
                                label={acc.videoDuration ? `Video · ${acc.videoDuration}` : 'Ada Video'}
                              />
                            ) : (
                              <Chip
                                size='small'
                                variant='outlined'
                                color='secondary'
                                label='Panduan Teks'
                              />
                            )}

                            <Button
                              size='small'
                              variant={isSelected ? 'contained' : 'text'}
                              onClick={() => setSelectedAccountId(acc.id)}
                            >
                              {isSelected ? 'Ditampilkan' : 'Lihat Detail'}
                            </Button>
                          </div>
                        </AccordionDetails>
                      </Accordion>
                    )
                  })}
                </CardContent>
              </Card>
            </Grid>

            <Grid size={{ xs: 12, lg: 7 }}>
              <Card sx={{ border: '1px solid var(--mui-palette-divider)', borderRadius: 2.5 }}>
                <CardContent className='flex flex-col gap-5 p-6'>
                  <div className='flex flex-wrap items-center justify-between gap-3'>
                    <div className='flex items-center gap-3.5'>
                      <Avatar
                        src={activeAccount.avatarUrl || undefined}
                        alt={activeAccount.accountName}
                        className='bs-12 is-12 font-semibold'
                        sx={{
                          bgcolor: 'var(--mui-palette-primary-lightOpacity)',
                          color: 'var(--mui-palette-primary-main)'
                        }}
                      >
                        {!activeAccount.avatarUrl && getInitials(activeAccount.accountName)}
                      </Avatar>

                      <div>
                        <Typography variant='h5' className='font-semibold'>
                          {activeAccount.accountName}
                        </Typography>
                        <Typography variant='body2' color='text.secondary'>
                          {activeAccount.roleLabel}
                        </Typography>
                      </div>
                    </div>

                    <Chip
                      size='small'
                      variant='tonal'
                      color='primary'
                      icon={<i className='tabler-user-check text-sm' />}
                      label='Panduan Akun'
                    />
                  </div>

                  <Divider />

                  <div className='flex flex-col gap-3'>
                    <Typography variant='subtitle1' className='font-semibold'>
                      Gambaran Peran & Penggunaan
                    </Typography>
                    <Typography variant='body2' color='text.secondary' sx={{ lineHeight: 1.75 }}>
                      {activeAccount.summary}
                    </Typography>

                    {activeAccount.highlights && activeAccount.highlights.length > 0 && (
                      <div className='flex flex-col gap-2 pt-1'>
                        {activeAccount.highlights.map((point, idx) => (
                          <div key={idx} className='flex items-start gap-2.5'>
                            <i className='tabler-circle-check text-success text-lg shrink-0 mt-0.5' />
                            <Typography variant='body2' color='text.primary'>
                              {point}
                            </Typography>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className='flex flex-col gap-3'>
                    <div className='flex flex-wrap items-center justify-between gap-2'>
                      <div className='flex items-center gap-2'>
                        <i className='tabler-player-play text-primary text-lg' />
                        <Typography variant='subtitle1' className='font-semibold'>
                          {activeAccount.videoTitle || 'Video Panduan'}
                        </Typography>
                      </div>

                      {activeAccount.videoDuration && (
                        <Chip size='small' variant='outlined' label={activeAccount.videoDuration} />
                      )}
                    </div>

                    {embedUrl ? (
                      <Box
                        sx={{
                          position: 'relative',
                          width: '100%',
                          paddingTop: '56.25%',
                          borderRadius: 2,
                          overflow: 'hidden',
                          border: '1px solid var(--mui-palette-divider)',
                          backgroundColor: 'var(--mui-palette-action-hover)'
                        }}
                      >
                        <iframe
                          src={embedUrl}
                          title={activeAccount.videoTitle || activeAccount.accountName}
                          allow='accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture'
                          allowFullScreen
                          style={{
                            position: 'absolute',
                            top: 0,
                            left: 0,
                            width: '100%',
                            height: '100%',
                            border: 0
                          }}
                        />
                      </Box>
                    ) : (
                      <Box
                        className='flex flex-col items-center justify-center text-center py-8 px-4 rounded-xl'
                        sx={{
                          border: '1px dashed var(--mui-palette-divider)',
                          backgroundColor:
                            'color-mix(in srgb, var(--mui-palette-background-default) 55%, transparent)'
                        }}
                      >
                        <i className='tabler-video-off text-2xl text-textSecondary mbe-1.5' />
                        <Typography variant='body2' className='font-medium'>
                          Belum ada video terpasang untuk akun ini
                        </Typography>
                        <Typography variant='caption' color='text.secondary'>
                          Penjelasan tertulis di atas sudah cukup sebagai panduan singkat.
                        </Typography>
                      </Box>
                    )}
                  </div>

                  {activeAccount.ctaHref && activeAccount.ctaLabel && (
                    <>
                      <Divider />
                      <div className='flex justify-end'>
                        <Button
                          component={Link}
                          href={activeAccount.ctaHref}
                          variant='contained'
                          endIcon={<i className='tabler-arrow-right' />}
                        >
                          {activeAccount.ctaLabel}
                        </Button>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        </div>
      )}

      {/* Panduan Langkah demi Langkah per Modul */}
      <div className='flex items-center justify-between gap-2'>
        <div>
          <Typography variant='h5' className='font-semibold'>
            Panduan Penggunaan Modul
          </Typography>
          <Typography variant='body2' color='text.secondary'>
            Alur standar pengelolaan data pada panel administrator
          </Typography>
        </div>

        {activeCategory !== 'all' && (
          <Button
            size='small'
            variant='outlined'
            color='secondary'
            startIcon={<i className='tabler-filter-off' />}
            onClick={() => setActiveCategory('all')}
          >
            Tampilkan Semua Kategori
          </Button>
        )}
      </div>

      {filteredGuides.length === 0 ? (
        <Alert severity='info'>
          Tidak ada panduan yang cocok dengan pencarian &ldquo;{search}&rdquo;. Coba kata kunci lain
          atau reset filter kategori.
        </Alert>
      ) : (
        <Grid container spacing={5}>
          {filteredGuides.map(guide => (
            <Grid size={{ xs: 12, md: 6 }} key={guide.id}>
              <Card className='h-full' sx={{ border: '1px solid var(--mui-palette-divider)' }}>
                <CardContent className='flex flex-col gap-4 h-full'>
                  <div>
                    <Typography variant='h6' className='font-semibold mbe-1'>
                      {guide.title}
                    </Typography>
                    <Typography variant='body2' color='text.secondary'>
                      {guide.summary}
                    </Typography>
                  </div>

                  <Divider />

                  <div className='flex flex-col gap-2.5'>
                    {guide.steps.map((step, index) => (
                      <div key={index} className='flex items-start gap-2.5'>
                        <span
                          className='inline-flex items-center justify-center rounded-full bs-5 is-5 text-xs font-semibold shrink-0 mt-0.5'
                          style={{
                            backgroundColor: 'var(--mui-palette-primary-lightOpacity)',
                            color: 'var(--mui-palette-primary-main)'
                          }}
                        >
                          {index + 1}
                        </span>
                        <Typography variant='body2' color='text.primary'>
                          {step}
                        </Typography>
                      </div>
                    ))}
                  </div>

                  {guide.actionHref && guide.actionLabel && (
                    <div className='mt-auto pt-2'>
                      <Button
                        component={Link}
                        href={guide.actionHref}
                        size='small'
                        variant='tonal'
                        endIcon={<i className='tabler-arrow-right' />}
                      >
                        {guide.actionLabel}
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}

      {/* FAQ */}
      <Card sx={{ border: '1px solid var(--mui-palette-divider)' }}>
        <CardContent className='flex flex-col gap-4'>
          <div>
            <Typography variant='h5' className='font-semibold'>
              Pertanyaan yang Sering Diajukan (FAQ)
            </Typography>
            <Typography variant='body2' color='text.secondary'>
              Jawaban cepat seputar aturan validasi dan operasional sistem
            </Typography>
          </div>

          <div>
            {filteredFaqs.map(faq => (
              <Accordion
                key={faq.id}
                expanded={expandedFaq === faq.id}
                onChange={(_, isExpanded) => setExpandedFaq(isExpanded ? faq.id : false)}
                disableGutters
                elevation={0}
                sx={{
                  border: '1px solid var(--mui-palette-divider)',
                  borderRadius: '8px !important',
                  mb: 2,
                  '&:before': { display: 'none' }
                }}
              >
                <AccordionSummary expandIcon={<i className='tabler-chevron-down' />}>
                  <Typography className='font-semibold'>{faq.question}</Typography>
                </AccordionSummary>
                <AccordionDetails>
                  <Typography variant='body2' color='text.secondary'>
                    {faq.answer}
                  </Typography>
                </AccordionDetails>
              </Accordion>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Bantuan Teknis */}
      <Card
        sx={{
          border: '1px solid var(--mui-palette-divider)',
          backgroundColor: 'color-mix(in srgb, var(--mui-palette-background-default) 50%, transparent)'
        }}
      >
        <CardContent className='flex flex-wrap items-center justify-between gap-4'>
          <div className='flex items-center gap-3.5'>
            <Box
              className='flex items-center justify-center rounded-full bs-12 is-12 shrink-0'
              sx={{
                backgroundColor: 'var(--mui-palette-primary-lightOpacity)',
                color: 'var(--mui-palette-primary-main)'
              }}
            >
              <i className='tabler-headset text-2xl' />
            </Box>

            <div>
              <Typography variant='h6' className='font-semibold'>
                Butuh Bantuan Teknis Lebih Lanjut?
              </Typography>
              <Typography variant='body2' color='text.secondary'>
                Jika menemukan kendala akses, perubahan struktur role, atau bug aplikasi, hubungi
                Administrator Utama atau Tim Teknis DISKOP.
              </Typography>
            </div>
          </div>

          <div className='flex flex-wrap items-center gap-3'>
            <Button
              component={Link}
              href='/admin/access/activity'
              variant='outlined'
              color='secondary'
              startIcon={<i className='tabler-history' />}
            >
              Cek Log Aktivitas
            </Button>
            <Button
              component={Link}
              href='/admin/settings'
              variant='contained'
              startIcon={<i className='tabler-settings' />}
            >
              Pengaturan Sistem
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export default HelpCenterView
