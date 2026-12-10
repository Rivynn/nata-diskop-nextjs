'use client'

import { useMemo, useState } from 'react'

// MUI Imports
import Accordion from '@mui/material/Accordion'
import AccordionDetails from '@mui/material/AccordionDetails'
import AccordionSummary from '@mui/material/AccordionSummary'
import Avatar from '@mui/material/Avatar'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import Divider from '@mui/material/Divider'
import Grid from '@mui/material/Grid2'
import Typography from '@mui/material/Typography'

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

type Props = {
  items?: HelpAccountItem[]
}

const DEFAULT_ACCOUNT_ITEMS: HelpAccountItem[] = [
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
        return `https://www.youtube.com/embed/${parsed.pathname.split('/embed/')[1]?.split('/')[0]}`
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

const AccountHelpSection = ({ items = DEFAULT_ACCOUNT_ITEMS }: Props) => {
  const [selectedId, setSelectedId] = useState<string>(items[0]?.id ?? '')
  const [expandedId, setExpandedId] = useState<string | false>(items[0]?.id ?? false)

  const activeItem = useMemo(() => {
    return items.find(item => item.id === selectedId) ?? items[0] ?? null
  }, [items, selectedId])

  const embedUrl = useMemo(() => getYouTubeEmbedUrl(activeItem?.videoUrl), [activeItem?.videoUrl])

  if (!activeItem) return null

  return (
    <Grid container spacing={6} alignItems='flex-start'>
      {/* Kiri: Dropdown / Accordion per Akun */}
      <Grid size={{ xs: 12, lg: 5 }}>
        <Card sx={{ border: '1px solid var(--mui-palette-divider)' }}>
          <CardContent className='flex flex-col gap-3'>
            <div>
              <Typography variant='h6' className='font-semibold'>
                Panduan per Jenis Akun
              </Typography>
              <Typography variant='body2' color='text.secondary'>
                Buka dropdown akun untuk melihat ringkasan atau pilih untuk tampilkan di panel kanan
              </Typography>
            </div>

            <div className='flex flex-col gap-2.5 pt-1'>
              {items.map(item => {
                const isSelected = item.id === activeItem.id
                const isExpanded = expandedId === item.id

                return (
                  <Accordion
                    key={item.id}
                    expanded={isExpanded}
                    onChange={(_, nextExpanded) => {
                      setExpandedId(nextExpanded ? item.id : false)
                      setSelectedId(item.id)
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
                          src={item.avatarUrl || undefined}
                          alt={item.accountName}
                          className='bs-9 is-9 shrink-0 text-sm font-semibold'
                          sx={{
                            bgcolor: 'var(--mui-palette-primary-lightOpacity)',
                            color: 'var(--mui-palette-primary-main)'
                          }}
                        >
                          {!item.avatarUrl && getInitials(item.accountName)}
                        </Avatar>

                        <div className='min-is-0'>
                          <Typography variant='subtitle2' className='font-semibold truncate'>
                            {item.accountName}
                          </Typography>
                          <Typography variant='caption' color='text.secondary' className='block truncate'>
                            {item.roleLabel}
                          </Typography>
                        </div>
                      </div>
                    </AccordionSummary>

                    <AccordionDetails className='pt-0 pb-3.5 px-4'>
                      <Typography variant='body2' color='text.secondary' className='mbe-3'>
                        {item.summary}
                      </Typography>

                      <div className='flex items-center justify-between gap-2'>
                        {item.videoUrl ? (
                          <Chip
                            size='small'
                            variant='tonal'
                            color='info'
                            icon={<i className='tabler-video text-sm' />}
                            label={item.videoDuration ? `Video · ${item.videoDuration}` : 'Ada Video'}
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
                          onClick={() => setSelectedId(item.id)}
                        >
                          {isSelected ? 'Sedang Ditampilkan' : 'Buka di Panel'}
                        </Button>
                      </div>
                    </AccordionDetails>
                  </Accordion>
                )
              })}
            </div>
          </CardContent>
        </Card>
      </Grid>

      {/* Kanan: Detail Penjelasan + Video */}
      <Grid size={{ xs: 12, lg: 7 }}>
        <Card
          sx={{
            border: '1px solid var(--mui-palette-divider)',
            borderRadius: 2.5
          }}
        >
          <CardContent className='flex flex-col gap-5 p-6'>
            {/* Header Detail */}
            <div className='flex flex-wrap items-center justify-between gap-3'>
              <div className='flex items-center gap-3.5'>
                <Avatar
                  src={activeItem.avatarUrl || undefined}
                  alt={activeItem.accountName}
                  className='bs-12 is-12 font-semibold'
                  sx={{
                    bgcolor: 'var(--mui-palette-primary-lightOpacity)',
                    color: 'var(--mui-palette-primary-main)'
                  }}
                >
                  {!activeItem.avatarUrl && getInitials(activeItem.accountName)}
                </Avatar>

                <div>
                  <Typography variant='h5' className='font-semibold'>
                    {activeItem.accountName}
                  </Typography>
                  <Typography variant='body2' color='text.secondary'>
                    {activeItem.roleLabel}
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

            {/* Penjelasan */}
            <div className='flex flex-col gap-3'>
              <Typography variant='subtitle1' className='font-semibold'>
                Gambaran Peran & Penggunaan
              </Typography>
              <Typography variant='body2' color='text.secondary' sx={{ lineHeight: 1.75 }}>
                {activeItem.summary}
              </Typography>

              {activeItem.highlights && activeItem.highlights.length > 0 && (
                <div className='flex flex-col gap-2 pt-1'>
                  {activeItem.highlights.map((point, idx) => (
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

            {/* Video Section (Opsional jika ada) */}
            <div className='flex flex-col gap-3'>
              <div className='flex flex-wrap items-center justify-between gap-2'>
                <div className='flex items-center gap-2'>
                  <i className='tabler-player-play text-primary text-lg' />
                  <Typography variant='subtitle1' className='font-semibold'>
                    {activeItem.videoTitle || 'Video Panduan'}
                  </Typography>
                </div>

                {activeItem.videoDuration && (
                  <Chip size='small' variant='outlined' label={activeItem.videoDuration} />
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
                    title={activeItem.videoTitle || activeItem.accountName}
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

            {/* Footer Aksi */}
            {activeItem.ctaHref && activeItem.ctaLabel && (
              <>
                <Divider />
                <div className='flex justify-end'>
                  <Button
                    href={activeItem.ctaHref}
                    variant='contained'
                    endIcon={<i className='tabler-arrow-right' />}
                  >
                    {activeItem.ctaLabel}
                  </Button>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </Grid>
    </Grid>
  )
}

export default AccountHelpSection
