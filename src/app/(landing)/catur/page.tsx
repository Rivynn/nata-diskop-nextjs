import { Suspense } from 'react'

import PublicChessArenaView from '@views/front-pages/chess/PublicChessArenaView'

export const metadata = {
  title: 'Arena Catur Publik · NataTa & NataTih DISKOP'
}

const PublicChessPage = () => {
  return (
    <Suspense fallback={<div className='py-20 text-center'>Memuat Arena Catur...</div>}>
      <PublicChessArenaView />
    </Suspense>
  )
}

export default PublicChessPage
