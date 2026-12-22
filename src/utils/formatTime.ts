// "19:00" → "7 PM", "19:30" → "7:30 PM", "00:00" → "midnight"
export function formatTime(t: string): string {
  if (t === '00:00') return 'midnight'
  const [h, m] = t.split(':').map(Number)
  const suffix = h >= 12 ? 'PM' : 'AM'
  const hour = h % 12 || 12
  return m === 0 ? `${hour} ${suffix}` : `${hour}:${String(m).padStart(2, '0')} ${suffix}`
}
