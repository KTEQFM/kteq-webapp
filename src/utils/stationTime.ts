// The schedule is written in Rapid City time, so "what's on now" has to use
// Rapid City's clock, wherever the visitor is.
const clock = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Denver',
  weekday: 'short',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export function stationNow(now = new Date()): { day: number; time: string } {
  const part = Object.fromEntries(clock.formatToParts(now).map((p) => [p.type, p.value]))
  return { day: WEEKDAYS.indexOf(part.weekday), time: `${part.hour}:${part.minute}` }
}

// " MT" for visitors whose clock doesn't match Rapid City's, so "until 3 PM"
// makes sense when it's already 4:30 where they are. Empty for everyone else.
export function zoneNote(): string {
  const now = new Date()
  const local = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
  return local === stationNow(now).time ? '' : ' MT'
}
