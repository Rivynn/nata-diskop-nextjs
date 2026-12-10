import MenuItem from '@mui/material/MenuItem'
import Typography from '@mui/material/Typography'

import CustomTextField from '@core/components/mui/TextField'
import type { SystemConfigErrors, SystemConfigFormMap } from '@/hooks/admin/useSystemIntegrations'

type EmailFormValues = SystemConfigFormMap['email'] & {
  fromEmail?: string
}

type EmailFormErrors = SystemConfigErrors & {
  fromEmail?: string
}

type Props = {
  values: EmailFormValues
  errors: EmailFormErrors
  disabled?: boolean
  onChange: <K extends keyof EmailFormValues>(
    field: K,
    value: EmailFormValues[K]
  ) => void
}

const EmailConfig = ({ values, errors, disabled, onChange }: Props) => {
  return (
    <div className='flex flex-col gap-5'>
      <div>
        <Typography className='text-textPrimary font-medium'>Layanan Email</Typography>
        <Typography variant='body2' color='text.secondary' className='mt-1'>
          Konfigurasi SMTP dan identitas pengirim yang digunakan sistem untuk mengirim email notifikasi.
        </Typography>
      </div>

      <div className='flex flex-col gap-5'>
        <CustomTextField
          fullWidth
          label='Nama Pengirim'
          value={values.fromName}
          disabled={disabled}
          placeholder='Notifikasi DISKOP Banjarbaru'
          error={Boolean(errors.fromName)}
          helperText={errors.fromName || 'Nama tampilan pengirim yang diterima di kotak masuk pengguna.'}
          onChange={e => onChange('fromName', e.target.value)}
        />

        <CustomTextField
          fullWidth
          label='Alamat Email Pengirim'
          value={values.fromEmail ?? ''}
          disabled={disabled}
          placeholder='diskop@banjarbarukota.go.id'
          error={Boolean(errors.fromEmail)}
          helperText={
            errors.fromEmail || 'Opsional, jika dikosongkan akan mengikuti Username SMTP.'
          }
          onChange={e => onChange('fromEmail', e.target.value)}
        />

        <CustomTextField
          fullWidth
          label='SMTP Host'
          value={values.host}
          disabled={disabled}
          placeholder='smtp.example.com'
          error={Boolean(errors.host)}
          helperText={errors.host || 'Alamat server SMTP penyedia layanan email.'}
          onChange={e => onChange('host', e.target.value)}
        />

        <div className='grid grid-cols-1 gap-5 sm:grid-cols-2'>
          <CustomTextField
            fullWidth
            label='Port'
            value={values.port}
            disabled={disabled}
            placeholder='587'
            error={Boolean(errors.port)}
            helperText={errors.port || 'Contoh: 587 (TLS) atau 465 (SSL).'}
            onChange={e => onChange('port', e.target.value)}
          />

          <CustomTextField
            select
            fullWidth
            label='Enkripsi'
            value={values.encryption || 'TLS'}
            disabled={disabled}
            error={Boolean(errors.encryption)}
            helperText={errors.encryption || 'Metode keamanan koneksi SMTP.'}
            onChange={e =>
              onChange(
                'encryption',
                e.target.value as SystemConfigFormMap['email']['encryption']
              )
            }
          >
            <MenuItem value='TLS'>TLS</MenuItem>
            <MenuItem value='SSL'>SSL</MenuItem>
            <MenuItem value='NONE'>NONE</MenuItem>
          </CustomTextField>
        </div>

        <CustomTextField
          fullWidth
          label='Username'
          value={values.username}
          disabled={disabled}
          placeholder='diskop@banjarbarukota.go.id'
          error={Boolean(errors.username)}
          helperText={errors.username || 'Akun autentikasi login ke server SMTP.'}
          onChange={e => onChange('username', e.target.value)}
        />

        <CustomTextField
          fullWidth
          type='password'
          label='Password'
          value={values.password}
          disabled={disabled}
          placeholder='Masukkan password atau app password SMTP'
          error={Boolean(errors.password)}
          helperText={errors.password || 'Password atau sandi aplikasi SMTP.'}
          onChange={e => onChange('password', e.target.value)}
        />
      </div>
    </div>
  )
}

export default EmailConfig
