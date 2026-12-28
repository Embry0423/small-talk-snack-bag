export function pad2(num: number): string {
  return String(num).padStart(2, '0')
}

export function formatDateKey(year: number, monthIndex: number, day: number): string {
  return `${year}-${pad2(monthIndex + 1)}-${pad2(day)}`
}

export function toDateKey(date: Date): string {
  return formatDateKey(date.getFullYear(), date.getMonth(), date.getDate())
}

export function getTodayKey(): string {
  return toDateKey(new Date())
}

export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number)
  return new Date(y, (m || 1) - 1, d || 1)
}

export function offsetDateKey(daysOffset: number, baseDate = new Date()): string {
  const copy = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate())
  copy.setDate(copy.getDate() + daysOffset)
  return toDateKey(copy)
}

export function getMonthPrefix(year: number, monthIndex: number): string {
  return `${year}-${pad2(monthIndex + 1)}`
}

export function formatMonthTitle(year: number, monthIndex: number): string {
  return `${year}年${monthIndex + 1}月`
}

export function formatFriendlyDate(dateKey: string): string {
  const today = getTodayKey()
  if (dateKey === today) return '今天'
  if (dateKey === offsetDateKey(-1)) return '昨天'
  const date = parseDateKey(dateKey)
  const now = new Date()
  if (date.getFullYear() === now.getFullYear()) {
    return `${date.getMonth() + 1}月${date.getDate()}日`
  }
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日`
}

export function formatFullChineseDate(dateKey: string): string {
  const date = parseDateKey(dateKey)
  const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
  return `${date.getMonth() + 1}月${date.getDate()}日 ${weekdays[date.getDay()]}`
}

export function isPastDate(dateKey: string): boolean {
  return dateKey < getTodayKey()
}

export function isFutureDate(dateKey: string): boolean {
  return dateKey > getTodayKey()
}

export interface CalendarCell {
  dateKey: string | null
  day: number | null
}

/**
 * Builds a Monday-first calendar grid (Mon..Sun) for the given year & 0-indexed month.
 */
export function buildMonthGrid(year: number, monthIndex: number): CalendarCell[] {
  const firstDay = new Date(year, monthIndex, 1)
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate()
  // Convert JS Sun=0..Sat=6 into Mon=0..Sun=6
  const startOffset = (firstDay.getDay() + 6) % 7

  const cells: CalendarCell[] = []
  for (let i = 0; i < startOffset; i++) {
    cells.push({ dateKey: null, day: null })
  }
  for (let day = 1; day <= daysInMonth; day++) {
    cells.push({
      dateKey: formatDateKey(year, monthIndex, day),
      day,
    })
  }
  while (cells.length % 7 !== 0) {
    cells.push({ dateKey: null, day: null })
  }
  return cells
}
