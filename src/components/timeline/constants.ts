import { DAY_END_MIN, DAY_START_MIN, DAY_RANGE_MIN } from '@/lib/time'

export { DAY_END_MIN, DAY_START_MIN, DAY_RANGE_MIN }

/** ~120px per hour (full day strip); scaled for comfortable horizontal scroll. */
export const TIMELINE_MIN_WIDTH_PX = 2880

export const HOUR_COUNT = DAY_RANGE_MIN / 60

/** Fixed layout: sidebar + timeline + total (see schedule-table). w-56 crew column. */
export const SIDEBAR_LEFT_PX = 224
export const SIDEBAR_RIGHT_PX = 112
