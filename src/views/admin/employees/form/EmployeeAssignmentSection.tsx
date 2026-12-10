'use client'

import Card from '@mui/material/Card'
import CardHeader from '@mui/material/CardHeader'
import CardContent from '@mui/material/CardContent'
import Grid from '@mui/material/Grid2'
import MenuItem from '@mui/material/MenuItem'
import InputAdornment from '@mui/material/InputAdornment'
import Switch from '@mui/material/Switch'
import FormControlLabel from '@mui/material/FormControlLabel'
import Typography from '@mui/material/Typography'
import Alert from '@mui/material/Alert'

import CustomTextField from '@core/components/mui/TextField'
import AppReactDatepicker from '@/libs/styles/AppReactDatepicker'

type Props = {
  mode: 'create' | 'edit'
  employeeId?: string
  form: any
}

const EmployeeAssignmentSection = ({ mode, form }: Props) => {
  const { values, errors, updateField, validateField } = form

  const empType = String(values.employeeType || 'INTERNAL').toUpperCase()
  const isInternship = empType === 'INTERNSHIP'
  const isTemporaryEmployee = empType === 'CONTRACT' || empType === 'INTERNSHIP'

  const normalizePhone = (value: string) => {
    let phone = value.replace(/\D/g, '')
    if (phone.startsWith('62')) phone = phone.slice(2)
    else if (phone.startsWith('0')) phone = phone.slice(1)
    return phone.slice(0, 12)
  }

  const formatPhone = (value: string) =>
    value.replace(/\D/g, '').replace(/(\d{4})(?=\d)/g, '$1 ').trim()

  return (
    <Card>
      <CardHeader
        title='Penugasan & Catatan'
        subheader={
          mode === 'edit'
            ? 'Perbarui tipe penugasan, masa berlaku, dan catatan.'
            : 'Atur tipe penugasan, masa berlaku, dan catatan tambahan.'
        }
      />

      <CardContent>
        <Grid container spacing={5}>
          <Grid size={{ xs: 12 }}>
            <CustomTextField
              select
              fullWidth
              required
              label='Tipe Pegawai'
              value={empType}
              helperText='Tentukan jenis hubungan penugasan pegawai.'
              onChange={e => {
                const nextType = e.target.value
                updateField('employeeType', nextType)

                if (nextType === 'INTERNAL') {
                  updateField('endDate', null)
                  updateField('autoDeactivate', false)
                  updateField('originInstitution', '')
                  updateField('originType', '')
                  updateField('supervisorName', '')
                  updateField('supervisorPhone', '')
                } else {
                  updateField('autoDeactivate', true)
                }
              }}
            >
              <MenuItem value='INTERNAL'>Pegawai Internal</MenuItem>
              <MenuItem value='CONTRACT'>Pegawai Kontrak</MenuItem>
              <MenuItem value='INTERNSHIP'>Magang</MenuItem>
            </CustomTextField>
          </Grid>

          <Grid size={{ xs: 12 }}>
            <CustomTextField
              fullWidth
              label='Posisi / Peran (Opsional)'
              placeholder={
                isInternship ? 'Contoh: IT Support Intern' : 'Contoh: Pengelola Program'
              }
              value={values.position}
              error={Boolean(errors.position)}
              helperText={
                errors.position || 'Posisi atau peran selama menjalankan penugasan.'
              }
              onChange={e => updateField('position', e.target.value)}
              onBlur={() => validateField('position', values.position)}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position='start'>
                      <i className='tabler-briefcase-2' />
                    </InputAdornment>
                  )
                }
              }}
            />
          </Grid>

          {!isInternship && (
            <Grid size={{ xs: 12 }}>
              <CustomTextField
                fullWidth
                label='NIP (Opsional)'
                placeholder='198905152014011001'
                value={values.nip}
                error={Boolean(errors.nip)}
                helperText={errors.nip || '18 digit NIP jika pegawai memilikinya.'}
                onChange={e =>
                  updateField('nip', e.target.value.replace(/\D/g, '').slice(0, 18))
                }
                onBlur={() => validateField('nip', values.nip)}
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position='start'>
                        <i className='tabler-id-badge' />
                      </InputAdornment>
                    )
                  },
                  htmlInput: { inputMode: 'numeric', maxLength: 18 }
                }}
              />
            </Grid>
          )}

          <Grid size={{ xs: 12 }}>
            <AppReactDatepicker
              selected={values.startDate}
              onChange={(date: Date | null) => {
                updateField('startDate', date)
                validateField('startDate', date)
              }}
              placeholderText='DD/MM/YYYY'
              dateFormat='dd/MM/yyyy'
              showMonthDropdown
              showYearDropdown
              dropdownMode='select'
              customInput={
                <CustomTextField
                  fullWidth
                  required
                  label='Tanggal Mulai'
                  placeholder='DD/MM/YYYY'
                  error={Boolean(errors.startDate)}
                  helperText={errors.startDate || 'Tanggal mulai penugasan.'}
                  slotProps={{
                    input: {
                      startAdornment: (
                        <InputAdornment position='start'>
                          <i className='tabler-calendar-plus' />
                        </InputAdornment>
                      )
                    }
                  }}
                />
              }
            />
          </Grid>

          {isTemporaryEmployee && (
            <>
              <Grid size={{ xs: 12 }}>
                <AppReactDatepicker
                  selected={values.endDate}
                  onChange={(date: Date | null) => {
                    updateField('endDate', date)
                    validateField('endDate', date)
                  }}
                  minDate={values.startDate || undefined}
                  placeholderText='DD/MM/YYYY'
                  dateFormat='dd/MM/yyyy'
                  showMonthDropdown
                  showYearDropdown
                  dropdownMode='select'
                  customInput={
                    <CustomTextField
                      fullWidth
                      required
                      label='Tanggal Berakhir'
                      placeholder='DD/MM/YYYY'
                      error={Boolean(errors.endDate)}
                      helperText={errors.endDate || 'Tanggal berakhir penugasan.'}
                      slotProps={{
                        input: {
                          startAdornment: (
                            <InputAdornment position='start'>
                              <i className='tabler-calendar-minus' />
                            </InputAdornment>
                          )
                        }
                      }}
                    />
                  }
                />
              </Grid>

              <Grid size={{ xs: 12 }}>
                <div className='flex items-center justify-between gap-3 p-3 rounded-lg border border-warning/20 bg-warning/[0.04]'>
                  <div>
                    <Typography variant='body2' className='font-medium'>
                      Nonaktifkan akun otomatis
                    </Typography>
                    <Typography variant='caption' color='text.secondary'>
                      Nonaktifkan saat masa penugasan berakhir.
                    </Typography>
                  </div>
                  <FormControlLabel
                    sx={{ margin: 0 }}
                    control={
                      <Switch
                        checked={Boolean(values.autoDeactivate)}
                        onChange={e =>
                          updateField('autoDeactivate', e.target.checked)
                        }
                      />
                    }
                    label=''
                  />
                </div>
              </Grid>

              <Grid size={{ xs: 12 }}>
                <CustomTextField
                  select
                  fullWidth
                  label='Asal Instansi (Opsional)'
                  value={values.originType}
                  onChange={e => updateField('originType', e.target.value)}
                >
                  <MenuItem value=''>Pilih asal</MenuItem>
                  <MenuItem value='university'>Perguruan Tinggi</MenuItem>
                  <MenuItem value='school'>SMK / Sekolah</MenuItem>
                  <MenuItem value='institution'>Lembaga</MenuItem>
                  <MenuItem value='company'>Perusahaan</MenuItem>
                  <MenuItem value='other'>Lainnya</MenuItem>
                </CustomTextField>
              </Grid>

              <Grid size={{ xs: 12 }}>
                <CustomTextField
                  fullWidth
                  label='Nama Institusi Asal (Opsional)'
                  placeholder={
                    isInternship ? 'Universitas Lambung Mangkurat' : 'Nama perusahaan/lembaga'
                  }
                  value={values.originInstitution}
                  onChange={e => updateField('originInstitution', e.target.value)}
                />
              </Grid>

              <Grid size={{ xs: 12 }}>
                <CustomTextField
                  fullWidth
                  label='Nama Pembimbing / PIC (Opsional)'
                  placeholder='Budi Santoso'
                  value={values.supervisorName}
                  onChange={e => updateField('supervisorName', e.target.value)}
                />
              </Grid>

              <Grid size={{ xs: 12 }}>
                <CustomTextField
                  fullWidth
                  label='Kontak Pembimbing / PIC (Opsional)'
                  placeholder='8513 6373 3842'
                  value={formatPhone(values.supervisorPhone)}
                  onChange={e =>
                    updateField('supervisorPhone', normalizePhone(e.target.value))
                  }
                  slotProps={{
                    input: {
                      startAdornment: (
                        <InputAdornment position='start'>
                          <span className='font-semibold text-textPrimary'>+62</span>
                          <span className='text-divider mx-1.5'>|</span>
                        </InputAdornment>
                      )
                    }
                  }}
                />
              </Grid>
            </>
          )}

          {empType === 'INTERNAL' && (
            <Grid size={{ xs: 12 }}>
              <Alert severity='success' icon={<i className='tabler-shield-check' />}>
                Pegawai internal tidak memiliki batas akhir penugasan.
              </Alert>
            </Grid>
          )}

          <Grid size={{ xs: 12 }}>
            <CustomTextField
              fullWidth
              multiline
              minRows={3}
              label='Catatan Kepegawaian (Opsional)'
              placeholder='Catatan penempatan, SK, atau keterangan tambahan...'
              value={values.notes}
              onChange={e => updateField('notes', e.target.value)}
            />
          </Grid>
        </Grid>
      </CardContent>
    </Card>
  )
}

export default EmployeeAssignmentSection
