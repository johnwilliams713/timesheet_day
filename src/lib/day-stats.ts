import type { EmployeeDaySchedule } from '@/types'

export type DayRouteSummary = {
  jobCount: number
  driveMinutes: number
  driveMiles: number
  idleMinutes: number
}

/** Jobs worked, and route sums from all drive legs (gap time, drive time, idle). */
export function summarizeDayRoute(schedule: EmployeeDaySchedule): DayRouteSummary {
  const jobCount = schedule.appointments.length
  let driveMinutes = 0
  let driveMiles = 0
  let idleMinutes = 0

  for (const leg of schedule.driveLegs) {
    driveMinutes += leg.driveMinutes
    driveMiles += leg.miles
    const gap = leg.gapEndMinutes - leg.gapStartMinutes
    idleMinutes += Math.max(0, gap - leg.driveMinutes)
  }

  return {
    jobCount,
    driveMinutes,
    driveMiles: Math.round(driveMiles * 10) / 10,
    idleMinutes,
  }
}
