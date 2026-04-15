import { motion } from 'framer-motion'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import {
  WEEKDAY_LABELS,
  addDays,
  isSameDay,
  startOfDay,
  startOfWeekMonday,
} from '@/lib/time'
import { cn } from '@/lib/utils'

function formatWeekRangeLabel(weekStart: Date): string {
  const end = addDays(weekStart, 6)
  const opts: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' }
  const y = weekStart.getFullYear()
  const a = weekStart.toLocaleDateString(undefined, opts)
  const b = end.toLocaleDateString(undefined, opts)
  return `${a} – ${b}, ${y}`
}

export function WeekDayPicker({
  selected,
  onSelect,
}: {
  selected: Date
  onSelect: (d: Date) => void
}) {
  const weekStart = startOfWeekMonday(selected)

  function shiftWeek(delta: number) {
    onSelect(addDays(selected, delta * 7))
  }

  function selectWeekdayIndex(i: number) {
    onSelect(startOfDay(addDays(weekStart, i)))
  }

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--color-muted)]">
          Week
        </div>
        <div className="mt-1 text-sm font-medium tracking-tight text-[var(--color-ink)] sm:text-base">
          {formatWeekRangeLabel(weekStart)}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
        <button
          type="button"
          onClick={() => shiftWeek(-1)}
          className={cn(
            'inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--color-border)]/90',
            'bg-[color-mix(in_srgb,var(--color-surface)_88%,transparent)] text-[var(--color-ink)] shadow-sm',
            'hover:bg-[color-mix(in_srgb,var(--color-surface-elevated)_100%,transparent)]',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-ring)]',
          )}
          aria-label="Previous week"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        <div
          className="grid grid-cols-7 gap-1.5 sm:gap-2"
          role="tablist"
          aria-label="Select day of week"
        >
          {WEEKDAY_LABELS.map((label, i) => {
            const day = startOfDay(addDays(weekStart, i))
            const active = isSameDay(day, selected)
            return (
              <motion.button
                key={label}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => selectWeekdayIndex(i)}
                whileTap={{ scale: 0.98 }}
                className={cn(
                  'relative flex min-w-[44px] flex-col items-center rounded-xl px-2 py-2 text-xs',
                  'border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-ring)]',
                  'shadow-sm transition-colors',
                  active
                    ? 'border-transparent bg-[var(--color-ink)] text-[var(--color-surface)] shadow-md'
                    : 'border-[var(--color-border)]/90 bg-[color-mix(in_srgb,var(--color-surface)_90%,transparent)] text-[var(--color-muted)] hover:text-[var(--color-ink)]',
                )}
              >
                <span className="font-semibold">{label}</span>
                <span className="mt-0.5 font-mono text-[10px] tabular-nums opacity-90">
                  {day.getDate()}
                </span>
              </motion.button>
            )
          })}
        </div>

        <button
          type="button"
          onClick={() => shiftWeek(1)}
          className={cn(
            'inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--color-border)]/90',
            'bg-[color-mix(in_srgb,var(--color-surface)_88%,transparent)] text-[var(--color-ink)] shadow-sm',
            'hover:bg-[color-mix(in_srgb,var(--color-surface-elevated)_100%,transparent)]',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-ring)]',
          )}
          aria-label="Next week"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}
