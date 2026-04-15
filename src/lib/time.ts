/** Full calendar day: midnight → midnight (minutes from midnight). */
export const DAY_START_MIN = 0
export const DAY_END_MIN = 24 * 60
export const DAY_RANGE_MIN = DAY_END_MIN - DAY_START_MIN

/** Typical on-site window for scheduling (8:00–18:00). Outliers may fall outside. */
export const BUSINESS_DAY_START_MIN = 8 * 60
export const BUSINESS_DAY_END_MIN = 18 * 60

export function formatMinutesAsClock(m: number): string {
  const h = Math.floor(m / 60) % 24
  const min = m % 60
  const ampm = h >= 12 ? 'p' : 'a'
  const h12 = h % 12 === 0 ? 12 : h % 12
  return `${h12}:${min.toString().padStart(2, '0')}${ampm}`
}

export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60)
  const m = Math.round(minutes % 60)
  return `${h}h ${m.toString().padStart(2, '0')}m`
}

export function clampToDayRange(
  start: number,
  end: number,
): { start: number; end: number } {
  const s = Math.max(start, DAY_START_MIN)
  const e = Math.min(end, DAY_END_MIN)
  if (e <= s) return { start: DAY_START_MIN, end: DAY_START_MIN }
  return { start: s, end: e }
}

/** Smallest width as % of day so short appointments stay legible. */
export const MIN_APPOINTMENT_WIDTH_PCT = 1.1

export function spanPercent(start: number, end: number): { left: number; width: number } {
  const { start: s, end: e } = clampToDayRange(start, end)
  const left = ((s - DAY_START_MIN) / DAY_RANGE_MIN) * 100
  const width = ((e - s) / DAY_RANGE_MIN) * 100
  return { left, width }
}

/** Visible slice of the day (minutes from midnight). */
export type TimelineWindow = {
  startMin: number
  endMin: number
}

export const FULL_DAY_WINDOW: TimelineWindow = {
  startMin: DAY_START_MIN,
  endMin: DAY_END_MIN,
}

export function getWindowRangeMin(w: TimelineWindow): number {
  return Math.max(1, w.endMin - w.startMin)
}

/** Position and width within a timeline window (0–100% of visible strip). */
export function spanPercentInWindow(
  start: number,
  end: number,
  window: TimelineWindow,
): { left: number; width: number } {
  const range = getWindowRangeMin(window)
  const s = Math.max(start, window.startMin)
  const e = Math.min(end, window.endMin)
  if (e <= s) return { left: 0, width: 0 }
  const left = ((s - window.startMin) / range) * 100
  const width = ((e - s) / range) * 100
  return { left, width }
}

/**
 * Horizontal span for a top-track appointment bar — matches {@link MIN_APPOINTMENT_WIDTH_PCT}
 * and right-edge clamp so drive legs can align with *drawn* card edges.
 */
export function appointmentBarSpanInWindow(
  startMinutes: number,
  endMinutes: number,
  window: TimelineWindow,
): { left: number; width: number } {
  const raw = spanPercentInWindow(startMinutes, endMinutes, window)
  const width = Math.max(raw.width, MIN_APPOINTMENT_WIDTH_PCT)
  let left = raw.left
  if (left + width > 100) {
    left = Math.max(0, 100 - width)
  }
  return { left, width }
}

/**
 * Strip between two appointment *bars* as rendered (widened by min width).
 * If the bars overlap visually, falls back to the scheduled gap (true end → true start).
 */
export function driveStripSpanBetweenAppointments(
  prev: { startMinutes: number; endMinutes: number },
  next: { startMinutes: number; endMinutes: number },
  window: TimelineWindow,
): { left: number; width: number } {
  const p = appointmentBarSpanInWindow(prev.startMinutes, prev.endMinutes, window)
  const n = appointmentBarSpanInWindow(next.startMinutes, next.endMinutes, window)
  const gapLeft = p.left + p.width
  const gapRight = n.left
  const w = gapRight - gapLeft
  if (w > 0.02) {
    return { left: gapLeft, width: w }
  }
  return spanPercentInWindow(prev.endMinutes, next.startMinutes, window)
}

/** Single instant within the visible window (0–100%). */
export function timePercentInWindow(minutes: number, window: TimelineWindow): number {
  const range = getWindowRangeMin(window)
  const m = Math.max(window.startMin, Math.min(window.endMin, minutes))
  return ((m - window.startMin) / range) * 100
}

/** Hour mark position (may fall outside 0–100% if the hour is off the visible strip). */
export function hourMarkPercentInWindow(
  hourStartMin: number,
  window: TimelineWindow,
): number {
  const range = getWindowRangeMin(window)
  return ((hourStartMin - window.startMin) / range) * 100
}

/** Single instant on the day (0–100%). */
export function timePercent(minutes: number): number {
  const m = Math.max(DAY_START_MIN, Math.min(DAY_END_MIN, minutes))
  return ((m - DAY_START_MIN) / DAY_RANGE_MIN) * 100
}

export function startOfDay(d: Date): Date {
  const x = new Date(d)
  x.setHours(0, 0, 0, 0)
  return x
}

/** Monday start of week for the given date. */
export function startOfWeekMonday(d: Date): Date {
  const x = startOfDay(d)
  const day = x.getDay()
  const offset = day === 0 ? -6 : 1 - day
  x.setDate(x.getDate() + offset)
  return x
}

export function addDays(d: Date, n: number): Date {
  const x = new Date(d)
  x.setDate(x.getDate() + n)
  return x
}

export function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  )
}

export const WEEKDAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const
