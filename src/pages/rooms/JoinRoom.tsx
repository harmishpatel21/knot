import { useParams, useNavigate, Link } from 'react-router-dom'
import { formatDistanceToNow } from 'date-fns'
import { Users, Clock, Palette } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { useInvitePreview } from '@/features/rooms/hooks/useInvitePreview'
import { useJoinRoom } from '@/features/rooms/hooks/useJoinRoom'
import { useAuthStore } from '@/store/auth'

export function JoinRoom() {
  const { code } = useParams<{ code: string }>()
  const navigate = useNavigate()
  const user = useAuthStore((s) => s.user)
  const joinRoom = useJoinRoom()

  const { data: preview, isLoading, error } = useInvitePreview(code)

  async function handleJoin() {
    if (!user) {
      navigate(`/signup?next=/join/${code}`)
      return
    }
    try {
      const roomId = await joinRoom.mutateAsync(code!)
      navigate(`/room/${roomId}`)
    } catch (err) {
      // error shown via joinRoom.error
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <span className="w-8 h-8 border-2 border-[var(--color-primary)] border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (error || !preview) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="text-center max-w-sm">
          <div className="text-5xl mb-4">🔗</div>
          <h1 className="text-xl font-bold mb-2">This invite has expired</h1>
          <p className="text-[var(--color-text-muted)] text-sm mb-6">
            The link may have expired or already been used to its limit. Ask the room owner for a fresh one.
          </p>
          {user && (
            <Link to="/dashboard">
              <Button variant="secondary">Go to your rooms</Button>
            </Link>
          )}
        </div>
      </div>
    )
  }

  const expiresLabel = preview.expires_at
    ? `Ends in ${formatDistanceToNow(new Date(preview.expires_at))}`
    : 'Permanent room'

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-6">
          <div className="text-5xl mb-3">🪢</div>
          <h1 className="text-2xl font-bold">You're invited</h1>
          <p className="text-[var(--color-text-muted)] text-sm mt-1">
            {preview.owner_name} invited you to join a room
          </p>
        </div>

        <Card className="mb-4">
          <h2 className="text-lg font-bold text-[var(--color-text)] mb-4">{preview.room_name}</h2>

          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2 text-sm text-[var(--color-text-muted)]">
              <Palette size={15} />
              {preview.theme_name} theme
            </div>
            <div className="flex items-center gap-2 text-sm text-[var(--color-text-muted)]">
              <Users size={15} />
              {preview.member_count} {preview.member_count === 1 ? 'member' : 'members'}
            </div>
            <div className="flex items-center gap-2 text-sm text-[var(--color-text-muted)]">
              <Clock size={15} />
              {expiresLabel}
            </div>
          </div>
        </Card>

        {joinRoom.error && (
          <p className="text-sm text-red-400 text-center mb-3">
            {(joinRoom.error as Error).message ?? 'Something went wrong — try again?'}
          </p>
        )}

        <Button
          className="w-full"
          size="lg"
          onClick={handleJoin}
          loading={joinRoom.isPending}
        >
          {user ? 'Join room' : 'Sign up to join'}
        </Button>

        {user && (
          <p className="text-center text-xs text-[var(--color-text-muted)] mt-3">
            Signed in as {user.email}
          </p>
        )}
      </div>
    </div>
  )
}
