'use client'

import { useState } from 'react'

// MUI Imports
import Card from '@mui/material/Card'
import CardHeader from '@mui/material/CardHeader'
import CardContent from '@mui/material/CardContent'
import Divider from '@mui/material/Divider'
import IconButton from '@mui/material/IconButton'
import Skeleton from '@mui/material/Skeleton'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'

// Hook Imports
import { useCurrentUserOverview } from '@/hooks/profile/useCurrentUserOverview'

type ProfileItem = {
  icon: string
  property: string
  value: string
  isNik?: boolean
}

type ProfileSectionProps = {
  title: string
  items: ProfileItem[]
  showNik?: boolean
  onToggleNik?: () => void
}

const maskNik = (nik?: string | null): string => {
  if (!nik) return '-'
  const clean = nik.replace(/\D/g, '') || nik.trim()

  if (!clean) return '-'
  if (clean.length <= 6) return `${clean.slice(0, 2)}••••`
  if (clean.length <= 8) return `${clean.slice(0, 3)}••••${clean.slice(-2)}`

  return `${clean.slice(0, 4)} •••••••• ${clean.slice(-4)}`
}

const ProfileItem = ({
                       icon,
                       property,
                       value,
                       isNik = false,
                       showNik = false,
                       onToggleNik
                     }: ProfileItem & { showNik?: boolean; onToggleNik?: () => void }) => {
  const hasValue = Boolean(value && value !== '-')

  return (
    <div className='flex items-start justify-between gap-2'>
      <div className='flex items-start gap-3 min-is-0'>
        <div className='flex items-center justify-center bs-9 is-9 rounded bg-actionHover shrink-0'>
          <i className={`${icon} text-[18px] text-textSecondary`} />
        </div>

        <div className='flex flex-col gap-0.5 min-is-0'>
          <Typography variant='body2' color='text.secondary'>
            {property}
          </Typography>

          <Typography
            variant='body2'
            className='font-medium'
            sx={{ wordBreak: 'break-word' }}
          >
            {value || '-'}
          </Typography>
        </div>
      </div>

      {isNik && hasValue && onToggleNik && (
        <Tooltip title={showNik ? 'Sembunyikan NIK' : 'Lihat NIK'}>
          <IconButton
            size='small'
            onClick={onToggleNik}
            onMouseDown={event => event.preventDefault()}
            aria-label={showNik ? 'Sembunyikan NIK' : 'Lihat NIK'}
            className='shrink-0 mt-1'
          >
            <i className={showNik ? 'tabler-eye-off text-[18px]' : 'tabler-eye text-[18px]'} />
          </IconButton>
        </Tooltip>
      )}
    </div>
  )
}

const ProfileSection = ({ title, items, showNik, onToggleNik }: ProfileSectionProps) => {
  return (
    <div className='flex flex-col gap-4'>
      <Typography variant='caption' color='text.disabled' className='uppercase font-semibold'>
        {title}
      </Typography>

      <div className='flex flex-col gap-4'>
        {items.map((item, index) => (
          <ProfileItem
            key={`${item.property}-${index}`}
            icon={item.icon}
            property={item.property}
            value={item.value}
            isNik={item.isNik}
            showNik={showNik}
            onToggleNik={onToggleNik}
          />
        ))}
      </div>
    </div>
  )
}

const ProfileOverview = () => {
  const { overview, isLoading } = useCurrentUserOverview()
  const [showNik, setShowNik] = useState(false)

  const rawOverview = (overview ?? {}) as Record<string, unknown>
  const rawPersonal = (overview?.personal ?? {}) as Record<string, unknown>

  const nipValue =
    (typeof rawOverview.nip === 'string' && rawOverview.nip.trim()) ||
    (typeof rawPersonal.nip === 'string' && rawPersonal.nip.trim()) ||
    '-'

  const rawNikValue =
    (typeof rawPersonal.nik === 'string' && rawPersonal.nik.trim()) ||
    (typeof rawOverview.nik === 'string' && rawOverview.nik.trim()) ||
    ''

  const maskedNikValue =
    (typeof rawPersonal.nikMasked === 'string' && rawPersonal.nikMasked.trim()) ||
    maskNik(rawNikValue)

  const displayedNik =
    !maskedNikValue || maskedNikValue === '-'
      ? '-'
      : showNik && rawNikValue
        ? rawNikValue
        : showNik
          ? maskedNikValue.replace(/•+/g, '****')
          : maskNik(maskedNikValue)

  const aboutItems: ProfileItem[] = [
    {
      icon: 'tabler-user',
      property: 'Username',
      value: overview?.username && overview.username !== '-' ? `@${overview.username}` : '-'
    },
    {
      icon: 'tabler-mail',
      property: 'Email',
      value: overview?.email || '-'
    },
    {
      icon: 'tabler-phone',
      property: 'Nomor HP',
      value: overview?.phoneDisplay || '-'
    }
  ]

  const personalItems: ProfileItem[] = [
    {
      icon: 'tabler-user',
      property: 'Nama Lengkap',
      value: overview?.personal.fullName || '-'
    },
    {
      icon: 'tabler-id',
      property: 'NIK',
      value: displayedNik,
      isNik: true
    },
    {
      icon: 'tabler-badge',
      property: 'NIP',
      value: nipValue || '-'
    },
    {
      icon: 'tabler-map-pin',
      property: 'Tempat Lahir',
      value: overview?.personal.birthPlace || '-'
    },
    {
      icon: 'tabler-calendar',
      property: 'Tanggal Lahir',
      value: overview?.personal.birthDateFormatted || '-'
    },
    {
      icon: 'tabler-gender-male',
      property: 'Jenis Kelamin',
      value: overview?.personal.genderLabel || '-'
    }
  ]

  const domicileItems: ProfileItem[] = [
    {
      icon: 'tabler-map-2',
      property: 'Provinsi',
      value: overview?.domicile.provinceName || '-'
    },
    {
      icon: 'tabler-map-pin',
      property: 'Kabupaten/Kota',
      value: overview?.domicile.regencyName || '-'
    },
    {
      icon: 'tabler-map-pin',
      property: 'Kecamatan',
      value: overview?.domicile.districtName || '-'
    },
    {
      icon: 'tabler-home',
      property: 'Kelurahan',
      value: overview?.domicile.villageName || '-'
    },
    {
      icon: 'tabler-map',
      property: 'Kode Pos',
      value: overview?.domicile.postalCode || '-'
    }
  ]

  const educationItems: ProfileItem[] = [
    {
      icon: 'tabler-school',
      property: 'Pendidikan',
      value: overview?.education.education || '-'
    },
    {
      icon: 'tabler-building-pavilion',
      property: 'Institusi',
      value: overview?.education.institution || '-'
    },
    {
      icon: 'tabler-calendar',
      property: 'Tahun Lulus',
      value: overview?.education.graduationYear || '-'
    }
  ]

  const employmentItems: ProfileItem[] = [
    {
      icon: 'tabler-briefcase',
      property: 'Status',
      value: overview?.employment.status || '-'
    },
    {
      icon: 'tabler-home-2',
      property: 'Instansi',
      value: overview?.employment.institution || '-'
    },
    {
      icon: 'tabler-id-badge',
      property: 'Jabatan',
      value: overview?.employment.position || '-'
    }
  ]

  return (
    <Card
      sx={{
        height: 725,
        display: 'flex',
        flexDirection: 'column'
      }}
    >
      <CardHeader
        avatar={
          <div className='flex items-center justify-center bs-9 is-9 rounded bg-primary text-primary-contrastText'>
            <i className='tabler-user-circle text-[18px] text-white' />
          </div>
        }
        title='Informasi Profil'
        subheader='Informasi akun dan data pengguna'
        titleTypographyProps={{
          variant: 'h6',
          className: 'font-semibold'
        }}
        subheaderTypographyProps={{
          variant: 'caption'
        }}
      />

      <Divider />

      <CardContent
        sx={{
          flex: 1,
          overflowY: 'auto',
          overflowX: 'hidden',
          p: 4,
          '&::-webkit-scrollbar': {
            width: 5
          },
          '&::-webkit-scrollbar-thumb': {
            borderRadius: 10,
            backgroundColor: 'var(--mui-palette-divider)'
          },
          '&::-webkit-scrollbar-track': {
            backgroundColor: 'transparent'
          },
          scrollbarWidth: 'thin',
          scrollbarColor: 'var(--mui-palette-divider) transparent'
        }}
      >
        {isLoading && !overview ? (
          <div className='flex flex-col gap-4'>
            {Array.from({ length: 8 }).map((_, idx) => (
              <Skeleton key={idx} variant='rounded' height={44} />
            ))}
          </div>
        ) : (
          <div className='flex flex-col gap-5'>
            <ProfileSection title='Tentang Saya' items={aboutItems} />
            <Divider />
            <ProfileSection
              title='Data Pribadi'
              items={personalItems}
              showNik={showNik}
              onToggleNik={() => setShowNik(prev => !prev)}
            />
            <Divider />
            <ProfileSection title='Domisili' items={domicileItems} />
            <Divider />
            <ProfileSection title='Pendidikan' items={educationItems} />
            <Divider />
            <ProfileSection title='Pekerjaan' items={employmentItems} />
          </div>
        )}
      </CardContent>
    </Card>
  )
}

export default ProfileOverview
