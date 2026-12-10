'use client'

import { useEffect, useMemo, useState } from 'react'

import Autocomplete from '@mui/material/Autocomplete'
import Avatar from '@mui/material/Avatar'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import CircularProgress from '@mui/material/CircularProgress'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import Divider from '@mui/material/Divider'
import IconButton from '@mui/material/IconButton'
import InputAdornment from '@mui/material/InputAdornment'
import TextField from '@mui/material/TextField'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'

import type {
  SpeakerRecord,
  TrainingDetailRecord
} from '@/services/training-detail.service'

type Instructor = SpeakerRecord & {
  isHead?: boolean
}

type DbTrainerOption = {
  id: string
  fullName: string
  email?: string | null
  avatarUrl?: string | null
  position?: string | null
  organizationName?: string | null
  expertise?: string[]
  bio?: string | null
}

type InstructorsTabProps = {
  data: TrainingDetailRecord
  busy?: boolean
  onSaveInstructor?: (payload: {
    editingId: string | null
    instructor: Omit<Instructor, 'id'>
    instructors: Instructor[]
  }) => Promise<void> | void
  onDeleteInstructor?: (payload: {
    id: string
    instructors: Instructor[]
  }) => Promise<void> | void
  onAssignHeadInstructor?: (payload: {
    id: string
    instructors: Instructor[]
  }) => Promise<void> | void
}

const emptyInstructorForm = {
  name: '',
  position: '',
  organization: '',
  avatar: '',
  bio: '',
  expertise: '',
  isHead: false
}

const normalizeInstructors = (source?: SpeakerRecord[]): Instructor[] => {
  const list = source ?? []
  if (list.length === 0) return []

  const hasHead = list.some(
    instructor => Boolean(instructor.isHead) || Boolean(instructor.isLead)
  )

  return list.map((instructor, index) => ({
    ...instructor,
    isHead: hasHead
      ? Boolean(instructor.isHead) || Boolean(instructor.isLead)
      : index === 0
  }))
}

const InstructorsTab = ({
                          data,
                          busy = false,
                          onSaveInstructor,
                          onDeleteInstructor,
                          onAssignHeadInstructor
                        }: InstructorsTabProps) => {
  const [instructors, setInstructors] = useState<Instructor[]>(() =>
    normalizeInstructors(data.speakers)
  )

  useEffect(() => {
    setInstructors(normalizeInstructors(data.speakers))
  }, [data.speakers])

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingInstructorId, setEditingInstructorId] = useState<string | null>(
    null
  )

  const [instructorForm, setInstructorForm] = useState({
    ...emptyInstructorForm
  })

  const [instructorError, setInstructorError] = useState('')
  const [instructorSearch, setInstructorSearch] = useState('')
  const [dbTrainers, setDbTrainers] = useState<DbTrainerOption[]>([])
  const [loadingTrainers, setLoadingTrainers] = useState(false)
  const [selectedTrainerId, setSelectedTrainerId] = useState<string>('')

  useEffect(() => {
    if (!dialogOpen || dbTrainers.length > 0) return
    let active = true
    setLoadingTrainers(true)
    fetch('/api/admin/trainings/options')
      .then(res => res.json())
      .then(json => {
        if (!active) return
        const list = Array.isArray(json?.data?.instructors)
          ? (json.data.instructors as DbTrainerOption[])
          : []
        setDbTrainers(list)
      })
      .catch(() => undefined)
      .finally(() => {
        if (active) setLoadingTrainers(false)
      })
    return () => {
      active = false
    }
  }, [dialogOpen, dbTrainers.length])

  const selectedDbTrainer = useMemo(
    () => dbTrainers.find(t => t.id === selectedTrainerId) ?? null,
    [dbTrainers, selectedTrainerId]
  )

  const availableDbTrainers = useMemo(() => {
    const assignedIds = new Set(
      instructors
        .filter(item => item.id !== editingInstructorId)
        .map(item => item.id)
    )
    return dbTrainers.filter(t => !assignedIds.has(t.id))
  }, [dbTrainers, instructors, editingInstructorId])

  const headInstructor = instructors.find(instructor => instructor.isHead)

  const filteredInstructors = useMemo(() => {
    const keyword = instructorSearch.trim().toLowerCase()

    const result = instructors.filter(instructor =>
      [
        instructor.name,
        instructor.position ?? '',
        instructor.organization ?? '',
        instructor.bio ?? '',
        ...(instructor.expertise ?? [])
      ]
        .join(' ')
        .toLowerCase()
        .includes(keyword)
    )

    return result.sort(
      (a, b) => Number(Boolean(b.isHead)) - Number(Boolean(a.isHead))
    )
  }, [instructors, instructorSearch])

  const openCreateInstructor = () => {
    setEditingInstructorId(null)
    setSelectedTrainerId('')
    setInstructorForm({
      ...emptyInstructorForm,
      isHead: instructors.length === 0
    })
    setInstructorError('')
    setDialogOpen(true)
  }

  const openEditInstructor = (instructor: Instructor) => {
    setEditingInstructorId(instructor.id)
    setSelectedTrainerId(instructor.id)

    setInstructorForm({
      name: instructor.name,
      position: instructor.position ?? '',
      organization: instructor.organization ?? '',
      avatar: instructor.avatar ?? '',
      bio: instructor.bio ?? '',
      expertise: instructor.expertise?.join(', ') ?? '',
      isHead: Boolean(instructor.isHead)
    })

    setInstructorError('')
    setDialogOpen(true)
  }

  const closeDialog = () => {
    setDialogOpen(false)
    setEditingInstructorId(null)
    setSelectedTrainerId('')
    setInstructorError('')
  }

  const handleSelectDbTrainer = (trainer: DbTrainerOption | null) => {
    setSelectedTrainerId(trainer?.id ?? '')
    setInstructorError('')
    if (!trainer) {
      setInstructorForm(current => ({
        ...emptyInstructorForm,
        isHead: current.isHead
      }))
      return
    }

    setInstructorForm(current => ({
      ...current,
      name: trainer.fullName,
      position: trainer.position ?? 'Instruktur',
      organization: trainer.organizationName ?? '',
      avatar: trainer.avatarUrl ?? '',
      bio: trainer.bio ?? '',
      expertise: (trainer.expertise ?? []).join(', ')
    }))
  }

  const saveInstructor = async () => {
    const targetId = selectedTrainerId || editingInstructorId
    if (!targetId || !instructorForm.name.trim()) {
      setInstructorError(
        'Pilih profil instruktur dari database terlebih dahulu.'
      )
      return
    }

    const expertise = instructorForm.expertise
      .split(',')
      .map(item => item.trim())
      .filter(Boolean)

    const instructorData: Omit<Instructor, 'id'> = {
      name: instructorForm.name.trim(),
      position: instructorForm.position.trim(),
      organization: instructorForm.organization.trim(),
      avatar: instructorForm.avatar.trim(),
      bio: instructorForm.bio.trim(),
      expertise,
      role:
        instructors.length === 0 || instructorForm.isHead
          ? 'Head Instruktur'
          : 'Instruktur',
      rating: selectedDbTrainer ? null : null,
      reviewCount: 0,
      isHead: instructors.length === 0 || instructorForm.isHead,
      isLead: instructors.length === 0 || instructorForm.isHead
    }

    let nextInstructors: Instructor[]

    if (editingInstructorId) {
      const editingInstructor = instructors.find(
        item => item.id === editingInstructorId
      )
      const shouldBeHead = instructorForm.isHead

      nextInstructors = instructors.map(item => {
        if (item.id === editingInstructorId) {
          const finalHead = shouldBeHead || !instructors.some(i => i.isHead)
          return {
            ...item,
            ...instructorData,
            id: targetId,
            isHead: finalHead,
            isLead: finalHead
          }
        }

        if (shouldBeHead) {
          return { ...item, isHead: false, isLead: false }
        }

        if (editingInstructor?.isHead && !shouldBeHead) {
          return { ...item, isHead: true, isLead: true }
        }

        return item
      })
    } else {
      const newInstructor: Instructor = {
        id: targetId,
        ...instructorData
      }

      if (newInstructor.isHead) {
        nextInstructors = [
          ...instructors.map(item => ({
            ...item,
            isHead: false,
            isLead: false
          })),
          newInstructor
        ]
      } else {
        nextInstructors = [...instructors, newInstructor]
      }
    }

    try {
      await onSaveInstructor?.({
        editingId: editingInstructorId,
        instructor: instructorData,
        instructors: nextInstructors
      })

      setInstructors(nextInstructors)
      closeDialog()
    } catch (err) {
      setInstructorError(
        err instanceof Error
          ? err.message
          : 'Gagal menyimpan data instruktur.'
      )
    }
  }

  const deleteInstructor = async (id: string) => {
    const instructor = instructors.find(item => item.id === id)
    if (!instructor) return

    if (instructor.isHead) {
      const replacementExists = instructors.some(item => item.id !== id)

      if (replacementExists) {
        setEditingInstructorId(id)
        setInstructorForm({
          name: instructor.name,
          position: instructor.position ?? '',
          organization: instructor.organization ?? '',
          avatar: instructor.avatar ?? '',
          bio: instructor.bio ?? '',
          expertise: instructor.expertise?.join(', ') ?? '',
          isHead: true
        })
        setDialogOpen(true)
        setInstructorError(
          'Tetapkan instruktur lain sebagai Head Instruktur terlebih dahulu sebelum menghapus instruktur utama.'
        )
        return
      }

      window.alert(
        'Head Instruktur tidak dapat dihapus jika belum ada pengganti.'
      )
      return
    }

    if (!window.confirm(`Hapus ${instructor.name} dari daftar instruktur?`)) {
      return
    }

    const previous = instructors
    const nextInstructors = instructors.filter(item => item.id !== id)
    setInstructors(nextInstructors)

    try {
      await onDeleteInstructor?.({ id, instructors: nextInstructors })
    } catch {
      setInstructors(previous)
    }
  }

  const assignHeadInstructor = async (id: string) => {
    const previous = instructors
    const nextInstructors = instructors.map(instructor => ({
      ...instructor,
      isHead: instructor.id === id,
      isLead: instructor.id === id
    }))

    setInstructors(nextInstructors)

    try {
      await onAssignHeadInstructor?.({ id, instructors: nextInstructors })
    } catch {
      setInstructors(previous)
    }
  }

  const summaryCards = [
    {
      label: 'Total instruktur',
      value: instructors.length,
      description: 'Pengajar terdaftar',
      icon: 'tabler-users',
      color: 'primary'
    },
    {
      label: 'Head instruktur',
      value: headInstructor ? 1 : 0,
      description: headInstructor?.name ?? 'Belum ditetapkan',
      icon: 'tabler-user-star',
      color: 'warning'
    },
    {
      label: 'Instruktur tambahan',
      value: instructors.filter(item => !item.isHead).length,
      description: 'Anggota pendukung pelatihan',
      icon: 'tabler-user-plus',
      color: 'info'
    }
  ]

  return (
    <Box className='flex flex-col gap-5'>
      {/* Header */}
      <Box className='flex flex-col justify-between gap-4 sm:flex-row sm:items-center'>
        <Box className='min-w-0'>
          <Box className='mb-1 flex items-center gap-2'>
            <i className='tabler-users text-lg text-primary' />

            <Typography variant='caption' color='text.secondary'>
              MANAJEMEN PELATIHAN
            </Typography>
          </Box>

          <Typography variant='h5' className='font-semibold'>
            Tim Instruktur
          </Typography>

          <Typography variant='body2' color='text.secondary' className='mt-1'>
            Atur instruktur utama dan instruktur tambahan dalam program
            pelatihan.
          </Typography>

          {data.title && (
            <Box className='mt-3 flex items-center gap-2'>
              <i className='tabler-school text-base text-primary' />

              <Typography variant='body2' className='font-medium'>
                {data.title}
              </Typography>
            </Box>
          )}
        </Box>

        <Button
          variant='contained'
          disabled={busy}
          startIcon={<i className='tabler-user-plus' />}
          onClick={openCreateInstructor}
        >
          Tambah instruktur
        </Button>
      </Box>

      {/* Summary */}
      <Box className='grid grid-cols-1 gap-4 sm:grid-cols-3'>
        {summaryCards.map(item => (
          <Card
            key={item.label}
            className='h-full transition-shadow hover:shadow-md'
          >
            <CardContent className='flex items-start justify-between gap-3 p-5'>
              <Box className='min-w-0'>
                <Typography variant='body2' color='text.secondary'>
                  {item.label}
                </Typography>

                <Typography
                  variant='h4'
                  className='mt-2 font-semibold tracking-tight'
                >
                  {item.value}
                </Typography>

                <Typography
                  variant='caption'
                  color='text.secondary'
                  className='mt-1 block break-words'
                >
                  {item.description}
                </Typography>
              </Box>

              <Avatar
                variant='rounded'
                className={`bs-12 is-12 bg-${item.color}Light text-${item.color}`}
              >
                <i className={`${item.icon} text-2xl`} />
              </Avatar>
            </CardContent>
          </Card>
        ))}
      </Box>

      {/* Head instructor highlight */}
      {headInstructor && (
        <Card className='overflow-hidden border border-warning/30'>
          <Box className='h-1 bg-warning' />

          <CardContent className='flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:p-5'>
            <Avatar
              src={headInstructor.avatar || undefined}
              alt={headInstructor.name}
              className='bs-16 is-16 shrink-0'
              sx={{
                bgcolor: 'var(--mui-palette-warning-lightOpacity)',
                color: 'var(--mui-palette-warning-main)',
                fontWeight: 700,
                fontSize: '1.5rem'
              }}
            >
              {headInstructor.name.charAt(0).toUpperCase()}
            </Avatar>

            <Box className='min-w-0 flex-1'>
              <Box className='mb-1 flex flex-wrap items-center gap-2'>
                <Typography variant='h6' className='font-semibold'>
                  {headInstructor.name}
                </Typography>

                <Chip
                  size='small'
                  color='warning'
                  variant='tonal'
                  icon={<i className='tabler-crown text-sm' />}
                  label='Head Instruktur'
                />
              </Box>

              <Typography variant='body2' color='text.secondary'>
                {headInstructor.position || 'Instruktur utama'}
                {headInstructor.organization
                  ? ` • ${headInstructor.organization}`
                  : ''}
              </Typography>

              <Typography
                variant='body2'
                color='text.secondary'
                className='mt-2 leading-relaxed'
              >
                {headInstructor.bio ||
                  'Bertanggung jawab sebagai instruktur utama dalam pelatihan ini.'}
              </Typography>
            </Box>

            <Button
              variant='outlined'
              color='secondary'
              disabled={busy}
              startIcon={<i className='tabler-edit' />}
              onClick={() => openEditInstructor(headInstructor)}
            >
              Edit head
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Instructor list */}
      <Card>
        <CardContent className='flex flex-col gap-4 p-4 sm:p-5'>
          <Box className='flex flex-wrap items-center justify-between gap-3'>
            <Box>
              <Typography variant='h6' className='font-semibold'>
                Daftar Instruktur
              </Typography>

              <Typography variant='body2' color='text.secondary'>
                {instructors.length} instruktur terdaftar
              </Typography>
            </Box>

            <Chip
              size='small'
              variant='tonal'
              color={headInstructor ? 'success' : 'error'}
              icon={
                <i
                  className={
                    headInstructor
                      ? 'tabler-check text-sm'
                      : 'tabler-alert-circle text-sm'
                  }
                />
              }
              label={
                headInstructor
                  ? 'Head instruktur sudah ditetapkan'
                  : 'Head instruktur belum ditetapkan'
              }
            />
          </Box>

          <TextField
            size='small'
            fullWidth
            placeholder='Cari nama, keahlian, atau instansi...'
            value={instructorSearch}
            onChange={event => setInstructorSearch(event.target.value)}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position='start'>
                    <i className='tabler-search text-lg text-textSecondary' />
                  </InputAdornment>
                ),
                endAdornment: instructorSearch ? (
                  <InputAdornment position='end'>
                    <IconButton
                      size='small'
                      aria-label='Hapus pencarian'
                      onClick={() => setInstructorSearch('')}
                    >
                      <i className='tabler-x' />
                    </IconButton>
                  </InputAdornment>
                ) : undefined
              }
            }}
          />

          <Divider />

          {filteredInstructors.length > 0 ? (
            <Box className='grid grid-cols-1 gap-4 lg:grid-cols-2'>
              {filteredInstructors.map(instructor => (
                <Box
                  key={instructor.id}
                  className={`min-w-0 rounded-xl border p-4 transition-all duration-200 hover:shadow-sm ${
                    instructor.isHead
                      ? 'border-warning/50 bg-warning/5'
                      : 'border-divider hover:border-primary/40'
                  }`}
                >
                  <Box className='flex items-start gap-3'>
                    <Avatar
                      src={instructor.avatar || undefined}
                      alt={instructor.name}
                      className='bs-12 is-12 shrink-0'
                      sx={{
                        bgcolor: instructor.isHead
                          ? 'var(--mui-palette-warning-lightOpacity)'
                          : 'var(--mui-palette-primary-lightOpacity)',
                        color: instructor.isHead
                          ? 'var(--mui-palette-warning-main)'
                          : 'var(--mui-palette-primary-main)',
                        fontWeight: 700
                      }}
                    >
                      {instructor.name.charAt(0).toUpperCase()}
                    </Avatar>

                    <Box className='min-w-0 flex-1'>
                      <Box className='flex flex-wrap items-center gap-1.5'>
                        <Typography
                          variant='subtitle1'
                          className='break-words font-semibold'
                        >
                          {instructor.name}
                        </Typography>

                        {instructor.isHead && (
                          <Chip
                            size='small'
                            color='warning'
                            variant='tonal'
                            icon={<i className='tabler-crown text-xs' />}
                            label='Head'
                          />
                        )}
                      </Box>

                      <Typography
                        variant='body2'
                        color='text.secondary'
                        className='mt-0.5'
                      >
                        {instructor.position || 'Instruktur'}
                      </Typography>

                      <Box className='mt-2 flex items-start gap-2'>
                        <i className='tabler-building-community mt-0.5 shrink-0 text-base text-textSecondary' />

                        <Typography
                          variant='caption'
                          color='text.secondary'
                          className='break-words'
                        >
                          {instructor.organization || 'Instansi belum diisi'}
                        </Typography>
                      </Box>
                    </Box>

                    <Box className='flex shrink-0 items-center'>
                      <Tooltip title='Edit instruktur'>
                        <IconButton
                          size='small'
                          disabled={busy}
                          aria-label={`Edit ${instructor.name}`}
                          onClick={() => openEditInstructor(instructor)}
                        >
                          <i className='tabler-edit text-lg' />
                        </IconButton>
                      </Tooltip>

                      <Tooltip title='Hapus instruktur'>
                        <IconButton
                          size='small'
                          color='error'
                          disabled={busy}
                          aria-label={`Hapus ${instructor.name}`}
                          onClick={() => deleteInstructor(instructor.id)}
                        >
                          <i className='tabler-trash text-lg' />
                        </IconButton>
                      </Tooltip>
                    </Box>
                  </Box>

                  {instructor.bio && (
                    <Typography
                      variant='body2'
                      color='text.secondary'
                      className='mt-4 leading-relaxed'
                    >
                      {instructor.bio}
                    </Typography>
                  )}

                  {instructor.expertise?.length > 0 && (
                    <>
                      <Divider className='my-3' />

                      <Typography
                        variant='caption'
                        color='text.secondary'
                        className='mb-2 block font-medium'
                      >
                        BIDANG KEAHLIAN
                      </Typography>

                      <Box className='flex flex-wrap gap-1.5'>
                        {instructor.expertise.map(skill => (
                          <Chip
                            key={skill}
                            label={skill}
                            size='small'
                            variant='tonal'
                            color='primary'
                          />
                        ))}
                      </Box>
                    </>
                  )}

                  {!instructor.isHead && (
                    <Box className='mt-4 border-t border-divider pt-3'>
                      <Button
                        size='small'
                        variant='outlined'
                        color='secondary'
                        disabled={busy}
                        fullWidth
                        startIcon={<i className='tabler-crown' />}
                        onClick={() => {
                          if (
                            window.confirm(
                              `Jadikan ${instructor.name} sebagai Head Instruktur?`
                            )
                          ) {
                            assignHeadInstructor(instructor.id)
                          }
                        }}
                      >
                        Jadikan Head Instruktur
                      </Button>
                    </Box>
                  )}
                </Box>
              ))}
            </Box>
          ) : (
            <Box className='flex flex-col items-center justify-center rounded-xl border border-dashed border-divider px-4 py-12 text-center'>
              <Avatar
                variant='rounded'
                className='mb-3 bs-14 is-14 bg-actionHover text-textSecondary'
              >
                <i className='tabler-user-search text-3xl' />
              </Avatar>

              <Typography variant='subtitle1' className='font-semibold'>
                {instructors.length
                  ? 'Instruktur tidak ditemukan'
                  : 'Belum ada instruktur'}
              </Typography>

              <Typography
                variant='body2'
                color='text.secondary'
                className='mt-1 max-w-xs leading-relaxed'
              >
                {instructors.length
                  ? 'Coba gunakan kata kunci pencarian yang berbeda.'
                  : 'Tambahkan instruktur untuk menetapkan tim pengajar pelatihan.'}
              </Typography>

              {!instructors.length && (
                <Button
                  variant='contained'
                  size='small'
                  disabled={busy}
                  className='mt-4'
                  startIcon={<i className='tabler-user-plus' />}
                  onClick={openCreateInstructor}
                >
                  Tambah instruktur
                </Button>
              )}
            </Box>
          )}
        </CardContent>
      </Card>

      {/* Instructor dialog */}
      <Dialog open={dialogOpen} onClose={closeDialog} fullWidth maxWidth='sm'>
        <DialogTitle className='flex items-start gap-3 pb-3'>
          <Avatar
            variant='rounded'
            className='bs-11 is-11 bg-primaryLight text-primary'
          >
            <i
              className={`${
                editingInstructorId
                  ? 'tabler-user-edit'
                  : 'tabler-user-plus'
              } text-xl`}
            />
          </Avatar>

          <Box className='min-w-0 flex-1'>
            <Typography variant='h6' className='font-semibold'>
              {editingInstructorId ? 'Edit instruktur' : 'Tambah instruktur'}
            </Typography>

            <Typography variant='body2' color='text.secondary'>
              Lengkapi profil dan tetapkan peran instruktur.
            </Typography>
          </Box>

          <IconButton
            size='small'
            aria-label='Tutup dialog'
            onClick={closeDialog}
          >
            <i className='tabler-x text-xl' />
          </IconButton>
        </DialogTitle>

        <Divider />

        <DialogContent>
          <Box className='flex flex-col gap-4 pt-4'>
            <Typography
              variant='subtitle2'
              className='flex items-center gap-2 font-semibold'
            >
              <i className='tabler-database-search text-lg text-primary' />
              Pilih Profil Pelatih dari Database
            </Typography>

            <Autocomplete
              options={availableDbTrainers}
              loading={loadingTrainers}
              value={
                dbTrainers.find(t => t.id === selectedTrainerId) ?? null
              }
              onChange={(_, newValue) => handleSelectDbTrainer(newValue)}
              getOptionLabel={option =>
                `${option.fullName}${option.position ? ` — ${option.position}` : ''}`
              }
              isOptionEqualToValue={(option, value) => option.id === value.id}
              noOptionsText={
                loadingTrainers
                  ? 'Memuat daftar pelatih...'
                  : 'Semua pelatih yang tersedia sudah ditambahkan atau belum terdaftar.'
              }
              renderOption={(props, option) => {
                const { key, ...rest } = props
                return (
                  <li key={key} {...rest}>
                    <Box className='flex w-full items-center gap-3 py-1'>
                      <Avatar
                        src={option.avatarUrl || undefined}
                        className='bs-9 is-9'
                      >
                        {option.fullName.charAt(0).toUpperCase()}
                      </Avatar>
                      <Box className='min-w-0 flex-1'>
                        <Typography variant='body2' className='font-semibold'>
                          {option.fullName}
                        </Typography>
                        <Typography
                          variant='caption'
                          color='text.secondary'
                          className='block truncate'
                        >
                          {[option.position, option.organizationName]
                            .filter(Boolean)
                            .join(' • ') ||
                            option.email ||
                            'Instruktur Terdaftar'}
                        </Typography>
                      </Box>
                    </Box>
                  </li>
                )
              }}
              renderInput={params => (
                <TextField
                  {...params}
                  label='Cari & pilih instruktur'
                  placeholder='Ketik nama, jabatan, atau instansi pelatih...'
                  fullWidth
                  slotProps={{
                    input: {
                      ...params.InputProps,
                      endAdornment: (
                        <>
                          {loadingTrainers ? (
                            <CircularProgress color='inherit' size={18} />
                          ) : null}
                          {params.InputProps.endAdornment}
                        </>
                      )
                    }
                  }}
                />
              )}
            />

            {instructorForm.name && (
              <Box className='rounded-xl border border-divider bg-actionHover/40 p-4'>
                <Box className='flex items-start gap-3'>
                  <Avatar
                    src={instructorForm.avatar || undefined}
                    className='bs-12 is-12'
                  >
                    {instructorForm.name.charAt(0).toUpperCase()}
                  </Avatar>
                  <Box className='min-w-0 flex-1'>
                    <Typography variant='subtitle1' className='font-semibold'>
                      {instructorForm.name}
                    </Typography>
                    <Typography variant='body2' color='text.secondary'>
                      {[instructorForm.position, instructorForm.organization]
                        .filter(Boolean)
                        .join(' • ') || 'Profil instruktur database'}
                    </Typography>
                    {instructorForm.bio && (
                      <Typography
                        variant='caption'
                        color='text.secondary'
                        className='mt-2 block line-clamp-2'
                      >
                        {instructorForm.bio}
                      </Typography>
                    )}
                    {instructorForm.expertise && (
                      <Box className='mt-2.5 flex flex-wrap gap-1.5'>
                        {instructorForm.expertise
                          .split(',')
                          .map(s => s.trim())
                          .filter(Boolean)
                          .map(skill => (
                            <Chip
                              key={skill}
                              label={skill}
                              size='small'
                              variant='tonal'
                              color='primary'
                            />
                          ))}
                      </Box>
                    )}
                  </Box>
                </Box>
              </Box>
            )}

            <Divider />

            <Box className='rounded-xl border border-divider p-4'>
              <Box className='flex items-start gap-3'>
                <Avatar
                  variant='rounded'
                  className={`bs-10 is-10 ${
                    instructorForm.isHead
                      ? 'bg-warningLight text-warning'
                      : 'bg-actionHover text-textSecondary'
                  }`}
                >
                  <i className='tabler-crown text-xl' />
                </Avatar>

                <Box className='min-w-0 flex-1'>
                  <Typography variant='subtitle2' className='font-semibold'>
                    Head Instruktur
                  </Typography>

                  <Typography
                    variant='body2'
                    color='text.secondary'
                    className='mt-1 leading-relaxed'
                  >
                    Instruktur utama yang bertanggung jawab memimpin tim
                    pengajar. Setiap pelatihan wajib memiliki satu Head
                    Instruktur.
                  </Typography>

                  <Box className='mt-3 flex flex-wrap gap-2'>
                    <Button
                      size='small'
                      variant={instructorForm.isHead ? 'contained' : 'outlined'}
                      color='warning'
                      startIcon={
                        <i
                          className={
                            instructorForm.isHead
                              ? 'tabler-check'
                              : 'tabler-crown'
                          }
                        />
                      }
                      onClick={() =>
                        setInstructorForm(current => ({
                          ...current,
                          isHead: !current.isHead
                        }))
                      }
                    >
                      {instructorForm.isHead
                        ? 'Head Instruktur'
                        : 'Jadikan Head'}
                    </Button>

                    <Chip
                      size='small'
                      variant='tonal'
                      color={instructorForm.isHead ? 'warning' : 'default'}
                      label={
                        instructorForm.isHead
                          ? 'Instruktur utama'
                          : 'Instruktur tambahan'
                      }
                    />
                  </Box>
                </Box>
              </Box>
            </Box>

            {instructorError && (
              <Box className='flex items-start gap-2 rounded-lg border border-error/30 bg-error/5 p-3'>
                <i className='tabler-alert-circle mt-0.5 text-lg text-error' />

                <Typography variant='body2' color='error'>
                  {instructorError}
                </Typography>
              </Box>
            )}
          </Box>
        </DialogContent>

        <Divider />

        <DialogActions className='flex flex-col-reverse gap-2 px-6 py-4 sm:flex-row'>
          <Button
            onClick={closeDialog}
            color='secondary'
            variant='outlined'
            startIcon={<i className='tabler-x' />}
          >
            Batal
          </Button>

          <Button
            variant='contained'
            disabled={busy}
            onClick={saveInstructor}
            startIcon={
              <i
                className={
                  editingInstructorId
                    ? 'tabler-device-floppy'
                    : 'tabler-user-plus'
                }
              />
            }
          >
            {editingInstructorId ? 'Simpan perubahan' : 'Tambah instruktur'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}

export default InstructorsTab
