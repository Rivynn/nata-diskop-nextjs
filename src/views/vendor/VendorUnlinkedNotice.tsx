import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Typography from '@mui/material/Typography'

import Link from '@components/Link'

export default function VendorUnlinkedNotice({ email }: { email?: string | null }) {
  return (
    <Card variant='outlined' className='rounded-2xl'>
      <CardContent className='flex flex-col gap-4 p-6'>
        <Alert severity='warning' variant='outlined'>
          Akun Anda {email ? `(${email})` : ''} belum tertaut dengan data perusahaan mitra (Vendor) aktif di database.
        </Alert>
        <Typography variant='body2' color='text.secondary'>
          Hubungi Administrator DISKOP agar email akun Anda disamakan dengan email PIC Vendor atau ditautkan pada data mitra perusahaan untuk melihat monitoring pelatihan, instruktur, serta rekap lulusan terbaik.
        </Typography>
        <div className='flex flex-wrap gap-3'>
          <Button
            component={Link}
            href='/vendor/chat'
            variant='contained'
            startIcon={<i className='tabler-messages' />}
          >
            Hubungi Admin via Chat
          </Button>
          <Button
            component={Link}
            href='/vendor/account'
            variant='outlined'
            startIcon={<i className='tabler-user' />}
          >
            Lihat Profil Akun
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
