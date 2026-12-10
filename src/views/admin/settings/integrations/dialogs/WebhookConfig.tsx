import Typography from '@mui/material/Typography'

import CustomTextField from '@core/components/mui/TextField'
import type { SystemConfigErrors, SystemConfigFormMap } from '@/hooks/admin/useSystemIntegrations'

type WebhookProps = {
  values: SystemConfigFormMap['webhook']
  errors: SystemConfigErrors
  disabled?: boolean
  onChange: <K extends keyof SystemConfigFormMap['webhook']>(
    field: K,
    value: SystemConfigFormMap['webhook'][K]
  ) => void
}

export const WebhookConfig = ({ values, errors, disabled, onChange }: WebhookProps) => (
  <div className='flex flex-col gap-5'>
    <div>
      <Typography className='text-textPrimary font-medium'>Webhook Eksternal</Typography>
      <Typography variant='body2' color='text.secondary' className='mt-1'>
        Kirim payload notifikasi ke endpoint sistem eksternal.
      </Typography>
    </div>

    <CustomTextField
      fullWidth
      label='Endpoint URL'
      value={values.endpointUrl}
      disabled={disabled}
      placeholder='https://example.com/webhooks/notifications'
      error={Boolean(errors.endpointUrl)}
      helperText={errors.endpointUrl}
      onChange={e => onChange('endpointUrl', e.target.value)}
    />

    <CustomTextField
      fullWidth
      type='password'
      label='Secret Token'
      value={values.secretToken}
      disabled={disabled}
      placeholder='Masukkan secret token'
      error={Boolean(errors.secretToken)}
      helperText={errors.secretToken}
      onChange={e => onChange('secretToken', e.target.value)}
    />
  </div>
)

export default WebhookConfig
