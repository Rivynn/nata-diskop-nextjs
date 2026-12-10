import Permissions from '@views/admin/access/permissions'
import { PermissionService } from '@/services/permission.service'

export const dynamic = 'force-dynamic'

const PermissionsApp = async () => {
  const initialData = await PermissionService.listOverview()

  return <Permissions initialData={initialData} />
}

export default PermissionsApp
