import UserDetailView from '@/views/users/detail/UserDetailView'

export default async function AdminUserDetailPage({
  params
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params

  return <UserDetailView userId={id} viewerRoleHint='admin' />
}
