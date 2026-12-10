export const getDashboardUrlByRole = (roles: string[]): string => {
  // Prioritas pengecekan (Admin ditaruh paling atas)
  if (roles.includes('ADMIN')) return '/admin'
  if (roles.includes('STAFF') || roles.includes('PEGAWAI')) return '/staff'
  if (roles.includes('TRAINER') || roles.includes('PELATIH')) return '/trainer'
  if (roles.includes('PARTICIPANT') || roles.includes('PESERTA')) return '/participants'
  if (roles.includes('VENDOR')) return '/vendor'

  // Default jika role tidak dikenali
  return '/'
}

// Untuk Middleware: Mengecek apakah role user diizinkan mengakses path tertentu
export const isRoleAllowedInPath = (pathname: string, roles: string[]): boolean => {
  if (pathname.startsWith('/admin')) return roles.includes('ADMIN')
  if (pathname.startsWith('/staff')) return roles.includes('STAFF') || roles.includes('PEGAWAI')
  if (pathname.startsWith('/trainer')) return roles.includes('TRAINER') || roles.includes('PELATIH')
  if (pathname.startsWith('/participants')) return roles.includes('PARTICIPANT') || roles.includes('PESERTA')
  if (pathname.startsWith('/vendor')) return roles.includes('VENDOR')

  // Jika rute tidak spesifik untuk role tertentu (misal: /profile), izinkan
  return true
}
