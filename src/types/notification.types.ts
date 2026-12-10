export type ToastSeverity = 'success' | 'info' | 'warning' | 'error'

export interface ToastNotice {
  id: string
  title: string
  message: string
  severity: ToastSeverity
  traceId?: string
}

export interface InboxNotificationItem {
  id: string
  title: string
  subtitle: string
  category?: string | null
  href?: string | null
  isRead: boolean
  createdAt: string
}
