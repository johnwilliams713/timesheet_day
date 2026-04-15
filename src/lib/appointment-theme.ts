import type { AppointmentBlock, AppointmentType } from '@/types'

/** Background gradient + foreground for readable text per appointment type. */
export function appointmentChrome(type: AppointmentType): {
  background: string
  color: string
} {
  switch (type) {
    case 'service':
      return {
        background: 'var(--appt-service-gradient)',
        color: 'var(--appt-service-fg)',
      }
    case 'estimate':
      return {
        background: 'var(--appt-estimate-gradient)',
        color: 'var(--appt-estimate-fg)',
      }
    case 'ooo':
      return {
        background: 'var(--appt-ooo-gradient)',
        color: 'var(--appt-ooo-fg)',
      }
    case 'other':
      return {
        background: 'var(--appt-other-gradient)',
        color: 'var(--appt-other-fg)',
      }
  }
}

/** Primary identifier line when needed (e.g. future compact layouts). Type is shown by color, not here. */
export function appointmentHeadline(block: AppointmentBlock): string {
  if (block.type === 'service' && block.serviceAttach) {
    return block.serviceAttach.number
  }
  if (block.type === 'estimate' && block.quoteNumber) {
    return block.quoteNumber
  }
  return ''
}

/**
 * Job/quote number for service calls; quote number when an estimate produced one.
 * No type labels (Estimate / Other / OOO) — card color encodes that.
 */
export function appointmentRecordLabel(block: AppointmentBlock): string | null {
  if (block.type === 'service' && block.serviceAttach) {
    return block.serviceAttach.number
  }
  if (block.type === 'estimate' && block.quoteNumber) {
    return block.quoteNumber
  }
  return null
}
