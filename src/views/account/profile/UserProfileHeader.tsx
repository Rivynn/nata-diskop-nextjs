'use client'

import { useEffect, useState } from 'react'

import Avatar from '@mui/material/Avatar'
import Box from '@mui/material/Box'
import Card from '@mui/material/Card'
import Chip from '@mui/material/Chip'
import Divider from '@mui/material/Divider'
import Typography from '@mui/material/Typography'

import { useCurrentUserOverview } from '@/hooks/profile/useCurrentUserOverview'
import styles from './UserProfileHeader.module.css'

const UserProfileHeader = () => {
  const { overview, isLoading } = useCurrentUserOverview()
  const [imageError, setImageError] = useState(false)

  const fullName = overview?.fullName?.trim() || (isLoading ? 'Memuat profil...' : 'Pengguna')
  const email = overview?.email?.trim() || ''
  const username = overview?.username && overview.username !== '-' ? overview.username : ''
  const role = overview?.roleLabel?.trim() || 'Pengguna'
  const location = overview?.location?.trim() || 'Banjarbaru, Kalimantan Selatan'
  const joinedAt = overview?.joinedAt?.trim() || 'Bergabung'
  const statusLabel = overview?.isActive === false ? 'Nonaktif' : 'Akun Aktif'
  const verified = Boolean(overview?.verified)
  const avatarSrc = overview?.avatarUrl?.trim() || ''

  useEffect(() => {
    setImageError(false)
  }, [avatarSrc])

  const initials = (overview?.fullName?.trim() || 'PG')
    .split(' ')
    .filter(Boolean)
    .map(part => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

  return (
    <Card className={styles.profileHero}>
      {/* PREMIUM COVER */}
      <Box className={styles.profileCover}>
        <Box className={styles.profileGlowPrimary} />
        <Box className={styles.profileGlowSecondary} />
        <Box className={styles.profileCoverGrid} />

        {[
          { top: '20%', left: '13%', size: 4, delay: '0s' },
          { top: '34%', left: '27%', size: 2, delay: '1.5s' },
          { top: '17%', right: '34%', size: 3, delay: '2.5s' },
          { top: '54%', right: '17%', size: 4, delay: '3.5s' },
          { top: '70%', right: '39%', size: 2, delay: '1s' },
          { top: '40%', left: '52%', size: 2, delay: '4s' }
        ].map((particle, index) => (
          <Box
            key={index}
            className={styles.profileParticle}
            sx={{
              top: particle.top,
              left: particle.left,
              right: particle.right,
              width: particle.size,
              height: particle.size,
              animationDelay: particle.delay
            }}
          />
        ))}

        <Box className={styles.profileOrbit} />
        <Box className={styles.profileOrbitSecondary} />
      </Box>

      {/* PROFILE BODY */}
      <Box className={styles.profileBody}>
        <Box className={styles.profileIdentity}>
          {/* AVATAR */}
          <Box className={styles.profileAvatarWrapper}>
            <Avatar
              src={!imageError && avatarSrc ? avatarSrc : undefined}
              alt={fullName}
              imgProps={{ referrerPolicy: 'no-referrer' }}
              onError={() => setImageError(true)}
              className={styles.profileAvatar}
            >
              {initials}
            </Avatar>

            <Box className={styles.profileAvatarStatus} />
          </Box>

          {/* IDENTITY */}
          <Box className={styles.profileIdentityContent}>
            <Box className={styles.profileNameRow}>
              <Typography component='h1' className={styles.profileName}>
                {fullName}
              </Typography>

              {verified && (
                <Box
                  component='i'
                  className={`tabler-circle-check-filled ${styles.profileVerified}`}
                />
              )}
            </Box>

            <Typography
              component='span'
              className={styles.profileUsername}
              sx={{ minHeight: '20px' }}
            >
              {email || (isLoading ? 'Memuat email...' : '')}
            </Typography>

            <Box className={styles.profileMeta}>
              <ProfileMeta icon='tabler-shield-check' label={role} />
              <ProfileMeta icon='tabler-map-pin' label={location} />
              <ProfileMeta icon='tabler-calendar' label={joinedAt} />
            </Box>
          </Box>

          {/* STATUS */}
          <Box className={styles.profileStatus}>
            <Chip
              icon={
                <Box
                  component='i'
                  className='tabler-circle-check-filled'
                  sx={{ fontSize: '16px !important' }}
                />
              }
              label={statusLabel}
              color={overview?.isActive === false ? 'warning' : 'success'}
              variant='tonal'
              className={styles.profileStatusChip}
            />
          </Box>
        </Box>

        <Divider className={styles.profileDivider} />

        {/* SUMMARY */}
        <Box className={styles.profileSummary}>
          <ProfileSummary
            icon='tabler-user'
            label='Username'
            value={username ? `@${username}` : '-'}
          />

          <ProfileSummary
            icon='tabler-shield-check'
            label='Peran'
            value={role}
            bordered
          />

          <ProfileSummary
            icon='tabler-circle-check'
            label='Status Akun'
            value={verified ? 'Terverifikasi' : statusLabel}
            valueColor={verified ? 'success' : 'default'}
            bordered
          />
        </Box>
      </Box>
    </Card>
  )
}

type ProfileMetaProps = {
  icon: string
  label: string
}

const ProfileMeta = ({ icon, label }: ProfileMetaProps) => {
  return (
    <Box className={styles.profileMetaItem}>
      <Box component='i' className={`${icon} ${styles.profileMetaIcon}`} />
      <Typography
        component='span'
        sx={{
          fontSize: 'inherit',
          fontWeight: 'inherit',
          color: 'inherit',
          whiteSpace: 'nowrap'
        }}
      >
        {label}
      </Typography>
    </Box>
  )
}

type ProfileSummaryProps = {
  icon: string
  label: string
  value: string
  bordered?: boolean
  valueColor?: 'success' | 'default'
}

const ProfileSummary = ({
                          icon,
                          label,
                          value,
                          bordered = false,
                          valueColor = 'default'
                        }: ProfileSummaryProps) => {
  return (
    <Box
      className={[
        styles.profileSummaryItem,
        bordered ? styles.profileSummaryItemBordered : ''
      ].join(' ')}
    >
      <Box className={styles.profileSummaryIcon}>
        <Box component='i' className={icon} />
      </Box>

      <Box className={styles.profileSummaryContent}>
        <Typography component='span' className={styles.profileSummaryLabel}>
          {label}
        </Typography>

        <Typography
          component='span'
          className={[
            styles.profileSummaryValue,
            valueColor === 'success' ? styles.profileSummaryValueSuccess : ''
          ].join(' ')}
        >
          {value}
        </Typography>
      </Box>
    </Box>
  )
}

export default UserProfileHeader
