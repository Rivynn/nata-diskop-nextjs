// Third-party Imports
import CredentialProvider from 'next-auth/providers/credentials'
import GoogleProvider from 'next-auth/providers/google'
import { PrismaAdapter } from '@auth/prisma-adapter'
import type { NextAuthOptions } from 'next-auth'
import type { Adapter } from 'next-auth/adapters'

import { prisma } from '@/libs/prisma'

const normalizeRoles = (rawRoles: unknown): string[] => {
  if (!Array.isArray(rawRoles)) return []

  return Array.from(
    new Set(
      rawRoles
        .map(r => {
          if (typeof r === 'string') return r
          if (r && typeof r === 'object' && 'name' in r) return String((r as { name?: unknown }).name ?? '')

          if (r && typeof r === 'object' && 'role' in r) {
            const nested = (r as { role?: { name?: unknown } }).role

            return String(nested?.name ?? '')
          }

          return ''
        })
        .map(s => s.trim().toUpperCase().replace(/^ROLE_/, ''))
        .filter(Boolean)
    )
  )
}

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(prisma) as Adapter,

  providers: [
    CredentialProvider({
      name: 'Credentials',
      type: 'credentials',
      credentials: {},
      async authorize(credentials) {
        const { email, password } = (credentials ?? {}) as { email?: string; password?: string }

        if (!email || !password) return null

        try {
          const res = await fetch(`${process.env.API_URL}/login`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({ email, password })
          })

          const data = await res.json().catch(() => null)

          if (res.status === 401) {
            throw new Error(JSON.stringify(data))
          }

          if (res.status === 200 && data) {
            const rawUser = data.user ?? data

            if (!rawUser?.id) return null

            return {
              id: String(rawUser.id),
              name: rawUser.name ?? rawUser.fullName ?? null,
              email: rawUser.email ?? email,
              image: rawUser.avatar ?? rawUser.image ?? null,
              roles: normalizeRoles(rawUser.roles)
            }
          }

          return null
        } catch (e: any) {
          throw new Error(e.message)
        }
      }
    }),

    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID as string,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET as string
    })
  ],

  session: {
    strategy: 'jwt',
    maxAge: 30 * 24 * 60 * 60
  },

  pages: {
    signIn: '/auth/login'
  },

  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id
        token.name = user.name
        token.email = user.email
        token.roles = normalizeRoles((user as { roles?: unknown }).roles)
      }

      // Sinkronkan roles dari DB jika token sudah ada tapi roles kosong (mis. login via Google)
      if (token?.id && (!Array.isArray(token.roles) || token.roles.length === 0)) {
        const dbUser = await prisma.user.findFirst({
          where: { id: String(token.id), isActive: true, deletedAt: null },
          include: {
            roles: {
              include: {
                role: true
              }
            }
          }
        })

        if (dbUser) {
          token.roles = normalizeRoles(dbUser.roles)
        }
      }

      return token
    },

    async session({ session, token }) {
      if (session.user) {
        ;(session.user as { id?: string }).id = typeof token.id === 'string' ? token.id : token.sub
        session.user.name = (token.name as string | null | undefined) ?? session.user.name
        session.user.email = (token.email as string | null | undefined) ?? session.user.email
        ;(session.user as { roles?: string[] }).roles = normalizeRoles(token.roles)
      }

      return session
    }
  }
}
