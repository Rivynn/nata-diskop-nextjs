'use client'

// React Imports
import { useEffect, useRef, useState } from 'react'

// MUI Imports
import Autocomplete from '@mui/material/Autocomplete'
import Avatar from '@mui/material/Avatar'
import Button from '@mui/material/Button'
import Divider from '@mui/material/Divider'
import Drawer from '@mui/material/Drawer'
import IconButton from '@mui/material/IconButton'
import Typography from '@mui/material/Typography'

// Third-party Imports
import { Controller, useFieldArray, useForm } from 'react-hook-form'
import Swal from 'sweetalert2'

// Hook & Type Imports
import type {
  ExpertiseActionResult,
  ExpertiseInstructorType,
  ExpertisePayload,
  InstructorExpertiseType
} from '@/hooks/useExpertises'

// Component Imports
import CustomTextField from '@core/components/mui/TextField'

type Props = {
  open: boolean
  handleClose: () => void
  expertiseData: InstructorExpertiseType[]
  availableInstructors: ExpertiseInstructorType[]
  selectedExpertise?: InstructorExpertiseType | null
  mode?: 'create' | 'edit'
  submitting?: boolean
  onCreate: (payload: ExpertisePayload) => Promise<ExpertiseActionResult>
  onUpdate: (id: number, payload: Partial<ExpertisePayload>) => Promise<ExpertiseActionResult>
}

type FormInstructor = {
  instructorId: string | null
}

type FormValues = {
  name: string
  slug: string
  instructors: FormInstructor[]
}

const EXPERTISE_NAME_MAX_LENGTH = 100
const EXPERTISE_SLUG_MAX_LENGTH = 100

const generateSlug = (value: string) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')

const AddExpertiseDrawer = (props: Props) => {
  const {
    open,
    handleClose,
    expertiseData,
    availableInstructors,
    selectedExpertise,
    mode = 'create',
    submitting = false,
    onCreate,
    onUpdate
  } = props

  const isEditMode = mode === 'edit' && !!selectedExpertise

  const [submitError, setSubmitError] = useState('')
  const [isSlugManuallyEdited, setIsSlugManuallyEdited] = useState(false)
  const slugInitializedRef = useRef(false)

  const {
    control,
    reset: resetForm,
    handleSubmit,
    setValue,
    setError,
    watch,
    formState: { errors, isSubmitting }
  } = useForm<FormValues>({
    defaultValues: {
      name: '',
      slug: '',
      instructors: []
    },
    mode: 'onBlur'
  })

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'instructors'
  })

  const watchedName = watch('name')
  const watchedInstructors = watch('instructors')

  useEffect(() => {
    if (!open) return

    setSubmitError('')

    if (isEditMode && selectedExpertise) {
      resetForm({
        name: selectedExpertise.name,
        slug: selectedExpertise.slug,
        instructors: selectedExpertise.instructors.map(instructor => ({
          instructorId: instructor.id
        }))
      })

      setIsSlugManuallyEdited(true)
      slugInitializedRef.current = true
      return
    }

    resetForm({
      name: '',
      slug: '',
      instructors: []
    })

    setIsSlugManuallyEdited(false)
    slugInitializedRef.current = false
  }, [open, isEditMode, selectedExpertise, resetForm])

  useEffect(() => {
    if (!open || isEditMode || isSlugManuallyEdited) return

    const generatedSlug = generateSlug(watchedName)
    setValue('slug', generatedSlug.slice(0, EXPERTISE_SLUG_MAX_LENGTH), {
      shouldValidate: false
    })

    slugInitializedRef.current = true
  }, [watchedName, open, isEditMode, isSlugManuallyEdited, setValue])

  const handleAddInstructor = () => {
    const selectedIds = watchedInstructors
      .map(item => item.instructorId)
      .filter((id): id is string => typeof id === 'string' && id.length > 0)

    const nextInstructor = availableInstructors.find(
      instructor => !selectedIds.includes(instructor.id)
    )

    if (!nextInstructor) {
      setSubmitError('Semua pelatih yang tersedia sudah dipilih.')
      return
    }

    setSubmitError('')
    append({ instructorId: nextInstructor.id })
  }

  const handleFormSubmit = async (formData: FormValues) => {
    setSubmitError('')

    const normalizedName = formData.name.trim()
    const normalizedSlug = generateSlug(formData.slug)

    const duplicateName = expertiseData.some(expertise => {
      if (isEditMode && selectedExpertise && expertise.id === selectedExpertise.id) {
        return false
      }
      return expertise.name.trim().toLowerCase() === normalizedName.toLowerCase()
    })

    if (duplicateName) {
      setError('name', {
        type: 'manual',
        message: 'Nama keahlian sudah digunakan.'
      })
      return
    }

    const duplicateSlug = expertiseData.some(expertise => {
      if (isEditMode && selectedExpertise && expertise.id === selectedExpertise.id) {
        return false
      }
      return expertise.slug === normalizedSlug
    })

    if (duplicateSlug) {
      setError('slug', {
        type: 'manual',
        message: 'Slug keahlian sudah digunakan.'
      })
      return
    }

    const instructorIds = formData.instructors
      .map(item => item.instructorId)
      .filter((id): id is string => typeof id === 'string' && id.length > 0)

    if (instructorIds.length !== new Set(instructorIds).size) {
      setSubmitError('Pelatih yang sama tidak dapat dipilih lebih dari satu kali.')
      return
    }

    const payload: ExpertisePayload = {
      name: normalizedName,
      slug: normalizedSlug,
      instructorIds
    }

    const res =
      isEditMode && selectedExpertise
        ? await onUpdate(selectedExpertise.id, payload)
        : await onCreate(payload)

    if (!res.ok) {
      setSubmitError(res.message || 'Keahlian gagal disimpan.')
      return
    }

    handleReset()
    await Swal.fire({
      title: isEditMode ? 'Diperbarui' : 'Tersimpan',
      text: res.message,
      icon: 'success',
      confirmButtonColor: '#16805A'
    })
  }

  const handleReset = () => {
    handleClose()
    resetForm({
      name: '',
      slug: '',
      instructors: []
    })
    setSubmitError('')
    setIsSlugManuallyEdited(false)
    slugInitializedRef.current = false
  }

  const busy = submitting || isSubmitting

  return (
    <Drawer
      open={open}
      anchor='right'
      variant='temporary'
      onClose={handleReset}
      ModalProps={{ keepMounted: true }}
      sx={{
        '& .MuiDrawer-paper': {
          width: { xs: 320, sm: 480 }
        }
      }}
    >
      <div className='flex items-center justify-between pli-6 plb-5'>
        <div className='flex items-center gap-3 min-is-0'>
          <div className='flex items-center justify-center bs-11 is-11 rounded-xl bg-primaryLight shrink-0'>
            <i className='tabler-award text-xl text-primary' />
          </div>

          <div className='min-is-0'>
            <Typography variant='h5' className='font-semibold truncate'>
              {isEditMode ? 'Edit Keahlian' : 'Tambah Keahlian'}
            </Typography>

            <Typography variant='body2' color='text.secondary' className='truncate'>
              {isEditMode
                ? 'Perbarui keahlian dan pelatih terkait.'
                : 'Tambahkan bidang keahlian baru untuk pelatih.'}
            </Typography>
          </div>
        </div>

        <IconButton size='small' onClick={handleReset} className='shrink-0' aria-label='Tutup'>
          <i className='tabler-x text-textSecondary text-2xl' />
        </IconButton>
      </div>

      <Divider />

      <div className='p-6'>
        <form onSubmit={handleSubmit(handleFormSubmit)} className='flex flex-col gap-5'>
          {submitError && (
            <div className='flex items-start gap-3 rounded-xl border border-error/30 bg-errorLight p-4'>
              <div className='flex items-center justify-center bs-8 is-8 rounded-full bg-errorLight shrink-0'>
                <i className='tabler-alert-circle text-error' />
              </div>

              <div className='min-is-0'>
                <Typography variant='body2' className='font-medium text-error'>
                  Gagal menyimpan keahlian
                </Typography>

                <Typography variant='caption' color='text.secondary'>
                  {submitError}
                </Typography>
              </div>
            </div>
          )}

          <Controller
            name='name'
            control={control}
            rules={{
              required: 'Nama keahlian wajib diisi.',
              minLength: {
                value: 3,
                message: 'Nama keahlian minimal 3 karakter.'
              },
              maxLength: {
                value: EXPERTISE_NAME_MAX_LENGTH,
                message: `Nama keahlian maksimal ${EXPERTISE_NAME_MAX_LENGTH} karakter.`
              }
            }}
            render={({ field }) => (
              <CustomTextField
                {...field}
                fullWidth
                label={
                  <span>
                    Nama Keahlian{' '}
                    <span style={{ color: 'var(--mui-palette-error-main)' }}>*</span>
                  </span>
                }
                placeholder='Contoh: Programming'
                error={!!errors.name}
                inputProps={{ maxLength: EXPERTISE_NAME_MAX_LENGTH }}
                helperText={
                  errors.name?.message ?? `${field.value.length}/${EXPERTISE_NAME_MAX_LENGTH} karakter`
                }
                FormHelperTextProps={{
                  sx: { color: errors.name ? 'error.main' : 'text.secondary' }
                }}
              />
            )}
          />

          <Controller
            name='slug'
            control={control}
            rules={{
              required: 'Slug keahlian wajib diisi.',
              minLength: {
                value: 3,
                message: 'Slug minimal 3 karakter.'
              },
              maxLength: {
                value: EXPERTISE_SLUG_MAX_LENGTH,
                message: `Slug maksimal ${EXPERTISE_SLUG_MAX_LENGTH} karakter.`
              },
              pattern: {
                value: /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
                message: 'Slug hanya boleh berisi huruf kecil, angka, dan tanda strip.'
              }
            }}
            render={({ field }) => (
              <CustomTextField
                {...field}
                fullWidth
                label={
                  <span>
                    Slug{' '}
                    <span style={{ color: 'var(--mui-palette-error-main)' }}>*</span>
                  </span>
                }
                placeholder='programming'
                error={!!errors.slug}
                inputProps={{ maxLength: EXPERTISE_SLUG_MAX_LENGTH }}
                onChange={event => {
                  setIsSlugManuallyEdited(true)
                  field.onChange(event)
                }}
                helperText={
                  errors.slug?.message ?? `${field.value.length}/${EXPERTISE_SLUG_MAX_LENGTH} karakter`
                }
                FormHelperTextProps={{
                  sx: { color: errors.slug ? 'error.main' : 'text.secondary' }
                }}
              />
            )}
          />

          <div className='flex flex-col gap-3'>
            <div className='flex items-start justify-between gap-3'>
              <div>
                <Typography variant='body2' className='font-medium'>
                  Pelatih
                </Typography>

                <Typography variant='caption' color='text.secondary'>
                  Opsional. Tambahkan satu atau beberapa pelatih yang memiliki keahlian ini.
                </Typography>
              </div>

              {fields.length > 0 && (
                <Typography variant='caption' color='text.secondary' className='whitespace-nowrap'>
                  {fields.length} dipilih
                </Typography>
              )}
            </div>

            {fields.length > 0 && (
              <div className='flex flex-col gap-3'>
                {fields.map((field, index) => {
                  const currentId = watchedInstructors[index]?.instructorId
                  const selectedIds = watchedInstructors
                    .map(item => item.instructorId)
                    .filter((id): id is string => typeof id === 'string' && id.length > 0)

                  const selectedValue = currentId
                    ? availableInstructors.find(instructor => instructor.id === currentId) ?? null
                    : null

                  const availableOptions = availableInstructors.filter(
                    instructor => instructor.id === currentId || !selectedIds.includes(instructor.id)
                  )

                  return (
                    <div key={field.id} className='flex items-start gap-2'>
                      <Controller
                        name={`instructors.${index}.instructorId`}
                        control={control}
                        rules={{
                          validate: value => {
                            if (!value) return 'Pilih pelatih.'
                            const duplicateCount = selectedIds.filter(id => id === String(value)).length
                            if (duplicateCount > 1) return 'Pelatih ini sudah dipilih.'
                            return true
                          }
                        }}
                        render={({ field: instructorField }) => (
                          <Autocomplete<ExpertiseInstructorType, false, false, false>
                            fullWidth
                            options={availableOptions}
                            value={selectedValue}
                            isOptionEqualToValue={(option, value) => option.id === value.id}
                            getOptionLabel={option => option.name}
                            onChange={(_event, value) => {
                              instructorField.onChange(value?.id ?? null)
                            }}
                            filterOptions={(options, state) => {
                              const query = state.inputValue.trim().toLowerCase()
                              if (!query) return options
                              return options.filter(option =>
                                option.name.toLowerCase().includes(query)
                              )
                            }}
                            noOptionsText='Pelatih tidak ditemukan'
                            clearOnEscape
                            handleHomeEndKeys
                            renderOption={(props, option) => (
                              <li {...props} key={option.id}>
                                <div className='flex items-center gap-3'>
                                  <Avatar
                                    src={option.avatar}
                                    alt={option.name}
                                    sx={{ width: 34, height: 34 }}
                                  />

                                  <div className='flex flex-col'>
                                    <Typography variant='body2' className='font-medium'>
                                      {option.name}
                                    </Typography>

                                    <Typography variant='caption' color='text.secondary'>
                                      Tenaga Pelatih
                                    </Typography>
                                  </div>
                                </div>
                              </li>
                            )}
                            renderInput={params => (
                              <CustomTextField
                                {...params}
                                label={`Pelatih ${index + 1}`}
                                placeholder='Cari nama pelatih...'
                                error={!!errors.instructors?.[index]?.instructorId}
                                helperText={errors.instructors?.[index]?.instructorId?.message}
                                InputProps={{
                                  ...params.InputProps,
                                  startAdornment: selectedValue ? (
                                    <Avatar
                                      src={selectedValue.avatar}
                                      alt={selectedValue.name}
                                      sx={{ width: 28, height: 28, mr: 1 }}
                                    />
                                  ) : (
                                    params.InputProps.startAdornment
                                  )
                                }}
                              />
                            )}
                          />
                        )}
                      />

                      <IconButton
                        size='small'
                        color='error'
                        onClick={() => remove(index)}
                        className='mt-1'
                        aria-label={`Hapus pelatih ${index + 1}`}
                      >
                        <i className='tabler-trash' />
                      </IconButton>
                    </div>
                  )
                })}
              </div>
            )}

            <Button
              type='button'
              variant='tonal'
              color='primary'
              startIcon={<i className='tabler-plus' />}
              onClick={handleAddInstructor}
              disabled={
                availableInstructors.length === 0 || fields.length >= availableInstructors.length
              }
              className='self-start'
            >
              Tambah Pelatih
            </Button>

            {fields.length === 0 && (
              <div className='rounded-xl border border-dashed border-divider p-4'>
                <div className='flex items-start gap-3'>
                  <div className='flex items-center justify-center bs-9 is-9 rounded-lg bg-actionHover shrink-0'>
                    <i className='tabler-users text-textSecondary' />
                  </div>

                  <div>
                    <Typography variant='body2' className='font-medium mbe-1'>
                      Belum ada pelatih
                    </Typography>

                    <Typography variant='caption' color='text.secondary'>
                      Pelatih bersifat opsional. Kamu bisa langsung menyimpan keahlian tanpa
                      menetapkan pelatih.
                    </Typography>
                  </div>
                </div>
              </div>
            )}
          </div>

          {isEditMode && selectedExpertise && (
            <div className='flex items-center justify-between rounded-xl border border-divider p-4'>
              <div className='flex items-center gap-3'>
                <div className='flex items-center justify-center bs-10 is-10 rounded-lg bg-primaryLight shrink-0'>
                  <i className='tabler-school text-primary' />
                </div>

                <div>
                  <Typography variant='body2' className='font-medium'>
                    Pelatihan
                  </Typography>

                  <Typography variant='caption' color='text.secondary'>
                    Menggunakan keahlian ini
                  </Typography>
                </div>
              </div>

              <Typography variant='h6' className='font-semibold'>
                {selectedExpertise.totalTrainings.toLocaleString('id-ID')}
              </Typography>
            </div>
          )}

          <div className='flex items-start gap-3 rounded-xl border border-divider p-4'>
            <div className='flex items-center justify-center bs-9 is-9 rounded-lg bg-primaryLight shrink-0'>
              <i className='tabler-info-circle text-primary' />
            </div>

            <div className='min-is-0'>
              <Typography variant='body2' className='font-medium mbe-1'>
                Tentang keahlian
              </Typography>

              <Typography variant='caption' color='text.secondary'>
                Keahlian merupakan master kompetensi pelatih. Satu pelatih dapat memiliki beberapa
                keahlian.
              </Typography>
            </div>
          </div>

          <div className='flex items-center gap-3 mbs-2'>
            <Button
              variant='contained'
              type='submit'
              disabled={busy}
              startIcon={
                busy ? (
                  <i className='tabler-loader-2 animate-spin' />
                ) : (
                  <i className={isEditMode ? 'tabler-check' : 'tabler-plus'} />
                )
              }
            >
              {busy ? 'Menyimpan...' : isEditMode ? 'Simpan Perubahan' : 'Tambah Keahlian'}
            </Button>

            <Button
              variant='tonal'
              color='secondary'
              type='button'
              disabled={busy}
              onClick={handleReset}
            >
              Batal
            </Button>
          </div>
        </form>
      </div>
    </Drawer>
  )
}

export default AddExpertiseDrawer
