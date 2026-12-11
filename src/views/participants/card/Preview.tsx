'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import Link from 'next/link'

import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Grid from '@mui/material/Grid2'
import Skeleton from '@mui/material/Skeleton'

import QRCode from 'qrcode'

import type { ParticipantDetailPayload } from '@/services/participant/participant-detail.service'

import PreviewCard from './PreviewCard'
import PreviewActions from './PreviewActions'

type PreviewProps = {
  participantId?: string
  backBasePath?: string
}

export type CardTrainingOption = {
  id: string
  code: string
  title: string
  category: string
  location: string
  schedule: string
  status: string
}

function formatScheduleRange(startIso?: string | null, endIso?: string | null): string {
  if (!startIso) return 'Menyesuaikan Jadwal'
  const start = new Date(startIso)
  if (Number.isNaN(start.getTime())) return 'Menyesuaikan Jadwal'

  const fmt = new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  })

  if (!endIso) return fmt.format(start)
  const end = new Date(endIso)
  if (Number.isNaN(end.getTime())) return fmt.format(start)
  return `${fmt.format(start)} — ${fmt.format(end)}`
}

const Preview = ({ participantId, backBasePath = '/admin/participants' }: PreviewProps) => {
  const [data, setData] = useState<ParticipantDetailPayload | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedTrainingId, setSelectedTrainingId] = useState<string>('')
  const [qrDataUrl, setQrDataUrl] = useState<string>('')
  const [downloading, setDownloading] = useState(false)
  const cardRef = useRef<HTMLDivElement | null>(null)

  const loadDetail = useCallback(async () => {
    if (!participantId) {
      setError('ID peserta tidak valid.')
      setLoading(false)
      return
    }

    setLoading(true)
    setError('')
    try {
      const res = await fetch(
        `/api/participants/${encodeURIComponent(participantId)}/detail`,
        {
          cache: 'no-store',
          credentials: 'include'
        }
      )
      const json = await res.json().catch(() => null)
      if (!res.ok || !json?.success || !json?.data) {
        throw new Error(json?.message || 'Gagal memuat data kartu peserta.')
      }
      const detail = json.data as ParticipantDetailPayload
      setData(detail)
      if (detail.trainings.length > 0) {
        setSelectedTrainingId(detail.trainings[0].trainingId)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat kartu peserta.')
    } finally {
      setLoading(false)
    }
  }, [participantId])

  useEffect(() => {
    void loadDetail()
  }, [loadDetail])

  const trainingOptions: CardTrainingOption[] = useMemo(() => {
    if (!data) return []
    return data.trainings.map(t => ({
      id: t.trainingId,
      code: t.trainingCode,
      title: t.trainingTitle,
      category: t.trainingCategory || t.batchLabel || `Pelatihan ${t.trainingMethod}`,
      location:
        t.trainingLocation ||
        (t.trainingMethod === 'ONLINE'
          ? 'Daring (Online)'
          : 'Balai Latihan Kerja Banjarbaru'),
      schedule: formatScheduleRange(t.startDate, t.endDate),
      status: t.attendanceStatus
    }))
  }, [data])

  const activeTraining = useMemo(() => {
    if (!trainingOptions.length) return null
    return (
      trainingOptions.find(t => t.id === selectedTrainingId) ??
      trainingOptions[0]
    )
  }, [selectedTrainingId, trainingOptions])

  const cardCode = useMemo(() => {
    if (!data) return participantId || 'PST-2026'
    return (
      data.participantProfile.participantCode ||
      `PST-${data.user.publicId.slice(0, 8).toUpperCase()}`
    )
  }, [data, participantId])

  const verificationCode = useMemo(() => {
    if (!data) return 'DSKP-VERIFY'
    const a = data.user.publicId.replace(/-/g, '').slice(0, 4).toUpperCase()
    const b = (activeTraining?.code || data.user.id).replace(/[^A-Z0-9]/gi, '').slice(-4).toUpperCase()
    return `DSKP-${a}-${b}`
  }, [activeTraining?.code, data])

  useEffect(() => {
    if (!data) return
    const origin = typeof window !== 'undefined' ? window.location.origin : ''
    const params = new URLSearchParams({ type: 'participant' })
    if (activeTraining?.code) {
      params.set('training', activeTraining.code)
    }

    const verifyPath = `/verify/card/${encodeURIComponent(data.user.publicId)}?${params.toString()}`
    const qrPayload = origin ? `${origin}${verifyPath}` : verifyPath

    QRCode.toDataURL(qrPayload, {
      width: 240,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: { dark: '#0f172a', light: '#ffffff' }
    })
      .then(url => setQrDataUrl(url))
      .catch(() => setQrDataUrl(''))
  }, [activeTraining?.code, data])

  const handlePrint = () => {
    window.print()
  }

  const handleDownload = async () => {
    if (!data) return
    setDownloading(true)
    try {
      const canvas = document.createElement('canvas')
      canvas.width = 1280
      canvas.height = 760
      const ctx = canvas.getContext('2d')
      if (!ctx) return

      // Background
      const grad = ctx.createLinearGradient(0, 0, 1280, 760)
      grad.addColorStop(0, '#0f172a')
      grad.addColorStop(0.55, '#1e293b')
      grad.addColorStop(1, '#1d4ed8')
      ctx.fillStyle = grad
      ctx.fillRect(0, 0, 1280, 760)

      // White card body overlay
      ctx.fillStyle = '#ffffff'
      ctx.beginPath()
      ctx.roundRect(40, 220, 1200, 440, 20)
      ctx.fill()

      // Header text
      ctx.fillStyle = '#e2e8f0'
      ctx.font = 'bold 20px sans-serif'
      ctx.fillText('PEMERINTAH KOTA BANJARBARU — DINAS KOPERASI DAN USAHA MIKRO', 56, 76)

      ctx.fillStyle = '#ffffff'
      ctx.font = 'bold 40px sans-serif'
      ctx.fillText('KARTU KEPESERTAAN PELATIHAN', 56, 148)

      ctx.fillStyle = '#93c5fd'
      ctx.font = 'bold 22px sans-serif'
      ctx.fillText(`ID: ${cardCode}`, 56, 190)

      // Avatar circle / box
      const loadImg = (src: string) =>
        new Promise<HTMLImageElement | null>(resolve => {
          const img = new Image()
          img.crossOrigin = 'anonymous'
          img.onload = () => resolve(img)
          img.onerror = () => resolve(null)
          img.src = src
        })

      const avatarImg = data.baseProfile.avatarUrl
        ? await loadImg(data.baseProfile.avatarUrl)
        : null

      if (avatarImg) {
        ctx.save()
        ctx.beginPath()
        ctx.roundRect(72, 255, 130, 130, 16)
        ctx.clip()
        ctx.drawImage(avatarImg, 72, 255, 130, 130)
        ctx.restore()
      } else {
        ctx.fillStyle = '#e0e7ff'
        ctx.beginPath()
        ctx.roundRect(72, 255, 130, 130, 16)
        ctx.fill()
        ctx.fillStyle = '#3730a3'
        ctx.font = 'bold 42px sans-serif'
        const initials = data.user.fullName
          .split(' ')
          .slice(0, 2)
          .map(p => p[0])
          .join('')
          .toUpperCase()
        ctx.fillText(initials || 'PS', 110, 335)
      }

      // Participant details
      ctx.fillStyle = '#64748b'
      ctx.font = 'bold 16px sans-serif'
      ctx.fillText('NAMA PESERTA', 230, 280)

      ctx.fillStyle = '#0f172a'
      ctx.font = 'bold 34px sans-serif'
      ctx.fillText(data.user.fullName.slice(0, 36), 230, 322)

      ctx.fillStyle = '#15803d'
      ctx.font = 'bold 18px sans-serif'
      const verifyLabel =
        data.participantProfile.verificationStatus === 'VERIFIED'
          ? '● PESERTA TERVERIFIKASI'
          : '● PESERTA TERDAFTAR'
      ctx.fillText(verifyLabel, 230, 358)

      // Training box
      ctx.fillStyle = '#64748b'
      ctx.font = 'bold 16px sans-serif'
      ctx.fillText('PROGRAM PELATIHAN', 72, 435)

      ctx.fillStyle = '#1e293b'
      ctx.font = 'bold 28px sans-serif'
      ctx.fillText((activeTraining?.title || 'Peserta Terdaftar Platform DISKOP').slice(0, 48), 72, 472)

      ctx.fillStyle = '#475569'
      ctx.font = '20px sans-serif'
      ctx.fillText(
        `${activeTraining?.category || 'Program Pelatihan'} • ${activeTraining?.schedule || 'Aktif'}`,
        72,
        510
      )
      ctx.fillText(`Lokasi: ${activeTraining?.location || 'Banjarbaru'}`, 72, 545)

      ctx.fillStyle = '#64748b'
      ctx.font = '18px sans-serif'
      ctx.fillText(
        `Kode Program: ${activeTraining?.code || '-'}   |   Kode Verifikasi: ${verificationCode}`,
        72,
        615
      )

      // QR Code on right side
      if (qrDataUrl) {
        const qrImg = await loadImg(qrDataUrl)
        if (qrImg) {
          ctx.drawImage(qrImg, 960, 275, 220, 220)
        }
      }

      ctx.fillStyle = '#475569'
      ctx.font = 'bold 16px sans-serif'
      ctx.fillText('SCAN VERIFIKASI', 998, 525)
      ctx.fillStyle = '#0f172a'
      ctx.font = 'bold 18px monospace'
      ctx.fillText(verificationCode, 985, 558)

      // Trigger download
      const url = canvas.toDataURL('image/png')
      const a = document.createElement('a')
      a.href = url
      a.download = `kartu-peserta-${cardCode}.png`
      a.click()
    } finally {
      setDownloading(false)
    }
  }

  if (loading) {
    return (
      <Grid container spacing={6}>
        <Grid size={{ xs: 12, md: 9 }}>
          <Skeleton variant='rounded' height={460} />
        </Grid>
        <Grid size={{ xs: 12, md: 3 }}>
          <Skeleton variant='rounded' height={360} />
        </Grid>
      </Grid>
    )
  }

  if (error || !data) {
    return (
      <Alert
        severity='error'
        action={
          <Button component={Link} href={backBasePath} color='inherit' size='small'>
            Kembali
          </Button>
        }
      >
        {error || 'Data peserta tidak ditemukan.'}
      </Alert>
    )
  }

  return (
    <Grid container spacing={6}>
      {/* Participant Card */}
      <Grid size={{ xs: 12, md: 9 }}>
        <div ref={cardRef}>
          <PreviewCard
            participant={{
              id: cardCode,
              name: data.user.fullName,
              avatar: data.baseProfile.avatarUrl || '/images/avatars/default.png',
              verificationStatus: data.participantProfile.verificationStatus,
              training: activeTraining?.title || 'Peserta Terdaftar Platform DISKOP',
              trainingType:
                activeTraining?.category || 'Pelatihan Koperasi & UMKM',
              trainingCode: activeTraining?.code || '-',
              schedule: activeTraining?.schedule || 'Menyesuaikan Jadwal',
              location: activeTraining?.location || 'Kota Banjarbaru',
              organizer: 'Pemerintah Kota Banjarbaru',
              department: 'Dinas Koperasi dan Usaha Mikro',
              verificationCode,
              qrDataUrl
            }}
          />
        </div>
      </Grid>

      {/* Actions */}
      <Grid size={{ xs: 12, md: 3 }}>
        <PreviewActions
          participantId={cardCode}
          participantUserId={data.user.id}
          backBasePath={backBasePath}
          verificationStatus={data.participantProfile.verificationStatus}
          trainingOptions={trainingOptions}
          selectedTrainingId={activeTraining?.id ?? ''}
          onChangeTraining={setSelectedTrainingId}
          downloading={downloading}
          onPrint={handlePrint}
          onDownload={handleDownload}
        />
      </Grid>
    </Grid>
  )
}

export default Preview
