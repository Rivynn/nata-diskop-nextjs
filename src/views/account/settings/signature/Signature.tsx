'use client'

import { useEffect, useState } from 'react'

// MUI Imports
import Alert from '@mui/material/Alert'
import Card from '@mui/material/Card'
import CardHeader from '@mui/material/CardHeader'
import CardContent from '@mui/material/CardContent'
import Grid from '@mui/material/Grid2'
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import Chip from '@mui/material/Chip'
import Slider from '@mui/material/Slider'
import Tooltip from '@mui/material/Tooltip'
import CircularProgress from '@mui/material/CircularProgress'

import QRCode from 'qrcode'

import { notify } from '@/libs/toast'

// Component Imports
import CustomIconButton from '@core/components/mui/IconButton'

// Hook Imports
import { useSignature } from '@/hooks/account/useSignature'

const Signature = () => {
  const {
    canvasRef,
    penSize,
    signerName,
    signerSubtitle,
    signaturePreview,
    activeSignature,
    versions,
    currentVersion,
    historyIndex,
    historyLength,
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
  } = useSignature()

  const [signatureQrUrl, setSignatureQrUrl] = useState('')
  const activeVerifyCode = activeSignature?.publicId || activeSignature?.id || ''
  const activeVerifyPath = activeVerifyCode
    ? `/verify/signature/${encodeURIComponent(activeVerifyCode)}`
    : ''

  useEffect(() => {
    let active = true
    if (!activeVerifyPath || typeof window === 'undefined') {
      setSignatureQrUrl('')
      return
    }

    const fullVerifyUrl = `${window.location.origin}${activeVerifyPath}`
    QRCode.toDataURL(fullVerifyUrl, {
      width: 220,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: { dark: '#0f172a', light: '#ffffff' }
    })
      .then(url => {
        if (active) setSignatureQrUrl(url)
      })
      .catch(() => {
        if (active) setSignatureQrUrl('')
      })

    return () => {
      active = false
    }
  }, [activeVerifyPath])

  const handleCopyVerifyLink = async () => {
    if (!activeVerifyPath || typeof window === 'undefined') return
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${activeVerifyPath}`)
      notify.success('Tautan verifikasi TTD digital disalin.')
    } catch {
      notify.error('Gagal menyalin tautan verifikasi.')
    }
  }

  return (
    <div className='flex flex-col gap-6'>
      {/* HEADER */}
      <div>
        <Typography variant='h4' className='text-textPrimary font-semibold'>
          Tanda Tangan Digital
        </Typography>

        <Typography variant='body1' color='text.secondary' className='mt-1'>
          Buat dan kelola versi tanda tangan digital Anda untuk digunakan pada laporan dan dokumen resmi DISKOP.
        </Typography>
      </div>

      {statusMessage && (
        <Alert severity='success' icon={<i className='tabler-circle-check' />}>
          {statusMessage}
        </Alert>
      )}

      {errorMessage && (
        <Alert severity='error' icon={<i className='tabler-alert-circle' />}>
          {errorMessage}
        </Alert>
      )}

      {/* MAIN EDITOR */}
      <Grid container spacing={6}>
        {/* CANVAS */}
        <Grid size={{ xs: 12, lg: 8 }}>
          <Card>
            <CardHeader
              title='Signature Studio'
              subheader='Gambar tanda tangan Anda pada area di bawah ini.'
              action={
                <Chip
                  label={currentVersion ? `Versi ${currentVersion} Aktif` : 'Belum disimpan'}
                  color={currentVersion ? 'success' : 'secondary'}
                  variant='tonal'
                  size='small'
                />
              }
            />

            <CardContent>
              <div className='relative overflow-hidden rounded-xl border border-divider bg-white'>
                <div className='flex min-h-[360px] items-center justify-center overflow-x-auto p-4'>
                  <canvas
                    ref={canvasRef}
                    className='block cursor-crosshair touch-none'
                    onPointerDown={startDrawing}
                    onPointerMove={draw}
                    onPointerUp={stopDrawing}
                    onPointerCancel={stopDrawing}
                    onPointerLeave={stopDrawing}
                  />
                </div>

                <div className='pointer-events-none absolute bottom-[78px] left-8 right-8 border-b border-dashed border-gray-300' />

                <div className='pointer-events-none absolute bottom-8 left-8 text-xs text-gray-400'>
                  Area tanda tangan
                </div>
              </div>

              {/* TOOLBAR */}
              <div className='mt-5 flex flex-wrap items-center justify-between gap-4'>
                <div className='flex items-center gap-2'>
                  <Tooltip title='Undo'>
                    <span>
                      <CustomIconButton
                        variant='tonal'
                        color='secondary'
                        disabled={historyIndex <= 0 || isSaving}
                        onClick={handleUndo}
                      >
                        <i className='tabler-arrow-back-up' />
                      </CustomIconButton>
                    </span>
                  </Tooltip>

                  <Tooltip title='Redo'>
                    <span>
                      <CustomIconButton
                        variant='tonal'
                        color='secondary'
                        disabled={historyIndex >= historyLength - 1 || isSaving}
                        onClick={handleRedo}
                      >
                        <i className='tabler-arrow-forward-up' />
                      </CustomIconButton>
                    </span>
                  </Tooltip>

                  <Tooltip title='Hapus tanda tangan'>
                    <span>
                      <CustomIconButton
                        variant='tonal'
                        color='error'
                        disabled={isSaving}
                        onClick={handleClear}
                      >
                        <i className='tabler-trash' />
                      </CustomIconButton>
                    </span>
                  </Tooltip>
                </div>

                {/* PEN SIZE */}
                <div className='flex min-w-[220px] items-center gap-3'>
                  <i className='tabler-pencil text-textSecondary' />

                  <Slider
                    value={penSize}
                    min={1}
                    max={8}
                    step={1}
                    disabled={isSaving}
                    onChange={(_, value) => setPenSize(value as number)}
                    size='small'
                  />

                  <Typography variant='body2' className='min-w-[32px] text-center'>
                    {penSize}px
                  </Typography>
                </div>
              </div>

              {/* ACTIONS */}
              <div className='mt-5 flex flex-wrap justify-end gap-3'>
                <Button
                  variant='tonal'
                  color='secondary'
                  disabled={isSaving}
                  onClick={handleClear}
                >
                  Bersihkan
                </Button>

                <Button
                  variant='contained'
                  disabled={isSaving}
                  startIcon={
                    isSaving ? (
                      <CircularProgress size={16} color='inherit' />
                    ) : (
                      <i className='tabler-device-floppy' />
                    )
                  }
                  onClick={handleSave}
                >
                  {isSaving ? 'Menyimpan...' : 'Simpan Tanda Tangan'}
                </Button>
              </div>
            </CardContent>
          </Card>
        </Grid>

        {/* PREVIEW */}
        <Grid size={{ xs: 12, lg: 4 }}>
          <Card className='h-full'>
            <CardHeader
              title='Preview'
              subheader='Tampilan tanda tangan aktif pada dokumen.'
            />

            <CardContent>
              <div className='flex min-h-[240px] flex-col justify-between rounded-xl border border-divider bg-white p-6'>
                <div>
                  <Typography variant='caption' color='text.secondary'>
                    Menyetujui,
                  </Typography>
                </div>

                <div className='flex flex-col items-center'>
                  {signaturePreview ? (
                    <img
                      src={signaturePreview}
                      alt='Preview tanda tangan'
                      className='max-h-[100px] max-w-full object-contain'
                    />
                  ) : (
                    <div className='flex h-[100px] items-center justify-center'>
                      <Typography variant='body2' color='text.disabled'>
                        Tanda tangan belum tersedia
                      </Typography>
                    </div>
                  )}

                  <div className='mt-3 w-full border-t border-gray-300 pt-2 text-center'>
                    <Typography variant='body2' className='text-textPrimary font-medium'>
                      {signerName}
                    </Typography>

                    <Typography variant='caption' color='text.secondary'>
                      {signerSubtitle}
                    </Typography>
                  </div>
                </div>
              </div>

              {/* STATUS */}
              <div className='mt-5 flex items-start gap-3 rounded-lg border border-success/20 bg-success/5 p-4'>
                <i className='tabler-shield-check text-success' />

                <div>
                  <Typography className='text-textPrimary font-medium'>
                    Tanda tangan siap digunakan
                  </Typography>

                  <Typography variant='body2' color='text.secondary'>
                    Versi aktif akun Anda akan digunakan secara otomatis pada dokumen atau laporan yang memerlukan tanda tangan.
                  </Typography>
                </div>
              </div>

              {activeSignature && signatureQrUrl && (
                <div className='mt-4 flex flex-col gap-3 rounded-xl border border-divider bg-actionHover/40 p-4'>
                  <div className='flex items-center gap-3.5'>
                    <div className='h-[86px] w-[86px] shrink-0 overflow-hidden rounded-lg border border-divider bg-white p-1.5'>
                      <img
                        src={signatureQrUrl}
                        alt='QR Verifikasi Tanda Tangan Digital'
                        className='h-full w-full object-contain'
                      />
                    </div>
                    <div className='min-w-0 flex-1'>
                      <Typography variant='subtitle2' className='font-semibold'>
                        QR Verifikasi TTD Digital
                      </Typography>
                      <Typography variant='caption' color='text.secondary' className='mt-0.5 block'>
                        Pindai QR untuk mengecek keaslian tanda tangan secara publik.
                      </Typography>
                      <Typography
                        variant='caption'
                        className='mt-1 block truncate font-mono text-[11px] text-primary'
                      >
                        Ref: {activeVerifyCode}
                      </Typography>
                    </div>
                  </div>
                  <div className='flex flex-wrap gap-2'>
                    <Button
                      size='small'
                      variant='tonal'
                      color='secondary'
                      startIcon={<i className='tabler-copy text-[15px]' />}
                      onClick={() => void handleCopyVerifyLink()}
                    >
                      Salin Link
                    </Button>
                    <Button
                      size='small'
                      variant='tonal'
                      color='primary'
                      component='a'
                      href={activeVerifyPath}
                      target='_blank'
                      rel='noopener noreferrer'
                      startIcon={<i className='tabler-external-link text-[15px]' />}
                    >
                      Uji Verifikasi
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* VERSION HISTORY */}
        <Grid size={{ xs: 12 }}>
          <Card>
            <CardHeader
              title='Riwayat Tanda Tangan'
              subheader='Pilih versi mana pun dari akun Anda untuk menjadikannya tanda tangan aktif saat ini.'
              action={
                <Chip
                  label={`${versions.length} Versi`}
                  color='secondary'
                  variant='tonal'
                  size='small'
                />
              }
            />

            <CardContent>
              {isLoading ? (
                <div className='flex min-h-[160px] items-center justify-center'>
                  <CircularProgress size={24} />
                </div>
              ) : versions.length === 0 ? (
                <div className='flex min-h-[180px] flex-col items-center justify-center rounded-xl border border-dashed border-divider'>
                  <div className='mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10'>
                    <i className='tabler-signature text-2xl text-primary' />
                  </div>

                  <Typography className='text-textPrimary font-medium'>
                    Belum ada versi tanda tangan
                  </Typography>

                  <Typography variant='body2' color='text.secondary' className='mt-1'>
                    Simpan tanda tangan pertama Anda untuk membuat versi.
                  </Typography>
                </div>
              ) : (
                <div className='flex flex-col gap-4'>
                  {versions
                    .slice()
                    .reverse()
                    .map(version => {
                      const isRowBusy = busyVersionId === version.id

                      return (
                        <div
                          key={version.id}
                          className='flex flex-wrap items-center justify-between gap-4 rounded-xl border border-divider p-4'
                        >
                          <div className='flex min-w-0 flex-1 items-center gap-4'>
                            <div className='flex h-[80px] w-[150px] shrink-0 items-center justify-center rounded-lg border border-divider bg-white p-2'>
                              <img
                                src={version.image}
                                alt={`Tanda tangan versi ${version.version}`}
                                className='max-h-full max-w-full object-contain'
                              />
                            </div>

                            <div className='min-w-0'>
                              <div className='flex flex-wrap items-center gap-2'>
                                <Typography className='text-textPrimary font-medium'>
                                  Versi {version.version}
                                </Typography>

                                {version.isActive && (
                                  <Chip
                                    label='Aktif'
                                    color='success'
                                    variant='tonal'
                                    size='small'
                                  />
                                )}
                              </div>

                              <Typography variant='body2' color='text.secondary' className='mt-1'>
                                Dibuat {version.createdAt}
                              </Typography>

                              <Typography variant='caption' color='text.secondary'>
                                Diubah {version.updatedAt}
                              </Typography>
                            </div>
                          </div>

                          <div className='flex items-center gap-2'>
                            {!version.isActive && (
                              <Button
                                variant='tonal'
                                color='primary'
                                size='small'
                                disabled={isRowBusy || isSaving}
                                startIcon={
                                  isRowBusy ? (
                                    <CircularProgress size={14} color='inherit' />
                                  ) : (
                                    <i className='tabler-check' />
                                  )
                                }
                                onClick={() => handleUseVersion(version)}
                              >
                                Gunakan
                              </Button>
                            )}

                            <Tooltip title='Hapus versi'>
                              <span>
                                <IconButton
                                  color='error'
                                  disabled={isRowBusy || isSaving}
                                  onClick={() => handleDeleteVersion(version.id)}
                                >
                                  <i className='tabler-trash' />
                                </IconButton>
                              </span>
                            </Tooltip>
                          </div>
                        </div>
                      )
                    })}
                </div>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </div>
  )
}

export default Signature
