interface MemberAvatarProps {
  name: string
  avatarUrl?: string | null
  size?: 'sm' | 'md'
}

export function MemberAvatar({ name, avatarUrl, size = 'md' }: MemberAvatarProps) {
  const initials = name
    .split(' ')
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

  const sizeClass = size === 'sm' ? 'w-7 h-7 text-xs' : 'w-9 h-9 text-sm'

  if (avatarUrl) {
    return (
      <img
        src={avatarUrl}
        alt={name}
        className={`${sizeClass} rounded-full object-cover border border-[var(--color-border)]`}
      />
    )
  }

  return (
    <div
      className={`${sizeClass} rounded-full bg-[var(--color-primary)] flex items-center justify-center font-semibold text-[var(--color-primary-fg)]`}
    >
      {initials}
    </div>
  )
}
