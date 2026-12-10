'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

import * as faceapi from 'face-api.js'

import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import CardHeader from '@mui/material/CardHeader'
import Chip from '@mui/material/Chip'
import CircularProgress from '@mui/material/CircularProgress'
import Divider from '@mui/material/Divider'
import Grid from '@mui/material/Grid2'
import LinearProgress from '@mui/material/LinearProgress'
import Skeleton from '@mui/material/Skeleton'
import Typography from '@mui/material/Typography'

import CustomAvatar from '@core/components/mui/Avatar'
import {
  averageAndNormalizeDescriptors,
  detectAccurateFace,
  detectFace,
  loadFaceModels
} from '@/libs/face/face-api'
import type { FaceBiometricStatusDTO } from '@/services/participant/faceBiometric.service'

type Props = {
  embedded?: boolean
}

type PoseStep = {
  id: 'front' | 'left' | 'right' | 'up' | 'down'
  label: string
  description: string
  icon: string
}

type ScanStatus =
  | 'idle'
  | 'loading'
  | 'scanning'
  | 'countdown'
  | 'capturing'
  | 'saving'
  | 'complete'
  | 'error'

const STEPS: PoseStep[] = [
  {
    id: 'front',
    label: 'Hadap Lurus',
    description: 'Hadapkan wajah lurus dan sejajar ke tengah kamera',
    icon: 'tabler-face-id'
  },
  {
    id: 'left',
    label: 'Hadap Kiri',
    description: 'Putar kepala sedikit ke kiri dengan wajah tetap terlihat',
    icon: 'tabler-arrow-left'
  },
  {
    id: 'right',
    label: 'Hadap Kanan',
    description: 'Putar kepala sedikit ke kanan dengan wajah tetap terlihat',
    icon: 'tabler-arrow-right'
  },
  {
    id: 'up',
    label: 'Arahkan Ke Atas',
    description: 'Dongakkan kepala sedikit ke atas',
    icon: 'tabler-arrow-up'
  },
  {
    id: 'down',
    label: 'Arahkan Ke Bawah',
    description: 'Tundukkan kepala sedikit ke bawah',
    icon: 'tabler-arrow-down'
  }
]

const DETECTION_INTERVAL_MS = 120
const REQUIRED_STABLE_SAMPLES = 5
const COUNTDOWN_SECONDS = 2

function avgPoint(points: faceapi.Point[]) {
  if (!points.length) return { x: 0, y: 0 }
  return {
    x: points.reduce((s, p) => s + p.x, 0) / points.length,
    y: points.reduce((s, p) => s + p.y, 0) / points.length
  }
}

function calculatePose(landmarks: faceapi.FaceLandmarks68) {
  const leftEye = avgPoint(landmarks.getLeftEye())
  const rightEye = avgPoint(landmarks.getRightEye())
  const eyeCenter = { x: (leftEye.x + rightEye.x) / 2, y: (leftEye.y + rightEye.y) / 2 }
  const eyeDistance = Math.max(Math.abs(rightEye.x - leftEye.x), 1)
  const nose = avgPoint(landmarks.getNose().slice(2, 5))
  const mouth = avgPoint(landmarks.getMouth())
  const faceHeight = Math.max(Math.abs(mouth.y - eyeCenter.y), 1)

  return {
    yaw: (nose.x - eyeCenter.x) / eyeDistance,
    pitch: (nose.y - eyeCenter.y) / faceHeight
  }
}

function isPoseMatched(pose: { yaw: number; pitch: number }, stepId: PoseStep['id']): boolean {
  switch (stepId) {
    case 'front':
      return Math.abs(pose.yaw) < 0.09 && pose.pitch >= 0.38 && pose.pitch <= 0.62
    case 'left':
      return pose.yaw > 0.11 && pose.pitch >= 0.30 && pose.pitch <= 0.70
    case 'right':
      return pose.yaw < -0.11 && pose.pitch >= 0.30 && pose.pitch <= 0.70
    case 'up':
      return Math.abs(pose.yaw) < 0.13 && pose.pitch < 0.42
    case 'down':
      return Math.abs(pose.yaw) < 0.13 && pose.pitch > 0.58
    default:
      return false
  }
}

function formatDateTime(iso?: string | null): string {
  if (!iso) return '-'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '-'
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(date)
}

export default function ParticipantFaceRegisterView({ embedded = false }: Props) {
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const detectTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const countdownTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const detectingRef = useRef(false)
  const captureLockRef = useRef(false)
  const countdownRunningRef = useRef(false)
  const poseValidRef = useRef(false)
  const stepIndexRef = useRef(0)
  const stableSamplesRef = useRef(0)
  const descriptorsRef = useRef<number[][]>([])
  const poseLabelsRef = useRef<string[]>([])

  const [loadingProfile, setLoadingProfile] = useState(true)
  const [biometricStatus, setBiometricStatus] = useState<FaceBiometricStatusDTO | null>(null)
  const [scanMode, setScanMode] = useState(false)
  const [scanStatus, setScanStatus] = useState<ScanStatus>('idle')
  const [currentStep, setCurrentStep] = useState(0)
  const [faceDetected, setFaceDetected] = useState(false)
  const [poseValid, setPoseValid] = useState(false)
  const [stablePercent, setStablePercent] = useState(0)
  const [countdown, setCountdown] = useState<number | null>(null)
  const [confidence, setConfidence] = useState(0)
  const [message, setMessage] = useState<{ severity: 'success' | 'error' | 'info'; text: string } | null>(
    null
  )
  const [deleting, setDeleting] = useState(false)

  const stopCameraAndTimers = useCallback(() => {
    if (detectTimerRef.current) {
      clearInterval(detectTimerRef.current)
      detectTimerRef.current = null
    }
    if (countdownTimerRef.current) {
      clearInterval(countdownTimerRef.current)
      countdownTimerRef.current = null
    }
    countdownRunningRef.current = false
    captureLockRef.current = false
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop())
      streamRef.current = null
    }
  }, [])

  const loadStatus = useCallback(async () => {
    setLoadingProfile(true)
    try {
      const res = await fetch('/api/participant/face-biometric', {
        cache: 'no-store',
        credentials: 'include'
      })
      const json = await res.json().catch(() => null)
      if (res.ok && json?.success && json?.data) {
        setBiometricStatus(json.data as FaceBiometricStatusDTO)
      }
    } finally {
      setLoadingProfile(false)
    }
  }, [])

  useEffect(() => {
    void loadStatus()
    return () => {
      stopCameraAndTimers()
    }
  }, [loadStatus, stopCameraAndTimers])

  const cancelCountdown = useCallback(() => {
    if (countdownTimerRef.current) {
      clearInterval(countdownTimerRef.current)
      countdownTimerRef.current = null
    }
    countdownRunningRef.current = false
    setCountdown(null)
  }, [])

  const saveAllDescriptors = useCallback(async () => {
    setScanStatus('saving')
    try {
      const res = await fetch('/api/participant/face-biometric', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          descriptors: descriptorsRef.current,
          poseLabels: poseLabelsRef.current
        })
      })
      const json = await res.json().catch(() => null)
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || 'Gagal menyimpan data wajah.')
      }

      stopCameraAndTimers()
      setBiometricStatus(json.data as FaceBiometricStatusDTO)
      setScanStatus('complete')
      setScanMode(false)
      setMessage({
        severity: 'success',
        text: json.message || 'Registrasi Face ID berhasil disimpan ke database.'
      })
    } catch (err) {
      setScanStatus('error')
      setMessage({
        severity: 'error',
        text: err instanceof Error ? err.message : 'Gagal menyimpan registrasi wajah.'
      })
    }
  }, [stopCameraAndTimers])

  const captureMultiFramePose = useCallback(async () => {
    if (captureLockRef.current) return
    const video = videoRef.current
    if (!video) return

    captureLockRef.current = true
    setScanStatus('capturing')

    try {
      const frameVectors: Float32Array[] = []
      for (let i = 0; i < 3; i++) {
        const res = await detectAccurateFace(video)
        if (res?.descriptor) {
          frameVectors.push(res.descriptor)
        }
        if (i < 2) {
          await new Promise(r => setTimeout(r, 110))
        }
      }

      if (frameVectors.length === 0) {
        captureLockRef.current = false
        stableSamplesRef.current = 0
        setStablePercent(0)
        setScanStatus('scanning')
        return
      }

      const meanVector = averageAndNormalizeDescriptors(frameVectors)
      const stepObj = STEPS[stepIndexRef.current]
      descriptorsRef.current.push(meanVector)
      poseLabelsRef.current.push(stepObj?.label ?? `Pose ${stepIndexRef.current + 1}`)

      const nextStep = stepIndexRef.current + 1
      if (nextStep >= STEPS.length) {
        await saveAllDescriptors()
        return
      }

      stepIndexRef.current = nextStep
      setCurrentStep(nextStep)
      stableSamplesRef.current = 0
      setStablePercent(0)
      poseValidRef.current = false
      setPoseValid(false)
      setScanStatus('scanning')
    } catch {
      setScanStatus('scanning')
    } finally {
      captureLockRef.current = false
    }
  }, [saveAllDescriptors])

  const startCountdown = useCallback(() => {
    if (countdownRunningRef.current || captureLockRef.current) return
    countdownRunningRef.current = true
    setScanStatus('countdown')
    let rem = COUNTDOWN_SECONDS
    setCountdown(rem)

    countdownTimerRef.current = setInterval(() => {
      if (!poseValidRef.current) {
        cancelCountdown()
        setScanStatus('scanning')
        return
      }

      rem -= 1
      if (rem <= 0) {
        if (countdownTimerRef.current) {
          clearInterval(countdownTimerRef.current)
          countdownTimerRef.current = null
        }
        countdownRunningRef.current = false
        setCountdown(null)
        void captureMultiFramePose()
        return
      }
      setCountdown(rem)
    }, 800)
  }, [cancelCountdown, captureMultiFramePose])

  const startCameraAndScan = useCallback(async () => {
    stopCameraAndTimers()
    setMessage(null)
    setScanMode(true)
    setScanStatus('loading')
    stepIndexRef.current = 0
    stableSamplesRef.current = 0
    descriptorsRef.current = []
    poseLabelsRef.current = []
    setCurrentStep(0)
    setStablePercent(0)
    setFaceDetected(false)
    setPoseValid(false)
    setCountdown(null)

    try {
      await loadFaceModels()

      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('Browser tidak mendukung akses kamera.')
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 960 }, height: { ideal: 720 } },
        audio: false
      })
      streamRef.current = stream

      await new Promise(r => setTimeout(r, 80))
      const video = videoRef.current
      if (!video) throw new Error('Elemen kamera belum siap.')

      video.srcObject = stream
      await new Promise<void>(resolve => {
        if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
          resolve()
          return
        }
        video.onloadedmetadata = () => resolve()
      })
      await video.play()

      if (canvasRef.current && video.videoWidth > 0) {
        canvasRef.current.width = video.videoWidth
        canvasRef.current.height = video.videoHeight
      }

      setScanStatus('scanning')

      detectTimerRef.current = setInterval(async () => {
        if (detectingRef.current || captureLockRef.current) return
        const vid = videoRef.current
        const canvas = canvasRef.current
        if (!vid || vid.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) return

        detectingRef.current = true
        try {
          const result = await detectFace(vid)
          if (canvas) {
            const ctx = canvas.getContext('2d')
            if (ctx) {
              ctx.clearRect(0, 0, canvas.width, canvas.height)
              if (result) {
                const resized = faceapi.resizeResults(result, {
                  width: vid.videoWidth,
                  height: vid.videoHeight
                })
                const valid = poseValidRef.current
                ctx.strokeStyle = valid ? '#28c76f' : '#7367f0'
                ctx.lineWidth = 3
                const b = resized.detection.box
                ctx.strokeRect(b.x, b.y, b.width, b.height)

                ctx.fillStyle = valid ? 'rgba(40, 199, 111, 0.9)' : 'rgba(115, 103, 240, 0.85)'
                for (const pt of resized.landmarks.positions) {
                  ctx.beginPath()
                  ctx.arc(pt.x, pt.y, 2, 0, Math.PI * 2)
                  ctx.fill()
                }
              }
            }
          }

          if (!result) {
            setFaceDetected(false)
            setPoseValid(false)
            poseValidRef.current = false
            stableSamplesRef.current = 0
            setStablePercent(0)
            setConfidence(0)
            cancelCountdown()
            return
          }

          setFaceDetected(true)
          setConfidence(Math.round(result.detection.score * 100))

          const step = STEPS[stepIndexRef.current]
          if (!step) return

          const pose = calculatePose(result.landmarks)
          const matched = isPoseMatched(pose, step.id)

          poseValidRef.current = matched
          setPoseValid(matched)

          if (matched) {
            stableSamplesRef.current = Math.min(REQUIRED_STABLE_SAMPLES, stableSamplesRef.current + 1)
            setStablePercent(Math.round((stableSamplesRef.current / REQUIRED_STABLE_SAMPLES) * 100))
            if (stableSamplesRef.current >= REQUIRED_STABLE_SAMPLES) {
              startCountdown()
            }
          } else {
            stableSamplesRef.current = Math.max(0, stableSamplesRef.current - 1)
            setStablePercent(Math.round((stableSamplesRef.current / REQUIRED_STABLE_SAMPLES) * 100))
            cancelCountdown()
          }
        } finally {
          detectingRef.current = false
        }
      }, DETECTION_INTERVAL_MS)
    } catch (err) {
      stopCameraAndTimers()
      setScanStatus('error')
      setMessage({
        severity: 'error',
        text: err instanceof Error ? err.message : 'Gagal mengakses kamera untuk registrasi wajah.'
      })
    }
  }, [cancelCountdown, startCountdown, stopCameraAndTimers])

  const handleDeleteBiometric = async () => {
    setDeleting(true)
    setMessage(null)
    try {
      const res = await fetch('/api/participant/face-biometric', {
        method: 'DELETE',
        credentials: 'include'
      })
      const json = await res.json().catch(() => null)
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || 'Gagal menghapus data wajah.')
      }
      await loadStatus()
      setMessage({
        severity: 'info',
        text: 'Data Face ID telah dihapus. Kamu tetap bisa absen memakai kode atau QR.'
      })
    } catch (err) {
      setMessage({
        severity: 'error',
        text: err instanceof Error ? err.message : 'Gagal menghapus data wajah.'
      })
    } finally {
      setDeleting(false)
    }
  }

  if (loadingProfile) {
    return <Skeleton variant='rounded' height={400} />
  }

  const activeStepObj = STEPS[currentStep] ?? STEPS[0]

  return (
    <Grid container spacing={6}>
      {message && (
        <Grid size={{ xs: 12 }}>
          <Alert severity={message.severity} onClose={() => setMessage(null)}>
            {message.text}
          </Alert>
        </Grid>
      )}

      {!scanMode ? (
        <Grid size={{ xs: 12 }}>
          <Card>
            <CardHeader
              title='Registrasi Wajah (Face ID)'
              subheader='Opsional: Daftarkan 5 pose wajah satu kali untuk fitur absensi Face Recognition'
              avatar={
                <CustomAvatar variant='rounded' skin='light' color='primary' size={42}>
                  <i className='tabler-face-id text-2xl' />
                </CustomAvatar>
              }
              action={
                <div className='flex items-center gap-2'>
                  <Chip size='small' variant='tonal' color='info' label='Opsional' />
                  {biometricStatus?.hasRegisteredFace && (
                    <Chip
                      size='small'
                      variant='tonal'
                      color='success'
                      icon={<i className='tabler-circle-check' />}
                      label='Terdaftar'
                    />
                  )}
                </div>
              }
            />
            <Divider />
            <CardContent className='flex flex-col gap-5'>
              {biometricStatus?.hasRegisteredFace ? (
                <>
                  <Alert severity='success' variant='outlined'>
                    <strong>Face ID Aktif.</strong> Cukup daftar sekali — data ini tidak wajib dan
                    dapat diperbarui dengan <strong>Daftar Ulang Wajah</strong> atau dihapus kapan
                    saja.
                  </Alert>

                  <Grid container spacing={4}>
                    <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                      <div className='rounded-lg border p-4'>
                        <Typography variant='caption' color='text.secondary'>
                          Sampel Pose
                        </Typography>
                        <Typography variant='h5' className='font-semibold mt-1'>
                          {biometricStatus.sampleCount} Pose
                        </Typography>
                      </div>
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                      <div className='rounded-lg border p-4'>
                        <Typography variant='caption' color='text.secondary'>
                          Terdaftar Pada
                        </Typography>
                        <Typography variant='body2' className='font-semibold mt-1'>
                          {formatDateTime(biometricStatus.registeredAt)}
                        </Typography>
                      </div>
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                      <div className='rounded-lg border p-4'>
                        <Typography variant='caption' color='text.secondary'>
                          Riwayat Pembaruan
                        </Typography>
                        <Typography variant='body2' className='font-semibold mt-1'>
                          {biometricStatus.enrollmentCount}x Registrasi
                        </Typography>
                      </div>
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                      <div className='rounded-lg border p-4'>
                        <Typography variant='caption' color='text.secondary'>
                          Terakhir Dipakai Absen
                        </Typography>
                        <Typography variant='body2' className='font-semibold mt-1'>
                          {biometricStatus.lastMatchedAt
                            ? formatDateTime(biometricStatus.lastMatchedAt)
                            : 'Belum pernah'}
                        </Typography>
                      </div>
                    </Grid>
                  </Grid>

                  <Divider />

                  <div className='flex flex-wrap items-center gap-3'>
                    <Button
                      variant='contained'
                      color='primary'
                      startIcon={<i className='tabler-refresh' />}
                      onClick={() => void startCameraAndScan()}
                    >
                      Daftar Ulang Wajah
                    </Button>
                    <Button
                      variant='tonal'
                      color='error'
                      disabled={deleting}
                      startIcon={<i className='tabler-trash' />}
                      onClick={() => void handleDeleteBiometric()}
                    >
                      {deleting ? 'Menghapus...' : 'Hapus Data Wajah'}
                    </Button>
                  </div>
                </>
              ) : (
                <div className='flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 py-2'>
                  <div className='flex items-start gap-4'>
                    <CustomAvatar variant='rounded' skin='light' color='primary' size={56}>
                      <i className='tabler-face-id text-3xl' />
                    </CustomAvatar>
                    <div className='max-w-[580px]'>
                      <Typography variant='h6' className='font-semibold'>
                        Aktifkan Face ID untuk Absensi Pelatihan (Opsional)
                      </Typography>
                      <Typography variant='body2' color='text.secondary' className='mt-1'>
                        Hanya vektor deskriptor matematis 128-dimensi yang disimpan ke database,
                        bukan file foto wajah. Kamu tetap bisa menggunakan absensi Kode maupun QR
                        kapan pun tanpa harus mengaktifkan fitur ini.
                      </Typography>
                    </div>
                  </div>

                  <Button
                    variant='contained'
                    startIcon={<i className='tabler-camera' />}
                    className='shrink-0'
                    onClick={() => void startCameraAndScan()}
                  >
                    {embedded ? 'Daftarkan Wajah' : 'Mulai Registrasi Wajah'}
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </Grid>
      ) : (
        <>
          <Grid size={{ xs: 12, lg: 7 }}>
            <Card>
              <CardHeader
                title='Pemindaian Kamera Biometrik'
                subheader='Posisikan wajah di tengah bingkai kamera dengan cahaya yang cukup'
              />
              <Divider />
              <CardContent>
                <div className='relative overflow-hidden rounded-lg bg-black aspect-[4/3]'>
                  <video
                    ref={videoRef}
                    muted
                    playsInline
                    className='is-full bs-full object-cover scale-x-[-1]'
                  />
                  <canvas
                    ref={canvasRef}
                    className='pointer-events-none absolute inset-0 is-full bs-full scale-x-[-1]'
                  />

                  {scanStatus === 'loading' && (
                    <div className='absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/70 text-white'>
                      <CircularProgress color='inherit' />
                      <Typography variant='body2' color='inherit'>
                        Menyiapkan model AI &amp; kamera...
                      </Typography>
                    </div>
                  )}

                  {scanStatus === 'saving' && (
                    <div className='absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/75 text-white'>
                      <CircularProgress color='success' />
                      <Typography variant='body1' fontWeight={600} color='inherit'>
                        Menyimpan 5 vektor pose ke database...
                      </Typography>
                    </div>
                  )}

                  {countdown !== null && (
                    <div className='absolute inset-0 flex items-center justify-center pointer-events-none'>
                      <div className='flex items-center justify-center bs-20 is-20 rounded-full bg-primary/90 text-white text-3xl font-bold shadow-lg'>
                        {countdown}
                      </div>
                    </div>
                  )}

                  <div className='absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-black/70 px-3 py-2 text-white backdrop-blur-sm'>
                    <div className='flex items-center gap-2'>
                      <span
                        className={`bs-2.5 is-2.5 rounded-full ${
                          poseValid ? 'bg-emerald-400' : faceDetected ? 'bg-violet-400' : 'bg-amber-400'
                        }`}
                      />
                      <span className='text-xs font-medium'>
                        {scanStatus === 'capturing'
                          ? 'Mengambil multi-sampel akurasi tinggi...'
                          : poseValid
                            ? 'Pose tepat! Tahan sebentar...'
                            : faceDetected
                              ? activeStepObj.description
                              : 'Wajah belum terdeteksi kamera'}
                      </span>
                    </div>
                    {faceDetected && (
                      <span className='text-xs opacity-85'>Keyakinan: {confidence}%</span>
                    )}
                  </div>
                </div>

                <div className='flex items-center justify-between gap-3 pt-4'>
                  <Button
                    variant='tonal'
                    color='secondary'
                    startIcon={<i className='tabler-x' />}
                    onClick={() => {
                      stopCameraAndTimers()
                      setScanMode(false)
                      setScanStatus('idle')
                    }}
                  >
                    Batalkan
                  </Button>

                  <Button
                    variant='outlined'
                    color='primary'
                    startIcon={<i className='tabler-refresh' />}
                    onClick={() => void startCameraAndScan()}
                  >
                    Ulangi dari Pose 1
                  </Button>
                </div>
              </CardContent>
            </Card>
          </Grid>

          <Grid size={{ xs: 12, lg: 5 }}>
            <Card className='bs-full'>
              <CardHeader
                title={activeStepObj.label}
                subheader={`Langkah ${currentStep + 1} dari ${STEPS.length} • ${activeStepObj.description}`}
              />
              <Divider />
              <CardContent className='flex flex-col gap-4'>
                <div>
                  <div className='flex items-center justify-between text-xs mb-1'>
                    <span>Kestabilan Pose Saat Ini</span>
                    <span className='font-semibold'>{stablePercent}%</span>
                  </div>
                  <LinearProgress
                    variant='determinate'
                    value={stablePercent}
                    color={poseValid ? 'success' : 'primary'}
                    className='bs-2 rounded'
                  />
                </div>

                <Divider />

                <div className='flex flex-col gap-2.5'>
                  {STEPS.map((step, idx) => {
                    const done = idx < currentStep
                    const active = idx === currentStep
                    return (
                      <div
                        key={step.id}
                        className={`flex items-center justify-between rounded-lg border p-3 ${
                          active
                            ? 'border-primary bg-primary/5'
                            : done
                              ? 'border-success/40 bg-success/5'
                              : ''
                        }`}
                      >
                        <div className='flex items-center gap-3'>
                          <CustomAvatar
                            variant='rounded'
                            skin='light'
                            color={done ? 'success' : active ? 'primary' : 'secondary'}
                            size={36}
                          >
                            <i className={done ? 'tabler-check' : step.icon} />
                          </CustomAvatar>
                          <div>
                            <Typography variant='body2' fontWeight={600}>
                              {step.label}
                            </Typography>
                            <Typography variant='caption' color='text.secondary'>
                              {step.description}
                            </Typography>
                          </div>
                        </div>

                        <Chip
                          size='small'
                          variant='tonal'
                          color={done ? 'success' : active ? 'primary' : 'secondary'}
                          label={done ? 'Selesai' : active ? 'Aktif' : 'Antri'}
                        />
                      </div>
                    )
                  })}
                </div>
              </CardContent>
            </Card>
          </Grid>
        </>
      )}
    </Grid>
  )
}
