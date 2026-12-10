export function resolveAvatarUrl(avatarUrl: string | null | undefined, index = 0, poolSize = 6): string {
  if (avatarUrl && avatarUrl.trim().length > 0) {
    return avatarUrl.trim()
  }
  const safeIndex = Math.abs(index) % Math.max(1, poolSize)
  return `/images/avatars/${safeIndex + 1}.png`
}
