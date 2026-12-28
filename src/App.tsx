import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { CalendarDrawer } from './components/CalendarDrawer'
import { ChatDrawer } from './components/ChatDrawer'
import { HeaderBar } from './components/HeaderBar'
import { QuickFeedBox } from './components/QuickFeedBox'
import { SettingsDrawer } from './components/SettingsDrawer'
import { SmallTalkTrigger } from './components/SmallTalkTrigger'
import { SnackBagList } from './components/SnackBagList'
import { extractSnackCard } from './services/ai'
import type { ApiConfig, CheckInMethod, CheckInRecord, SnackCard } from './types'
import { getMonthPrefix, getTodayKey } from './utils/date'
import {
  createDemoSeed,
  exportBackupFile,
  loadInitialData,
  parseBackupContent,
  saveApiConfig,
  saveCards,
  saveCheckIns,
} from './utils/storage'

interface ToastState {
  id: number
  text: string
  undoCard?: SnackCard
}

export function App() {
  const initial = useMemo(() => loadInitialData(), [])
  const [cards, setCards] = useState<SnackCard[]>(initial.cards)
  const [checkIns, setCheckIns] = useState<Record<string, CheckInRecord>>(initial.checkIns)
  const [apiConfig, setApiConfig] = useState<ApiConfig>(initial.apiConfig)

  const [calendarOpen, setCalendarOpen] = useState(false)
  const [chatOpen, setChatOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [toast, setToast] = useState<ToastState | null>(null)

  const toastTimerRef = useRef<number | null>(null)

  const showToast = useCallback((text: string, undoCard?: SnackCard) => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    const id = Date.now()
    setToast({ id, text, undoCard })
    toastTimerRef.current = window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev))
    }, undoCard ? 4200 : 2800)
  }, [])

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    }
  }, [])

  useEffect(() => {
    saveCards(cards)
  }, [cards])

  useEffect(() => {
    saveCheckIns(checkIns)
  }, [checkIns])

  useEffect(() => {
    saveApiConfig(apiConfig)
  }, [apiConfig])

  const todayKey = getTodayKey()
  const now = new Date()
  const currentMonthPrefix = getMonthPrefix(now.getFullYear(), now.getMonth())

  const monthCheckedDays = useMemo(
    () => Object.keys(checkIns).filter((key) => key.startsWith(currentMonthPrefix)).length,
    [checkIns, currentMonthPrefix]
  )

  const todayRecord = checkIns[todayKey]
  const isTodayChecked = Boolean(todayRecord)
  const isTodayMusicChecked = Boolean(todayRecord?.methods.includes('music'))
  const isDemoMode = !apiConfig.apiKey.trim()
  const activeCardCount = useMemo(() => cards.filter((c) => !c.mastered).length, [cards])

  const recordCheckIn = useCallback(
    (dateKey: string, method: CheckInMethod, isBackfill = false) => {
      setCheckIns((prev) => {
        const existing = prev[dateKey]
        const methods = existing
          ? Array.from(new Set([...existing.methods, method]))
          : [method]
        return {
          ...prev,
          [dateKey]: {
            date: dateKey,
            methods,
            updatedAt: new Date().toISOString(),
            isBackfill: existing ? existing.isBackfill && isBackfill : isBackfill,
          },
        }
      })
    },
    []
  )

  const handleMusicCheckIn = useCallback(() => {
    const key = getTodayKey()
    if (checkIns[key]?.methods.includes('music')) {
      showToast('今日已点亮保底卡，听首歌保持语感就很棒')
      return
    }
    recordCheckIn(key, 'music', false)
    showToast('已点亮今日听歌/保底卡，轻松无压力')
  }, [checkIns, recordCheckIn, showToast])

  const handleBackfillDate = useCallback(
    (dateKey: string) => {
      const isToday = dateKey === getTodayKey()
      recordCheckIn(dateKey, 'music', !isToday)
      showToast(isToday ? '已点亮今日保底卡' : '已补打保底卡，轻松无负担')
    },
    [recordCheckIn, showToast]
  )

  const handleQuickFeed = useCallback(
    async (rawInput: string) => {
      const { snack } = await extractSnackCard(rawInput, apiConfig)
      const dateKey = getTodayKey()
      const newCard: SnackCard = {
        id: `card-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        phrase: snack.phrase,
        example: snack.example,
        scenario: snack.scenario,
        date: dateKey,
        createdAt: new Date().toISOString(),
        mastered: false,
        rawInput: rawInput.trim(),
      }
      setCards((prev) => [newCard, ...prev])
      recordCheckIn(dateKey, 'feed', false)
      showToast(`已装进零食袋：${newCard.phrase} · 今日已点亮`)
    },
    [apiConfig, recordCheckIn, showToast]
  )

  const handleCompleteChat = useCallback(() => {
    recordCheckIn(getTodayKey(), 'chat', false)
  }, [recordCheckIn])

  const handleToggleMastered = useCallback(
    (id: string) => {
      setCards((prev) =>
        prev.map((card) => {
          if (card.id !== id) return card
          const nextMastered = !card.mastered
          showToast(nextMastered ? `已将「${card.phrase}」收入已用顺手` : `已将「${card.phrase}」放回常用袋`)
          return { ...card, mastered: nextMastered }
        })
      )
    },
    [showToast]
  )

  const handleUpdateCard = useCallback(
    (id: string, patch: { phrase: string; example: string; scenario: string }) => {
      setCards((prev) =>
        prev.map((card) => (card.id === id ? { ...card, ...patch } : card))
      )
      showToast('已更新卡片内容')
    },
    [showToast]
  )

  const handleDeleteCard = useCallback(
    (id: string) => {
      const target = cards.find((c) => c.id === id)
      if (!target) return
      setCards((prev) => prev.filter((c) => c.id !== id))
      showToast(`已移出「${target.phrase}」`, target)
    },
    [cards, showToast]
  )

  const handleUndoDelete = useCallback(() => {
    if (!toast?.undoCard) return
    const restored = toast.undoCard
    setCards((prev) => [restored, ...prev])
    setToast(null)
  }, [toast])

  const handleChangeReminderTime = useCallback((time: string) => {
    setApiConfig((prev) => ({ ...prev, reminderTime: time }))
  }, [])

  const handleExportBackup = useCallback(() => {
    exportBackupFile(cards, checkIns, apiConfig)
    showToast('已导出 JSON 备份文件')
  }, [apiConfig, cards, checkIns, showToast])

  const handleImportBackup = useCallback(
    (content: string) => {
      const imported = parseBackupContent(content)
      setCards(imported.cards)
      setCheckIns(imported.checkIns)
      if (imported.apiConfigPatch) {
        setApiConfig((prev) => ({ ...prev, ...imported.apiConfigPatch }))
      }
      showToast(`已恢复 ${imported.cards.length} 个表达与 ${Object.keys(imported.checkIns).length} 天记录`)
      setSettingsOpen(false)
    },
    [showToast]
  )

  const handleResetDemo = useCallback(() => {
    const demo = createDemoSeed()
    setCards(demo.cards)
    setCheckIns(demo.checkIns)
    showToast('已恢复跨月 Demo 演示数据')
    setSettingsOpen(false)
  }, [showToast])

  return (
    <div className="app-shell">
      <HeaderBar
        monthCheckedDays={monthCheckedDays}
        totalCards={cards.length}
        isTodayChecked={isTodayChecked}
        isTodayMusicChecked={isTodayMusicChecked}
        isDemoMode={isDemoMode}
        onOpenCalendar={() => setCalendarOpen(true)}
        onMusicCheckIn={handleMusicCheckIn}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <main className="flex-1 flex flex-col">
        <QuickFeedBox onFeed={handleQuickFeed} onNotify={showToast} />
        <SmallTalkTrigger
          activeCardCount={activeCardCount}
          onStartChat={() => setChatOpen(true)}
        />
        <SnackBagList
          cards={cards}
          onToggleMastered={handleToggleMastered}
          onUpdate={handleUpdateCard}
          onDelete={handleDeleteCard}
        />
      </main>

      <CalendarDrawer
        open={calendarOpen}
        cards={cards}
        checkIns={checkIns}
        reminderTime={apiConfig.reminderTime}
        onChangeReminderTime={handleChangeReminderTime}
        onBackfillDate={handleBackfillDate}
        onNotify={showToast}
        onClose={() => setCalendarOpen(false)}
      />

      <ChatDrawer
        open={chatOpen}
        cards={cards}
        apiConfig={apiConfig}
        onCompleteSession={handleCompleteChat}
        onNotify={showToast}
        onClose={() => setChatOpen(false)}
      />

      <SettingsDrawer
        open={settingsOpen}
        config={apiConfig}
        onSaveConfig={setApiConfig}
        onExportBackup={handleExportBackup}
        onImportBackup={handleImportBackup}
        onResetDemo={handleResetDemo}
        onNotify={showToast}
        onClose={() => setSettingsOpen(false)}
      />

      {/* Gentle non-anxious floating toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-[max(14px,env(safe-area-inset-top))] left-1/2 -translate-x-1/2 z-50 w-[calc(100%-32px)] max-w-[396px] pointer-events-none flex justify-center"
        >
          <div className="pointer-events-auto inline-flex items-center gap-3 px-4 py-2.5 rounded-2xl bg-[#2F2D30]/92 text-white text-[13px] shadow-lg backdrop-blur-sm soft-enter">
            <span>{toast.text}</span>
            {toast.undoCard && (
              <button
                type="button"
                onClick={handleUndoDelete}
                className="font-medium text-[#F3DCE1] hover:text-white underline underline-offset-2 shrink-0 cursor-pointer"
              >
                撤销
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default App
