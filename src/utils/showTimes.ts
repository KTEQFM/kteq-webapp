import { formatTime } from './formatTime'

// Turns a show's schedule blocks into the shortest true description of when
// it's on, such as "Every day: 3 PM–7 PM and 9 PM–1 PM overnight".

export interface WeekBlock {
  day: number // 0 is Sunday
  startTime: string // "15:00"
  endTime: string // "00:00" means midnight at the end of the day
}

export interface ShowTime {
  days: string
  times: string
}

const DAY = 24 * 60
const WEEK = 7 * DAY
const NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

const toMinutes = (t: string) => {
  const [h, m] = t.split(':').map(Number)
  return h * 60 + m
}
const toClock = (minutes: number) => {
  const m = minutes % DAY
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
}
const toTime = (minutes: number) => formatTime(toClock(minutes))

function joinList(items: string[]): string {
  if (items.length < 3) return items.join(' and ')
  return `${items.slice(0, -1).join(', ')}, and ${items[items.length - 1]}`
}

function nameDays(days: number[]): string {
  const set = new Set(days)
  if (set.size === 7) return 'Every day'
  if (set.size === 5 && !set.has(0) && !set.has(6)) return 'Weekdays'
  if (set.size === 2 && set.has(0) && set.has(6)) return 'Weekends'
  // Runs of three or more days become a range. Weeks start on Monday here, so
  // Friday through Sunday stays together.
  const order = [1, 2, 3, 4, 5, 6, 0].filter((d) => set.has(d))
  const runs: number[][] = []
  for (const d of order) {
    const run = runs[runs.length - 1]
    if (run && (run[run.length - 1] + 1) % 7 === d) run.push(d)
    else runs.push([d])
  }
  return joinList(
    runs.flatMap((r) => (r.length > 2 ? [`${NAMES[r[0]]}–${NAMES[r[r.length - 1]]}`] : r.map((d) => NAMES[d])))
  )
}

// Puts the week on one long line of minutes and joins blocks that touch, so a
// show that runs past midnight counts as one block
function joinBlocks(blocks: WeekBlock[]): { start: number; end: number }[] {
  const spans = blocks
    .map(({ day, startTime, endTime }) => {
      const start = day * DAY + toMinutes(startTime)
      let end = day * DAY + toMinutes(endTime)
      if (end <= start) end += DAY
      return { start, end }
    })
    .sort((a, b) => a.start - b.start)

  const joined: { start: number; end: number }[] = []
  for (const span of spans) {
    const last = joined[joined.length - 1]
    if (last && span.start <= last.end) last.end = Math.max(last.end, span.end)
    else joined.push({ ...span })
  }
  // Saturday night can run into Sunday morning
  if (joined.length > 1 && joined[joined.length - 1].end >= joined[0].start + WEEK) {
    const first = joined.shift()!
    const last = joined[joined.length - 1]
    last.end = Math.max(last.end, first.end + WEEK)
  }
  return joined
}

// When did the show that's on right now start, and when does it really end?
// Empty strings mean it's on around the clock.
export function currentRun(blocks: WeekBlock[], day: number, time: string): { startTime: string; endTime: string } {
  const now = day * DAY + toMinutes(time)
  const run = joinBlocks(blocks).find(
    ({ start, end }) => (now >= start && now < end) || (now + WEEK >= start && now + WEEK < end)
  )
  if (!run || run.end - run.start >= WEEK) return { startTime: '', endTime: '' }
  return { startTime: toClock(run.start), endTime: toClock(run.end) }
}

export function describeShowTimes(blocks: WeekBlock[]): ShowTime[] {
  const joined = joinBlocks(blocks)
  if (joined.some((s) => s.end - s.start >= WEEK)) return [{ days: 'Every day', times: 'Around the clock' }]

  // Which days does each time slot happen on?
  const byTime = new Map<string, { start: number; days: number[] }>()
  for (const { start, end } of joined) {
    const from = start % DAY
    const length = end - start
    const overnight = from + length > DAY
    const label =
      length === DAY && from === 0
        ? 'All day'
        : length >= DAY
        ? `${toTime(from)}–${toTime(end)} ${NAMES[Math.floor(end / DAY) % 7]}`
        : `${toTime(from)}–${toTime(end)}${overnight ? ' overnight' : ''}`
    const slot = byTime.get(label) ?? { start: from, days: [] }
    slot.days.push(Math.floor(start / DAY) % 7)
    byTime.set(label, slot)
  }

  // Then put slots that share the same days on one line
  const byDays = new Map<string, { days: number[]; times: string[] }>()
  for (const [label, { days }] of [...byTime].sort((a, b) => a[1].start - b[1].start)) {
    const key = [...days].sort().join()
    const line = byDays.get(key) ?? { days, times: [] }
    line.times.push(label)
    byDays.set(key, line)
  }
  const firstDay = (days: number[]) => Math.min(...days.map((d) => (d + 6) % 7))
  return [...byDays.values()]
    .sort((a, b) => firstDay(a.days) - firstDay(b.days))
    .map(({ days, times }) => ({ days: nameDays(days), times: joinList(times) }))
}
