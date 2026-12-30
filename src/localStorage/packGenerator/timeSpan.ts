/** The format stores durations as hh:mm:ss, fractions of a second are not allowed */
export function formatTimeSpan(seconds: number) {
  const whole = Math.max(Math.round(seconds), 1)
  return [Math.floor(whole / 3600), Math.floor(whole / 60) % 60, whole % 60]
    .map(value => String(value).padStart(2, '0'))
    .join(':')
}

export function parseTimeSpan(value: string | undefined) {
  const match = value?.match(/^(\d+):(\d+):(\d+(?:\.\d+)?)$/)
  if (!match) return undefined
  const [hours, minutes, seconds] = match.slice(1).map(Number)
  return (hours * 60 + minutes) * 60 + seconds || undefined
}
