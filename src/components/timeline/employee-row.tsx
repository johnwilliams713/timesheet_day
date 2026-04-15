import { formatDuration } from '@/lib/time'
import { summarizeDayRoute } from '@/lib/day-stats'
import { cn } from '@/lib/utils'
import type { EmployeeDaySchedule } from '@/types'
import { DayNightBackdrop } from '@/components/timeline/day-night-backdrop'
import { TIMELINE_MIN_WIDTH_PX } from './constants'
import { HourLabels } from './hour-labels'
import { AppointmentSegment } from './appointment-segment'
import { DriveLegsLayer } from './drive-legs'
import { TimelineHashes } from './timeline-hashes'

/** One shared surface for appointments + clock — no separate “strip” colors. */
const rowSurface = 'bg-[var(--color-surface)]'

function EmployeeDayStats({ schedule }: { schedule: EmployeeDaySchedule }) {
  const s = summarizeDayRoute(schedule)
  const jobLabel = s.jobCount === 1 ? 'job' : 'jobs'
  return (
    <ul className="mt-2 space-y-1.5 text-sm leading-snug text-[var(--color-muted)]">
      <li>
        <span className="text-[var(--color-ink)]/90">•</span> {s.jobCount} {jobLabel} worked this day
      </li>
      <li>
        <span className="text-[var(--color-ink)]/90">•</span> Drive{' '}
        <span className="font-medium tabular-nums text-[var(--color-ink)]">
          {formatDuration(s.driveMinutes)}
        </span>{' '}
        · {s.driveMiles} mi
      </li>
      <li>
        <span className="text-[var(--color-ink)]/90">•</span> Idle time{' '}
        <span className="font-medium tabular-nums text-[var(--color-ink)]">
          {formatDuration(s.idleMinutes)}
        </span>
      </li>
    </ul>
  )
}

export function EmployeeRow({ schedule }: { schedule: EmployeeDaySchedule }) {
  const fullName = `${schedule.employee.firstName} ${schedule.employee.lastName}`

  return (
    <div
      className={cn(
        'flex min-w-0 border-t border-[var(--color-border)]/80',
        rowSurface,
      )}
    >
      <div
        className={cn(
          'sticky left-0 z-20 flex w-56 shrink-0 items-stretch self-stretch border-r border-[var(--color-border)]/80',
          rowSurface,
          'px-4',
        )}
      >
        <div className="flex min-h-0 min-w-0 flex-col justify-center py-6">
          <div
            className="truncate text-sm font-semibold tracking-tight text-[var(--color-ink)]"
            title={fullName}
          >
            {fullName}
          </div>
          <EmployeeDayStats schedule={schedule} />
        </div>
      </div>

      <div
        className={cn('relative shrink-0', rowSurface)}
        style={{ width: TIMELINE_MIN_WIDTH_PX }}
      >
        <div
          className="relative flex min-h-0 flex-col"
          style={{ width: TIMELINE_MIN_WIDTH_PX }}
        >
          {/* Single canvas: twilight + grid behind both bands */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <DayNightBackdrop />
            <TimelineHashes />
          </div>

          {/* Appointments + drive; clock in/out times shown on each bar */}
          <div className="relative z-[1] min-h-[128px] py-5">
            <DriveLegsLayer legs={schedule.driveLegs} appointments={schedule.appointments} />
            {schedule.appointments.map((a) => {
              const clockIn = schedule.clockEvents.find(
                (e) => e.appointmentId === a.id && e.kind === 'in',
              )
              const clockOut = schedule.clockEvents.find(
                (e) => e.appointmentId === a.id && e.kind === 'out',
              )
              return (
                <AppointmentSegment
                  key={a.id}
                  block={a}
                  clockIn={clockIn}
                  clockOut={clockOut}
                />
              )
            })}
          </div>
        </div>
      </div>

      <div
        className={cn(
          'sticky right-0 z-20 flex w-28 shrink-0 items-center justify-end self-stretch border-l border-[var(--color-border)]/80',
          rowSurface,
          'px-4',
        )}
      >
        <div
          className="flex min-h-0 flex-col items-end justify-center py-6 text-right"
          title="Today’s billable on-site time — out-of-office visits excluded."
        >
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--color-muted)]">
              Today
            </div>
            <div className="mt-1.5 font-mono text-sm tabular-nums tracking-tight text-[var(--color-ink)]">
              {formatDuration(schedule.totalWorkMinutes)}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export function ScheduleHeaderRow() {
  const headerSurface =
    'bg-[color-mix(in_srgb,var(--color-surface-elevated)_96%,transparent)] backdrop-blur-sm'
  return (
    <div className={cn('flex min-w-0', headerSurface)}>
      <div
        className={cn(
          'sticky left-0 z-30 flex w-56 shrink-0 items-center border-r border-[var(--color-border)]/80',
          headerSurface,
          'px-4 py-3',
        )}
      >
        <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--color-muted)]">
          Employee
        </div>
      </div>

      <div
        className={cn('relative shrink-0', headerSurface)}
        style={{ width: TIMELINE_MIN_WIDTH_PX }}
      >
        <div className="relative overflow-hidden" style={{ width: TIMELINE_MIN_WIDTH_PX }}>
          <HourLabels />
        </div>
      </div>

      <div
        className={cn(
          'sticky right-0 z-30 flex w-28 shrink-0 flex-col items-end justify-center border-l border-[var(--color-border)]/80',
          headerSurface,
          'px-4 py-3',
        )}
      >
        <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--color-muted)]">
          Today
        </div>
      </div>
    </div>
  )
}
