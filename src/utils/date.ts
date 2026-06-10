export function formatDateTime(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date
  return d.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function formatDate(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date
  return d.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
}

export function formatTime(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date
  return d.toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function startOfDay(date: Date): Date {
  const d = new Date(date)
  d.setHours(0, 0, 0, 0)
  return d
}

export function endOfDay(date: Date): Date {
  const d = new Date(date)
  d.setHours(23, 59, 59, 999)
  return d
}

export function startOfWeek(date: Date, weekStart = 1): Date {
  const d = new Date(date)
  const day = d.getDay()
  const diff = (day < weekStart ? 7 : 0) + day - weekStart
  d.setDate(d.getDate() - diff)
  d.setHours(0, 0, 0, 0)
  return d
}

export function endOfWeek(date: Date, weekStart = 1): Date {
  const d = startOfWeek(date, weekStart)
  d.setDate(d.getDate() + 6)
  d.setHours(23, 59, 59, 999)
  return d
}

export function startOfMonth(date: Date): Date {
  const d = new Date(date)
  d.setDate(1)
  d.setHours(0, 0, 0, 0)
  return d
}

export function endOfMonth(date: Date): Date {
  const d = new Date(date)
  d.setMonth(d.getMonth() + 1)
  d.setDate(0)
  d.setHours(23, 59, 59, 999)
  return d
}

export function addDays(date: Date, days: number): Date {
  const d = new Date(date)
  d.setDate(d.getDate() + days)
  return d
}

export function addHours(date: Date, hours: number): Date {
  const d = new Date(date)
  d.setHours(d.getHours() + hours)
  return d
}

export function addWeeks(date: Date, weeks: number): Date {
  return addDays(date, weeks * 7)
}

export function addMonths(date: Date, months: number): Date {
  const d = new Date(date)
  d.setMonth(d.getMonth() + months)
  return d
}

export function isSameDay(d1: Date | string, d2: Date | string): boolean {
  const date1 = typeof d1 === 'string' ? new Date(d1) : d1
  const date2 = typeof d2 === 'string' ? new Date(d2) : d2
  return (
    date1.getFullYear() === date2.getFullYear() &&
    date1.getMonth() === date2.getMonth() &&
    date1.getDate() === date2.getDate()
  )
}

export function isToday(date: Date | string): boolean {
  return isSameDay(date, new Date())
}

export function getMonthDays(date: Date): Date[] {
  const start = startOfMonth(date)
  const end = endOfMonth(date)
  const days: Date[] = []

  const startDay = start.getDay() || 7
  for (let i = startDay - 1; i > 0; i--) {
    days.push(addDays(start, -i))
  }

  let current = new Date(start)
  while (current <= end) {
    days.push(new Date(current))
    current = addDays(current, 1)
  }

  while (days.length % 7 !== 0) {
    days.push(new Date(current))
    current = addDays(current, 1)
  }

  return days
}

export function getWeekDays(date: Date, weekStart = 1): Date[] {
  const start = startOfWeek(date, weekStart)
  const days: Date[] = []
  for (let i = 0; i < 7; i++) {
    days.push(addDays(start, i))
  }
  return days
}

export function getDayHours(): number[] {
  const hours: number[] = []
  for (let i = 0; i < 24; i++) {
    hours.push(i)
  }
  return hours
}

export function getHourMinutes(): number[] {
  return [0, 15, 30, 45]
}

export function isTimeOverlap(
  start1: Date | string,
  end1: Date | string,
  start2: Date | string,
  end2: Date | string,
): boolean {
  const s1 = typeof start1 === 'string' ? new Date(start1).getTime() : start1.getTime()
  const e1 = typeof end1 === 'string' ? new Date(end1).getTime() : end1.getTime()
  const s2 = typeof start2 === 'string' ? new Date(start2).getTime() : start2.getTime()
  const e2 = typeof end2 === 'string' ? new Date(end2).getTime() : end2.getTime()

  return s1 < e2 && s2 < e1
}

export function getRelativeTime(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date
  const now = new Date()
  const diff = now.getTime() - d.getTime()

  const minute = 60 * 1000
  const hour = 60 * minute
  const day = 24 * hour

  if (diff < minute) {
    return '刚刚'
  } else if (diff < hour) {
    return `${Math.floor(diff / minute)}分钟前`
  } else if (diff < day) {
    return `${Math.floor(diff / hour)}小时前`
  } else if (diff < 7 * day) {
    return `${Math.floor(diff / day)}天前`
  } else {
    return formatDate(d)
  }
}

export function getDuration(start: Date | string, end: Date | string): string {
  const s = typeof start === 'string' ? new Date(start) : start
  const e = typeof end === 'string' ? new Date(end) : end
  const diff = e.getTime() - s.getTime()

  const hours = Math.floor(diff / (1000 * 60 * 60))
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))

  if (hours > 0 && minutes > 0) {
    return `${hours}小时${minutes}分钟`
  } else if (hours > 0) {
    return `${hours}小时`
  } else {
    return `${minutes}分钟`
  }
}
