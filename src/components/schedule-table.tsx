import type { CSSProperties } from 'react'
import { useEffect, useMemo, useRef } from 'react'
import { motion } from 'framer-motion'
import { buildScheduleForDay } from '@/data/generateSchedule'
import { EmployeeRow, ScheduleHeaderRow } from '@/components/timeline/employee-row'
import {
  SIDEBAR_LEFT_PX,
  SIDEBAR_RIGHT_PX,
  TIMELINE_MIN_WIDTH_PX,
} from '@/components/timeline/constants'
import { TimelineViewProvider } from '@/components/timeline/timeline-view-context'
import { FULL_DAY_WINDOW } from '@/lib/time'
import { computeJobWindowFromSchedules } from '@/lib/timeline-window'
import { WeekDayPicker } from '@/components/week-day-picker'
import { cn } from '@/lib/utils'

export const SCHEDULE_TABLE_MIN_WIDTH_PX =
  SIDEBAR_LEFT_PX + TIMELINE_MIN_WIDTH_PX + SIDEBAR_RIGHT_PX

export function ScheduleTable({
  day,
  optimizeView,
  onSelectDay,
  onToggleOptimizeView,
}: {
  day: Date
  optimizeView: boolean
  onSelectDay: (d: Date) => void
  onToggleOptimizeView: () => void
}) {
  const schedules = useMemo(() => buildScheduleForDay(day), [day])

  const timelineWindow = useMemo(() => {
    if (!optimizeView) return FULL_DAY_WINDOW
    return computeJobWindowFromSchedules(schedules)
  }, [optimizeView, schedules])

  const tableWidth = {
    '--schedule-w': `${SCHEDULE_TABLE_MIN_WIDTH_PX}px`,
  } as CSSProperties

  const headerScrollRef = useRef<HTMLDivElement>(null)
  const bodyScrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const header = headerScrollRef.current
    const body = bodyScrollRef.current
    if (!header || !body) return

    const syncBodyToHeader = () => {
      if (body.scrollLeft !== header.scrollLeft) body.scrollLeft = header.scrollLeft
    }
    const syncHeaderToBody = () => {
      if (header.scrollLeft !== body.scrollLeft) header.scrollLeft = body.scrollLeft
    }
    header.addEventListener('scroll', syncBodyToHeader, { passive: true })
    body.addEventListener('scroll', syncHeaderToBody, { passive: true })
    return () => {
      header.removeEventListener('scroll', syncBodyToHeader)
      body.removeEventListener('scroll', syncHeaderToBody)
    }
  }, [day])

  return (
    <TimelineViewProvider window={timelineWindow} optimized={optimizeView}>
      {/* One sticky stack: week + schedule header. Avoids a second `position: sticky`
          inside the card (which mis-positions relative to scroll / containing blocks). */}
      <div
        className={cn(
          'sticky top-0 z-50 -mx-5 px-5 pb-3 sm:-mx-8 sm:px-8',
          'border-b border-[var(--color-border)]/85',
          'bg-[color-mix(in_srgb,var(--color-surface)_93%,transparent)] backdrop-blur-md',
        )}
        style={{ paddingTop: 'max(0.25rem, env(safe-area-inset-top))' }}
      >
        <div
          className={cn(
            'flex flex-col gap-4 rounded-2xl border border-[var(--color-border)]/80',
            'bg-[color-mix(in_srgb,var(--color-surface-elevated)_82%,transparent)] p-4 shadow-sm backdrop-blur-sm',
            'sm:p-5 lg:flex-row lg:items-center lg:justify-between lg:gap-6',
          )}
        >
          <div className="min-w-0 flex-1">
            <WeekDayPicker selected={day} onSelect={onSelectDay} />
          </div>
          <div className="flex shrink-0 items-center justify-end border-t border-[var(--color-border)]/70 pt-4 lg:border-t-0 lg:pt-0">
            <button
              type="button"
              onClick={onToggleOptimizeView}
              className={cn(
                'rounded-xl border px-4 py-2 text-sm font-semibold tracking-tight',
                'transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-ring)]',
                optimizeView
                  ? 'border-[var(--appt-service)]/50 bg-[color-mix(in_srgb,var(--appt-service)_12%,var(--color-surface))] text-[var(--color-ink)]'
                  : 'border-[var(--color-border)]/90 bg-[color-mix(in_srgb,var(--color-surface-elevated)_90%,transparent)] text-[var(--color-ink)] hover:bg-[color-mix(in_srgb,var(--color-surface-elevated)_100%,transparent)]',
              )}
              aria-pressed={optimizeView}
            >
              {optimizeView ? 'Show full day' : 'Optimize view'}
            </button>
          </div>
        </div>

        <div className="mt-5 rounded-2xl border border-[var(--color-border)]/90 bg-[color-mix(in_srgb,var(--color-surface-elevated)_96%,transparent)] shadow-[0_6px_16px_-6px_rgba(0,0,0,0.12)] backdrop-blur-sm">
          <div ref={headerScrollRef} className="timeline-scroll overflow-x-auto overflow-y-visible">
            <div className="w-[var(--schedule-w)] max-w-none" style={tableWidth}>
              <ScheduleHeaderRow />
            </div>
          </div>
        </div>
      </div>

      <div
        className="relative isolate mt-4 rounded-2xl border border-[var(--color-border)]/90 bg-[color-mix(in_srgb,var(--color-surface-elevated)_88%,transparent)] ring-1 ring-black/[0.03] backdrop-blur-[2px]"
        style={{ boxShadow: 'var(--shadow-card)' }}
      >
        <div ref={bodyScrollRef} className="timeline-scroll overflow-x-auto overflow-y-visible">
          <div className="w-[var(--schedule-w)] max-w-none" style={tableWidth}>
            <div key={`${day.getFullYear()}-${day.getMonth()}-${day.getDate()}`}>
              {schedules.map((s, i) => (
                <motion.div
                  key={s.employee.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.22,
                    delay: i * 0.035,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                >
                  <EmployeeRow schedule={s} />
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </TimelineViewProvider>
  )
}
