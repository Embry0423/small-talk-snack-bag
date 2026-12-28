import { pad2 } from './date'

function escapeIcsText(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;')
}

/**
 * Generates an RFC 5545 .ics daily 5-minute reminder event with app URL
 * that imports cleanly into Apple Calendar, Android Calendar, and Google Calendar.
 */
export function buildDailyReminderIcs(reminderTime = '21:00', appUrl?: string): string {
  const [hourStr, minuteStr] = reminderTime.split(':')
  const hour = Math.min(23, Math.max(0, Number(hourStr) || 21))
  const minute = Math.min(59, Math.max(0, Number(minuteStr) || 0))

  const now = new Date()
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hour, minute, 0)
  // If today's reminder time has already passed, start tomorrow
  if (start.getTime() < now.getTime()) {
    start.setDate(start.getDate() + 1)
  }

  const end = new Date(start.getTime() + 5 * 60 * 1000)

  const fmtLocal = (d: Date) =>
    `${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}T${pad2(d.getHours())}${pad2(d.getMinutes())}00`

  const fmtUtc = (d: Date) =>
    `${d.getUTCFullYear()}${pad2(d.getUTCMonth() + 1)}${pad2(d.getUTCDate())}T${pad2(d.getUTCHours())}${pad2(d.getUTCMinutes())}${pad2(d.getUTCSeconds())}Z`

  const url =
    appUrl ||
    (typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}`
      : 'https://embry0423.github.io/small-talk-snack-bag/')
  const description = `花 3 分钟随手投喂 1 个表达，或者随便聊 2 句（听首歌点个保底卡也很棒）。\n打开零食袋：${url}`
  const uid = `small-talk-snack-bag-daily-${Date.now()}@snackbag.local`

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Small Talk Snack Bag//Daily Reminder//CN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:Small Talk 零食袋',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${fmtUtc(now)}`,
    `DTSTART:${fmtLocal(start)}`,
    `DTEND:${fmtLocal(end)}`,
    'RRULE:FREQ=DAILY',
    `SUMMARY:${escapeIcsText('Small Talk 零食袋 · 3分钟轻打卡')}`,
    `DESCRIPTION:${escapeIcsText(description)}`,
    `URL:${url}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeIcsText('来零食袋随手攒一个表达，或听首歌保底打卡吧')}`,
    'TRIGGER:PT0M',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ]

  return `${lines.join('\r\n')}\r\n`
}

export function downloadDailyReminderIcs(reminderTime = '21:00'): void {
  const icsContent = buildDailyReminderIcs(reminderTime)
  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'small-talk-daily-reminder.ics'
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}
