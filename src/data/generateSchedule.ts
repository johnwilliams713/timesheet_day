import {
  BUSINESS_DAY_END_MIN,
  BUSINESS_DAY_START_MIN,
  DAY_END_MIN,
  DAY_START_MIN,
} from '@/lib/time'
import type {
  AppointmentBlock,
  AppointmentClockEvent,
  AppointmentType,
  DriveLeg,
  Employee,
  EmployeeDaySchedule,
  Project,
} from '@/types'
import { EMPLOYEES } from './employees'
import { PROJECTS } from './projects'

function hashSeed(s: string): number {
  let h = 1779033703
  for (let i = 0; i < s.length; i++) {
    h = Math.imul(h ^ s.charCodeAt(i), 3432918353)
    h = (h << 13) | (h >>> 19)
  }
  return h >>> 0
}

function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5)
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function pick<T>(rand: () => number, arr: T[]): T {
  return arr[Math.floor(rand() * arr.length)]!
}

function shuffle<T>(arr: T[], rand: () => number): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    const t = a[i]!
    a[i] = a[j]!
    a[j] = t
  }
  return a
}

function roundToQuarter(m: number): number {
  return Math.round(m / 15) * 15
}

const ADDRS: { address: string; lat: number; lng: number }[] = [
  { address: '1420 Maple Ridge Rd, Portland, OR', lat: 45.5231, lng: -122.6765 },
  { address: '88 Harbor Ln, Lake Oswego, OR', lat: 45.4207, lng: -122.6706 },
  { address: '2200 NE Alberta St, Portland, OR', lat: 45.5589, lng: -122.6456 },
  { address: '9 Willow Creek Dr, Beaverton, OR', lat: 45.4871, lng: -122.8037 },
  { address: '401 Cedar Mill Blvd, Portland, OR', lat: 45.5296, lng: -122.8075 },
  { address: '17 Spruce St, Vancouver, WA', lat: 45.6387, lng: -122.6615 },
  { address: '600 Division St, Gresham, OR', lat: 45.4982, lng: -122.4319 },
]

const OOO_NOTES = [
  'Personal errand',
  'Appointment',
  'Training day',
  'Family',
  'Sick day',
]

/** Rare solo visits strictly outside 8–6 (early / late windows only). */
const OUTLIER_SOLO_PROB = 0.06

function pickAppointmentType(rand: () => number): AppointmentType {
  const r = rand()
  if (r < 0.5) return 'service'
  if (r < 0.8) return 'estimate'
  if (r < 0.9) return 'ooo'
  return 'other'
}

function durationForType(
  type: AppointmentType,
  proj: Project,
  rand: () => number,
): number {
  switch (type) {
    case 'service': {
      const base = proj.typicalDurationMin
      const jitter = Math.floor((rand() - 0.5) * 90)
      return Math.max(45, roundToQuarter(base + jitter))
    }
    case 'estimate':
      return Math.max(45, roundToQuarter(60 + Math.floor(rand() * 75)))
    case 'ooo':
      return Math.max(30, roundToQuarter(40 + Math.floor(rand() * 50)))
    case 'other':
      return Math.max(35, roundToQuarter(45 + Math.floor(rand() * 60)))
  }
}

function mockQuoteNumber(rand: () => number): string {
  const n = 2100 + Math.floor(rand() * 800)
  return `QUOTE-${n}`
}

function pickLocation(rand: () => number) {
  const loc = pick(rand, ADDRS)
  return {
    address: loc.address,
    lat: loc.lat + (rand() - 0.5) * 0.012,
    lng: loc.lng + (rand() - 0.5) * 0.012,
  }
}

function makeAppointmentBlock(
  employee: Employee,
  index: number,
  type: AppointmentType,
  start: number,
  end: number,
  rand: () => number,
): AppointmentBlock {
  const id = `${employee.id}-a-${index}`
  const proj = pick(rand, PROJECTS)
  const loc = pickLocation(rand)
  const clockStyle: 'geo' | 'manual' = rand() > 0.4 ? 'geo' : 'manual'

  switch (type) {
    case 'service': {
      const kind: 'job' | 'quote' = rand() > 0.48 ? 'job' : 'quote'
      const number =
        kind === 'job' ? proj.jobNumber : mockQuoteNumber(rand)
      return {
        id,
        type: 'service',
        customerName: proj.customerName,
        appointmentName: proj.title,
        serviceAttach: { kind, number },
        startMinutes: start,
        endMinutes: end,
        ...loc,
        clockStyle,
      }
    }
    case 'estimate': {
      const quoteIssued = rand() < 0.4
      return {
        id,
        type: 'estimate',
        customerName: proj.customerName,
        appointmentName: proj.title,
        subtitle: 'Site visit — gather scope for quote',
        quoteNumber: quoteIssued ? mockQuoteNumber(rand) : undefined,
        startMinutes: start,
        endMinutes: end,
        ...loc,
        clockStyle,
      }
    }
    case 'ooo': {
      const note = pick(rand, OOO_NOTES)
      return {
        id,
        type: 'ooo',
        customerName: 'Internal',
        appointmentName: note,
        subtitle: note,
        startMinutes: start,
        endMinutes: end,
        ...loc,
        clockStyle,
      }
    }
    case 'other':
      return {
        id,
        type: 'other',
        customerName: proj.customerName,
        appointmentName: proj.title,
        subtitle: 'General appointment',
        startMinutes: start,
        endMinutes: end,
        ...loc,
        clockStyle,
      }
  }
}

function clampIntervalToWindow(
  r: { start: number; end: number },
  wStart: number,
  wEnd: number,
): { start: number; end: number } | null {
  const s = Math.max(r.start, wStart)
  const e = Math.min(r.end, wEnd)
  if (e <= s) return null
  return { start: s, end: e }
}

/** Busy time that falls inside 8:00–18:00 (for scheduling solo work in-hours). */
function busyInBusinessHours(
  busy: { start: number; end: number }[],
): { start: number; end: number }[] {
  const parts: { start: number; end: number }[] = []
  for (const b of busy) {
    const c = clampIntervalToWindow(
      b,
      BUSINESS_DAY_START_MIN,
      BUSINESS_DAY_END_MIN,
    )
    if (c) parts.push(c)
  }
  return mergeIntervals(parts)
}

/** Keep appointment end at or before 6pm; shrink duration if needed. */
function fitDurationToBusinessEnd(
  start: number,
  requestedLen: number,
): number {
  const maxLen = BUSINESS_DAY_END_MIN - start
  if (maxLen < 30) return 0
  return Math.max(30, roundToQuarter(Math.min(requestedLen, maxLen)))
}

/** Same, but also respects a gap end (e.g. before next busy block). */
function fitDurationToGapAndBusinessEnd(
  start: number,
  requestedLen: number,
  gapEnd: number,
): number {
  const maxEnd = Math.min(gapEnd, BUSINESS_DAY_END_MIN)
  const maxLen = maxEnd - start
  if (maxLen < 30) return 0
  return Math.max(30, roundToQuarter(Math.min(requestedLen, maxLen)))
}

function mergeIntervals(
  ranges: { start: number; end: number }[],
): { start: number; end: number }[] {
  if (ranges.length === 0) return []
  const s = [...ranges].sort((a, b) => a.start - b.start)
  const acc: { start: number; end: number }[] = []
  let cur = s[0]!
  for (let i = 1; i < s.length; i++) {
    const r = s[i]!
    if (r.start <= cur.end) {
      cur = { start: cur.start, end: Math.max(cur.end, r.end) }
    } else {
      acc.push(cur)
      cur = r
    }
  }
  acc.push(cur)
  return acc
}

function invertIntervals(
  busy: { start: number; end: number }[],
  dayStart: number,
  dayEnd: number,
): { start: number; end: number }[] {
  const merged = mergeIntervals(busy)
  const free: { start: number; end: number }[] = []
  let cur = dayStart
  for (const b of merged) {
    if (b.start > cur) {
      free.push({ start: cur, end: Math.min(b.start, dayEnd) })
    }
    cur = Math.max(cur, b.end)
  }
  if (cur < dayEnd) {
    free.push({ start: cur, end: dayEnd })
  }
  return free.filter((f) => f.end - f.start >= 45)
}

/** Uniform start within [minStart, latestStart] (inclusive window). */
function pickStartInWindow(
  minStart: number,
  latestStart: number,
  rand: () => number,
): number {
  if (latestStart < minStart) {
    return roundToQuarter(minStart)
  }
  return roundToQuarter(minStart + rand() * (latestStart - minStart + 1e-6))
}

/**
 * Solo appointments during 8–6 only: free gaps are computed inside the business window,
 * and duration is capped so end ≤ 18:00 and ≤ gap end.
 */
function buildBusinessHourSoloAppointments(
  employee: Employee,
  busy: { start: number; end: number }[],
  rand: () => number,
  nextIndex: () => number,
): AppointmentBlock[] {
  const busyB = busyInBusinessHours(busy)
  const free = invertIntervals(
    busyB,
    BUSINESS_DAY_START_MIN,
    BUSINESS_DAY_END_MIN,
  )
  const out: AppointmentBlock[] = []

  for (const gap of free) {
    const wide = gap.end - gap.start > 240
    const maxInGap = wide ? 2 : 1
    let subCursor = gap.start
    let placed = 0
    let guard = 0

    while (placed < maxInGap && guard < 14 && subCursor < gap.end - 40) {
      guard++
      const type = pickAppointmentType(rand)
      const proj = pick(rand, PROJECTS)
      const requested = durationForType(type, proj, rand)

      const s0 = Math.max(subCursor, gap.start)
      let len = fitDurationToGapAndBusinessEnd(s0, requested, gap.end)
      if (len < 30) break

      const latestStart = Math.min(gap.end - len, BUSINESS_DAY_END_MIN - len)
      if (latestStart < s0) break

      const s = pickStartInWindow(s0, latestStart, rand)
      len = fitDurationToGapAndBusinessEnd(s, requested, gap.end)
      if (len < 30) break

      const end = s + len
      if (end > gap.end || end > BUSINESS_DAY_END_MIN) break

      out.push(
        makeAppointmentBlock(employee, nextIndex(), type, s, end, rand),
      )
      placed++
      subCursor = roundToQuarter(end + 25 + Math.floor(rand() * 55))
    }
  }

  return out
}

/** Optional one-off visit before 8am or after 6pm (rare). */
function maybeOutlierSoloAppointment(
  employee: Employee,
  busy: { start: number; end: number }[],
  rand: () => number,
  nextIndex: () => number,
): AppointmentBlock | null {
  if (rand() >= OUTLIER_SOLO_PROB) return null

  const merged = mergeIntervals(busy)
  const early = invertIntervals(merged, DAY_START_MIN, BUSINESS_DAY_START_MIN).filter(
    (g) => g.end - g.start >= 50,
  )
  const late = invertIntervals(merged, BUSINESS_DAY_END_MIN, DAY_END_MIN).filter(
    (g) => g.end - g.start >= 50,
  )
  const pool = rand() < 0.5 ? early : late
  if (pool.length === 0) return null

  const gap = pick(rand, pool)
  const type = pickAppointmentType(rand)
  const proj = pick(rand, PROJECTS)
  const requested = Math.min(durationForType(type, proj, rand), 120)
  const len = Math.max(
    30,
    roundToQuarter(Math.min(requested, gap.end - gap.start - 10)),
  )
  const latestStart = gap.end - len
  if (latestStart < gap.start) return null

  const s = pickStartInWindow(gap.start, latestStart, rand)
  const end = s + len
  return makeAppointmentBlock(employee, nextIndex(), type, s, end, rand)
}

function buildAppointmentsInFreeIntervals(
  employee: Employee,
  busy: { start: number; end: number }[],
  rand: () => number,
  nextIndex: () => number,
): AppointmentBlock[] {
  const core = buildBusinessHourSoloAppointments(
    employee,
    busy,
    rand,
    nextIndex,
  )
  const extra = maybeOutlierSoloAppointment(employee, busy, rand, nextIndex)
  return extra ? [...core, extra] : core
}

type SharedVisitSeed = {
  id: string
  startMinutes: number
  endMinutes: number
  crewIds: string[]
  type: AppointmentType
  project: Project
  location: { address: string; lat: number; lng: number }
}

function buildSharedVisitSeeds(dayKey: string): SharedVisitSeed[] {
  const randDay = mulberry32(hashSeed(`shared|${dayKey}`))
  const n = 1 + Math.floor(randDay() * 2)
  const seeds: SharedVisitSeed[] = []
  const used: { start: number; end: number }[] = []

  for (let i = 0; i < n; i++) {
    let placed = false
    for (let attempt = 0; attempt < 28 && !placed; attempt++) {
      const rawLen = roundToQuarter(90 + randDay() * 150)
      let start: number
      let effectiveLen = rawLen

      if (randDay() < 0.9) {
        const maxStart = BUSINESS_DAY_END_MIN - effectiveLen
        const lo = BUSINESS_DAY_START_MIN
        const span = Math.max(0, maxStart - lo)
        start = roundToQuarter(lo + randDay() * span)
      } else {
        /** Rare early start (before 8am); still ends by 6pm. */
        const latestStart = Math.min(
          BUSINESS_DAY_START_MIN - 15,
          BUSINESS_DAY_END_MIN - effectiveLen,
        )
        if (latestStart < DAY_START_MIN) continue
        start = roundToQuarter(DAY_START_MIN + randDay() * (latestStart - DAY_START_MIN))
        effectiveLen = fitDurationToBusinessEnd(start, rawLen)
        if (effectiveLen < 45) continue
      }

      const end = start + effectiveLen
      if (end > BUSINESS_DAY_END_MIN || start < DAY_START_MIN) continue
      if (end > DAY_END_MIN) continue

      const overlaps = used.some((u) => !(end <= u.start || start >= u.end))
      if (overlaps) continue

      used.push({ start, end })
      const crewSize = 2 + Math.floor(randDay() * 2)
      const crewIds = shuffle(EMPLOYEES, randDay)
        .slice(0, crewSize)
        .map((e) => e.id)
      const proj = pick(randDay, PROJECTS)
      const loc = pickLocation(randDay)
      const type = pickAppointmentType(randDay)

      seeds.push({
        id: `sv-${dayKey}-${i}`,
        startMinutes: start,
        endMinutes: end,
        crewIds,
        type,
        project: proj,
        location: loc,
      })
      placed = true
    }
  }

  return seeds
}

function makeSharedAppointmentBlock(
  employee: Employee,
  seed: SharedVisitSeed,
  rand: () => number,
): AppointmentBlock {
  const id = `${seed.id}-${employee.id}`
  const { project: proj, location: loc } = seed
  const clockStyle: 'geo' | 'manual' = rand() > 0.35 ? 'geo' : 'manual'
  const { startMinutes: start, endMinutes: end } = seed

  switch (seed.type) {
    case 'service': {
      const kind: 'job' | 'quote' = rand() > 0.42 ? 'job' : 'quote'
      const number =
        kind === 'job' ? proj.jobNumber : mockQuoteNumber(rand)
      return {
        id,
        sharedVisitId: seed.id,
        type: 'service',
        customerName: proj.customerName,
        appointmentName: proj.title,
        serviceAttach: { kind, number },
        startMinutes: start,
        endMinutes: end,
        ...loc,
        clockStyle,
      }
    }
    case 'estimate': {
      const quoteIssued = rand() < 0.42
      return {
        id,
        sharedVisitId: seed.id,
        type: 'estimate',
        customerName: proj.customerName,
        appointmentName: proj.title,
        subtitle: 'Site visit — crew scope / walkthrough',
        quoteNumber: quoteIssued ? mockQuoteNumber(rand) : undefined,
        startMinutes: start,
        endMinutes: end,
        ...loc,
        clockStyle,
      }
    }
    case 'ooo': {
      const note = pick(rand, OOO_NOTES)
      return {
        id,
        sharedVisitId: seed.id,
        type: 'ooo',
        customerName: 'Internal',
        appointmentName: note,
        subtitle: note,
        startMinutes: start,
        endMinutes: end,
        ...loc,
        clockStyle,
      }
    }
    case 'other':
      return {
        id,
        sharedVisitId: seed.id,
        type: 'other',
        customerName: proj.customerName,
        appointmentName: proj.title,
        subtitle: 'Crew appointment',
        startMinutes: start,
        endMinutes: end,
        ...loc,
        clockStyle,
      }
  }
}

/** One clock-in + clock-out per appointment; geo = on schedule, manual = drift. */
function buildClockEvents(
  appointments: AppointmentBlock[],
  rand: () => number,
): AppointmentClockEvent[] {
  const events: AppointmentClockEvent[] = []

  for (const a of appointments) {
    const { id, address, lat, lng, startMinutes, endMinutes, clockStyle } = a
    const source = clockStyle === 'geo' ? 'geo' : 'manual'

    let inAt: number
    let outAt: number

    if (clockStyle === 'geo') {
      inAt = startMinutes
      outAt = endMinutes
    } else {
      const inOffset = Math.floor(-28 + rand() * 48)
      const outOffset = Math.floor(-18 + rand() * 52)
      inAt = roundToQuarter(startMinutes + inOffset)
      outAt = roundToQuarter(endMinutes + outOffset)
      inAt = Math.max(DAY_START_MIN, Math.min(DAY_END_MIN, inAt))
      outAt = Math.max(DAY_START_MIN, Math.min(DAY_END_MIN, outAt))
      if (outAt <= inAt) {
        outAt = Math.min(DAY_END_MIN, inAt + 15)
      }
    }

    events.push(
      {
        id: `${id}-in`,
        appointmentId: id,
        kind: 'in',
        source,
        atMinutes: inAt,
        address,
        lat,
        lng,
      },
      {
        id: `${id}-out`,
        appointmentId: id,
        kind: 'out',
        source,
        atMinutes: outAt,
        address,
        lat,
        lng,
      },
    )
  }

  return events.sort((x, y) => x.atMinutes - y.atMinutes)
}

function buildDriveLegs(
  appointments: AppointmentBlock[],
  rand: () => number,
): DriveLeg[] {
  const sorted = [...appointments].sort(
    (a, b) => a.startMinutes - b.startMinutes,
  )
  const legs: DriveLeg[] = []
  for (let i = 0; i < sorted.length - 1; i++) {
    const a = sorted[i]!
    const b = sorted[i + 1]!
    const gapMin = b.startMinutes - a.endMinutes
    if (gapMin < 2) continue

    /** Road time must fit inside the timeline gap (rest is staging / break / shop). */
    const maxDrive = gapMin - 1
    const driveMinutes = Math.min(
      maxDrive,
      Math.max(
        5,
        Math.floor(6 + rand() * Math.min(40, Math.max(0, maxDrive - 6))),
      ),
    )
    /** ~32 mph average — miles follow drive time so the pair stays coherent. */
    const miles = Math.round(((driveMinutes / 60) * 32) * 10) / 10

    legs.push({
      id: `${a.id}-drive-${b.id}`,
      afterAppointmentId: a.id,
      beforeAppointmentId: b.id,
      gapStartMinutes: a.endMinutes,
      gapEndMinutes: b.startMinutes,
      driveMinutes,
      miles,
    })
  }
  return legs
}

/** Known project titles — when these land consecutive, add realistic drive time between them. */
const TITLE_RETAINING_WALL = 'Retaining wall cap'
const TITLE_SHRUB_SCULPT = 'Shrub sculpt & fertilize'
const MIN_GAP_RETAINING_TO_SHRUB_MIN = 48

function isRetainingShrubConsecutivePair(
  a: AppointmentBlock,
  b: AppointmentBlock,
): boolean {
  const x = a.appointmentName?.trim()
  const y = b.appointmentName?.trim()
  if (!x || !y) return false
  return (
    (x === TITLE_RETAINING_WALL && y === TITLE_SHRUB_SCULPT) ||
    (x === TITLE_SHRUB_SCULPT && y === TITLE_RETAINING_WALL)
  )
}

/** Ensure at least ~{MIN_GAP} between retaining wall / shrub sculpt when adjacent. */
function applyRetainingShrubDriveGap(blocks: AppointmentBlock[]): void {
  for (let i = 0; i < blocks.length - 1; i++) {
    const a = blocks[i]!
    const b = blocks[i + 1]!
    if (!isRetainingShrubConsecutivePair(a, b)) continue
    const gap = b.startMinutes - a.endMinutes
    if (gap >= MIN_GAP_RETAINING_TO_SHRUB_MIN) continue

    const duration = Math.max(30, b.endMinutes - b.startMinutes)
    let start = a.endMinutes + MIN_GAP_RETAINING_TO_SHRUB_MIN
    start = roundToQuarter(start)
    let end = start + duration
    if (end > DAY_END_MIN) {
      end = DAY_END_MIN
      start = roundToQuarter(Math.max(a.endMinutes + MIN_GAP_RETAINING_TO_SHRUB_MIN, end - duration))
    }
    b.startMinutes = start
    b.endMinutes = Math.max(start + 30, roundToQuarter(end))
  }
}

/** Push later appointments forward if they overlap after edits. */
function fixSequentialOverlaps(blocks: AppointmentBlock[]): void {
  for (let i = 0; i < blocks.length - 1; i++) {
    const a = blocks[i]!
    const b = blocks[i + 1]!
    if (b.startMinutes >= a.endMinutes) continue
    const duration = Math.max(30, b.endMinutes - b.startMinutes)
    b.startMinutes = roundToQuarter(a.endMinutes + 8)
    b.endMinutes = roundToQuarter(Math.min(DAY_END_MIN, b.startMinutes + duration))
  }
}

/** Minimum minutes between back-to-back non-OOO visits so every leg can show drive time. */
const MIN_GAP_NON_OOO_DRIVE_MIN = 10

/** When two consecutive appointments are both not OOO, leave at least MIN_GAP_NON_OOO_DRIVE_MIN between them. */
function ensureMinDriveGapNonOoo(blocks: AppointmentBlock[]): void {
  blocks.sort((a, b) => a.startMinutes - b.startMinutes)
  for (let i = 0; i < blocks.length - 1; i++) {
    const a = blocks[i]!
    const b = blocks[i + 1]!
    if (a.type === 'ooo' || b.type === 'ooo') continue

    const gap = b.startMinutes - a.endMinutes
    if (gap >= MIN_GAP_NON_OOO_DRIVE_MIN) continue

    const dur = Math.max(30, b.endMinutes - b.startMinutes)
    let newStart = roundToQuarter(a.endMinutes + MIN_GAP_NON_OOO_DRIVE_MIN)
    let newEnd = roundToQuarter(newStart + dur)
    if (newEnd > DAY_END_MIN) {
      newEnd = DAY_END_MIN
      newStart = roundToQuarter(Math.max(a.endMinutes + MIN_GAP_NON_OOO_DRIVE_MIN, newEnd - dur))
    }
    if (newEnd - newStart < 30) continue
    b.startMinutes = newStart
    b.endMinutes = newEnd
  }
}

function normalizeConsecutiveDriveGaps(appointments: AppointmentBlock[]): AppointmentBlock[] {
  const blocks = [...appointments]
    .map((x) => ({ ...x }))
    .sort((x, y) => x.startMinutes - y.startMinutes)

  applyRetainingShrubDriveGap(blocks)
  for (let p = 0; p < 8; p++) {
    fixSequentialOverlaps(blocks)
  }
  for (let p = 0; p < 10; p++) {
    ensureMinDriveGapNonOoo(blocks)
    fixSequentialOverlaps(blocks)
  }

  return blocks
}

export function buildScheduleForDay(day: Date): EmployeeDaySchedule[] {
  const key = `${day.getFullYear()}-${day.getMonth()}-${day.getDate()}`
  const sharedSeeds = buildSharedVisitSeeds(key)
  return EMPLOYEES.map((emp) => scheduleForEmployee(emp, key, sharedSeeds))
}

function scheduleForEmployee(
  employee: Employee,
  dayKey: string,
  sharedSeeds: SharedVisitSeed[],
): EmployeeDaySchedule {
  const rand = mulberry32(hashSeed(`${employee.id}|${dayKey}`))

  const sharedBlocks: AppointmentBlock[] = []
  for (const seed of sharedSeeds) {
    if (!seed.crewIds.includes(employee.id)) continue
    sharedBlocks.push(makeSharedAppointmentBlock(employee, seed, rand))
  }

  const busy = sharedBlocks.map((b) => ({
    start: b.startMinutes,
    end: b.endMinutes,
  }))

  let soloCounter = 0
  const nextIndex = () => {
    const i = soloCounter
    soloCounter++
    return i
  }

  const solo = buildAppointmentsInFreeIntervals(employee, busy, rand, nextIndex)

  const appointments = normalizeConsecutiveDriveGaps([
    ...sharedBlocks,
    ...solo,
  ])

  const clockEvents = buildClockEvents(appointments, rand)
  const driveLegs = buildDriveLegs(appointments, rand)

  const totalWorkMinutes = appointments.reduce((acc, p) => {
    if (p.type === 'ooo') return acc
    return acc + (p.endMinutes - p.startMinutes)
  }, 0)

  return { employee, appointments, clockEvents, driveLegs, totalWorkMinutes }
}
