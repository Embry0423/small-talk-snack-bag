import type { ApiConfig, AppBackup, CheckInMethod, CheckInRecord, SnackCard } from '../types'
import { formatDateKey, getTodayKey } from './date'

const CARDS_KEY = 'stsb_cards_v1'
const CHECKINS_KEY = 'stsb_checkins_v1'
const CONFIG_KEY = 'stsb_config_v1'
const SEEDED_KEY = 'stsb_seeded_v1'

export const DEFAULT_API_CONFIG: ApiConfig = {
  provider: 'gemini',
  apiKey: '',
  baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
  model: 'gemini-2.5-flash',
  reminderTime: '21:00',
}

export function createDemoSeed(): {
  cards: SnackCard[]
  checkIns: Record<string, CheckInRecord>
} {
  const now = new Date()
  const year = now.getFullYear()
  const month = now.getMonth()
  const todayDay = now.getDate()

  // Previous month coordinates
  const prevDate = new Date(year, month - 1, 1)
  const prevYear = prevDate.getFullYear()
  const prevMonth = prevDate.getMonth()
  const prevDaysInMonth = new Date(prevYear, prevMonth + 1, 0).getDate()

  const pickPrev = (day: number) =>
    formatDateKey(prevYear, prevMonth, Math.min(Math.max(1, day), prevDaysInMonth))

  // Gather past days in current month (always leaving today ready to light up!)
  const curPastDays: number[] = []
  if (todayDay > 1) {
    const candidates = [
      Math.max(1, todayDay - 1),
      Math.max(1, todayDay - 3),
      Math.max(1, todayDay - 6),
      Math.max(1, todayDay - 9),
      Math.max(1, todayDay - 13),
      Math.max(1, todayDay - 17),
      Math.max(1, todayDay - 21),
    ]
    for (const d of candidates) {
      if (d < todayDay && !curPastDays.includes(d)) {
        curPastDays.push(d)
      }
    }
  }

  const d0 = curPastDays[0] ? formatDateKey(year, month, curPastDays[0]) : pickPrev(prevDaysInMonth)
  const d1 = curPastDays[1] ? formatDateKey(year, month, curPastDays[1]) : pickPrev(prevDaysInMonth - 2)
  const d2 = curPastDays[2] ? formatDateKey(year, month, curPastDays[2]) : pickPrev(prevDaysInMonth - 5)
  const d3 = curPastDays[3] ? formatDateKey(year, month, curPastDays[3]) : pickPrev(prevDaysInMonth - 8)
  const p1 = pickPrev(25)
  const p2 = pickPrev(18)
  const p3 = pickPrev(11)
  const p4 = pickPrev(5)

  const cards: SnackCard[] = [
    {
      id: 'demo-card-1',
      phrase: 'hit the spot',
      example: 'This iced oat latte really hit the spot after that morning rush.',
      scenario: '形容食物或饮品特别解馋合胃口',
      date: d0,
      createdAt: `${d0}T12:20:00`,
      mastered: false,
      rawInput: '刚听到 hit the spot 形容食物特别合胃口',
    },
    {
      id: 'demo-card-2',
      phrase: 'play it by ear',
      example: "We don't have to lock in dinner plans—let's just play it by ear.",
      scenario: '先不定死计划，到时看情况再说',
      date: d1,
      createdAt: `${d1}T19:15:00`,
      mastered: false,
      rawInput: 'play it by ear 临时看情况决定',
    },
    {
      id: 'demo-card-3',
      phrase: 'on the same page',
      example: "Let's do a quick two-minute sync just to make sure we're on the same page.",
      scenario: '开会或聊天确认双方达成共识',
      date: d2,
      createdAt: `${d2}T10:05:00`,
      mastered: false,
      rawInput: '和老外对齐进度说 on the same page',
    },
    {
      id: 'demo-card-4',
      phrase: 'call it a day',
      example: "We've made solid progress here—let's call it a day and pick up tomorrow.",
      scenario: '结束一天工作或轻松说今天先到这',
      date: d3,
      createdAt: `${d3}T18:10:00`,
      mastered: false,
      rawInput: '下班收工可以说 call it a day',
    },
    {
      id: 'demo-card-5',
      phrase: 'that makes two of us',
      example: 'Still running on coffee this Monday? Yeah, that makes two of us.',
      scenario: '轻松附和对方表示“我也是”',
      date: p1,
      createdAt: `${p1}T09:40:00`,
      mastered: false,
      rawInput: '附和别人我也是 that makes two of us',
    },
    {
      id: 'demo-card-6',
      phrase: 'grab a quick bite',
      example: 'Do you have twenty minutes to grab a quick bite before the next session?',
      scenario: '约同事或朋友随便快速吃点东西',
      date: p2,
      createdAt: `${p2}T12:10:00`,
      mastered: true,
      rawInput: '约人随便吃口饭 grab a quick bite',
    },
    {
      id: 'demo-card-7',
      phrase: 'bear with me',
      example: 'Bear with me for a second while I share my screen.',
      scenario: '线上会议礼貌请对方稍等片刻',
      date: p3,
      createdAt: `${p3}T15:30:00`,
      mastered: true,
      rawInput: '请对方稍等一下 bear with me',
    },
  ]

  const checkIns: Record<string, CheckInRecord> = {}
  const addSeedCheckIn = (date: string, methods: CheckInMethod[]) => {
    if (date >= getTodayKey()) return
    const existing = checkIns[date]
    const merged = existing
      ? Array.from(new Set([...existing.methods, ...methods]))
      : methods
    checkIns[date] = {
      date,
      methods: merged,
      updatedAt: `${date}T20:00:00`,
    }
  }

  addSeedCheckIn(d0, ['feed', 'chat'])
  addSeedCheckIn(d1, ['feed'])
  addSeedCheckIn(d2, ['feed', 'chat'])
  addSeedCheckIn(d3, ['feed'])
  if (curPastDays[4]) addSeedCheckIn(formatDateKey(year, month, curPastDays[4]), ['music'])
  if (curPastDays[5]) addSeedCheckIn(formatDateKey(year, month, curPastDays[5]), ['chat'])
  if (curPastDays[6]) addSeedCheckIn(formatDateKey(year, month, curPastDays[6]), ['music'])

  // Previous month history so switching months immediately showcases long-term archive
  addSeedCheckIn(p1, ['feed', 'chat'])
  addSeedCheckIn(p2, ['feed'])
  addSeedCheckIn(p3, ['feed', 'music'])
  addSeedCheckIn(p4, ['music'])
  addSeedCheckIn(pickPrev(28), ['chat'])
  addSeedCheckIn(pickPrev(14), ['music'])

  return { cards, checkIns }
}

export function loadInitialData(): {
  cards: SnackCard[]
  checkIns: Record<string, CheckInRecord>
  apiConfig: ApiConfig
} {
  try {
    const rawConfig = localStorage.getItem(CONFIG_KEY)
    const apiConfig: ApiConfig = rawConfig
      ? { ...DEFAULT_API_CONFIG, ...JSON.parse(rawConfig) }
      : { ...DEFAULT_API_CONFIG }

    const seeded = localStorage.getItem(SEEDED_KEY)
    const rawCards = localStorage.getItem(CARDS_KEY)
    const rawCheckIns = localStorage.getItem(CHECKINS_KEY)

    if (!seeded && !rawCards && !rawCheckIns) {
      const demo = createDemoSeed()
      localStorage.setItem(CARDS_KEY, JSON.stringify(demo.cards))
      localStorage.setItem(CHECKINS_KEY, JSON.stringify(demo.checkIns))
      localStorage.setItem(SEEDED_KEY, '1')
      return { ...demo, apiConfig }
    }

    const cards: SnackCard[] = rawCards ? JSON.parse(rawCards) : []
    const checkIns: Record<string, CheckInRecord> = rawCheckIns ? JSON.parse(rawCheckIns) : {}
    return { cards, checkIns, apiConfig }
  } catch {
    const demo = createDemoSeed()
    return { ...demo, apiConfig: { ...DEFAULT_API_CONFIG } }
  }
}

export function saveCards(cards: SnackCard[]): void {
  localStorage.setItem(CARDS_KEY, JSON.stringify(cards))
  localStorage.setItem(SEEDED_KEY, '1')
}

export function saveCheckIns(checkIns: Record<string, CheckInRecord>): void {
  localStorage.setItem(CHECKINS_KEY, JSON.stringify(checkIns))
  localStorage.setItem(SEEDED_KEY, '1')
}

export function saveApiConfig(config: ApiConfig): void {
  localStorage.setItem(CONFIG_KEY, JSON.stringify(config))
}

export function exportBackupFile(
  cards: SnackCard[],
  checkIns: Record<string, CheckInRecord>,
  apiConfig: ApiConfig
): void {
  const payload: AppBackup = {
    version: 1,
    exportedAt: new Date().toISOString(),
    cards,
    checkIns,
    apiConfig: {
      provider: apiConfig.provider,
      baseUrl: apiConfig.baseUrl,
      model: apiConfig.model,
      reminderTime: apiConfig.reminderTime,
      // Intentionally omit apiKey from plain backup or keep empty for safety?
      // Let's keep apiConfig non-sensitive defaults so backups are safe to share/store.
    },
  }
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8',
  })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `small-talk-snack-bag-backup-${getTodayKey()}.json`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

export function parseBackupContent(jsonText: string): {
  cards: SnackCard[]
  checkIns: Record<string, CheckInRecord>
  apiConfigPatch?: Partial<ApiConfig>
} {
  const parsed = JSON.parse(jsonText) as Partial<AppBackup>
  if (!parsed || !Array.isArray(parsed.cards) || typeof parsed.checkIns !== 'object' || !parsed.checkIns) {
    throw new Error('备份文件格式不完整，请确认选择的是本应用导出的 JSON 文件。')
  }

  const cards: SnackCard[] = parsed.cards
    .filter((c) => c && typeof c.phrase === 'string' && typeof c.example === 'string')
    .map((c) => ({
      id: typeof c.id === 'string' ? c.id : `card-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      phrase: c.phrase.trim(),
      example: c.example.trim(),
      scenario: typeof c.scenario === 'string' ? c.scenario.trim() : '日常口语表达',
      date: typeof c.date === 'string' ? c.date : getTodayKey(),
      createdAt: typeof c.createdAt === 'string' ? c.createdAt : new Date().toISOString(),
      mastered: Boolean(c.mastered),
      rawInput: typeof c.rawInput === 'string' ? c.rawInput : undefined,
    }))

  const checkIns: Record<string, CheckInRecord> = {}
  for (const [key, val] of Object.entries(parsed.checkIns)) {
    if (val && Array.isArray(val.methods) && val.methods.length > 0) {
      checkIns[key] = {
        date: typeof val.date === 'string' ? val.date : key,
        methods: val.methods.filter((m): m is CheckInMethod => m === 'feed' || m === 'chat' || m === 'music'),
        updatedAt: typeof val.updatedAt === 'string' ? val.updatedAt : new Date().toISOString(),
        isBackfill: Boolean(val.isBackfill),
      }
    }
  }

  return {
    cards,
    checkIns,
    apiConfigPatch: parsed.apiConfig,
  }
}
