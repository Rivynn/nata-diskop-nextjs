import { getDashboardUrlByRole } from '@/libs/role-redirect'

export const authClient = {
  login: async (data: { identifier: string; password: string }) => {
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    })

    const result = await response.json()

    if (!response.ok) {
      throw new Error(result.message || 'Login gagal')
    }

    return result // Mengembalikan { success, data: { roles } }
  }
}
