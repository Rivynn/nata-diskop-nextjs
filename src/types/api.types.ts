export interface ApiFieldError {
  field: string
  message: string
}

export interface ApiPaginationMeta {
  page: number
  limit: number
  total: number
  totalPages: number
}

export interface ApiResponse<T = unknown> {
  success: boolean
  code: string
  message: string
  data: T | null
  errors?: ApiFieldError[]
  meta?: ApiPaginationMeta & Record<string, unknown>
  traceId: string
}

export interface ApiClientError {
  status: number;
  code: string
  message: string
  errors: ApiFieldError[]
  traceId?: string
  url?: string
  method?: string
}
