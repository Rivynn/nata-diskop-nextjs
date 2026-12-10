'use client'

import { useEffect, useRef, useState } from 'react'
import type { ChangeEvent } from 'react'

import CardContent from '@mui/material/CardContent'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import Chip from '@mui/material/Chip'

import { DEFAULT_AVATAR, MAX_IMAGE_SIZE } from '@/types/profile'
import styles from './Profile.module.css'

type ProfilePhotoCardProps = {
  imgSrc?: string | null
  originalImgSrc?: string | null
  fullName?: string
  disabled?: boolean
  onSelectImageForCrop: (imageDataUrl: string) => void
  onResetPhoto: () => void
  onError: (message: string) => void
  onClearFeedback: () => void
}

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']

const resolveAvatar = (src?: string | null) => {
  const trimmed = src?.trim()

  return trimmed ? trimmed : DEFAULT_AVATAR
}

const ProfilePhotoCard = ({
                            imgSrc,
                            originalImgSrc,
                            fullName,
                            disabled = false,
                            onSelectImageForCrop,
                            onResetPhoto,
                            onError,
                            onClearFeedback
                          }: ProfilePhotoCardProps) => {
  const fileInputRef = useRef<HTMLInputElement>(null)

  const resolvedCurrentSrc = resolveAvatar(imgSrc)
  const resolvedOriginalSrc = resolveAvatar(originalImgSrc)

  const [displaySrc, setDisplaySrc] = useState(resolvedCurrentSrc)

  useEffect(() => {
    setDisplaySrc(resolvedCurrentSrc)
  }, [resolvedCurrentSrc])

  const handleFileInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]

    if (!file) return

    onClearFeedback()

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      onError('Format foto tidak didukung. Gunakan JPG, PNG, atau WebP.')
      event.target.value = ''

      return
    }

    if (file.size > MAX_IMAGE_SIZE) {
      onError('Ukuran foto maksimal 3 MB.')
      event.target.value = ''

      return
    }

    const reader = new FileReader()

    reader.onload = () => {
      onSelectImageForCrop(reader.result as string)
    }

    reader.onerror = () => {
      onError('Foto gagal dibaca. Silakan coba lagi.')
    }

    reader.readAsDataURL(file)
    event.target.value = ''
  }

  const handleImageError = () => {
    if (displaySrc !== DEFAULT_AVATAR) {
      setDisplaySrc(DEFAULT_AVATAR)
    }
  }

  const isSameAsOriginal = resolvedCurrentSrc === resolvedOriginalSrc

  return (
    <CardContent className={styles.photoSection}>
      <div className={styles.photoPreviewWrapper}>
        <div className={styles.photoGlow} />

        <img
          src={displaySrc}
          alt={fullName ? `Foto profil ${fullName}` : 'Foto profil'}
          className={styles.photoPreview}
          onError={handleImageError}
        />

        <button
          type='button'
          disabled={disabled}
          className={styles.photoEditButton}
          onClick={() => fileInputRef.current?.click()}
          aria-label='Ganti foto profil'
        >
          <i className='tabler-camera' />
        </button>
      </div>

      <div className={styles.photoContent}>
        <div className={styles.photoTitleRow}>
          <Typography variant='h6' className={styles.photoTitle}>
            Foto Profil
          </Typography>

          <Chip
            size='small'
            label='Pribadi'
            icon={<i className='tabler-lock text-sm' />}
            variant='tonal'
            color='secondary'
          />
        </div>

        <Typography variant='body2' color='text.secondary' className={styles.photoDescription}>
          Gunakan foto yang jelas dan mudah dikenali. Anda dapat memotong, memperbesar, atau memutar foto sebelum
          menyimpan.
        </Typography>

        <div className={styles.photoActions}>
          <Button
            variant='contained'
            disabled={disabled}
            startIcon={<i className='tabler-upload' />}
            onClick={() => fileInputRef.current?.click()}
          >
            Ganti Foto
          </Button>

          <Button
            variant='tonal'
            color='secondary'
            startIcon={<i className='tabler-refresh' />}
            onClick={onResetPhoto}
            disabled={disabled || isSameAsOriginal}
          >
            Reset
          </Button>

          <input
            ref={fileInputRef}
            hidden
            type='file'
            accept='image/jpeg,image/png,image/webp'
            onChange={handleFileInputChange}
          />
        </div>

        <Typography variant='caption' color='text.secondary'>
          JPG, PNG, atau WebP · Maksimal 3 MB
        </Typography>
      </div>
    </CardContent>
  )
}

export default ProfilePhotoCard
