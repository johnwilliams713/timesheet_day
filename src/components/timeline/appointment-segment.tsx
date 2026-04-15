import type { ReactNode } from 'react'
import { motion } from 'framer-motion'
import { MapPin, Timer } from 'lucide-react'
import {
  appointmentBarSpanInWindow,
  formatMinutesAsClock,
} from '@/lib/time'
import { mapThumbnailSrc } from '@/lib/map'
import {
  appointmentChrome,
  appointmentRecordLabel,
} from '@/lib/appointment-theme'
import { useTimelineView } from '@/components/timeline/timeline-view-context'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'
import type { AppointmentBlock, AppointmentClockEvent } from '@/types'

function MapPreview({ lat, lng }: { lat: number; lng: number }) {
  const src = mapThumbnailSrc(lat, lng)
  return (
    <img
      src={src}
      alt=""
      width={280}
      height={132}
      className="h-[132px] w-full object-cover"
      loading="lazy"
      decoding="async"
    />
  )
}

function ClockPunchTooltip({
  event,
  appointment,
  children,
}: {
  event: AppointmentClockEvent
  appointment: AppointmentBlock
  children: ReactNode
}) {
  const isGeo = event.source === 'geo'
  const startLabel = formatMinutesAsClock(appointment.startMinutes)
  const endLabel = formatMinutesAsClock(appointment.endMinutes)
  const atLabel = formatMinutesAsClock(event.atMinutes)
  const driftNote =
    event.source === 'manual' &&
    ((event.kind === 'in' && event.atMinutes !== appointment.startMinutes) ||
      (event.kind === 'out' && event.atMinutes !== appointment.endMinutes))
      ? event.kind === 'in'
        ? `Scheduled start ${startLabel}`
        : `Scheduled end ${endLabel}`
      : null

  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent side="top" className="max-w-[300px] overflow-hidden p-0">
        <div className="p-3 pb-2">
          <div className="text-xs font-semibold text-[var(--color-ink)]">
            {event.kind === 'in' ? 'Clock in' : 'Clock out'} ·{' '}
            {isGeo ? 'Geo-fenced' : 'Manual'}
          </div>
          <div className="mt-1 text-[11px] text-[var(--color-muted)]">
            Visit {startLabel} – {endLabel}
          </div>
          <div className="mt-1 font-mono text-[11px] tabular-nums text-[var(--color-ink)]">
            Logged {atLabel}
          </div>
          {driftNote ? (
            <div className="mt-2 text-[10px] leading-snug text-amber-800 dark:text-amber-200/90">
              {driftNote} — manual punch can drift early or late.
            </div>
          ) : null}
          <div className="mt-2 text-xs leading-snug text-[var(--color-ink)]">
            {event.address}
          </div>
        </div>
        <div className="border-t border-[var(--color-border)] bg-black/5">
          <MapPreview lat={event.lat} lng={event.lng} />
        </div>
      </TooltipContent>
    </Tooltip>
  )
}

function ClockSide({
  event,
  appointment,
  align,
}: {
  event: AppointmentClockEvent
  appointment: AppointmentBlock
  align: 'left' | 'right'
}) {
  const isGeo = event.source === 'geo'
  const Icon = isGeo ? MapPin : Timer
  const label = formatMinutesAsClock(event.atMinutes)
  const content = (
    <span className="inline-flex items-center gap-1.5 bg-transparent p-0 font-sans text-[12px] font-semibold tabular-nums tracking-[-0.02em] text-inherit">
      <Icon className="size-4 shrink-0 text-current" strokeWidth={2.25} aria-hidden />
      <span>{label}</span>
    </span>
  )

  return (
    <ClockPunchTooltip event={event} appointment={appointment}>
      <button
        type="button"
        className={cn(
          'cursor-default border-none bg-transparent p-0 text-inherit',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-transparent',
          align === 'left' ? 'text-left' : 'text-right',
        )}
        aria-label={`${event.kind === 'in' ? 'Clock in' : 'Clock out'}, ${isGeo ? 'geo-fenced' : 'manual'}, ${label}`}
      >
        {content}
      </button>
    </ClockPunchTooltip>
  )
}

export function AppointmentSegment({
  block,
  clockIn,
  clockOut,
  compact,
}: {
  block: AppointmentBlock
  clockIn?: AppointmentClockEvent
  clockOut?: AppointmentClockEvent
  compact?: boolean
}) {
  const { window } = useTimelineView()
  const { left, width } = appointmentBarSpanInWindow(
    block.startMinutes,
    block.endMinutes,
    window,
  )

  const chrome = appointmentChrome(block.type)
  const record = appointmentRecordLabel(block)
  const aptName = block.appointmentName?.trim()

  const showPunches = clockIn && clockOut

  return (
    <motion.div
      layout
      className={cn(
        'absolute top-1/2 -translate-y-1/2 rounded-2xl',
        'shadow-[0_10px_28px_-16px_rgba(0,0,0,0.5)] ring-1 ring-white/20',
        'outline outline-1 outline-black/5',
        compact ? 'min-h-[56px]' : 'min-h-[72px]',
      )}
      style={{
        left: `${left}%`,
        width: `${width}%`,
        background: chrome.background,
        color: chrome.color,
      }}
      initial={{ opacity: 0, scaleY: 0.94 }}
      animate={{ opacity: 1, scaleY: 1 }}
      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
    >
      <div
        className={cn(
          'flex h-full flex-col justify-center gap-2 p-2 tracking-[-0.02em]',
          compact ? 'gap-1.5 p-2' : null,
        )}
      >
        {/* Row 1: work title + client/record — all left-aligned */}
        <div className="min-w-0 text-left">
          {aptName ? (
            <div className="flex min-w-0 flex-col gap-0.5 sm:flex-row sm:flex-wrap sm:items-baseline sm:gap-x-2 sm:gap-y-1">
              <span className="text-[14px] font-semibold leading-snug">{aptName}</span>
              <span className="min-w-0 text-[12px] font-medium leading-snug">
                {block.customerName}
                {record ? (
                  <>
                    <span className="opacity-80" aria-hidden>
                      {' '}
                      ·{' '}
                    </span>
                    <span className="tabular-nums">{record}</span>
                  </>
                ) : null}
              </span>
            </div>
          ) : (
            <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <span className="min-w-0 truncate text-[14px] font-semibold leading-snug">
                {block.customerName}
              </span>
              {record ? (
                <span className="shrink-0 text-[12px] font-medium leading-snug tabular-nums">
                  {record}
                </span>
              ) : null}
            </div>
          )}
        </div>
        {/* Row 2: actual clock-in / clock-out (replaces scheduled window) */}
        {showPunches ? (
          <div className="flex w-full items-center justify-between gap-4 text-inherit">
            <ClockSide
              event={clockIn}
              appointment={block}
              align="left"
            />
            <ClockSide
              event={clockOut}
              appointment={block}
              align="right"
            />
          </div>
        ) : null}
      </div>
    </motion.div>
  )
}
