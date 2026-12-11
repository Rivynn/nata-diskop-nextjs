import { useCallback, useEffect, useRef, useState } from 'react'
import type { PointerEvent } from 'react'

export type SignatureVersion = {
  id: string
  publicId?: string
  version: number
  image: string
  penSize?: number
  createdAt: string
  updatedAt: string
  isActive: boolean
}

export const CANVAS_WIDTH = 900
export const CANVAS_HEIGHT = 360
export const DEFAULT_PEN_SIZE = 3
export const SIGNATURE_API = '/api/account/signature'

type SignatureApiResponse = {
  success?: boolean
  message?: string
  data?: {
    signerName?: string
    signerSubtitle?: string
    versions?: SignatureVersion[]
    activeVersion?: SignatureVersion | null
  }
}

export const useSignature = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const contextRef = useRef<CanvasRenderingContext2D | null>(null)

  const [isDrawing, setIsDrawing] = useState(false)
  const [hasStroke, setHasStroke] = useState(false)
  const [penSize, setPenSize] = useState(DEFAULT_PEN_SIZE)

  const [signerName, setSignerName] = useState('Pengguna DISKOP')
  const [signerSubtitle, setSignerSubtitle] = useState('Pemerintah Kota Banjarbaru')
  const [signaturePreview, setSignaturePreview] = useState('')
  const [activeSignature, setActiveSignature] = useState<SignatureVersion | null>(null)
  const [versions, setVersions] = useState<SignatureVersion[]>([])
  const [currentVersion, setCurrentVersion] = useState<number | null>(null)

  const [history, setHistory] = useState<string[]>([])
  const [historyIndex, setHistoryIndex] = useState(-1)

  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [busyVersionId, setBusyVersionId] = useState<string | null>(null)
  const [statusMessage, setStatusMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')

  const getCanvasData = useCallback(() => {
    const canvas = canvasRef.current

    if (!canvas) return ''

    return canvas.toDataURL('image/png')
  }, [])

  const saveCanvasState = useCallback(() => {
    const canvas = canvasRef.current

    if (!canvas) return

    const image = canvas.toDataURL('image/png')

    setHistory(prev => {
      const next = prev.slice(0, historyIndex + 1)

      next.push(image)

      return next
    })

    setHistoryIndex(prev => prev + 1)
  }, [historyIndex])

  const restoreCanvas = useCallback((image: string) => {
    const canvas = canvasRef.current
    const context = contextRef.current

    if (!canvas || !context || !image) return

    const img = new Image()

    img.onload = () => {
      context.save()
      context.setTransform(1, 0, 0, 1, 0, 0)
      context.clearRect(0, 0, canvas.width, canvas.height)
      context.restore()
      context.drawImage(img, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)
      setHasStroke(true)
    }

    img.src = image
  }, [])

  const applySignaturePayload = useCallback((payload?: SignatureApiResponse['data']) => {
    if (!payload) return

    if (payload.signerName) setSignerName(payload.signerName)
    if (payload.signerSubtitle) setSignerSubtitle(payload.signerSubtitle)

    const list = Array.isArray(payload.versions) ? payload.versions : []

    setVersions(list)

    const active =
      payload.activeVersion ?? list.find(v => v.isActive) ?? list[list.length - 1] ?? null

    if (active) {
      setActiveSignature(active)
      setCurrentVersion(active.version)
      setSignaturePreview(active.image)
    } else {
      setActiveSignature(null)
      setCurrentVersion(null)
      setSignaturePreview('')
    }
  }, [])

  const fetchSignatures = useCallback(async () => {
    try {
      setIsLoading(true)

      const response = await fetch(SIGNATURE_API, {
        method: 'GET',
        headers: { Accept: 'application/json' }
      })

      const json = (await response.json().catch(() => null)) as SignatureApiResponse | null

      if (!response.ok || json?.success === false || !json?.data) return

      applySignaturePayload(json.data)
    } catch (error) {
      console.error('Failed to load user signatures:', error)
    } finally {
      setIsLoading(false)
    }
  }, [applySignaturePayload])

  useEffect(() => {
    const canvas = canvasRef.current

    if (!canvas) return

    const ratio = window.devicePixelRatio || 1

    canvas.width = CANVAS_WIDTH * ratio
    canvas.height = CANVAS_HEIGHT * ratio
    canvas.style.width = `${CANVAS_WIDTH}px`
    canvas.style.height = `${CANVAS_HEIGHT}px`

    const context = canvas.getContext('2d')

    if (!context) return

    context.scale(ratio, ratio)
    context.lineCap = 'round'
    context.lineJoin = 'round'
    context.strokeStyle = '#263238'
    context.lineWidth = DEFAULT_PEN_SIZE
    contextRef.current = context

    const initialImage = canvas.toDataURL('image/png')

    setHistory([initialImage])
    setHistoryIndex(0)
  }, [])

  useEffect(() => {
    if (contextRef.current) {
      contextRef.current.lineWidth = penSize
    }
  }, [penSize])

  useEffect(() => {
    fetchSignatures()
  }, [fetchSignatures])

  const getCanvasPosition = (event: PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current

    if (!canvas) return { x: 0, y: 0 }

    const rect = canvas.getBoundingClientRect()
    const scaleX = CANVAS_WIDTH / rect.width
    const scaleY = CANVAS_HEIGHT / rect.height

    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY
    }
  }

  const startDrawing = (event: PointerEvent<HTMLCanvasElement>) => {
    const context = contextRef.current

    if (!context) return

    setErrorMessage('')
    setStatusMessage('')

    const { x, y } = getCanvasPosition(event)

    context.beginPath()
    context.moveTo(x, y)
    setIsDrawing(true)
    setHasStroke(true)

    canvasRef.current?.setPointerCapture(event.pointerId)
  }

  const draw = (event: PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return
    const context = contextRef.current

    if (!context) return

    const { x, y } = getCanvasPosition(event)

    context.lineTo(x, y)
    context.stroke()
  }

  const stopDrawing = (event: PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return
    const context = contextRef.current

    if (!context) return

    context.closePath()
    setIsDrawing(false)

    try {
      canvasRef.current?.releasePointerCapture(event.pointerId)
    } catch {
      // Ignore pointer capture errors
    }

    saveCanvasState()
  }

  const handleUndo = () => {
    if (historyIndex <= 0) return
    const nextIndex = historyIndex - 1

    setHistoryIndex(nextIndex)
    restoreCanvas(history[nextIndex])
  }

  const handleRedo = () => {
    if (historyIndex >= history.length - 1) return
    const nextIndex = historyIndex + 1

    setHistoryIndex(nextIndex)
    restoreCanvas(history[nextIndex])
  }

  const handleClear = () => {
    const canvas = canvasRef.current
    const context = contextRef.current

    if (!canvas || !context) return

    context.save()
    context.setTransform(1, 0, 0, 1, 0, 0)
    context.clearRect(0, 0, canvas.width, canvas.height)
    context.restore()

    setHasStroke(false)
    setErrorMessage('')
    setStatusMessage('')
    saveCanvasState()
  }

  const handleSave = async () => {
    setErrorMessage('')
    setStatusMessage('')

    if (!hasStroke) {
      setErrorMessage('Silakan gambar tanda tangan terlebih dahulu sebelum menyimpan.')

      return
    }

    const image = getCanvasData()

    if (!image) return

    setIsSaving(true)

    try {
      const response = await fetch(SIGNATURE_API, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json'
        },
        body: JSON.stringify({
          image,
          penSize
        })
      })

      const json = (await response.json().catch(() => null)) as SignatureApiResponse | null

      if (!response.ok || json?.success === false) {
        throw new Error(json?.message || 'Gagal menyimpan tanda tangan.')
      }

      applySignaturePayload(json?.data)
      setStatusMessage(json?.message || 'Tanda tangan berhasil disimpan sebagai versi baru.')
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Gagal menyimpan tanda tangan.')
    } finally {
      setIsSaving(false)
    }
  }

  const handleUseVersion = async (version: SignatureVersion) => {
    setErrorMessage('')
    setStatusMessage('')
    setBusyVersionId(version.id)

    try {
      const response = await fetch(`${SIGNATURE_API}/${version.id}`, {
        method: 'PATCH',
        headers: { Accept: 'application/json' }
      })

      const json = (await response.json().catch(() => null)) as SignatureApiResponse | null

      if (!response.ok || json?.success === false) {
        throw new Error(json?.message || 'Gagal mengganti versi tanda tangan aktif.')
      }

      applySignaturePayload(json?.data)
      restoreCanvas(version.image)
      setStatusMessage(`Versi ${version.version} kini digunakan sebagai tanda tangan aktif.`)
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Gagal mengganti versi tanda tangan aktif.'
      )
    } finally {
      setBusyVersionId(null)
    }
  }

  const handleDeleteVersion = async (id: string) => {
    setErrorMessage('')
    setStatusMessage('')
    setBusyVersionId(id)

    try {
      const response = await fetch(`${SIGNATURE_API}/${id}`, {
        method: 'DELETE',
        headers: { Accept: 'application/json' }
      })

      const json = (await response.json().catch(() => null)) as SignatureApiResponse | null

      if (!response.ok || json?.success === false) {
        throw new Error(json?.message || 'Gagal menghapus versi tanda tangan.')
      }

      applySignaturePayload(json?.data)
      setStatusMessage(json?.message || 'Versi tanda tangan berhasil dihapus.')
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Gagal menghapus versi tanda tangan.')
    } finally {
      setBusyVersionId(null)
    }
  }

  return {
    canvasRef,
    isDrawing,
    penSize,
    signerName,
    signerSubtitle,
    signaturePreview,
    activeSignature,
    versions,
    currentVersion,
    historyIndex,
    historyLength: history.length,
    isLoading,
    isSaving,
    busyVersionId,
    statusMessage,
    errorMessage,
    setPenSize,
    startDrawing,
    draw,
    stopDrawing,
    handleUndo,
    handleRedo,
    handleClear,
    handleSave,
    handleUseVersion,
    handleDeleteVersion
  }
}
