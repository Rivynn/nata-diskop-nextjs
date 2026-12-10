import axios, { type AxiosError, type AxiosRequestConfig, type InternalAxiosRequestConfig } from 'axios'
import type { ApiClientError, ApiResponse } from '@/types/api.types'

let resolveWorkspaceId: (() => string | null) | null = null
let handleUnauthorized: ((err: ApiClientError) => void) | null = null

export function configureApiClient(options: {
  getWorkspaceId?: () => string | null
  onUnauthorized?: (err: ApiClientError) => void
}) {
  if (options.getWorkspaceId) resolveWorkspaceId = options.getWorkspaceId
  if (options.onUnauthorized) handleUnauthorized = options.onUnauthorized
}

function generateTraceId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `trace-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

export const apiClient = axios.create({
  baseURL: '/api',
  timeout: 15000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json'
  }
})

apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const traceId = (config.headers['x-trace-id'] as string) || generateTraceId()
  config.headers['x-trace-id'] = traceId

  const activeWorkspaceId = resolveWorkspaceId?.()
  if (activeWorkspaceId && !config.headers['x-workspace-id']) {
    config.headers['x-workspace-id'] = activeWorkspaceId
  }

  return config
})

function normalizeAxiosError(error: unknown): ApiClientError {
  const axiosError = error as AxiosError<ApiResponse<null>>
  const body = axiosError?.response?.data
  const traceId =
    body?.traceId ||
    (axiosError?.response?.headers?.['x-trace-id'] as string | undefined) ||
    (axiosError?.config?.headers?.['x-trace-id'] as string | undefined)

  const status = axiosError?.response?.status ?? 0
  const code =
    body?.code ||
    (axiosError?.code === 'ECONNABORTED'
      ? 'REQUEST_TIMEOUT'
      : !axiosError?.response
        ? 'NETWORK_ERROR'
        : 'HTTP_ERROR')

  const message =
    body?.message ||
    (code === 'REQUEST_TIMEOUT'
      ? 'Request timeout'
      : code === 'NETWORK_ERROR'
        ? 'Network connection error'
        : axiosError?.message || 'Unexpected error')

  return {
    status,
    code,
    message,
    errors: body?.errors ?? [],
    traceId,
    url: axiosError?.config?.url,
    method: axiosError?.config?.method?.toUpperCase()
  }
}

apiClient.interceptors.response.use(
  response => response,
  error => {
    const normalized = normalizeAxiosError(error)

    if (normalized.status === 401 && typeof window !== 'undefined') {
      handleUnauthorized?.(normalized)
      window.dispatchEvent(new CustomEvent('auth:unauthorized', { detail: normalized }))
    }

    return Promise.reject(normalized)
  }
)

export async function requestApi<T>(config: AxiosRequestConfig): Promise<T> {
  const response = await apiClient.request<ApiResponse<T>>(config)
  const payload = response.data

  if (!payload.success || payload.data === null) {
    throw {
      status: response.status,
      code: payload.code || 'EMPTY_RESPONSE',
      message: payload.message || 'Empty response data',
      errors: payload.errors ?? [],
      traceId: payload.traceId,
      url: config.url,
      method: config.method?.toUpperCase()
    } satisfies ApiClientError
  }

  return payload.data
}
