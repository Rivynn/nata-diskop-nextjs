import ParticipantCatalogList from '@/views/participant/catalog'
import { getServerMode } from '@core/utils/serverHelpers'

export const metadata = {
  title: 'Cari & Daftar Pelatihan'
}

const ParticipantCatalogPage = async () => {
  const mode = await getServerMode()

  return <ParticipantCatalogList mode={mode} />
}

export default ParticipantCatalogPage
