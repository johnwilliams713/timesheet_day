import { Truck } from 'lucide-react'
import { driveStripSpanBetweenAppointments, formatDuration } from '@/lib/time'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'
import type { AppointmentBlock, DriveLeg } from '@/types'
import { TIMELINE_MIN_WIDTH_PX } from '@/components/timeline/constants'
import { useTimelineView } from '@/components/timeline/timeline-view-context'

/** Min track width (px) for truck + “N min” + padding; below this, icon only. */
const MIN_TRACK_PX_FOR_DRIVE_TIME_LABEL = 112

function shouldShowDriveLeg(leg: DriveLeg, appointments: AppointmentBlock[]): boolean {
  const prev = appointments.find((a) => a.id === leg.afterAppointmentId)
  const next = appointments.find((a) => a.id === leg.beforeAppointmentId)
  if (!prev || !next) return false
  /** No route details shown next to OOO (privacy). */
  return prev.type !== 'ooo' && next.type !== 'ooo'
}

export function DriveLegsLayer({
  legs,
  appointments,
  className,
}: {
  legs: DriveLeg[]
  appointments: AppointmentBlock[]
  className?: string
}) {
  const { window } = useTimelineView()
  const visibleLegs = legs.filter((leg) => shouldShowDriveLeg(leg, appointments))

  return (
    <div className={cn('pointer-events-none absolute inset-0 z-[0]', className)}>
      {visibleLegs.map((leg) => {
        const prev = appointments.find((a) => a.id === leg.afterAppointmentId)
        const next = appointments.find((a) => a.id === leg.beforeAppointmentId)
        if (!prev || !next) return null

        const { left, width } = driveStripSpanBetweenAppointments(prev, next, window)
        if (width < 0.08) return null
        const gapMin = leg.gapEndMinutes - leg.gapStartMinutes
        const dwellMinutes = Math.max(0, gapMin - leg.driveMinutes)
        const gapWidthPx = (width / 100) * TIMELINE_MIN_WIDTH_PX
        const showDriveTimeLabel =
          gapWidthPx >= MIN_TRACK_PX_FOR_DRIVE_TIME_LABEL

        return (
          <div
            key={leg.id}
            className="absolute top-1/2 flex -translate-y-1/2 items-center justify-center"
            style={{ left: `${left}%`, width: `${width}%` }}
          >
            <div className="grid w-full min-w-0 grid-cols-[1fr_auto_1fr] items-center gap-x-2">
              <div
                className="h-px min-w-0 border-t-2 border-dashed border-[var(--color-ring)]/90 dark:border-[var(--color-ring)]/85"
                aria-hidden
              />
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    className={cn(
                      'pointer-events-auto inline-flex max-w-[min(100%,200px)] shrink-0 items-center rounded-full',
                      'border-none bg-[var(--color-surface)] outline-none',
                      showDriveTimeLabel ? 'gap-2 px-3 py-2 text-left' : 'p-2',
                      showDriveTimeLabel &&
                        'text-[14px] font-semibold tabular-nums leading-tight tracking-[-0.02em] text-[var(--color-ink)]',
                      'shadow-sm ring-1 ring-[var(--color-border)]/80',
                      'focus-visible:ring-2 focus-visible:ring-[var(--color-ring)]',
                    )}
                    aria-label={
                      showDriveTimeLabel
                        ? 'Drive segment — hover for details'
                        : `Drive ${leg.driveMinutes} min — hover for details`
                    }
                  >
                    <Truck
                      className="size-4 shrink-0 text-[var(--color-ring)]"
                      strokeWidth={2.25}
                      aria-hidden
                    />
                    {showDriveTimeLabel ? (
                      <span>{leg.driveMinutes} min</span>
                    ) : null}
                  </button>
                </TooltipTrigger>
                <TooltipContent side="top" sideOffset={8} className="max-w-[260px] p-0">
                  <div className="px-3.5 py-3 text-[13px] leading-snug">
                    <div className="border-b border-[var(--color-border)]/80 pb-2 font-semibold text-[var(--color-ink)]">
                      Drive
                    </div>
                    <dl className="mt-2.5 space-y-2">
                      <div className="flex justify-between gap-6">
                        <dt className="text-[var(--color-muted)]">Distance</dt>
                        <dd className="tabular-nums text-[var(--color-ink)]">
                          {leg.miles} mi
                        </dd>
                      </div>
                      <div className="flex justify-between gap-6">
                        <dt className="text-[var(--color-muted)]">Duration</dt>
                        <dd className="tabular-nums text-[var(--color-ink)]">
                          {leg.driveMinutes} min
                        </dd>
                      </div>
                      <div className="flex justify-between gap-6">
                        <dt className="text-[var(--color-muted)]">Idle time</dt>
                        <dd className="text-right tabular-nums text-[var(--color-ink)]">
                          {dwellMinutes > 0 ? formatDuration(dwellMinutes) : 'None'}
                        </dd>
                      </div>
                    </dl>
                  </div>
                </TooltipContent>
              </Tooltip>
              <div
                className="h-px min-w-0 border-t-2 border-dashed border-[var(--color-ring)]/90 dark:border-[var(--color-ring)]/85"
                aria-hidden
              />
            </div>
          </div>
        )
      })}
    </div>
  )
}
