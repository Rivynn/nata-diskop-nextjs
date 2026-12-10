import Typography from '@mui/material/Typography'

import CustomTextField from '@core/components/mui/TextField'
import type { SystemConfigErrors, SystemConfigFormMap } from '@/hooks/admin/useSystemIntegrations'

type Props = {
  values: SystemConfigFormMap['browser']
  errors: SystemConfigErrors
  disabled?: boolean
  onChange: <K extends keyof SystemConfigFormMap['browser']>(
    field: K,
    value: SystemConfigFormMap['browser'][K]
  ) => void
}

const BrowserConfig = ({ values, errors, disabled, onChange }: Props) => {
  return (
    <div className='flex flex-col gap-5'>
      <div>
        <Typography className='text-textPrimary font-medium'>Notifikasi Internal Web</Typography>
        <Typography variant='body2' color='text.secondary' className='mt-1'>
          Notifikasi internal aplikasi di browser; cukup atur nama dan ikon tampilannya.
        </Typography>
      </div>

      <div className='flex flex-col gap-5'>
        <CustomTextField
          fullWidth
          label='Nama Pengirim'
          value={values.appTitle}
          disabled={disabled}
          placeholder='DISKOP Banjarbaru'
          error={Boolean(errors.appTitle)}
          helperText={errors.appTitle || 'Nama yang tampil pada notifikasi internal web.'}
          onChange={e => onChange('appTitle', e.target.value)}
        />

        <CustomTextField
          fullWidth
          label='URL Ikon'
          value={values.iconUrl}
          disabled={disabled}
          placeholder='/images/logos/diskop.png'
          error={Boolean(errors.iconUrl)}
          helperText={errors.iconUrl || 'Opsional, ikon notifikasi internal.'}
          onChange={e => onChange('iconUrl', e.target.value)}
        />
      </div>
    </div>
  )
}

export default BrowserConfig
