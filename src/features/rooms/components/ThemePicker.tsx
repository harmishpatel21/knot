import { Check } from 'lucide-react'
import { useThemes } from '../hooks/useThemes'
import type { ThemeTokens } from '@/lib/theme'
import type { Tables } from '@/types/database'

interface ThemePickerProps {
  value: string
  onChange: (themeId: string) => void
}

function ThemeCard({ theme, selected, onClick }: {
  theme: Tables<'themes'>
  selected: boolean
  onClick: () => void
}) {
  const tokens = theme.token_set as unknown as ThemeTokens
  const { primary, background, accent } = tokens.colors

  return (
    <button
      type="button"
      onClick={onClick}
      className={[
        'relative flex flex-col items-start p-3 rounded-xl border-2 transition-all text-left',
        selected
          ? 'border-[var(--color-primary)] ring-1 ring-[var(--color-primary)]'
          : 'border-[var(--color-border)] hover:border-[var(--color-primary)]/50',
      ].join(' ')}
    >
      {/* Color swatch strip */}
      <div className="flex gap-1 mb-2">
        {[background, primary, accent].map((color, i) => (
          <span
            key={i}
            className="w-5 h-5 rounded-full border border-white/10"
            style={{ backgroundColor: color }}
          />
        ))}
      </div>
      <span className="text-xs font-medium text-[var(--color-text)]">{theme.display_name}</span>
      <span className="text-xs text-[var(--color-text-muted)] mt-0.5">
        {(tokens.icons?.taskComplete ?? '') + ' ' + (tokens.icons?.chatSend ?? '')}
      </span>

      {selected && (
        <span className="absolute top-2 right-2 w-4 h-4 rounded-full bg-[var(--color-primary)] flex items-center justify-center">
          <Check size={10} color="white" />
        </span>
      )}
    </button>
  )
}

export function ThemePicker({ value, onChange }: ThemePickerProps) {
  const { data: themes, isLoading } = useThemes()

  if (isLoading) return <div className="text-xs text-[var(--color-text-muted)]">Loading themes…</div>

  return (
    <div>
      <p className="text-sm font-medium text-[var(--color-text-muted)] mb-2">Theme</p>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {themes?.map((theme) => (
          <ThemeCard
            key={theme.id}
            theme={theme}
            selected={theme.id === value}
            onClick={() => onChange(theme.id)}
          />
        ))}
      </div>
    </div>
  )
}
