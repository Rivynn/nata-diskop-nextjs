import { QueryClient } from '@tanstack/react-query'
import type { ApiClientError } from '@/types'

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60 * 1000,
        gcTime: 5 * 60 * 1000,
        refetchOnWindowFocus: false,
        retry: (failureCount, error) => {
          const apiError = error as Partial<ApiClientError>
          // Jangan retry otomatis kalau unauthorized, forbidden, atau not found
          if (apiError?.status && [401, 403, 404, 422].includes(apiError.status)) {
            return false
          }
          return failureCount < 1
        }
      },
      mutations: {
        retry: 0
      }
    }
  })
}

// Helper queryKey standar lintas modul agar mudah di-invalidate
export const queryKeys = {
  auth: {
    session: ['auth', 'session'] as const
  },
  panels: {
    current: ['panels', 'current'] as const
  },
  workspaces: {
    all: (panel?: string | null) => ['workspaces', 'list', { panel: panel ?? 'all' }] as const,
    detail: (workspaceId: string | null) => ['workspaces', 'detail', workspaceId] as const
  },
  learning: {
    modules: (workspaceId: string | null) => ['learning', 'modules', workspaceId] as const
  },
  teaching: {
    classes: (workspaceId: string | null) => ['teaching', 'classes', workspaceId] as const
  }
} as const
