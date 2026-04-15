import { useTimelineView } from '@/components/timeline/timeline-view-context'

/** Subtle twilight tint for 12a–6a and 9p–12a — reads as a full-day strip. */
export function DayNightBackdrop() {
  const { optimized } = useTimelineView()
  if (optimized) {
    return (
      <div
        className="pointer-events-none absolute inset-0 bg-[var(--color-surface)]/25 opacity-50 dark:opacity-35"
        aria-hidden
      />
    )
  }
  return (
    <div
      className="pointer-events-none absolute inset-0 opacity-[0.55] dark:opacity-[0.35]"
      aria-hidden
      style={{
        background:
          'linear-gradient(90deg, var(--twilight-band) 0%, var(--twilight-band) 25%, transparent 25%, transparent 87.5%, var(--twilight-band) 87.5%, var(--twilight-band) 100%)',
      }}
    />
  )
}
