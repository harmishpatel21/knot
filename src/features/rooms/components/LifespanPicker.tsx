import { LIFESPAN_OPTIONS } from '../utils/lifespan'
import type { LifespanType } from '@/types/database'

interface LifespanPickerProps {
  value: LifespanType
  onChange: (type: LifespanType) => void
}

export function LifespanPicker({ value, onChange }: LifespanPickerProps) {
  return (
    <div>
      <p className="text-sm font-medium text-[var(--color-text-muted)] mb-2">How long?</p>
      <div className="flex flex-wrap gap-2">
        {LIFESPAN_OPTIONS.map((opt) => (
          <button
            key={opt.type}
            type="button"
            onClick={() => onChange(opt.type)}
            className={[
              'px-4 py-2 rounded-xl text-sm font-medium border transition-all',
              value === opt.type
                ? 'bg-[var(--color-primary)] border-[var(--color-primary)] text-[var(--color-primary-fg)]'
                : 'bg-transparent border-[var(--color-border)] text-[var(--color-text-muted)] hover:border-[var(--color-primary)]/50 hover:text-[var(--color-text)]',
            ].join(' ')}
          >
            {opt.label}
          </button>
        ))}
      </div>
    </div>
  )
}
