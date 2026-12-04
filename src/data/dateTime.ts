function pad(value: number) {
  return String(value).padStart(2, '0')
}

export function localDateTimeToIso(value: string): string | null {
  if (!value) return null

  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value)
  if (!match) throw new Error('Enter a valid local date and time.')

  const [, yearText, monthText, dayText, hourText, minuteText] = match
  const year = Number(yearText)
  const month = Number(monthText)
  const day = Number(dayText)
  const hour = Number(hourText)
  const minute = Number(minuteText)
  const date = new Date(year, month - 1, day, hour, minute, 0, 0)

  if (
    Number.isNaN(date.getTime()) ||
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day ||
    date.getHours() !== hour ||
    date.getMinutes() !== minute
  ) {
    throw new Error('Enter a valid local date and time.')
  }

  return date.toISOString()
}

export function isoToLocalDateTimeValue(value: string | null): string {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export function formatLocalDateTime(value: string | null): string | null {
  if (!value) return null
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return null
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

// ORBIT uses JST regardless of the device's current timezone.
export function jstDateTimeToIso(value:string):string|null {
  if(!value)return null
  if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value))throw new Error('Invalid JST date and time')
  const ms=Date.parse(value+':00+09:00')
  if(!Number.isFinite(ms)||new Date(ms+9*3600000).toISOString().slice(0,16)!==value)throw new Error('Invalid JST date and time')
  return new Date(ms).toISOString()
}
export function isoToJstDateTimeValue(value:string|null):string {
  if(!value)return ''
  const ms=Date.parse(value)
  return Number.isFinite(ms)?new Date(ms+9*3600000).toISOString().slice(0,16):''
}
