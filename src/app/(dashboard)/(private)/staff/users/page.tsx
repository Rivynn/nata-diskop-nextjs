import UserList from '@/views/admin/users/all'

export default function StaffUsersPage() {
  return <UserList readOnly detailBasePath='/staff/users' />
}
