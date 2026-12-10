export function getInitials(name: string | null | undefined, fallback = 'U'): string {
  if (!name?.trim()) return fallback
  const parts = name.trim().split(/\s+/)
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

export function cleanText(value: string | null | undefined, fallback = '-'): string {
  const trimmed = value?.trim()
  return trimmed ? trimmed : fallback
}
