'use client'

import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import CardHeader from '@mui/material/CardHeader'
import Divider from '@mui/material/Divider'
import Grid from '@mui/material/Grid2'
import InputAdornment from '@mui/material/InputAdornment'
import MenuItem from '@mui/material/MenuItem'
import Typography from '@mui/material/Typography'

import CustomTextField from '@core/components/mui/TextField'
import type { UseParticipantProfileFormReturn } from '@/hooks/participant/useParticipantProfileForm'

type Props = {
  form: UseParticipantProfileFormReturn
}

const SectionSubHeader = ({
                            icon,
                            title,
                            subtitle
                          }: {
  icon: string
  title: string
  subtitle: string
}) => (
  <div className='flex items-start gap-3'>
    <div className='flex items-center justify-center bs-10 is-10 rounded-lg bg-primary/10 text-primary shrink-0'>
      <i className={`${icon} text-xl`} />
    </div>
    <div className='min-is-0'>
      <Typography variant='subtitle1' className='font-semibold'>
        {title}
      </Typography>
      <Typography variant='body2' color='text.secondary'>
        {subtitle}
      </Typography>
    </div>
  </div>
)

const ParticipantCareerCard = ({ form }: Props) => {
  const { values, errors, setErrors, updateField } = form

  const validateGraduationYear = (raw: string) => {
    if (!raw) return ''
    if (!/^\d{4}$/.test(raw)) return 'Tahun lulus harus terdiri dari 4 digit.'
    const year = Number(raw)
    const currentYear = new Date().getFullYear()
    if (year < 1950 || year > currentYear + 5) {
      return `Tahun lulus harus antara 1950 dan ${currentYear + 5}.`
    }
    return ''
  }

  const handleGraduationYearChange = (raw: string) => {
    const clean = raw.replace(/\D/g, '').slice(0, 4)
    updateField('graduationYear', clean)
    setErrors(prev => ({
      ...prev,
      graduationYear: validateGraduationYear(clean) || undefined
    }))
  }

  return (
    <Card>
      <CardHeader
        title='Pendidikan, Pekerjaan & Usaha'
        subheader='Lengkapi riwayat pendidikan, status pekerjaan, serta informasi usaha/UMKM peserta.'
      />

      <CardContent>
        <Grid container spacing={6}>
          {/* ==================================================
              RIWAYAT PENDIDIKAN
          ================================================== */}
          <Grid size={{ xs: 12 }}>
            <SectionSubHeader
              icon='tabler-school'
              title='Riwayat Pendidikan'
              subtitle='Informasi jenjang pendidikan, asal sekolah/kampus, dan jurusan.'
            />
          </Grid>

          <Grid size={{ xs: 12 }}>
            <Divider />
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <CustomTextField
              select
              fullWidth
              label='Pendidikan Terakhir'
              value={values.education}
              onChange={event => updateField('education', event.target.value)}
              slotProps={{
                select: { displayEmpty: true },
                input: {
                  startAdornment: (
                    <InputAdornment position='start'>
                      <i className='tabler-certificate' />
                    </InputAdornment>
                  )
                }
              }}
            >
              <MenuItem value=''>
                <span className='text-textDisabled'>Pilih pendidikan terakhir</span>
              </MenuItem>
              <MenuItem value='SD/MI'>SD / Sederajat</MenuItem>
              <MenuItem value='SMP/MTs'>SMP / Sederajat</MenuItem>
              <MenuItem value='SMA/SMK/MA'>SMA / SMK / MA</MenuItem>
              <MenuItem value='D1/D2/D3'>Diploma (D1–D3)</MenuItem>
              <MenuItem value='D4/S1'>Sarjana (D4 / S1)</MenuItem>
              <MenuItem value='S2'>Magister (S2)</MenuItem>
              <MenuItem value='S3'>Doktor (S3)</MenuItem>
            </CustomTextField>
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <CustomTextField
              fullWidth
              label='Asal Sekolah / Kampus / Lembaga'
              placeholder='Contoh: SMK Negeri 2 Banjarbaru / ULM'
              value={values.institution}
              onChange={event => updateField('institution', event.target.value)}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position='start'>
                      <i className='tabler-building-bank' />
                    </InputAdornment>
                  )
                }
              }}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <CustomTextField
              fullWidth
              label='Jurusan / Program Studi'
              placeholder='Contoh: Akuntansi, Teknik Informatika, Tata Boga'
              value={values.major}
              onChange={event => updateField('major', event.target.value)}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position='start'>
                      <i className='tabler-book-2' />
                    </InputAdornment>
                  )
                }
              }}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <CustomTextField
              fullWidth
              label='Tahun Lulus'
              placeholder='2023'
              value={values.graduationYear}
              onChange={event => handleGraduationYearChange(event.target.value)}
              error={Boolean(errors.graduationYear)}
              helperText={errors.graduationYear || '4 digit tahun kelulusan.'}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position='start'>
                      <i className='tabler-calendar-check' />
                    </InputAdornment>
                  )
                },
                htmlInput: {
                  inputMode: 'numeric',
                  maxLength: 4
                }
              }}
            />
          </Grid>

          {/* ==================================================
              PEKERJAAN SAAT INI
          ================================================== */}
          <Grid size={{ xs: 12 }}>
            <div className='mts-2'>
              <SectionSubHeader
                icon='tabler-briefcase'
                title='Pekerjaan Saat Ini'
                subtitle='Isi jika peserta sedang bekerja atau berstatus karyawan/pegawai.'
              />
            </div>
          </Grid>

          <Grid size={{ xs: 12 }}>
            <Divider />
          </Grid>

          <Grid size={{ xs: 12, sm: 4 }}>
            <CustomTextField
              fullWidth
              label='Pekerjaan / Status'
              placeholder='Contoh: Wirausaha, Karyawan Swasta, Pelajar'
              value={values.occupation}
              onChange={event => updateField('occupation', event.target.value)}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position='start'>
                      <i className='tabler-user-cog' />
                    </InputAdornment>
                  )
                }
              }}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 4 }}>
            <CustomTextField
              fullWidth
              label='Nama Perusahaan / Instansi'
              placeholder='Nama tempat bekerja'
              value={values.companyName}
              onChange={event => updateField('companyName', event.target.value)}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position='start'>
                      <i className='tabler-building' />
                    </InputAdornment>
                  )
                }
              }}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 4 }}>
            <CustomTextField
              fullWidth
              label='Jabatan / Posisi'
              placeholder='Contoh: Staff Admin, Operator'
              value={values.position}
              onChange={event => updateField('position', event.target.value)}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position='start'>
                      <i className='tabler-id-badge-2' />
                    </InputAdornment>
                  )
                }
              }}
            />
          </Grid>

          {/* ==================================================
              PROFIL USAHA / UMKM
          ================================================== */}
          <Grid size={{ xs: 12 }}>
            <div className='mts-2'>
              <SectionSubHeader
                icon='tabler-building-store'
                title='Profil Usaha / UMKM'
                subtitle='Lengkapi apabila peserta memiliki usaha atau rintisan bisnis sendiri.'
              />
            </div>
          </Grid>

          <Grid size={{ xs: 12 }}>
            <Divider />
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <CustomTextField
              fullWidth
              label='Nama Usaha / UMKM'
              placeholder='Contoh: Dapur Mama Rizki / Banua Craft'
              value={values.businessName}
              onChange={event => updateField('businessName', event.target.value)}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position='start'>
                      <i className='tabler-shopping-bag' />
                    </InputAdornment>
                  )
                }
              }}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <CustomTextField
              fullWidth
              label='Bidang Usaha'
              placeholder='Contoh: Kuliner, Fashion/Kriya, Jasa, Pertanian'
              value={values.businessField}
              onChange={event => updateField('businessField', event.target.value)}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position='start'>
                      <i className='tabler-category' />
                    </InputAdornment>
                  )
                }
              }}
            />
          </Grid>
        </Grid>
      </CardContent>
    </Card>
  )
}

export default ParticipantCareerCard
