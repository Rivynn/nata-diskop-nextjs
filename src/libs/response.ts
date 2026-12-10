import { NextResponse} from 'next/server'
import crypto from "crypto";
import type { ApiFieldError, ApiPaginationMeta, ApiResponse } from '@/types'

export const apiResponse = {
  success: (data: any, message = "Success", status = 200) =>
    NextResponse.json(({
      status: 'success',
      message: message,
      data,
    }), { status }),
  error: (message = 'Internal Server Error', status = 500, errors?: any) =>
    NextResponse.json({ success: false, message, errors }, { status })
}

export function createTraceId(incomingTraceId?: string | null): string {
  return incomingTraceId?.trim() || crypto.randomUUID()
}

export function sendSuccess<T>(options: {
  data: T
  message?: string
  code?: string
  status?: number
  meta?: ApiPaginationMeta & Record<string, unknown>
  traceId?: string
}) {
  const traceId = createTraceId(options.traceId)
  const payload: ApiResponse<T> = {
    success: true,
    code: options.code ?? 'OK',
    message: options.message ?? 'Request succeeded',
    data: options.data,
    ...(options.meta ? { meta: options.meta } : {}),
    traceId
  }

  return NextResponse.json(payload, {
    status: options.status ?? 200,
    headers: { 'x-trace-id': traceId }
  })
}

export function sendError(options: {
  message: string
  code?: string
  status?: number
  errors?: ApiFieldError[]
  traceId?: string
}) {
  const traceId = createTraceId(options.traceId)
  const payload: ApiResponse<null> = {
    success: false,
    code: options.code ?? 'INTERNAL_SERVER_ERROR',
    message: options.message,
    data: null,
    ...(options.errors?.length ? { errors: options.errors } : {}),
    traceId
  }

  return NextResponse.json(payload, {
    status: options.status ?? 500,
    headers: { 'x-trace-id': traceId }
  })
}
