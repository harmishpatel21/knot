import { useState } from 'react'
import { Copy, Check } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useRoomInvite } from '../hooks/useRoomInvite'

interface InviteButtonProps {
  roomId: string
}

export function InviteButton({ roomId }: InviteButtonProps) {
  const [copied, setCopied] = useState(false)
  const { data: invite } = useRoomInvite(roomId)

  async function copyLink() {
    if (!invite) return
    const link = `${window.location.origin}/join/${invite.code}`
    await navigator.clipboard.writeText(link)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="flex items-center gap-2">
      <Button variant="secondary" size="sm" onClick={copyLink} disabled={!invite}>
        {copied ? <Check size={14} /> : <Copy size={14} />}
        {copied ? 'Copied!' : 'Copy invite link'}
      </Button>
    </div>
  )
}
