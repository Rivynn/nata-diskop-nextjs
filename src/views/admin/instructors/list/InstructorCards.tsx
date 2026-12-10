'use client'

// React Imports
import { useEffect, useMemo, useState } from 'react'

// MUI Imports
import Grid from '@mui/material/Grid2'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Avatar from '@mui/material/Avatar'
import AvatarGroup from '@mui/material/AvatarGroup'
import Typography from '@mui/material/Typography'
import IconButton from '@mui/material/IconButton'
import Tooltip from '@mui/material/Tooltip'
import Chip from '@mui/material/Chip'
import InputAdornment from '@mui/material/InputAdornment'
import MenuItem from '@mui/material/MenuItem'
import Button from '@mui/material/Button'
import Skeleton from '@mui/material/Skeleton'
import Alert from '@mui/material/Alert'

// Third-party Imports
import Swal from 'sweetalert2'

// Component Imports
import OptionMenu from '@core/components/option-menu'
import CustomTextField from '@core/components/mui/TextField'
import Link from '@components/Link'
import ManageInstructorExpertiseDialog from './ManageInstructorExpertiseDialog'

// Hook & Type Imports
import {
  useInstructors,
  type ExpertiseOptionDTO,
  type InstructorCardType
} from '@/hooks/useInstructors'

export type { InstructorCardType } from '@/hooks/useInstructors'

type Props = {
  data?: InstructorCardType[]
  expertiseCatalog?: ExpertiseOptionDTO[]
  skipInitialFetch?: boolean
  onSaveExpertises?: (
    trainerProfileId: string,
    expertiseIds: number[]
  ) => Promise<void> | void
  onToggleStatus?: (
    trainerProfileId: string,
    nextStatus: 'active' | 'inactive'
  ) => Promise<void> | void
  onDeleteInstructor?: (trainerProfileId: string) => Promise<void> | void
}

const InstructorCardSkeleton = () => (
  <Grid size={{ xs: 12, md: 6, lg: 4 }}>
    <Card className='h-full'>
      <CardContent className='flex flex-col gap-4 h-full'>
        <div className='flex items-center gap-3'>
          <Skeleton variant='circular' width={42} height={42} />
          <div className='flex-1'>
            <Skeleton variant='text' width='60%' height={24} />
            <Skeleton variant='text' width='40%' height={18} />
          </div>
        </div>
        <Skeleton variant='text' height={18} />
        <Skeleton variant='text' height={18} />
        <Skeleton variant='text' width='75%' height={18} />
        <div className='flex gap-2 mt-auto pt-2'>
          <Skeleton variant='rounded' width={72} height={24} />
          <Skeleton variant='rounded' width={84} height={24} />
          <Skeleton variant='rounded' width={64} height={24} />
        </div>
      </CardContent>
    </Card>
  </Grid>
)

const InstructorCards = ({
                           data,
                           expertiseCatalog: initialCatalog = [],
                           skipInitialFetch = false,
                           onSaveExpertises,
                           onToggleStatus,
                           onDeleteInstructor
                         }: Props) => {
  const {
    instructors,
    expertiseCatalog,
    loading,
    error,
    refresh,
    toggleFavorite,
    saveExpertises,
    toggleStatus,
    deleteInstructor
  } = useInstructors({
    initialData: data ?? [],
    initialExpertiseCatalog: initialCatalog,
    skipInitialFetch: skipInitialFetch || Boolean(data && data.length > 0)
  })

  const [search, setSearch] = useState('')
  const [expertiseFilter, setExpertiseFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [sortBy, setSortBy] = useState('popular')

  const [expertiseModalOpen, setExpertiseModalOpen] = useState(false)
  const [selectedInstructorId, setSelectedInstructorId] = useState<string | null>(
    null
  )

  const selectedInstructor = useMemo(() => {
    if (!selectedInstructorId) return null
    return instructors.find(item => item.id === selectedInstructorId) ?? null
  }, [instructors, selectedInstructorId])

  useEffect(() => {
    if (expertiseModalOpen && selectedInstructorId && !selectedInstructor) {
      setExpertiseModalOpen(false)
      setSelectedInstructorId(null)
    }
  }, [expertiseModalOpen, selectedInstructorId, selectedInstructor])

  const handleManageExpertise = (instructor: InstructorCardType) => {
    setSelectedInstructorId(instructor.id)
    setExpertiseModalOpen(true)
  }

  const handleCloseExpertiseModal = () => {
    setExpertiseModalOpen(false)
    setSelectedInstructorId(null)
  }

  const handleToggleInstructorStatus = async (
    instructor: InstructorCardType,
    nextStatus: 'active' | 'inactive'
  ) => {
    try {
      if (onToggleStatus) {
        await onToggleStatus(instructor.id, nextStatus)
        await refresh({ silent: true })
      } else {
        await toggleStatus(instructor.id, nextStatus)
      }
    } catch {
      // Error sudah ditangani / dinotifikasi oleh handler
    }
  }

  const handleDeleteInstructorClick = async (instructor: InstructorCardType) => {
    const confirm = await Swal.fire({
      title: 'Hapus Pelatih?',
      text: `Data pelatih "${instructor.name}" akan dihapus dari sistem.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Ya, Hapus',
      cancelButtonText: 'Batal'
    })

    if (!confirm.isConfirmed) return

    try {
      if (onDeleteInstructor) {
        await onDeleteInstructor(instructor.id)
        await refresh({ silent: true })
      } else {
        await deleteInstructor(instructor.id)
      }
    } catch {
      // Error sudah ditangani / dinotifikasi oleh handler
    }
  }

  const resolvedExpertiseOptions = useMemo(() => {
    const map = new Map<string, ExpertiseOptionDTO>()

    expertiseCatalog.forEach(item => {
      map.set(item.name, item)
    })

    instructors.forEach(instructor => {
      ;(instructor.expertise ?? []).forEach(item => {
        if (!map.has(item.title)) {
          map.set(item.title, {
            id: item.id,
            name: item.title,
            color: item.color
          })
        }
      })
    })

    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name))
  }, [expertiseCatalog, instructors])

  const filteredData = useMemo(() => {
    const keyword = search.trim().toLowerCase()

    const filtered = instructors.filter(instructor => {
      const expertiseList = instructor.expertise ?? []

      const matchesSearch =
        !keyword ||
        (instructor.name ?? '').toLowerCase().includes(keyword) ||
        (instructor.username ?? '').toLowerCase().includes(keyword) ||
        (instructor.position ?? '').toLowerCase().includes(keyword) ||
        expertiseList.some(item =>
          (item.title ?? '').toLowerCase().includes(keyword)
        )

      const matchesExpertise =
        expertiseFilter === 'all' ||
        expertiseList.some(item => item.title === expertiseFilter)

      const matchesStatus =
        statusFilter === 'all' || instructor.status === statusFilter

      return matchesSearch && matchesExpertise && matchesStatus
    })

    return [...filtered].sort((a, b) => {
      switch (sortBy) {
        case 'rating':
          return (b.rating ?? 0) - (a.rating ?? 0)
        case 'trainings':
          return (b.totalTrainings ?? 0) - (a.totalTrainings ?? 0)
        case 'participants':
          return (b.totalParticipants ?? 0) - (a.totalParticipants ?? 0)
        case 'popular':
        default:
          if (Boolean(a.isPopular) !== Boolean(b.isPopular)) {
            return a.isPopular ? -1 : 1
          }
          return (b.totalParticipants ?? 0) - (a.totalParticipants ?? 0)
      }
    })
  }, [instructors, search, expertiseFilter, statusFilter, sortBy])

  const hasActiveFilter =
    search.trim() !== '' || expertiseFilter !== 'all' || statusFilter !== 'all'

  const handleResetFilters = () => {
    setSearch('')
    setExpertiseFilter('all')
    setStatusFilter('all')
    setSortBy('popular')
  }

  return (
    <div className='flex flex-col gap-6'>
      {/* Filters */}
      <Card>
        <CardContent>
          <div className='flex flex-wrap items-center justify-between gap-4'>
            <CustomTextField
              value={search}
              onChange={event => setSearch(event.target.value)}
              placeholder='Cari pelatih, keahlian, atau bidang...'
              className='max-sm:is-full sm:is-[320px]'
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position='start'>
                      <i className='tabler-search' />
                    </InputAdornment>
                  )
                }
              }}
            />

            <div className='flex flex-wrap items-center gap-3 max-sm:is-full'>
              <CustomTextField
                select
                value={expertiseFilter}
                onChange={event => setExpertiseFilter(event.target.value)}
                label='Keahlian'
                className='max-sm:is-full sm:is-[190px]'
                slotProps={{
                  select: {
                    displayEmpty: true
                  }
                }}
              >
                <MenuItem value='all'>Semua Keahlian</MenuItem>
                {resolvedExpertiseOptions.map(expertise => (
                  <MenuItem key={expertise.id} value={expertise.name}>
                    {expertise.name}
                  </MenuItem>
                ))}
              </CustomTextField>

              <CustomTextField
                select
                value={statusFilter}
                onChange={event => setStatusFilter(event.target.value)}
                label='Status'
                className='max-sm:is-full sm:is-[150px]'
              >
                <MenuItem value='all'>Semua Status</MenuItem>
                <MenuItem value='active'>Aktif</MenuItem>
                <MenuItem value='inactive'>Nonaktif</MenuItem>
              </CustomTextField>

              <CustomTextField
                select
                value={sortBy}
                onChange={event => setSortBy(event.target.value)}
                label='Urutkan'
                className='max-sm:is-full sm:is-[180px]'
              >
                <MenuItem value='popular'>Paling Populer</MenuItem>
                <MenuItem value='rating'>Rating Tertinggi</MenuItem>
                <MenuItem value='trainings'>Pelatihan Terbanyak</MenuItem>
                <MenuItem value='participants'>Peserta Terbanyak</MenuItem>
              </CustomTextField>

              <Button
                variant='text'
                color='secondary'
                startIcon={<i className='tabler-refresh' />}
                onClick={handleResetFilters}
                className='max-sm:is-full'
              >
                Reset Filter
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {error && (
        <Alert
          severity='error'
          action={
            <Button color='inherit' size='small' onClick={() => void refresh()}>
              Muat Ulang
            </Button>
          }
        >
          {error}
        </Alert>
      )}

      {/* Result Info */}
      <div className='flex items-center justify-between gap-4'>
        <div>
          <Typography variant='h5' className='font-semibold'>
            SDM Pelatih
          </Typography>
          <Typography variant='body2' color='text.secondary'>
            Kelola tenaga pelatih dan kompetensi yang tersedia untuk program pelatihan.
          </Typography>
        </div>

        <Typography variant='body2' color='text.secondary'>
          {loading ? 'Memuat...' : `${filteredData.length} pelatih`}
        </Typography>
      </div>

      {/* Skeleton saat loading */}
      {loading ? (
        <Grid container spacing={6}>
          {Array.from({ length: 6 }).map((_, idx) => (
            <InstructorCardSkeleton key={idx} />
          ))}
        </Grid>
      ) : filteredData.length > 0 ? (
        <Grid container spacing={6}>
          {filteredData.map(instructor => {
            const nextStatus =
              instructor.status === 'active' ? 'inactive' : 'active'
            const expertiseList = instructor.expertise ?? []
            const ratingValue = instructor.rating ?? 0

            return (
              <Grid
                size={{
                  xs: 12,
                  md: 6,
                  lg: 4
                }}
                key={instructor.id}
              >
                <Card className='h-full'>
                  <CardContent className='flex flex-col gap-4 h-full'>
                    {/* Header */}
                    <div className='flex items-center justify-between gap-2'>
                      <div className='flex items-center gap-2 min-is-0'>
                        <Tooltip
                          title={
                            instructor.username
                              ? `${instructor.name} (${instructor.username})`
                              : instructor.name
                          }
                        >
                          <Avatar
                            src={instructor.avatar}
                            alt={instructor.name}
                            className='bs-[42px] is-[42px] shrink-0'
                          />
                        </Tooltip>

                        <div className='min-is-0'>
                          <div className='flex items-center gap-2'>
                            <Typography
                              variant='h6'
                              className='font-medium truncate'
                            >
                              {instructor.name}
                            </Typography>

                            {instructor.isPopular && (
                              <Tooltip title='Pelatih sedang populer berdasarkan tren aktivitas terbaru'>
                                <i className='tabler-flame text-warning text-base shrink-0' />
                              </Tooltip>
                            )}
                          </div>

                          <Typography
                            variant='body2'
                            color='text.secondary'
                            className='truncate'
                          >
                            {instructor.position}
                          </Typography>
                        </div>
                      </div>

                      <div className='flex items-center'>
                        <Tooltip
                          title={
                            instructor.isFavorite
                              ? 'Hapus dari Favorit'
                              : 'Tambahkan ke Favorit'
                          }
                        >
                          <IconButton
                            size='small'
                            onClick={() => void toggleFavorite(instructor.id)}
                          >
                            <i
                              className={
                                instructor.isFavorite
                                  ? 'tabler-star-filled text-warning'
                                  : 'tabler-star text-textDisabled'
                              }
                            />
                          </IconButton>
                        </Tooltip>

                        <OptionMenu
                          iconButtonProps={{ size: 'medium' }}
                          iconClassName='text-textDisabled'
                          options={[
                            {
                              text: 'Lihat Profil',
                              icon: 'tabler-user',
                              menuItemProps: {
                                component: Link,
                                href: `/admin/instructors/${instructor.id}`
                              }
                            },
                            {
                              text: 'Edit Pelatih',
                              icon: 'tabler-edit',
                              menuItemProps: {
                                component: Link,
                                href: `/admin/instructors/${instructor.id}/edit`
                              }
                            },
                            {
                              text: 'Kelola Keahlian',
                              icon: 'tabler-sparkles',
                              menuItemProps: {
                                onClick: () => handleManageExpertise(instructor)
                              }
                            },
                            {
                              text: 'Lihat Pelatihan',
                              icon: 'tabler-school',
                              menuItemProps: {
                                component: Link,
                                href: `/admin/trainings?instructor=${instructor.id}`
                              }
                            },
                            {
                              text: 'Lihat Evaluasi',
                              icon: 'tabler-star',
                              menuItemProps: {
                                component: Link,
                                href: `/admin/instructors/${instructor.id}/evaluations`
                              }
                            },
                            { divider: true },
                            {
                              text:
                                instructor.status === 'active'
                                  ? 'Nonaktifkan'
                                  : 'Aktifkan',
                              icon:
                                instructor.status === 'active'
                                  ? 'tabler-user-off'
                                  : 'tabler-user-check',
                              menuItemProps: {
                                onClick: () =>
                                  void handleToggleInstructorStatus(
                                    instructor,
                                    nextStatus
                                  )
                              }
                            },
                            {
                              text: 'Hapus Pelatih',
                              icon: 'tabler-trash',
                              menuItemProps: {
                                className:
                                  'text-error hover:bg-[var(--mui-palette-error-lightOpacity)]',
                                onClick: () =>
                                  void handleDeleteInstructorClick(instructor)
                              }
                            }
                          ]}
                        />
                      </div>
                    </div>

                    {/* Description */}
                    {instructor.description ? (
                      <Tooltip
                        title={
                          <div
                            style={{
                              maxWidth: 360,
                              whiteSpace: 'normal',
                              lineHeight: 1.6
                            }}
                          >
                            {instructor.description}
                          </div>
                        }
                        arrow
                        placement='top-start'
                      >
                        <Typography
                          className='line-clamp-3 cursor-help'
                          color='text.secondary'
                        >
                          {instructor.description}
                        </Typography>
                      </Tooltip>
                    ) : (
                      <Typography
                        variant='body2'
                        color='text.disabled'
                        className='italic'
                      >
                        Belum ada deskripsi pelatih.
                      </Typography>
                    )}

                    {/* Statistics */}
                    <div className='flex items-center flex-wrap gap-x-5 gap-y-3'>
                      <Tooltip
                        title={`${ratingValue.toFixed(1)} dari ${instructor.totalReviews ?? 0} evaluasi`}
                      >
                        <div className='flex items-center gap-1.5 cursor-help'>
                          <i className='tabler-star-filled text-warning text-lg' />
                          <Typography variant='body2' className='font-medium'>
                            {ratingValue.toFixed(1)}
                          </Typography>
                          <Typography variant='caption' color='text.secondary'>
                            ({instructor.totalReviews ?? 0})
                          </Typography>
                        </div>
                      </Tooltip>

                      <Tooltip
                        title={`${instructor.totalTrainings ?? 0} pelatihan yang telah ditangani`}
                      >
                        <div className='flex items-center gap-1.5 cursor-help'>
                          <i className='tabler-school text-textSecondary' />
                          <Typography variant='body2' color='text.secondary'>
                            {instructor.totalTrainings ?? 0} Pelatihan
                          </Typography>
                        </div>
                      </Tooltip>

                      {(instructor.totalParticipants ?? 0) > 0 && (
                        <Tooltip
                          title={`${instructor.totalParticipants} peserta telah mengikuti pelatihan`}
                          arrow
                        >
                          <div className='flex items-center gap-2 min-h-[36px] cursor-help'>
                            <AvatarGroup
                              total={instructor.totalParticipants}
                              className='items-center'
                              sx={{
                                '& .MuiAvatar-root': {
                                  width: '1.9rem',
                                  height: '1.9rem',
                                  fontSize: '0.7rem',
                                  border:
                                    '2px solid var(--mui-palette-background-paper)',
                                  transition: 'transform 180ms ease'
                                },
                                '& .MuiAvatar-root:hover': {
                                  transform: 'translateY(-3px)'
                                }
                              }}
                            >
                              {(instructor.participants ?? [])
                                .slice(0, 2)
                                .map((participant, index) => (
                                  <Tooltip
                                    key={`${participant.name}-${index}`}
                                    title={participant.name}
                                    arrow
                                    placement='top'
                                  >
                                    <Avatar
                                      src={participant.avatar}
                                      alt={participant.name}
                                    />
                                  </Tooltip>
                                ))}
                            </AvatarGroup>

                            <Typography
                              variant='body2'
                              color='text.secondary'
                              className='font-medium'
                            >
                              Peserta
                            </Typography>
                          </div>
                        </Tooltip>
                      )}
                    </div>

                    {/* Expertise & Status */}
                    <div className='mt-auto flex flex-col gap-3'>
                      <div className='flex flex-col gap-2'>
                        <div className='flex items-center gap-1.5'>
                          <i className='tabler-sparkles text-textSecondary text-sm' />
                          <Typography
                            variant='caption'
                            color='text.secondary'
                            className='font-medium'
                          >
                            Keahlian
                          </Typography>
                        </div>

                        <div className='flex items-center gap-2 flex-wrap'>
                          {expertiseList.length > 0 ? (
                            <>
                              {expertiseList.slice(0, 3).map(expertise => (
                                <Chip
                                  key={expertise.id}
                                  variant='tonal'
                                  size='small'
                                  label={expertise.title}
                                  color={expertise.color}
                                />
                              ))}

                              {expertiseList.length > 3 && (
                                <Tooltip
                                  title={
                                    <div
                                      className='flex flex-col gap-1'
                                      style={{ lineHeight: 1.6 }}
                                    >
                                      {expertiseList.slice(3).map(item => (
                                        <span key={item.id}>- {item.title}</span>
                                      ))}
                                    </div>
                                  }
                                  arrow
                                  placement='top'
                                >
                                  <Chip
                                    variant='tonal'
                                    size='small'
                                    label={`+${expertiseList.length - 3}`}
                                    color='secondary'
                                    className='cursor-help'
                                  />
                                </Tooltip>
                              )}
                            </>
                          ) : (
                            <Typography variant='caption' color='text.disabled'>
                              Belum ada keahlian terdaftar
                            </Typography>
                          )}
                        </div>
                      </div>

                      <div className='flex items-center justify-between gap-3 pt-3 border-t border-divider'>
                        <div className='flex items-center gap-1.5'>
                          <i
                            className={
                              instructor.status === 'active'
                                ? 'tabler-shield-check text-success'
                                : 'tabler-shield-off text-textSecondary'
                            }
                          />
                          <Typography
                            variant='caption'
                            color='text.secondary'
                            className='font-medium'
                          >
                            Status Pelatih
                          </Typography>
                        </div>

                        <Chip
                          size='small'
                          variant='tonal'
                          color={
                            instructor.status === 'active' ? 'success' : 'secondary'
                          }
                          icon={
                            <i
                              className={
                                instructor.status === 'active'
                                  ? 'tabler-circle-check'
                                  : 'tabler-circle-off'
                              }
                            />
                          }
                          label={
                            instructor.status === 'active' ? 'Aktif' : 'Nonaktif'
                          }
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Grid>
            )
          })}
        </Grid>
      ) : (
        <Card>
          <CardContent className='flex flex-col items-center justify-center text-center py-16'>
            <div className='flex items-center justify-center bs-14 is-14 rounded-full bg-actionHover mbe-4'>
              <i className='tabler-user-search text-3xl text-textSecondary' />
            </div>

            <Typography variant='h6' className='mbe-1'>
              {hasActiveFilter
                ? 'Pelatih tidak ditemukan'
                : 'Belum ada data pelatih'}
            </Typography>

            <Typography variant='body2' color='text.secondary' className='mbe-4'>
              {hasActiveFilter
                ? 'Coba ubah kata pencarian atau filter yang digunakan.'
                : 'Data pelatih di database masih kosong.'}
            </Typography>

            {hasActiveFilter && (
              <Button
                variant='outlined'
                color='secondary'
                startIcon={<i className='tabler-refresh' />}
                onClick={handleResetFilters}
              >
                Reset Filter
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      <ManageInstructorExpertiseDialog
        open={expertiseModalOpen}
        instructor={selectedInstructor}
        expertiseOptions={resolvedExpertiseOptions}
        onClose={handleCloseExpertiseModal}
        onSave={async (expertiseIds: number[]) => {
          if (!selectedInstructor) return

          try {
            if (onSaveExpertises) {
              await onSaveExpertises(selectedInstructor.id, expertiseIds)
              await refresh({ silent: true })
            } else {
              await saveExpertises(selectedInstructor.id, expertiseIds)
            }

            handleCloseExpertiseModal()
          } catch {
            // Error sudah ditangani / dinotifikasi oleh handler
          }
        }}
      />
    </div>
  )
}

export default InstructorCards
