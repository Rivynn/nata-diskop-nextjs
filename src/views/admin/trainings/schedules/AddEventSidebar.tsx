'use client'

// React Imports
import { useEffect, useState, forwardRef, useCallback } from 'react'

// MUI Imports
import Box from '@mui/material/Box'
import Drawer from '@mui/material/Drawer'
import Switch from '@mui/material/Switch'
import Button from '@mui/material/Button'
import MenuItem from '@mui/material/MenuItem'
import IconButton from '@mui/material/IconButton'
import Typography from '@mui/material/Typography'
import useMediaQuery from '@mui/material/useMediaQuery'
import FormControl from '@mui/material/FormControl'
import FormControlLabel from '@mui/material/FormControlLabel'
import type { Theme } from '@mui/material/styles'

// Third-party Imports
import { useForm, Controller } from 'react-hook-form'
import PerfectScrollbar from 'react-perfect-scrollbar'

// Type Imports
import type {
  AddEventSidebarType,
  AddEventType
} from '@/types/apps/calendarTypes'

// Component Imports
import CustomTextField from '@core/components/mui/TextField'

// Styled Component Imports
import AppReactDatepicker from '@/libs/styles/AppReactDatepicker'

// Slice & Hook Imports
import {
  addEvent,
  deleteEvent,
  updateEvent,
  selectedEvent,
  filterEvents
} from '@/redux-store/slices/calendar'
import { useTrainingSchedules } from '@/hooks/useTrainingSchedules'

interface PickerProps {
  label?: string
  error?: boolean
  registername?: string
}

interface DefaultStateType {
  trainingId: string
  title: string
  allDay: boolean
  calendar: string
  instructor: string
  location: string
  room: string
  capacity: number
  description: string
  endDate: Date
  startDate: Date
}

const defaultState: DefaultStateType = {
  trainingId: '',
  title: '',
  allDay: false,
  calendar: 'Pelatihan',
  instructor: '',
  location: '',
  room: '',
  capacity: 30,
  description: '',
  endDate: new Date(),
  startDate: new Date()
}

type ExtendedAddEventSidebarProps = AddEventSidebarType & {
  trainingOptions?: {
    id: string
    title: string
    code: string
    quota: number
    defaultLocation: string
    defaultInstructor: string
  }[]
  instructorOptions?: {
    id: string
    name: string
  }[]
  submitting?: boolean
  onSaveSchedule?: (
    payload: AddEventType & { trainingId?: string },
    existingId?: string | number
  ) => Promise<unknown>
  onDeleteSchedule?: (id: string | number) => Promise<unknown>
}

const AddEventSidebar = (props: ExtendedAddEventSidebarProps) => {
  const {
    calendarStore,
    dispatch,
    addEventSidebarOpen,
    handleAddEventSidebarToggle,
    trainingOptions: propTrainings,
    instructorOptions: propInstructors,
    submitting: propSubmitting,
    onSaveSchedule: propOnSave,
    onDeleteSchedule: propOnDelete
  } = props

  const hook = useTrainingSchedules()
  const trainingOptions = propTrainings ?? hook.options.trainings
  const instructorOptions = propInstructors ?? hook.options.instructors
  const isSubmitting = propSubmitting ?? hook.submitting

  const [values, setValues] = useState<DefaultStateType>(defaultState)

  const PickersComponent = forwardRef(({ ...props }: PickerProps, ref) => {
    return (
      <CustomTextField
        inputRef={ref}
        fullWidth
        {...props}
        label={props.label || ''}
        className='is-full'
        error={props.error}
      />
    )
  })

  const isBelowSmScreen = useMediaQuery((theme: Theme) =>
    theme.breakpoints.down('sm')
  )

  const {
    control,
    setValue,
    clearErrors,
    handleSubmit,
    formState: { errors }
  } = useForm({
    defaultValues: {
      title: ''
    }
  })

  const resetToStoredValues = useCallback(() => {
    if (calendarStore.selectedEvent !== null) {
      const event = calendarStore.selectedEvent

      setValue('title', event.title || '')

      setValues({
        trainingId: event.extendedProps?.trainingId || '',
        title: event.title || '',
        allDay: event.allDay ?? false,
        calendar: event.extendedProps?.calendar || 'Pelatihan',
        instructor: event.extendedProps?.instructor || '',
        location: event.extendedProps?.location || '',
        room: event.extendedProps?.room || '',
        capacity: event.extendedProps?.capacity || 30,
        description: event.extendedProps?.description || '',
        endDate:
          event.end !== null
            ? new Date(event.end)
            : event.start !== null
              ? new Date(event.start)
              : new Date(),
        startDate:
          event.start !== null ? new Date(event.start) : new Date()
      })
    }
  }, [setValue, calendarStore.selectedEvent])

  const resetToEmptyValues = useCallback(() => {
    const firstTraining = trainingOptions[0]
    setValue('title', '')
    setValues({
      ...defaultState,
      trainingId: firstTraining?.id || '',
      instructor: firstTraining?.defaultInstructor || instructorOptions[0]?.name || '',
      capacity: firstTraining?.quota || 30
    })
  }, [setValue, trainingOptions, instructorOptions])

  const handleSidebarClose = () => {
    setValues(defaultState)
    clearErrors()
    dispatch(selectedEvent(null))
    handleAddEventSidebarToggle()
  }

  const onSubmit = async (data: { title: string }) => {
    const modifiedEvent: AddEventType & { trainingId?: string } = {
      display: 'block',
      trainingId: values.trainingId || undefined,
      title: data.title,
      start: values.startDate,
      end: values.endDate,
      allDay: values.allDay,
      extendedProps: {
        calendar: values.calendar,
        instructor: values.instructor,
        location: values.location,
        room: values.room,
        capacity: values.capacity,
        description: values.description.length ? values.description : undefined
      }
    }

    const isExisting =
      calendarStore.selectedEvent !== null &&
      Boolean(calendarStore.selectedEvent.title?.length) &&
      calendarStore.selectedEvent.id !== undefined &&
      calendarStore.selectedEvent.id !== null

    try {
      if (propOnSave) {
        await propOnSave(
          modifiedEvent,
          isExisting ? calendarStore.selectedEvent!.id : undefined
        )
      } else if (isExisting) {
        const saved = await hook.updateSchedule(
          calendarStore.selectedEvent!.id,
          modifiedEvent
        )
        dispatch(updateEvent(saved))
      } else {
        const created = await hook.createSchedule(modifiedEvent)
        dispatch(addEvent(created))
      }

      dispatch(filterEvents())
      handleSidebarClose()
    } catch {
      // Error sudah tercatat di hook
    }
  }

  const handleDeleteButtonClick = async () => {
    if (calendarStore.selectedEvent?.id !== undefined) {
      const targetId = calendarStore.selectedEvent.id
      try {
        if (propOnDelete) {
          await propOnDelete(targetId)
        } else {
          await hook.deleteSchedule(targetId)
        }
        dispatch(deleteEvent(targetId))
        dispatch(filterEvents())
        handleSidebarClose()
      } catch {
        // Error sudah tercatat di hook
      }
    }
  }

  const handleStartDate = (date: Date | null) => {
    if (date && date > values.endDate) {
      setValues({
        ...values,
        startDate: new Date(date),
        endDate: new Date(date)
      })
    }
  }

  const isEditing =
    calendarStore.selectedEvent !== null &&
    Boolean(calendarStore.selectedEvent.title?.length)

  const ScrollWrapper = isBelowSmScreen ? 'div' : PerfectScrollbar

  useEffect(() => {
    if (calendarStore.selectedEvent !== null) {
      resetToStoredValues()
    } else {
      resetToEmptyValues()
    }
  }, [
    addEventSidebarOpen,
    resetToStoredValues,
    resetToEmptyValues,
    calendarStore.selectedEvent
  ])

  return (
    <Drawer
      anchor='right'
      open={addEventSidebarOpen}
      onClose={handleSidebarClose}
      ModalProps={{ keepMounted: true }}
      sx={{ '& .MuiDrawer-paper': { width: ['100%', 400] } }}
    >
      <Box className='flex justify-between items-center sidebar-header plb-5 pli-6 border-be'>
        <Box>
          <Typography variant='h5'>
            {isEditing ? 'Edit Jadwal' : 'Tambah Jadwal'}
          </Typography>
          <Typography variant='body2' color='text.secondary'>
            Atur jadwal pelatihan
          </Typography>
        </Box>

        {isEditing ? (
          <Box className='flex items-center gap-1'>
            <IconButton
              size='small'
              disabled={isSubmitting}
              onClick={handleDeleteButtonClick}
            >
              <i className='tabler-trash text-2xl text-textPrimary' />
            </IconButton>
            <IconButton size='small' onClick={handleSidebarClose}>
              <i className='tabler-x text-2xl text-textPrimary' />
            </IconButton>
          </Box>
        ) : (
          <IconButton size='small' onClick={handleSidebarClose}>
            <i className='tabler-x text-2xl text-textPrimary' />
          </IconButton>
        )}
      </Box>

      <ScrollWrapper
        {...(isBelowSmScreen
          ? { className: 'bs-full overflow-y-auto overflow-x-hidden' }
          : { options: { wheelPropagation: false, suppressScrollX: true } })}
      >
        <Box className='sidebar-body plb-5 pli-6'>
          <form
            onSubmit={handleSubmit(onSubmit)}
            autoComplete='off'
            className='flex flex-col gap-6'
          >
            {/* Program Pelatihan (Sumber DB) */}
            {trainingOptions.length > 0 && (
              <CustomTextField
                select
                fullWidth
                label='Program Pelatihan'
                value={values.trainingId}
                onChange={e => {
                  const selectedId = e.target.value
                  const matched = trainingOptions.find(t => t.id === selectedId)
                  setValues(prev => ({
                    ...prev,
                    trainingId: selectedId,
                    capacity: matched?.quota ?? prev.capacity,
                    instructor: matched?.defaultInstructor || prev.instructor
                  }))
                }}
              >
                {trainingOptions.map(tr => (
                  <MenuItem key={tr.id} value={tr.id}>
                    {tr.title} ({tr.code})
                  </MenuItem>
                ))}
              </CustomTextField>
            )}

            {/* Judul Sesi / Jadwal */}
            <Controller
              name='title'
              control={control}
              rules={{ required: true }}
              render={({ field: { value, onChange } }) => (
                <CustomTextField
                  fullWidth
                  label='Judul Sesi / Jadwal'
                  placeholder='Contoh: Sesi 1 — Pengantar Materi'
                  value={value}
                  onChange={onChange}
                  {...(errors.title && {
                    error: true,
                    helperText: 'Judul jadwal wajib diisi'
                  })}
                />
              )}
            />

            {/* Jenis Jadwal */}
            <CustomTextField
              select
              fullWidth
              label='Jenis Jadwal'
              value={values.calendar}
              onChange={e =>
                setValues({ ...values, calendar: e.target.value })
              }
            >
              <MenuItem value='Pelatihan'>Pelatihan</MenuItem>
              <MenuItem value='Pendaftaran'>Pendaftaran</MenuItem>
              <MenuItem value='Penilaian'>Penilaian</MenuItem>
              <MenuItem value='Sertifikasi'>Sertifikasi</MenuItem>
              <MenuItem value='Dibatalkan'>Dibatalkan</MenuItem>
            </CustomTextField>

            {/* Pelatih (Sumber DB) */}
            <CustomTextField
              select
              fullWidth
              label='Pelatih'
              value={values.instructor}
              onChange={e =>
                setValues({ ...values, instructor: e.target.value })
              }
            >
              {instructorOptions.length > 0 ? (
                instructorOptions.map(inst => (
                  <MenuItem key={inst.id} value={inst.name}>
                    {inst.name}
                  </MenuItem>
                ))
              ) : (
                <MenuItem value={values.instructor || 'Instruktur Pelatihan'}>
                  {values.instructor || 'Instruktur Pelatihan'}
                </MenuItem>
              )}
            </CustomTextField>

            {/* Start Date */}
            <AppReactDatepicker
              selectsStart
              id='training-start-date'
              endDate={values.endDate}
              selected={values.startDate}
              startDate={values.startDate}
              showTimeSelect={!values.allDay}
              dateFormat={!values.allDay ? 'yyyy-MM-dd HH:mm' : 'yyyy-MM-dd'}
              customInput={
                <PickersComponent label='Tanggal Mulai' registername='startDate' />
              }
              onChange={(date: Date | null) =>
                date !== null &&
                setValues({ ...values, startDate: new Date(date) })
              }
              onSelect={handleStartDate}
            />

            {/* End Date */}
            <AppReactDatepicker
              selectsEnd
              id='training-end-date'
              endDate={values.endDate}
              selected={values.endDate}
              minDate={values.startDate}
              startDate={values.startDate}
              showTimeSelect={!values.allDay}
              dateFormat={!values.allDay ? 'yyyy-MM-dd HH:mm' : 'yyyy-MM-dd'}
              customInput={
                <PickersComponent label='Tanggal Selesai' registername='endDate' />
              }
              onChange={(date: Date | null) =>
                date !== null &&
                setValues({ ...values, endDate: new Date(date) })
              }
            />

            {/* All Day */}
            <FormControl>
              <FormControlLabel
                label='Jadwal Sepanjang Hari'
                control={
                  <Switch
                    checked={values.allDay}
                    onChange={e =>
                      setValues({ ...values, allDay: e.target.checked })
                    }
                  />
                }
              />
            </FormControl>

            {/* Lokasi */}
            <CustomTextField
              fullWidth
              label='Lokasi'
              placeholder='Contoh: Balai Pelatihan Diskop'
              value={values.location}
              onChange={e =>
                setValues({ ...values, location: e.target.value })
              }
            />

            {/* Ruangan */}
            <CustomTextField
              fullWidth
              label='Ruangan'
              placeholder='Contoh: Ruang Pelatihan A'
              value={values.room}
              onChange={e => setValues({ ...values, room: e.target.value })}
            />

            {/* Kapasitas */}
            <CustomTextField
              fullWidth
              type='number'
              label='Kapasitas Peserta'
              value={values.capacity}
              onChange={e =>
                setValues({ ...values, capacity: Number(e.target.value) })
              }
              inputProps={{ min: 1 }}
            />

            {/* Description */}
            <CustomTextField
              rows={4}
              multiline
              fullWidth
              label='Deskripsi'
              id='training-description'
              placeholder='Tambahkan keterangan jadwal...'
              value={values.description}
              onChange={e =>
                setValues({ ...values, description: e.target.value })
              }
            />

            {/* Footer */}
            <div className='flex items-center gap-4'>
              <Button type='submit' variant='contained' disabled={isSubmitting}>
                {isEditing ? 'Simpan Perubahan' : 'Simpan Jadwal'}
              </Button>
              <Button
                variant='outlined'
                color='secondary'
                disabled={isSubmitting}
                onClick={isEditing ? resetToStoredValues : resetToEmptyValues}
              >
                Reset
              </Button>
            </div>
          </form>
        </Box>
      </ScrollWrapper>
    </Drawer>
  )
}

export default AddEventSidebar
