import Typography from '@mui/material/Typography'

import CustomTextField from '@core/components/mui/TextField'
import type { SystemConfigErrors, SystemConfigFormMap } from '@/hooks/admin/useSystemIntegrations'

type Props = {
  values: SystemConfigFormMap['discord']
  errors: SystemConfigErrors
  disabled?: boolean
  onChange: <K extends keyof SystemConfigFormMap['discord']>(
    field: K,
    value: SystemConfigFormMap['discord'][K]
  ) => void
}

const DiscordConfig = ({ values, errors, disabled, onChange }: Props) => {
  return (
    <div className='flex flex-col gap-5'>
      <div>
        <Typography className='text-textPrimary font-medium'>Discord Webhook</Typography>
        <Typography variant='body2' color='text.secondary' className='mt-1'>
          Kirim notifikasi sistem ke channel Discord melalui webhook.
        </Typography>
      </div>

      <CustomTextField
        fullWidth
        label='Webhook URL'
        value={values.webhookUrl}
        disabled={disabled}
        placeholder='https://discord.com/api/webhooks/...'
        error={Boolean(errors.webhookUrl)}
        helperText={errors.webhookUrl || 'Masukkan URL webhook dari channel Discord tujuan.'}
        onChange={e => onChange('webhookUrl', e.target.value)}
      />
    </div>
  )
}

export default DiscordConfig
