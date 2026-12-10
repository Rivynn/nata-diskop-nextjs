'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import type { ChangeEvent } from 'react'

import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import Divider from '@mui/material/Divider'
import Stack from '@mui/material/Stack'
import Switch from '@mui/material/Switch'
import Typography from '@mui/material/Typography'

import CustomTextField from '@core/components/mui/TextField'
import { useTrainingMutation } from '@/hooks/training/useTrainingMutation'

type StepItem = {
  title: string
  subtitle: string
  icon: string
}

type StoredMedia = {
  file?: File
  name?: string
  preview?: string
  url?: string
}

type PromotionSettings = {
  bannerShortDescription: string
  promotionDescription: string
  isPublished: boolean
  isFeatured: boolean
}

export type StepMediaData = {
  cover: StoredMedia | null
  banner: StoredMedia | null
  coverUrl?: string | null
  bannerUrl?: string | null
  bannerDescription?: string | null
  promotionDescription?: string | null
  isPublished?: boolean
  isFeatured?: boolean
  promotion: PromotionSettings & {
    descriptionSource: 'custom' | 'training_description' | 'empty'
  }
}

type MediaFile = {
  file: File
  preview: string
}

type StepMediaProps = {
  activeStep: number
  handleNext: () => void
  handlePrev: () => void
  steps: StepItem[]
  trainingTitle?: string
  trainingDescription?: string
  initialData?: Record<string, unknown>
  onDataChange?: (data: Record<string, unknown>, markDirty?: boolean) => void
  isEditMode?: boolean
}

const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const MAX_FILE_SIZE = 5 * 1024 * 1024
const SHORT_DESCRIPTION_LIMIT = 140
const PROMOTION_DESCRIPTION_LIMIT = 1000

const isValidPersistedUrl = (value?: string | null) =>
  typeof value === 'string' && value.trim().length > 0 && !value.startsWith('blob:')

const getPreview = (media?: StoredMedia | null) =>
  media?.preview || media?.url || ''

const getFileName = (media?: StoredMedia | null) =>
  media?.file?.name || media?.name || ''

const getMediaState = (media?: StoredMedia | null): MediaFile | null => {
  if (!media?.file || !getPreview(media)) return null

  return {
    file: media.file,
    preview: getPreview(media)
  }
}

const StepMedia = ({
                     activeStep,
                     handleNext,
                     handlePrev,
                     trainingTitle = '',
                     trainingDescription = '',
                     initialData,
                     onDataChange,
                     isEditMode = false
                   }: StepMediaProps) => {
  const { submitting } = useTrainingMutation()
  const lastHydratedSigRef = useRef<string>('')
  const isHydratingRef = useRef<boolean>(false)

  const initCover: StoredMedia | null =
    (initialData?.cover as StoredMedia | null | undefined) ??
    (isValidPersistedUrl(initialData?.coverUrl as string | undefined)
      ? { url: String(initialData?.coverUrl), name: 'Cover Tersimpan' }
      : null)

  const initBanner: StoredMedia | null =
    (initialData?.banner as StoredMedia | null | undefined) ??
    (isValidPersistedUrl(initialData?.bannerUrl as string | undefined)
      ? { url: String(initialData?.bannerUrl), name: 'Banner Tersimpan' }
      : null)

  const initPromo = (initialData?.promotion ?? {}) as Record<string, unknown>

  const [cover, setCover] = useState<MediaFile | null>(() =>
    getMediaState(initCover)
  )
  const [banner, setBanner] = useState<MediaFile | null>(() =>
    getMediaState(initBanner)
  )

  const [coverRemoved, setCoverRemoved] = useState(false)
  const [bannerRemoved, setBannerRemoved] = useState(false)

  const [promotion, setPromotion] = useState<PromotionSettings>({
    bannerShortDescription: String(
      initPromo.bannerShortDescription ?? initialData?.bannerDescription ?? ''
    ),
    promotionDescription: String(
      initPromo.promotionDescription ?? initialData?.promotionDescription ?? ''
    ),
    isPublished: Boolean(initPromo.isPublished ?? initialData?.isPublished ?? false),
    isFeatured: Boolean(initPromo.isFeatured ?? initialData?.isFeatured ?? false)
  })

  const [errors, setErrors] = useState<{
    cover?: string
    banner?: string
  }>({})

  const coverInputRef = useRef<HTMLInputElement>(null)
  const bannerInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!initialData || Object.keys(initialData).length === 0) return

    const nextPromo = (initialData.promotion ?? {}) as Record<string, unknown>
    const sig = JSON.stringify({
      coverUrl: initialData.coverUrl ?? '',
      bannerUrl: initialData.bannerUrl ?? '',
      bannerShortDescription:
        nextPromo.bannerShortDescription ?? initialData.bannerDescription ?? '',
      promotionDescription:
        nextPromo.promotionDescription ?? initialData.promotionDescription ?? '',
      isPublished: nextPromo.isPublished ?? initialData.isPublished ?? false,
      isFeatured: nextPromo.isFeatured ?? initialData.isFeatured ?? false
    })

    if (lastHydratedSigRef.current === sig) return
    lastHydratedSigRef.current = sig
    isHydratingRef.current = true

    setPromotion({
      bannerShortDescription: String(
        nextPromo.bannerShortDescription ??
        initialData.bannerDescription ??
        ''
      ),
      promotionDescription: String(
        nextPromo.promotionDescription ??
        initialData.promotionDescription ??
        ''
      ),
      isPublished: Boolean(
        nextPromo.isPublished ?? initialData.isPublished ?? false
      ),
      isFeatured: Boolean(
        nextPromo.isFeatured ?? initialData.isFeatured ?? false
      )
    })
    setCoverRemoved(false)
    setBannerRemoved(false)

    queueMicrotask(() => {
      isHydratingRef.current = false
    })
  }, [initialData])

  const resolvedPromotionDescription =
    promotion.promotionDescription.trim() ||
    trainingDescription.trim().slice(0, PROMOTION_DESCRIPTION_LIMIT)

  const resolvedBannerDescription =
    promotion.bannerShortDescription.trim() ||
    resolvedPromotionDescription.slice(0, SHORT_DESCRIPTION_LIMIT)

  const coverPreview =
    cover?.preview || (coverRemoved ? '' : getPreview(initCover))
  const bannerPreview =
    banner?.preview || (bannerRemoved ? '' : getPreview(initBanner))

  const coverName =
    cover?.file.name || (coverRemoved ? '' : getFileName(initCover))
  const bannerName =
    banner?.file.name || (bannerRemoved ? '' : getFileName(initBanner))

  const buildPayload = useCallback((): StepMediaData => {
    const nextCover = cover
      ? {
        file: cover.file,
        name: cover.file.name,
        preview: cover.preview,
        url: cover.preview.startsWith('data:image/') ? cover.preview : undefined
      }
      : coverRemoved
        ? null
        : initCover

    const nextBanner = banner
      ? {
        file: banner.file,
        name: banner.file.name,
        preview: banner.preview,
        url: banner.preview.startsWith('data:image/') ? banner.preview : undefined
      }
      : bannerRemoved
        ? null
        : initBanner

    const finalCoverUrl = coverRemoved
      ? null
      : isValidPersistedUrl(nextCover?.url)
        ? nextCover!.url!
        : isValidPersistedUrl(nextCover?.preview)
          ? nextCover!.preview!
          : isValidPersistedUrl(initialData?.coverUrl as string | undefined)
            ? String(initialData?.coverUrl)
            : null

    const finalBannerUrl = bannerRemoved
      ? null
      : isValidPersistedUrl(nextBanner?.url)
        ? nextBanner!.url!
        : isValidPersistedUrl(nextBanner?.preview)
          ? nextBanner!.preview!
          : isValidPersistedUrl(initialData?.bannerUrl as string | undefined)
            ? String(initialData?.bannerUrl)
            : null

    return {
      cover: nextCover,
      banner: nextBanner,
      coverUrl: finalCoverUrl,
      bannerUrl: finalBannerUrl,
      bannerDescription: resolvedBannerDescription || null,
      promotionDescription: resolvedPromotionDescription || null,
      isPublished: promotion.isPublished,
      isFeatured: promotion.isFeatured,
      promotion: {
        ...promotion,
        bannerShortDescription: promotion.bannerShortDescription.trim(),
        promotionDescription: resolvedPromotionDescription,
        descriptionSource: promotion.promotionDescription.trim()
          ? 'custom'
          : trainingDescription.trim()
            ? 'training_description'
            : 'empty'
      }
    }
  }, [
    banner,
    bannerRemoved,
    cover,
    coverRemoved,
    initBanner,
    initCover,
    initialData?.bannerUrl,
    initialData?.coverUrl,
    promotion,
    resolvedBannerDescription,
    resolvedPromotionDescription,
    trainingDescription
  ])

  const emitChange = useCallback(
    (markDirty = true) => {
      if (isHydratingRef.current) return
      onDataChange?.(buildPayload(), markDirty)
    },
    [buildPayload, onDataChange]
  )

  const updatePromotion = <K extends keyof PromotionSettings>(
    field: K,
    value: PromotionSettings[K]
  ) => {
    setPromotion(previous => ({
      ...previous,
      [field]: value
    }))
    queueMicrotask(() => emitChange(true))
  }

  const createMedia = (
    event: ChangeEvent<HTMLInputElement>,
    field: 'cover' | 'banner'
  ) => {
    const file = event.target.files?.[0]
    if (!file) return

    if (!ACCEPTED_TYPES.includes(file.type)) {
      setErrors(previous => ({
        ...previous,
        [field]: 'Format file harus JPG, PNG, atau WebP.'
      }))
      event.target.value = ''
      return
    }

    if (file.size > MAX_FILE_SIZE) {
      setErrors(previous => ({
        ...previous,
        [field]: 'Ukuran file maksimal 5 MB.'
      }))
      event.target.value = ''
      return
    }

    const reader = new FileReader()

    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : ''
      if (!dataUrl) return

      const media: MediaFile = {
        file,
        preview: dataUrl
      }

      setErrors(previous => ({
        ...previous,
        [field]: undefined
      }))

      if (field === 'cover') {
        setCover(media)
        setCoverRemoved(false)
      } else {
        setBanner(media)
        setBannerRemoved(false)
      }

      queueMicrotask(() => emitChange(true))
    }

    reader.readAsDataURL(file)
    event.target.value = ''
  }

  const removeMedia = (field: 'cover' | 'banner') => {
    if (field === 'cover') {
      setCover(null)
      setCoverRemoved(true)
    } else {
      setBanner(null)
      setBannerRemoved(true)
    }

    setErrors(previous => ({
      ...previous,
      [field]: undefined
    }))
    queueMicrotask(() => emitChange(true))
  }

  const handleNextStep = () => {
    onDataChange?.(buildPayload(), false)
    handleNext()
  }

  const handleBackStep = () => {
    onDataChange?.(buildPayload(), false)
    handlePrev()
  }

  return (
    <Stack spacing={4}>
      <Box>
        <Typography variant='h5' sx={{ mb: 1 }}>
          Visual & Promosi
        </Typography>
        <Typography variant='body2' color='text.secondary'>
          Atur cover, banner, dan informasi promosi program pelatihan.
        </Typography>
      </Box>

      <Alert severity='info'>
        Pengaturan visual bersifat opsional. Gambar yang dipilih akan diteruskan
        ke ringkasan program.
      </Alert>

      <Divider />

      {/* COVER */}
      <Box>
        <Stack direction='row' spacing={2} alignItems='center' sx={{ mb: 2 }}>
          <Typography variant='h6'>Cover Program</Typography>
          <Chip label='Opsional' size='small' variant='tonal' />
        </Stack>

        <Card variant='outlined' sx={{ borderRadius: 3 }}>
          <CardContent>
            <Stack spacing={2}>
              <Box
                sx={{
                  position: 'relative',
                  width: '100%',
                  aspectRatio: '16 / 9',
                  overflow: 'hidden',
                  borderRadius: 2,
                  bgcolor: 'action.hover',
                  border: '1px dashed',
                  borderColor: errors.cover ? 'error.main' : 'divider',
                  display: 'grid',
                  placeItems: 'center'
                }}
              >
                {coverPreview ? (
                  <Box
                    component='img'
                    src={coverPreview}
                    alt='Cover program'
                    sx={{
                      position: 'absolute',
                      inset: 0,
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover'
                    }}
                  />
                ) : (
                  <Stack alignItems='center' spacing={1}>
                    <i className='tabler-photo' style={{ fontSize: 36 }} />
                    <Typography variant='body2' color='text.secondary'>
                      Belum ada cover
                    </Typography>
                  </Stack>
                )}
              </Box>

              {coverName && (
                <Typography variant='body2' color='text.secondary'>
                  <i className='tabler-file-image' /> {coverName}
                </Typography>
              )}

              <input
                ref={coverInputRef}
                hidden
                type='file'
                accept='image/jpeg,image/png,image/webp'
                onChange={event => createMedia(event, 'cover')}
              />

              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <Button
                  variant='contained'
                  startIcon={<i className='tabler-upload' />}
                  onClick={() => coverInputRef.current?.click()}
                >
                  {coverPreview ? 'Ganti Cover' : 'Upload Cover'}
                </Button>

                {coverPreview && (
                  <Button
                    color='error'
                    variant='tonal'
                    onClick={() => removeMedia('cover')}
                    startIcon={<i className='tabler-trash' />}
                  >
                    Hapus Cover
                  </Button>
                )}
              </Stack>

              <Typography variant='caption' color='text.secondary'>
                JPG, PNG, WebP. Maksimal 5 MB.
              </Typography>

              {errors.cover && <Alert severity='error'>{errors.cover}</Alert>}
            </Stack>
          </CardContent>
        </Card>
      </Box>

      <Divider />

      {/* BANNER */}
      <Box>
        <Stack direction='row' spacing={2} alignItems='center' sx={{ mb: 2 }}>
          <Typography variant='h6'>Banner Promosi</Typography>
          <Chip label='Opsional' size='small' variant='tonal' />
        </Stack>

        <Card variant='outlined' sx={{ overflow: 'hidden', borderRadius: 3 }}>
          <Box sx={{ p: 2, bgcolor: 'action.hover' }}>
            <Typography variant='subtitle2'>Pratinjau Banner</Typography>
            <Typography variant='caption' color='text.secondary'>
              Tampilan banner program
            </Typography>
          </Box>

          <Box
            sx={{
              position: 'relative',
              width: '100%',
              minHeight: { xs: 230, sm: 280 },
              overflow: 'hidden',
              display: 'flex',
              alignItems: 'center',
              p: { xs: 3, sm: 5 },
              color: '#fff',
              bgcolor: '#14243a',
              background: bannerPreview
                ? undefined
                : 'linear-gradient(125deg, #101828, #1e3a5f 55%, #0e7490)'
            }}
          >
            {bannerPreview && (
              <Box
                component='img'
                src={bannerPreview}
                alt='Banner promosi'
                sx={{
                  position: 'absolute',
                  inset: 0,
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover'
                }}
              />
            )}

            <Box
              sx={{
                position: 'absolute',
                inset: 0,
                background: bannerPreview
                  ? 'linear-gradient(90deg, rgba(8,15,30,.85), rgba(8,15,30,.35))'
                  : 'transparent'
              }}
            />

            <Stack
              spacing={2}
              sx={{ position: 'relative', zIndex: 1, maxWidth: 600 }}
            >
              {promotion.isFeatured && (
                <Box>
                  <Chip
                    icon={<i className='tabler-star-filled' />}
                    label='PROGRAM UNGGULAN'
                    size='small'
                    sx={{
                      bgcolor: '#fbbf24',
                      color: '#422006',
                      fontWeight: 700
                    }}
                  />
                </Box>
              )}

              <Typography
                sx={{
                  fontSize: { xs: '1.6rem', sm: '2.5rem' },
                  fontWeight: 800,
                  lineHeight: 1.2,
                  overflowWrap: 'anywhere'
                }}
              >
                {trainingTitle.trim() || 'Program Pelatihan'}
              </Typography>

              <Typography
                variant='body2'
                sx={{
                  lineHeight: 1.8,
                  color: 'rgba(255,255,255,.92)',
                  whiteSpace: 'pre-wrap',
                  overflowWrap: 'anywhere'
                }}
              >
                {resolvedBannerDescription ||
                  'Deskripsi singkat pelatihan akan ditampilkan di sini.'}
              </Typography>
            </Stack>
          </Box>

          <CardContent>
            <Stack spacing={2}>
              {bannerName && (
                <Typography variant='body2' color='text.secondary'>
                  <i className='tabler-file-image' /> {bannerName}
                </Typography>
              )}

              <input
                ref={bannerInputRef}
                hidden
                type='file'
                accept='image/jpeg,image/png,image/webp'
                onChange={event => createMedia(event, 'banner')}
              />

              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <Button
                  variant='contained'
                  startIcon={<i className='tabler-photo-up' />}
                  onClick={() => bannerInputRef.current?.click()}
                >
                  {bannerPreview ? 'Ganti Banner' : 'Upload Banner'}
                </Button>

                {bannerPreview && (
                  <Button
                    color='error'
                    variant='tonal'
                    startIcon={<i className='tabler-trash' />}
                    onClick={() => removeMedia('banner')}
                  >
                    Hapus Banner
                  </Button>
                )}
              </Stack>

              <Typography variant='caption' color='text.secondary'>
                JPG, PNG, WebP. Maksimal 5 MB. Rasio yang disarankan 3:1.
              </Typography>

              {errors.banner && <Alert severity='error'>{errors.banner}</Alert>}
            </Stack>
          </CardContent>
        </Card>
      </Box>

      <Divider />

      {/* DESKRIPSI SINGKAT */}
      <Box>
        <Typography variant='h6' sx={{ mb: 1 }}>
          Deskripsi Singkat Banner
        </Typography>
        <Typography variant='body2' color='text.secondary' sx={{ mb: 2 }}>
          Teks singkat yang ditampilkan pada banner.
        </Typography>

        <CustomTextField
          fullWidth
          multiline
          minRows={2}
          label='Deskripsi Singkat'
          placeholder='Tulis deskripsi singkat promosi...'
          value={promotion.bannerShortDescription}
          onChange={event =>
            updatePromotion(
              'bannerShortDescription',
              event.target.value.slice(0, SHORT_DESCRIPTION_LIMIT)
            )
          }
          slotProps={{
            htmlInput: { maxLength: SHORT_DESCRIPTION_LIMIT }
          }}
          helperText={`${promotion.bannerShortDescription.length}/${SHORT_DESCRIPTION_LIMIT} karakter`}
        />
      </Box>

      <Divider />

      {/* DESKRIPSI PROMOSI */}
      <Box>
        <Typography variant='h6' sx={{ mb: 1 }}>
          Deskripsi Promosi
        </Typography>
        <Typography variant='body2' color='text.secondary' sx={{ mb: 2 }}>
          Deskripsi lebih lengkap tentang manfaat dan daya tarik pelatihan.
        </Typography>

        <CustomTextField
          fullWidth
          multiline
          minRows={4}
          label='Deskripsi Lengkap Promosi'
          placeholder='Jelaskan manfaat dan materi yang akan dipelajari...'
          value={promotion.promotionDescription}
          onChange={event =>
            updatePromotion(
              'promotionDescription',
              event.target.value.slice(0, PROMOTION_DESCRIPTION_LIMIT)
            )
          }
          slotProps={{
            htmlInput: { maxLength: PROMOTION_DESCRIPTION_LIMIT }
          }}
          helperText={`${promotion.promotionDescription.length}/${PROMOTION_DESCRIPTION_LIMIT} karakter`}
        />

        {!promotion.promotionDescription.trim() && (
          <Alert severity='info' sx={{ mt: 2 }}>
            {trainingDescription.trim()
              ? `Deskripsi pelatihan akan digunakan sebagai fallback: ${trainingDescription.trim().slice(0, 200)}${trainingDescription.trim().length > 200 ? '…' : ''}`
              : 'Deskripsi pelatihan belum tersedia.'}
          </Alert>
        )}
      </Box>

      <Divider />

      {/* STATUS */}
      <Box>
        <Typography variant='h6' sx={{ mb: 2 }}>
          Status Program
        </Typography>

        <Stack spacing={2}>
          <Card variant='outlined' sx={{ borderRadius: 2 }}>
            <CardContent>
              <Stack
                direction='row'
                alignItems='center'
                justifyContent='space-between'
                spacing={2}
              >
                <Box sx={{ minWidth: 0 }}>
                  <Typography variant='subtitle1'>
                    Publikasikan Program
                  </Typography>
                  <Typography variant='body2' color='text.secondary'>
                    Aktifkan jika program siap ditampilkan kepada publik.
                  </Typography>
                </Box>

                <Switch
                  checked={promotion.isPublished}
                  onChange={event =>
                    updatePromotion('isPublished', event.target.checked)
                  }
                />
              </Stack>
            </CardContent>
          </Card>

          <Card variant='outlined' sx={{ borderRadius: 2 }}>
            <CardContent>
              <Stack
                direction='row'
                alignItems='center'
                justifyContent='space-between'
                spacing={2}
              >
                <Box sx={{ minWidth: 0 }}>
                  <Typography variant='subtitle1'>
                    Program Unggulan
                  </Typography>
                  <Typography variant='body2' color='text.secondary'>
                    Beri penanda khusus pada program pilihan.
                  </Typography>
                </Box>

                <Switch
                  checked={promotion.isFeatured}
                  onChange={event =>
                    updatePromotion('isFeatured', event.target.checked)
                  }
                />
              </Stack>
            </CardContent>
          </Card>
        </Stack>
      </Box>

      <Divider />

      {/* RINGKASAN */}
      <Box
        sx={{
          p: 3,
          border: '1px solid',
          borderColor: 'divider',
          borderRadius: 3
        }}
      >
        <Typography variant='subtitle1' fontWeight={700} sx={{ mb: 2 }}>
          Ringkasan Pengaturan
        </Typography>

        <Stack direction='row' spacing={1} flexWrap='wrap' useFlexGap>
          <Chip
            icon={<i className='tabler-photo' />}
            label={coverPreview ? 'Cover tersedia' : 'Tanpa cover'}
            color={coverPreview ? 'success' : 'default'}
            variant='tonal'
          />

          <Chip
            icon={<i className='tabler-layout-dashboard' />}
            label={bannerPreview ? 'Banner kustom' : 'Banner default'}
            color={bannerPreview ? 'success' : 'default'}
            variant='tonal'
          />

          <Chip
            label={promotion.isPublished ? 'Publikasi aktif' : 'Draft'}
            color={promotion.isPublished ? 'success' : 'default'}
            variant='tonal'
          />

          <Chip
            label={promotion.isFeatured ? 'Program unggulan' : 'Program reguler'}
            color={promotion.isFeatured ? 'warning' : 'default'}
            variant='tonal'
          />
        </Stack>
      </Box>

      <Divider />

      {/* NAVIGASI */}
      <Stack
        direction={{ xs: 'column-reverse', sm: 'row' }}
        justifyContent='space-between'
        spacing={2}
      >
        <Button
          variant='tonal'
          color='secondary'
          disabled={activeStep === 0 || submitting}
          onClick={handleBackStep}
          startIcon={<i className='tabler-arrow-left' />}
        >
          Kembali
        </Button>

        <Button
          variant='contained'
          disabled={submitting}
          onClick={handleNextStep}
          endIcon={<i className='tabler-arrow-right' />}
        >
          {isEditMode ? 'Simpan Perubahan & Lanjut' : 'Simpan & Lanjut'}
        </Button>
      </Stack>
    </Stack>
  )
}

export default StepMedia
