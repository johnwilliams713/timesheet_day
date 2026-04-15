import { hourMarkPercentInWindow } from '@/lib/time'
import { cn } from '@/lib/utils'
import { useTimelineView } from '@/components/timeline/timeline-view-context'

/** Vertical grid: hour (strong), half-hour (medium), quarter (light) — full row height. */
export function TimelineHashes({ className }: { className?: string }) {
  const { window } = useTimelineView()
  const ticks: { key: number; leftPct: number; kind: 'hour' | 'half' | 'quarter' }[] = []
  let m = Math.floor(window.startMin / 15) * 15
  while (m < window.endMin) {
    if (m >= window.startMin) {
      const leftPct = hourMarkPercentInWindow(m, window)
      const isHour = m % 60 === 0
      const isHalf = m % 30 === 0 && !isHour
      ticks.push({
        key: m,
        leftPct,
        kind: isHour ? 'hour' : isHalf ? 'half' : 'quarter',
      })
    }
    m += 15
  }

  return (
    <div
      className={cn('pointer-events-none absolute inset-0', className)}
      aria-hidden
    >
      {ticks.map((t) => (
        <div
          key={t.key}
          className={cn(
            'absolute top-0 bottom-0 -translate-x-1/2',
            t.kind === 'hour' && 'w-px bg-[var(--color-border)] opacity-[0.95]',
            t.kind === 'half' &&
              'w-px bg-[var(--color-border)] opacity-[0.55]',
            t.kind === 'quarter' &&
              'w-px bg-[var(--color-border)] opacity-[0.22]',
          )}
          style={{ left: `${t.leftPct}%` }}
        />
      ))}
    </div>
  )
}
