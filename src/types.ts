export type AppointmentType = 'service' | 'estimate' | 'ooo' | 'other'

export interface Employee {
  id: string
  firstName: string
  lastName: string
}

export interface Project {
  id: string
  jobNumber: string
  title: string
  customerName: string
  /** Typical on-site duration for mock placement */
  typicalDurationMin: number
}

/** Service calls are always tied to either a job or a quote (work to do). */
export interface ServiceAttach {
  kind: 'job' | 'quote'
  number: string
}

/**
 * Top track: appointments — service, estimate, OOO, and other share the same
 * layout and visual weight; color encodes type.
 */
export interface AppointmentBlock {
  id: string
  /** Same window for multiple crew members on one visit. */
  sharedVisitId?: string
  type: AppointmentType
  customerName: string
  /** Optional visit / work title (e.g. job name); when set, shown as the primary 16px line. */
  appointmentName?: string
  /** Present when type === 'service' */
  serviceAttach?: ServiceAttach
  /** When type === 'estimate' and a quote was issued from the visit */
  quoteNumber?: string
  /** e.g. estimate site context, OOO note */
  subtitle?: string
  startMinutes: number
  endMinutes: number
  address: string
  lat: number
  lng: number
  /** Geo punches on schedule boundaries; manual can drift early/late */
  clockStyle: 'geo' | 'manual'
}

/**
 * Bottom track: one clock-in and one clock-out per appointment, same location.
 * Geo: pinned to appointment start/end. Manual: offset to show sloppy logging.
 */
export interface AppointmentClockEvent {
  id: string
  appointmentId: string
  kind: 'in' | 'out'
  source: 'geo' | 'manual'
  atMinutes: number
  address: string
  lat: number
  lng: number
}

/** Drive between consecutive appointments (gap on the timeline). */
export interface DriveLeg {
  id: string
  afterAppointmentId: string
  beforeAppointmentId: string
  /** Timeline: after previous appointment ends */
  gapStartMinutes: number
  /** Timeline: before next appointment starts */
  gapEndMinutes: number
  driveMinutes: number
  miles: number
}

export interface EmployeeDaySchedule {
  employee: Employee
  appointments: AppointmentBlock[]
  clockEvents: AppointmentClockEvent[]
  driveLegs: DriveLeg[]
  /** Billable on-site minutes for the day (out-of-office excluded). */
  totalWorkMinutes: number
}
