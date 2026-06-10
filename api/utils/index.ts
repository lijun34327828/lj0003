import crypto from 'crypto'

export function generateId(prefix = 'id'): string {
  const random = crypto.randomBytes(8).toString('hex')
  return `${prefix}-${Date.now()}-${random}`
}

export function generateShortId(): string {
  return crypto.randomBytes(6).toString('hex')
}

export function successResponse<T = any>(data?: T, message?: string) {
  return {
    success: true,
    data,
    message,
  }
}

export function errorResponse(error: string, statusCode = 400) {
  return {
    success: false,
    error,
    statusCode,
  }
}

export function paginate<T>(
  items: T[],
  page: number,
  pageSize: number,
) {
  const total = items.length
  const totalPages = Math.ceil(total / pageSize)
  const start = (page - 1) * pageSize
  const end = start + pageSize

  return {
    items: items.slice(start, end),
    total,
    page,
    pageSize,
    totalPages,
  }
}

export function formatDate(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date
  return d.toISOString()
}

export function isSameDay(d1: Date, d2: Date): boolean {
  return (
    d1.getFullYear() === d2.getFullYear() &&
    d1.getMonth() === d2.getMonth() &&
    d1.getDate() === d2.getDate()
  )
}

export function addDays(date: Date, days: number): Date {
  const result = new Date(date)
  result.setDate(result.getDate() + days)
  return result
}

export function addWeeks(date: Date, weeks: number): Date {
  return addDays(date, weeks * 7)
}

export function addMonths(date: Date, months: number): Date {
  const result = new Date(date)
  result.setMonth(result.getMonth() + months)
  return result
}

export function addYears(date: Date, years: number): Date {
  const result = new Date(date)
  result.setFullYear(result.getFullYear() + years)
  return result
}

export function startOfDay(date: Date): Date {
  const result = new Date(date)
  result.setHours(0, 0, 0, 0)
  return result
}

export function endOfDay(date: Date): Date {
  const result = new Date(date)
  result.setHours(23, 59, 59, 999)
  return result
}

export function startOfMonth(date: Date): Date {
  const result = new Date(date)
  result.setDate(1)
  result.setHours(0, 0, 0, 0)
  return result
}

export function endOfMonth(date: Date): Date {
  const result = new Date(date)
  result.setMonth(result.getMonth() + 1)
  result.setDate(0)
  result.setHours(23, 59, 59, 999)
  return result
}

export function getDaysInMonth(date: Date): number {
  return endOfMonth(date).getDate()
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
