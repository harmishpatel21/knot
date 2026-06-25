import { Link, useNavigate } from 'react-router-dom'
import { LogOut, Plus, Home } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/auth'

export function Sidebar() {
  const navigate = useNavigate()
  const user = useAuthStore((s) => s.user)

  async function signOut() {
    await supabase.auth.signOut()
    navigate('/login')
  }

  return (
    <aside className="w-16 md:w-56 flex flex-col h-full border-r border-[var(--color-border)] bg-[var(--color-surface)] shrink-0">
      <div className="p-4 border-b border-[var(--color-border)]">
        <span className="hidden md:block text-lg font-bold font-[var(--font-heading)] text-[var(--color-text)]">
          Knot
        </span>
        <span className="md:hidden text-lg font-bold text-[var(--color-primary)]">K</span>
      </div>

      <nav className="flex-1 p-3 flex flex-col gap-1">
        <Link
          to="/dashboard"
          className="flex items-center gap-3 px-3 py-2 rounded-xl text-sm text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-alt)] transition-colors"
        >
          <Home size={18} />
          <span className="hidden md:block">Home</span>
        </Link>

        <Link
          to="/rooms/new"
          className="flex items-center gap-3 px-3 py-2 rounded-xl text-sm text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-alt)] transition-colors"
        >
          <Plus size={18} />
          <span className="hidden md:block">New room</span>
        </Link>
      </nav>

      <div className="p-3 border-t border-[var(--color-border)]">
        <div className="flex items-center gap-3 px-3 py-2">
          <div className="w-7 h-7 rounded-full bg-[var(--color-primary)] flex items-center justify-center text-xs font-bold text-white shrink-0">
            {user?.email?.[0]?.toUpperCase() ?? '?'}
          </div>
          <span className="hidden md:block text-xs text-[var(--color-text-muted)] truncate flex-1">
            {user?.email}
          </span>
          <button
            onClick={signOut}
            className="hidden md:flex text-[var(--color-text-muted)] hover:text-red-400 transition-colors"
            aria-label="Sign out"
          >
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </aside>
  )
}
