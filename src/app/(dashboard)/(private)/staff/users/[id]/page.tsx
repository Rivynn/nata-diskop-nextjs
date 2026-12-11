import UserDetailView from '@/views/users/detail/UserDetailView'

export default async function StaffUserDetailPage({
  params
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params

  return <UserDetailView userId={id} viewerRoleHint='staff' />
}
