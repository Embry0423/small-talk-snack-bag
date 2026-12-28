export type CheckInMethod = 'feed' | 'chat' | 'music'

export interface CheckInRecord {
  date: string // YYYY-MM-DD (local date)
  methods: CheckInMethod[]
  updatedAt: string
  isBackfill?: boolean
}

export interface SnackCard {
  id: string
  phrase: string
  example: string
  scenario: string
  date: string // YYYY-MM-DD
  createdAt: string
  mastered: boolean
  rawInput?: string
}

export type ApiProvider = 'gemini' | 'openai'

export interface ApiConfig {
  provider: ApiProvider
  apiKey: string
  baseUrl: string
  model: string
  reminderTime: string // HH:mm
}

export interface ChatMessage {
  id: string
  role: 'assistant' | 'user'
  content: string
  tip?: string
  timestamp: string
}

export interface AppBackup {
  version: 1
  exportedAt: string
  cards: SnackCard[]
  checkIns: Record<string, CheckInRecord>
  apiConfig?: Partial<ApiConfig>
}

export const CHECK_IN_METHOD_LABELS: Record<CheckInMethod, string> = {
  feed: '投喂表达',
  chat: '盲盒对话',
  music: '听歌保底',
}
