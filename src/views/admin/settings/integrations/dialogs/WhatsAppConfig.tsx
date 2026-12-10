import Typography from '@mui/material/Typography'

import CustomTextField from '@core/components/mui/TextField'
import type { SystemConfigErrors, SystemConfigFormMap } from '@/hooks/admin/useSystemIntegrations'

type WhatsAppProps = {
  values: SystemConfigFormMap['whatsapp']
  errors: SystemConfigErrors
  disabled?: boolean
  onChange: <K extends keyof SystemConfigFormMap['whatsapp']>(
    field: K,
    value: SystemConfigFormMap['whatsapp'][K]
  ) => void
}

export const WhatsAppConfig = ({ values, errors, disabled, onChange }: WhatsAppProps) => (
  <div className='flex flex-col gap-5'>
    <div>
      <Typography className='text-textPrimary font-medium'>WhatsApp Gateway</Typography>
      <Typography variant='body2' color='text.secondary' className='mt-1'>
        Konfigurasi layanan WhatsApp untuk pengiriman notifikasi sistem.
      </Typography>
    </div>

    <CustomTextField
      fullWidth
      label='API URL'
      value={values.apiUrl}
      disabled={disabled}
      placeholder='https://api.whatsapp-gateway.example.com'
      error={Boolean(errors.apiUrl)}
      helperText={errors.apiUrl}
      onChange={e => onChange('apiUrl', e.target.value)}
    />

    <CustomTextField
      fullWidth
      label='Nomor Pengirim'
      value={values.senderNumber}
      disabled={disabled}
      placeholder='6281234567890'
      error={Boolean(errors.senderNumber)}
      helperText={errors.senderNumber}
      onChange={e => onChange('senderNumber', e.target.value)}
    />

    <CustomTextField
      fullWidth
      type='password'
      label='API Key'
      value={values.apiKey}
      disabled={disabled}
      placeholder='Masukkan API Key'
      error={Boolean(errors.apiKey)}
      helperText={errors.apiKey}
      onChange={e => onChange('apiKey', e.target.value)}
    />
  </div>
)

export default WhatsAppConfig
