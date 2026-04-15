import type { EmployeeDaySchedule } from '@/types'
import {
  DAY_END_MIN,
  DAY_START_MIN,
  FULL_DAY_WINDOW,
  type TimelineWindow,
} from '@/lib/time'

const PAD_MIN = 30
const MIN_RANGE_MIN = 120

/** Smallest span shown when zooming to jobs (avoids a paper-thin strip). */
export function computeJobWindowFromSchedules(
  schedules: EmployeeDaySchedule[],
): TimelineWindow {
  let min = Infinity
  let max = -Infinity
  for (const s of schedules) {
    for (const a of s.appointments) {
      min = Math.min(min, a.startMinutes)
      max = Math.max(max, a.endMinutes)
    }
  }
  if (!Number.isFinite(min) || max <= min) return FULL_DAY_WINDOW

  let start = Math.max(DAY_START_MIN, min - PAD_MIN)
  let end = Math.min(DAY_END_MIN, max + PAD_MIN)
  if (end - start < MIN_RANGE_MIN) {
    const mid = (start + end) / 2
    start = Math.max(DAY_START_MIN, mid - MIN_RANGE_MIN / 2)
    end = Math.min(DAY_END_MIN, mid + MIN_RANGE_MIN / 2)
  }
  return { startMin: start, endMin: end }
}
