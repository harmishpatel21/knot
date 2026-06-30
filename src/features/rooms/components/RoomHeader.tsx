import { CountdownTimer } from './CountdownTimer'
import { MemberAvatar } from './MemberAvatar'
import { InviteButton } from './InviteButton'
import { useRoomMembers } from '../hooks/useRoomMembers'
import type { RoomWithTheme } from '../types'

interface RoomHeaderProps {
  room: RoomWithTheme
}

const STATUS_BADGE: Record<string, { label: string; className: string }> = {
  active:        { label: 'Active',        className: 'bg-emerald-500/15 text-emerald-300' },
  expiring_soon: { label: 'Ending soon',   className: 'bg-yellow-500/15 text-yellow-300' },
  expired:       { label: 'Ended',         className: 'bg-zinc-500/15 text-zinc-400' },
}

export function RoomHeader({ room }: RoomHeaderProps) {
  const { data: members } = useRoomMembers(room.id)
  const badge = STATUS_BADGE[room.status] ?? STATUS_BADGE.active

  return (
    <div className="border-b border-[var(--color-border)] bg-[var(--color-surface)] px-6 py-4">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <h1 className="text-xl font-bold text-[var(--color-text)] truncate">{room.name}</h1>
            <span className={`text-xs px-2 py-0.5 rounded-full font-medium shrink-0 ${badge.className}`}>
              {badge.label}
            </span>
          </div>

          <div className="flex items-center gap-4">
            <CountdownTimer expiresAt={room.expires_at} status={room.status} />
            <span className="text-xs text-[var(--color-text-muted)]">
              {room.themes.display_name}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {/* Member avatars */}
          {members && members.length > 0 && (
            <div className="flex -space-x-2">
              {members.slice(0, 4).map((m) => (
                <div key={m.id} title={m.users.display_name}>
                  <MemberAvatar
                    name={m.users.display_name}
                    avatarUrl={m.users.avatar_url}
                    size="sm"
                  />
                </div>
              ))}
              {members.length > 4 && (
                <div className="w-7 h-7 rounded-full bg-[var(--color-surface-alt)] border border-[var(--color-border)] flex items-center justify-center text-xs text-[var(--color-text-muted)]">
                  +{members.length - 4}
                </div>
              )}
            </div>
          )}

          {room.status !== 'expired' && <InviteButton roomId={room.id} />}
        </div>
      </div>
    </div>
  )
}
