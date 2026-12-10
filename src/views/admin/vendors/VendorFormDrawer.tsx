'use client'

// React Imports
import { useEffect, useRef, useState } from 'react'

// MUI Imports
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Divider from '@mui/material/Divider'
import Drawer from '@mui/material/Drawer'
import IconButton from '@mui/material/IconButton'
import MenuItem from '@mui/material/MenuItem'
import Typography from '@mui/material/Typography'

// Third-party Imports
import Swal from 'sweetalert2'

// Type Imports
import type { VendorStatus, VendorType } from '@/types/apps/vendorTypes'
import type { VendorActionResult, VendorPayload } from '@/hooks/useVendors'

// Component Imports
import CustomTextField from '@core/components/mui/TextField'

interface VendorFormDrawerProps {
  open: boolean
  editingRecord: VendorType | null
  submitting?: boolean
  onClose: () => void
  onCreateVendor: (payload: VendorPayload) => Promise<VendorActionResult>
  onUpdateVendor: (id: number, payload: Partial<VendorPayload>) => Promise<VendorActionResult>
  onSuccessSaved?: (saved: VendorType, isEdit: boolean) => void
}

interface VendorFormState {
  companyName: string
  industrySector: string
  city: string
  address: string
  contactPerson: string
  contactRole: string
  contactEmail: string
  contactPhone: string
  mouNumber: string
  mouStartDate: string
  mouEndDate: string
  mouFileName: string
  mouFileUrl: string
  status: VendorStatus
  adminNotes: string
}

type FormFieldKey =
  | 'companyName'
  | 'industrySector'
  | 'city'
  | 'contactPerson'
  | 'contactPhone'
  | 'contactEmail'
  | 'mouEndDate'

type FormErrors = Partial<Record<FormFieldKey, string>>

const emptyForm: VendorFormState = {
  companyName: '',
  industrySector: '',
  city: '',
  address: '',
  contactPerson: '',
  contactRole: '',
  contactEmail: '',
  contactPhone: '',
  mouNumber: '',
  mouStartDate: '',
  mouEndDate: '',
  mouFileName: '',
  mouFileUrl: '',
  status: 'PENDING',
  adminNotes: ''
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const mapRecordToForm = (record: VendorType): VendorFormState => ({
  companyName: record.companyName,
  industrySector: record.industrySector,
  city: record.city,
  address: record.address || '',
  contactPerson: record.contactPerson,
  contactRole: record.contactRole || '',
  contactEmail: record.contactEmail,
  contactPhone: record.contactPhone,
  mouNumber: record.mouNumber || '',
  mouStartDate: record.mouStartDate ? record.mouStartDate.slice(0, 10) : '',
  mouEndDate: record.mouEndDate ? record.mouEndDate.slice(0, 10) : '',
  mouFileName: record.mouFileName || '',
  mouFileUrl: record.mouFileUrl || '',
  status: String(record.status ?? 'PENDING').toUpperCase() as VendorStatus,
  adminNotes: record.adminNotes || ''
})

// Mengecek dari atas ke bawah dan berhenti di error pertama saja
const findFirstStepError = (
  state: VendorFormState
): { field: FormFieldKey; message: string } | null => {
  if (!state.companyName.trim()) {
    return { field: 'companyName', message: 'Nama perusahaan wajib diisi.' }
  }

  if (!state.industrySector.trim()) {
    return { field: 'industrySector', message: 'Bidang usaha wajib diisi.' }
  }

  if (!state.city.trim()) {
    return { field: 'city', message: 'Kota atau kabupaten wajib diisi.' }
  }

  if (!state.contactPerson.trim()) {
    return { field: 'contactPerson', message: 'Nama penanggung jawab wajib diisi.' }
  }

  const trimmedPhone = state.contactPhone.trim()
  const phoneDigits = trimmedPhone.replace(/\D/g, '')
  if (!trimmedPhone) {
    return { field: 'contactPhone', message: 'No. telepon atau WhatsApp wajib diisi.' }
  }
  if (phoneDigits.length < 8) {
    return { field: 'contactPhone', message: 'No. telepon minimal 8 digit.' }
  }

  const trimmedEmail = state.contactEmail.trim()
  if (!trimmedEmail) {
    return { field: 'contactEmail', message: 'Email kontak wajib diisi.' }
  }
  if (!EMAIL_REGEX.test(trimmedEmail)) {
    return { field: 'contactEmail', message: 'Format email kontak tidak valid.' }
  }

  if (state.mouStartDate && state.mouEndDate && state.mouEndDate < state.mouStartDate) {
    return {
      field: 'mouEndDate',
      message: 'Tanggal berakhir tidak boleh lebih awal dari tanggal mulai.'
    }
  }

  return null
}

const VendorFormDrawer = ({
                            open,
                            editingRecord,
                            submitting = false,
                            onClose,
                            onCreateVendor,
                            onUpdateVendor,
                            onSuccessSaved
                          }: VendorFormDrawerProps) => {
  const [formState, setFormState] = useState<VendorFormState>(emptyForm)
  const [errors, setErrors] = useState<FormErrors>({})
  const [submitError, setSubmitError] = useState<string | null>(null)

  const fieldRefs: Record<FormFieldKey, React.RefObject<HTMLInputElement | null>> = {
    companyName: useRef<HTMLInputElement | null>(null),
    industrySector: useRef<HTMLInputElement | null>(null),
    city: useRef<HTMLInputElement | null>(null),
    contactPerson: useRef<HTMLInputElement | null>(null),
    contactPhone: useRef<HTMLInputElement | null>(null),
    contactEmail: useRef<HTMLInputElement | null>(null),
    mouEndDate: useRef<HTMLInputElement | null>(null)
  }

  const isEditMode = editingRecord !== null

  useEffect(() => {
    if (!open) return

    setErrors({})
    setSubmitError(null)

    if (editingRecord) {
      setFormState(mapRecordToForm(editingRecord))
    } else {
      setFormState(emptyForm)
    }
  }, [open, editingRecord])

  const clearFieldError = (field: FormFieldKey) => {
    if (submitError) setSubmitError(null)
    if (errors[field]) {
      setErrors(prev => {
        const next = { ...prev }
        delete next[field]
        return next
      })
    }
  }

  const handleMouFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    const previewUrl = URL.createObjectURL(file)
    setFormState(prev => ({
      ...prev,
      mouFileName: file.name,
      mouFileUrl: previewUrl
    }))
  }

  const handleClearMouFile = () => {
    setFormState(prev => ({
      ...prev,
      mouFileName: '',
      mouFileUrl: ''
    }))
  }

  const buildPayload = (): VendorPayload => ({
    companyName: formState.companyName.trim(),
    industrySector: formState.industrySector.trim(),
    city: formState.city.trim(),
    address: formState.address.trim() || null,
    contactPerson: formState.contactPerson.trim(),
    contactRole: formState.contactRole.trim() || null,
    contactEmail: formState.contactEmail.trim(),
    contactPhone: formState.contactPhone.trim(),
    mouNumber: formState.mouNumber.trim() || null,
    mouStartDate: formState.mouStartDate ? `${formState.mouStartDate}T00:00:00Z` : null,
    mouEndDate: formState.mouEndDate ? `${formState.mouEndDate}T00:00:00Z` : null,
    mouFileName: formState.mouFileName || null,
    mouFileUrl: formState.mouFileUrl || null,
    status: formState.status,
    adminNotes: formState.adminNotes.trim() || null
  })

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault()
    setSubmitError(null)

    const firstError = findFirstStepError(formState)
    if (firstError) {
      setErrors({ [firstError.field]: firstError.message })
      const targetRef = fieldRefs[firstError.field].current
      targetRef?.focus()
      targetRef?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return
    }

    setErrors({})
    const payload = buildPayload()

    if (isEditMode && editingRecord) {
      const res = await onUpdateVendor(editingRecord.id, payload)

      if (!res.ok) {
        setSubmitError(res.message || 'Gagal memperbarui data perusahaan mitra.')
        return
      }

      if (res.data) {
        onSuccessSaved?.(res.data, true)
      }
      onClose()
      await Swal.fire({
        title: 'Diperbarui!',
        text: res.message,
        icon: 'success',
        confirmButtonColor: '#16805A'
      })
      return
    }

    const res = await onCreateVendor(payload)

    if (!res.ok) {
      setSubmitError(res.message || 'Gagal mendaftarkan perusahaan mitra.')
      return
    }

    if (res.data) {
      onSuccessSaved?.(res.data, false)
    }
    setFormState(emptyForm)
    onClose()
    await Swal.fire({
      title: 'Terdaftar!',
      text: res.message,
      icon: 'success',
      confirmButtonColor: '#16805A'
    })
  }

  return (
    <Drawer
      anchor='right'
      open={open}
      onClose={onClose}
      PaperProps={{ sx: { width: { xs: '100%', sm: 560 } } }}
    >
      <Box
        sx={{
          p: 5,
          borderBottom: 1,
          borderColor: 'divider',
          position: 'sticky',
          top: 0,
          bgcolor: 'background.paper',
          zIndex: 9
        }}
      >
        <div className='flex items-start justify-between gap-3'>
          <div>
            <Typography variant='h5'>
              {isEditMode ? 'Edit Data Perusahaan' : 'Daftarkan Perusahaan Mitra'}
            </Typography>
            <Typography variant='body2' color='text.secondary'>
              Lengkapi profil perusahaan, penanggung jawab, dan proses pendaftaran.
            </Typography>
          </div>
          <IconButton onClick={onClose} aria-label='Tutup form'>
            <i className='tabler-x' />
          </IconButton>
        </div>
      </Box>

      <Box component='form' noValidate onSubmit={handleSubmit} sx={{ p: 5 }} className='flex flex-col gap-4'>
        {submitError && (
          <Alert severity='error' onClose={() => setSubmitError(null)}>
            {submitError}
          </Alert>
        )}

        <Typography variant='subtitle2' color='text.primary'>
          Informasi Perusahaan
        </Typography>

        <CustomTextField
          fullWidth
          required
          inputRef={fieldRefs.companyName}
          label='Nama Perusahaan'
          placeholder='Contoh: PT Borneo Karya Mandiri'
          value={formState.companyName}
          error={Boolean(errors.companyName)}
          helperText={errors.companyName}
          onChange={e => {
            clearFieldError('companyName')
            setFormState({ ...formState, companyName: e.target.value })
          }}
        />

        <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
          <CustomTextField
            fullWidth
            required
            inputRef={fieldRefs.industrySector}
            label='Bidang Usaha / Industri'
            placeholder='Contoh: Manufaktur, IT, Logistik'
            value={formState.industrySector}
            error={Boolean(errors.industrySector)}
            helperText={errors.industrySector}
            onChange={e => {
              clearFieldError('industrySector')
              setFormState({ ...formState, industrySector: e.target.value })
            }}
          />
          <CustomTextField
            fullWidth
            required
            inputRef={fieldRefs.city}
            label='Kota / Kabupaten'
            placeholder='Contoh: Banjarbaru'
            value={formState.city}
            error={Boolean(errors.city)}
            helperText={errors.city}
            onChange={e => {
              clearFieldError('city')
              setFormState({ ...formState, city: e.target.value })
            }}
          />
        </div>

        <CustomTextField
          fullWidth
          label='Alamat Perusahaan'
          placeholder='Alamat lengkap kantor / lokasi kerja sama'
          value={formState.address}
          onChange={e => setFormState({ ...formState, address: e.target.value })}
        />

        <Divider className='my-1' />

        <Typography variant='subtitle2' color='text.primary'>
          Penanggung Jawab & Kontak Dihubungi
        </Typography>

        <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
          <CustomTextField
            fullWidth
            required
            inputRef={fieldRefs.contactPerson}
            label='Nama Penanggung Jawab'
            placeholder='Nama PIC perusahaan'
            value={formState.contactPerson}
            error={Boolean(errors.contactPerson)}
            helperText={errors.contactPerson}
            onChange={e => {
              clearFieldError('contactPerson')
              setFormState({ ...formState, contactPerson: e.target.value })
            }}
          />
          <CustomTextField
            fullWidth
            label='Jabatan PIC'
            placeholder='Contoh: HR Manager / Koordinator'
            value={formState.contactRole}
            onChange={e => setFormState({ ...formState, contactRole: e.target.value })}
          />
        </div>

        <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
          <CustomTextField
            fullWidth
            required
            inputRef={fieldRefs.contactPhone}
            label='No. Telepon / WhatsApp'
            placeholder='08xxxxxxxxxx'
            value={formState.contactPhone}
            error={Boolean(errors.contactPhone)}
            helperText={errors.contactPhone}
            onChange={e => {
              clearFieldError('contactPhone')
              setFormState({ ...formState, contactPhone: e.target.value })
            }}
          />
          <CustomTextField
            fullWidth
            required
            type='email'
            inputRef={fieldRefs.contactEmail}
            label='Email Kontak'
            placeholder='hrd@perusahaan.co.id'
            value={formState.contactEmail}
            error={Boolean(errors.contactEmail)}
            helperText={errors.contactEmail}
            onChange={e => {
              clearFieldError('contactEmail')
              setFormState({ ...formState, contactEmail: e.target.value })
            }}
          />
        </div>

        <Divider className='my-1' />

        <Typography variant='subtitle2' color='text.primary'>
          Proses Terdaftar & Dokumen Kerja Sama
        </Typography>

        <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
          <CustomTextField
            select
            fullWidth
            label='Status Proses Terdaftar'
            value={formState.status}
            onChange={e => setFormState({ ...formState, status: e.target.value as VendorStatus })}
          >
            <MenuItem value='PENDING'>Dalam Proses</MenuItem>
            <MenuItem value='ACTIVE'>Aktif</MenuItem>
            <MenuItem value='INACTIVE'>Tidak Aktif</MenuItem>
            <MenuItem value='REJECTED'>Ditolak</MenuItem>
          </CustomTextField>
          <CustomTextField
            fullWidth
            label='Nomor MoU / PKS (Opsional)'
            placeholder='Contoh: MOU/2025/001'
            value={formState.mouNumber}
            onChange={e => setFormState({ ...formState, mouNumber: e.target.value })}
          />
        </div>

        <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
          <CustomTextField
            fullWidth
            type='date'
            label='Tanggal Mulai Kerja Sama'
            InputLabelProps={{ shrink: true }}
            value={formState.mouStartDate}
            onChange={e => {
              clearFieldError('mouEndDate')
              setFormState({ ...formState, mouStartDate: e.target.value })
            }}
          />
          <CustomTextField
            fullWidth
            type='date'
            inputRef={fieldRefs.mouEndDate}
            label='Tanggal Berakhir Kerja Sama'
            InputLabelProps={{ shrink: true }}
            value={formState.mouEndDate}
            error={Boolean(errors.mouEndDate)}
            helperText={errors.mouEndDate}
            onChange={e => {
              clearFieldError('mouEndDate')
              setFormState({ ...formState, mouEndDate: e.target.value })
            }}
          />
        </div>

        <Box className='p-3.5 rounded-lg border border-dashed'>
          <div className='flex items-center justify-between gap-2 flex-wrap'>
            <div>
              <Typography variant='body2' fontWeight='medium'>
                Dokumen / Surat MoU (Opsional)
              </Typography>
              <Typography variant='caption' color='text.secondary'>
                PDF atau scan dokumen bukti kesepakatan kerja sama (opsional).
              </Typography>
            </div>
            <Button
              component='label'
              size='small'
              variant='tonal'
              startIcon={<i className='tabler-upload' />}
            >
              Pilih File
              <input
                type='file'
                hidden
                accept='.pdf,.png,.jpg,.jpeg'
                onChange={handleMouFileChange}
              />
            </Button>
          </div>

          {formState.mouFileName && (
            <div className='flex items-center justify-between gap-2 mt-3 pt-2.5 border-t'>
              <div className='flex items-center gap-2 min-w-0'>
                <i className='tabler-file-text text-primary shrink-0' />
                <Typography variant='caption' className='truncate font-medium'>
                  {formState.mouFileName}
                </Typography>
              </div>
              <IconButton size='small' color='error' onClick={handleClearMouFile}>
                <i className='tabler-trash text-sm' />
              </IconButton>
            </div>
          )}
        </Box>

        <CustomTextField
          fullWidth
          multiline
          rows={3}
          label='Catatan Pendaftaran'
          placeholder='Catatan proses verifikasi, kontak, atau ketentuan kerja sama...'
          value={formState.adminNotes}
          onChange={e => setFormState({ ...formState, adminNotes: e.target.value })}
        />

        <div className='flex justify-end gap-2 mt-2'>
          <Button
            variant='outlined'
            color='secondary'
            disabled={submitting}
            onClick={onClose}
          >
            Batal
          </Button>
          <Button
            type='submit'
            variant='contained'
            disabled={submitting}
            startIcon={<i className='tabler-check' />}
          >
            {submitting
              ? 'Menyimpan...'
              : isEditMode
                ? 'Simpan Perubahan'
                : 'Simpan Pendaftaran'}
          </Button>
        </div>
      </Box>
    </Drawer>
  )
}

export default VendorFormDrawer
