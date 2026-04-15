import { DAY_END_MIN, hourMarkPercentInWindow } from '@/lib/time'
import { cn } from '@/lib/utils'
import { useTimelineView } from '@/components/timeline/timeline-view-context'

function formatHourLabel(totalMin: number): string {
  const h24 = Math.floor(totalMin / 60)
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12
  const ap = h24 >= 12 ? 'p' : 'a'
  return `${h12}${ap}`
}

export function HourLabels({ className }: { className?: string }) {
  const { window } = useTimelineView()
  const labels: { key: number; leftPct: number; text: string }[] = []
  for (let m = 0; m < DAY_END_MIN; m += 60) {
    const hourEnd = m + 60
    if (m >= window.endMin || hourEnd <= window.startMin) continue
    const leftPct = hourMarkPercentInWindow(m, window)
    labels.push({ key: m, leftPct, text: formatHourLabel(m) })
  }

  const noon = 12 * 60
  const showNoon =
    noon >= window.startMin && noon < window.endMin
  const noonLeft = hourMarkPercentInWindow(noon, window)

  return (
    <div
      className={cn(
        'relative h-10 overflow-hidden border-b border-[var(--color-border)]/90 bg-[color-mix(in_srgb,var(--color-surface-elevated)_92%,transparent)]',
        className,
      )}
    >
      {showNoon ? (
        <div
          className="pointer-events-none absolute bottom-0 top-2 w-px -translate-x-1/2 bg-[var(--color-ring)]/40"
          style={{ left: `${noonLeft}%` }}
          aria-hidden
        />
      ) : null}
      {labels.map((l) => (
        <span
          key={l.key}
          className="font-mono text-[10px] font-medium text-[var(--color-muted)] absolute top-2.5 -translate-x-1/2 tabular-nums tracking-wide"
          style={{ left: `${l.leftPct}%` }}
        >
          {l.text}
        </span>
      ))}
    </div>
  )
}
