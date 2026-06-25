import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { Plus, Clock } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/auth'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { formatDistanceToNow } from 'date-fns'
import type { Tables } from '@/types/database'

type RoomWithTheme = Tables<'rooms'> & { themes: Pick<Tables<'themes'>, 'display_name' | 'key'> | null }

async function fetchMyRooms(userId: string): Promise<RoomWithTheme[]> {
  const { data, error } = await supabase
    .from('room_members')
    .select('room_id')
    .eq('user_id', userId)

  if (error) throw error
  if (!data.length) return []

  const roomIds = data.map((r) => (r as { room_id: string }).room_id)

  const { data: rooms, error: roomsError } = await supabase
    .from('rooms')
    .select('*, themes(display_name, key)')
    .in('id', roomIds)
    .neq('status', 'deleted')
    .order('created_at', { ascending: false })

  if (roomsError) throw roomsError
  return (rooms ?? []) as RoomWithTheme[]
}

function RoomCard({ room }: { room: RoomWithTheme }) {
  const isExpiringSoon = room.status === 'expiring_soon'
  const isExpired = room.status === 'expired'

  return (
    <Link to={`/room/${room.id}`}>
      <Card
        className={[
          'hover:border-[var(--color-primary)] transition-colors cursor-pointer',
          isExpiringSoon ? 'border-yellow-500/50' : '',
          isExpired ? 'opacity-60' : '',
        ].join(' ')}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-[var(--color-text)] truncate">{room.name}</h3>
            <p className="text-xs text-[var(--color-text-muted)] mt-1">
              {room.themes?.display_name ?? 'Default'}
            </p>
          </div>
          <span
            className={[
              'text-xs px-2 py-0.5 rounded-full shrink-0',
              isExpiringSoon ? 'bg-yellow-500/20 text-yellow-300' : '',
              isExpired ? 'bg-[var(--color-surface-alt)] text-[var(--color-text-muted)]' : '',
              !isExpiringSoon && !isExpired ? 'bg-[var(--color-primary)]/20 text-[var(--color-primary)]' : '',
            ].join(' ')}
          >
            {isExpired ? 'Ended' : isExpiringSoon ? 'Ending soon' : 'Active'}
          </span>
        </div>

        {room.expires_at && (
          <div className="flex items-center gap-1.5 mt-3 text-xs text-[var(--color-text-muted)]">
            <Clock size={12} />
            {isExpired
              ? `Ended ${formatDistanceToNow(new Date(room.expires_at))} ago`
              : `Ends in ${formatDistanceToNow(new Date(room.expires_at))}`}
          </div>
        )}
        {!room.expires_at && (
          <p className="mt-3 text-xs text-[var(--color-text-muted)]">Permanent room</p>
        )}
      </Card>
    </Link>
  )
}

export function Dashboard() {
  const user = useAuthStore((s) => s.user)

  const { data: rooms, isLoading, error } = useQuery({
    queryKey: ['my-rooms', user?.id],
    queryFn: () => fetchMyRooms(user!.id),
    enabled: !!user,
  })

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-[var(--color-text)]">Your rooms</h1>
          <p className="text-sm text-[var(--color-text-muted)] mt-1">Spaces you share with people you care about</p>
        </div>
        <Link to="/rooms/new">
          <Button size="md">
            <Plus size={16} />
            New room
          </Button>
        </Link>
      </div>

      {isLoading && (
        <div className="flex justify-center py-16">
          <span className="w-8 h-8 border-2 border-[var(--color-primary)] border-t-transparent rounded-full animate-spin" />
        </div>
      )}

      {error && (
        <div className="text-center py-16 text-[var(--color-text-muted)]">
          Something went wrong — try refreshing?
        </div>
      )}

      {!isLoading && rooms?.length === 0 && (
        <div className="text-center py-20">
          <div className="text-6xl mb-4">🔮</div>
          <h2 className="text-xl font-semibold mb-2">Nothing here yet</h2>
          <p className="text-[var(--color-text-muted)] mb-6 max-w-sm mx-auto">
            Create your first room and invite someone — a shared goal, a trip, or just your everyday together.
          </p>
          <Link to="/rooms/new">
            <Button size="lg">Create your first room</Button>
          </Link>
        </div>
      )}

      {rooms && rooms.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {rooms.map((room) => (
            <RoomCard key={room.id} room={room} />
          ))}
        </div>
      )}
    </div>
  )
}
