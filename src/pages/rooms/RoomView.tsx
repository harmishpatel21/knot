import { useEffect } from 'react'
import { useParams, Navigate } from 'react-router-dom'
import { MessageSquare, StickyNote, CheckSquare, Image } from 'lucide-react'
import { useRoom } from '@/features/rooms/hooks/useRoom'
import { RoomHeader } from '@/features/rooms/components/RoomHeader'
import { applyTheme, resetTheme } from '@/lib/theme'
import { useAuthStore } from '@/store/auth'
import { useRoomMembers } from '@/features/rooms/hooks/useRoomMembers'

type Tab = 'chat' | 'notes' | 'tasks' | 'media'

const TABS: { id: Tab; label: string; icon: typeof MessageSquare; milestone: string }[] = [
  { id: 'chat',  label: 'Chat',  icon: MessageSquare, milestone: 'v0.3' },
  { id: 'notes', label: 'Notes', icon: StickyNote,    milestone: 'v0.4' },
  { id: 'tasks', label: 'Tasks', icon: CheckSquare,   milestone: 'v0.5' },
  { id: 'media', label: 'Media', icon: Image,         milestone: 'v0.6' },
]

function TabStub({ tab }: { tab: typeof TABS[0] }) {
  const Icon = tab.icon
  return (
    <div className="flex flex-col items-center justify-center h-64 gap-3 text-[var(--color-text-muted)]">
      <Icon size={32} strokeWidth={1.5} />
      <p className="text-sm">
        {tab.label} is coming in{' '}
        <span className="text-[var(--color-primary)] font-medium">{tab.milestone}</span>
      </p>
    </div>
  )
}

export function RoomView() {
  const { roomId } = useParams<{ roomId: string }>()
  const { data: room, isLoading, error } = useRoom(roomId)
  const { data: members } = useRoomMembers(roomId)
  const user = useAuthStore((s) => s.user)

  // Apply room theme when entering, reset when leaving
  useEffect(() => {
    if (room?.themes?.token_set) {
      applyTheme(room.themes.token_set as never)
    }
    return () => resetTheme()
  }, [room?.themes?.token_set])

  // Guard: user must be a member of this room
  const isMember = members?.some((m) => m.user_id === user?.id)

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <span className="w-8 h-8 border-2 border-[var(--color-primary)] border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (error || !room) {
    return <Navigate to="/dashboard" replace />
  }

  if (members && !isMember) {
    return <Navigate to="/dashboard" replace />
  }

  // Default to chat tab — will expand when tabs become real routes
  const activeTab: Tab = 'chat'

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <RoomHeader room={room} />

      {/* Tab bar */}
      <div className="flex border-b border-[var(--color-border)] bg-[var(--color-surface)] px-4">
        {TABS.map((tab) => {
          const Icon = tab.icon
          const isActive = activeTab === tab.id
          return (
            <button
              key={tab.id}
              className={[
                'flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors',
                isActive
                  ? 'border-[var(--color-primary)] text-[var(--color-text)]'
                  : 'border-transparent text-[var(--color-text-muted)] hover:text-[var(--color-text)]',
              ].join(' ')}
            >
              <Icon size={15} />
              {tab.label}
            </button>
          )
        })}
      </div>

      {/* Tab content */}
      <div className="flex-1 overflow-y-auto">
        {TABS.map((tab) =>
          activeTab === tab.id ? <TabStub key={tab.id} tab={tab} /> : null,
        )}
      </div>
    </div>
  )
}
