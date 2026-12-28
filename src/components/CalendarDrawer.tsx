import { useMemo, useState } from 'react'
import {
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  Clock,
  Music,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react'
import { CHECK_IN_METHOD_LABELS, type CheckInRecord, type SnackCard } from '../types'
import {
  buildMonthGrid,
  formatFullChineseDate,
  formatMonthTitle,
  getMonthPrefix,
  getTodayKey,
  isFutureDate,
  isPastDate,
} from '../utils/date'
import { downloadDailyReminderIcs } from '../utils/ics'
import { speakEnglish, stopSpeaking } from '../utils/speech'

interface CalendarDrawerProps {
  open: boolean
  cards: SnackCard[]
  checkIns: Record<string, CheckInRecord>
  reminderTime: string
  onChangeReminderTime: (time: string) => void
  onBackfillDate: (dateKey: string) => void
  onNotify: (msg: string) => void
  onClose: () => void
}

const WEEKDAYS = ['一', '二', '三', '四', '五', '六', '日']

export function CalendarDrawer({
  open,
  cards,
  checkIns,
  reminderTime,
  onChangeReminderTime,
  onBackfillDate,
  onNotify,
  onClose,
}: CalendarDrawerProps) {
  const now = new Date()
  const todayKey = getTodayKey()
  const [viewYear, setViewYear] = useState(now.getFullYear())
  const [viewMonth, setViewMonth] = useState(now.getMonth())
  const [selectedDate, setSelectedDate] = useState(todayKey)
  const [speakingId, setSpeakingId] = useState<string | null>(null)

  const cells = useMemo(() => buildMonthGrid(viewYear, viewMonth), [viewYear, viewMonth])
  const monthPrefix = getMonthPrefix(viewYear, viewMonth)

  const monthCheckedCount = useMemo(
    () => Object.keys(checkIns).filter((key) => key.startsWith(monthPrefix)).length,
    [checkIns, monthPrefix]
  )

  const totalCheckedCount = useMemo(() => Object.keys(checkIns).length, [checkIns])

  const selectedCheckIn = checkIns[selectedDate]
  const selectedDayCards = useMemo(
    () => cards.filter((c) => c.date === selectedDate),
    [cards, selectedDate]
  )

  const isViewingCurrentMonth =
    viewYear === now.getFullYear() && viewMonth === now.getMonth()

  if (!open) return null

  const goPrevMonth = () => {
    const prev = new Date(viewYear, viewMonth - 1, 1)
    setViewYear(prev.getFullYear())
    setViewMonth(prev.getMonth())
  }

  const goNextMonth = () => {
    const next = new Date(viewYear, viewMonth + 1, 1)
    setViewYear(next.getFullYear())
    setViewMonth(next.getMonth())
  }

  const goToday = () => {
    const current = new Date()
    setViewYear(current.getFullYear())
    setViewMonth(current.getMonth())
    setSelectedDate(getTodayKey())
  }

  const handleSpeakCard = (card: SnackCard) => {
    if (speakingId === card.id) {
      stopSpeaking()
      setSpeakingId(null)
      return
    }
    speakEnglish(`${card.phrase}. ${card.example}`, {
      onStart: () => setSpeakingId(card.id),
      onEnd: () => setSpeakingId((prev) => (prev === card.id ? null : prev)),
    })
  }

  const handleDownloadIcs = () => {
    downloadDailyReminderIcs(reminderTime)
    onNotify('已生成每日提醒日程 (.ics)，打开即可导入手机日历')
  }

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-[#2F2D30]/28 backdrop-blur-[2px] drawer-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="打卡日历"
    >
      <div
        className="w-full max-w-[430px] max-h-[89dvh] bg-[#F7F6F7] rounded-t-[28px] border-t border-[#ECE9EC] shadow-2xl flex flex-col overflow-hidden drawer-sheet"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drag pill */}
        <div className="flex justify-center pt-2.5 pb-1 shrink-0">
          <div className="w-9 h-1 rounded-full bg-[#DCD8DD]" />
        </div>

        {/* Header */}
        <div className="px-5 pt-1 pb-3 flex items-center justify-between border-b border-[#ECE9EC] shrink-0">
          <div>
            <h2 className="text-[16.5px] font-semibold text-[#2F2D30]">打卡日历</h2>
            <p className="text-[12px] text-[#8E8891] mt-0.5">
              本月已点亮 <span className="font-en font-semibold text-[#C77786]">{monthCheckedCount}</span> 天 · 历史累计{' '}
              <span className="font-en font-semibold text-[#C77786]">{totalCheckedCount}</span> 天
            </p>
          </div>
          <button
            id="btn-close-calendar"
            type="button"
            onClick={onClose}
            aria-label="关闭打卡日历"
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#8E8891] hover:bg-[#ECE9EC] hover:text-[#2F2D30] cursor-pointer transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto no-scrollbar px-4 py-3.5 space-y-3.5">
          {/* Month navigation */}
          <div className="card-surface rounded-2xl p-3.5">
            <div className="flex items-center justify-between mb-3">
              <button
                id="btn-cal-prev-month"
                type="button"
                onClick={goPrevMonth}
                aria-label="上一个月"
                className="w-8 h-8 rounded-xl flex items-center justify-center text-[#524E54] hover:bg-[#F3F1F3] active:scale-95 cursor-pointer transition"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-2">
                <span className="text-[15px] font-semibold text-[#2F2D30]">
                  {formatMonthTitle(viewYear, viewMonth)}
                </span>
                {!isViewingCurrentMonth && (
                  <button
                    type="button"
                    onClick={goToday}
                    className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-[#FDF2F4] text-[#A35766] border border-[#F3DCE1] hover:bg-[#F9E6EA] cursor-pointer transition"
                  >
                    回本月
                  </button>
                )}
              </div>

              <button
                id="btn-cal-next-month"
                type="button"
                onClick={goNextMonth}
                aria-label="下一个月"
                className="w-8 h-8 rounded-xl flex items-center justify-center text-[#524E54] hover:bg-[#F3F1F3] active:scale-95 cursor-pointer transition"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Weekday header */}
            <div className="grid grid-cols-7 gap-1 mb-1.5">
              {WEEKDAYS.map((day) => (
                <div
                  key={day}
                  className="text-center text-[11.5px] font-medium text-[#8E8891] py-1"
                >
                  {day}
                </div>
              ))}
            </div>

            {/* Day grid */}
            <div className="grid grid-cols-7 gap-1">
              {cells.map((cell, idx) => {
                if (!cell.dateKey || !cell.day) {
                  return <div key={`empty-${idx}`} className="h-10" />
                }

                const checked = Boolean(checkIns[cell.dateKey])
                const isSelected = selectedDate === cell.dateKey
                const isToday = cell.dateKey === todayKey
                const future = isFutureDate(cell.dateKey)

                return (
                  <button
                    key={cell.dateKey}
                    type="button"
                    onClick={() => setSelectedDate(cell.dateKey!)}
                    className={`relative h-10 rounded-xl flex flex-col items-center justify-center transition cursor-pointer ${
                      checked
                        ? 'bg-[#FDF2F4] text-[#A35766] font-semibold'
                        : future
                          ? 'text-[#C5C0C7] hover:bg-[#F7F6F7]'
                          : 'text-[#524E54] hover:bg-[#F3F1F3]'
                    } ${
                      isSelected
                        ? 'ring-2 ring-[#D88C9A] ring-offset-1 ring-offset-white'
                        : isToday
                          ? 'ring-1 ring-[#F3DCE1]'
                          : ''
                    }`}
                  >
                    <span className="font-en text-[13px] leading-none">{cell.day}</span>
                    <span className="h-1.5 mt-1 flex items-center justify-center">
                      {checked ? (
                        <span className="w-1.5 h-1.5 rounded-full bg-[#D88C9A]" />
                      ) : isToday ? (
                        <span className="text-[8px] leading-none text-[#C77786] font-medium">今</span>
                      ) : null}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Selected Date Detail / Guilt-Free Backfill */}
          <div className="card-surface rounded-2xl p-3.5 soft-enter">
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <div className="flex items-center gap-2">
                <span className="text-[14px] font-semibold text-[#2F2D30]">
                  {formatFullChineseDate(selectedDate)}
                </span>
                {selectedDate === todayKey && (
                  <span className="text-[11px] px-1.5 py-0.5 rounded-md bg-[#F3F1F3] text-[#8E8891]">
                    今天
                  </span>
                )}
              </div>

              {selectedCheckIn && (
                <div className="flex items-center gap-1 flex-wrap justify-end">
                  {selectedCheckIn.methods.map((method) => (
                    <span
                      key={method}
                      className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-[#FDF2F4] text-[#A35766] border border-[#F3DCE1]"
                    >
                      {CHECK_IN_METHOD_LABELS[method]}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {selectedCheckIn ? (
              selectedDayCards.length > 0 ? (
                <div className="space-y-2">
                  {selectedDayCards.map((card) => (
                    <div
                      key={card.id}
                      className="rounded-xl bg-[#F7F6F7] border border-[#ECE9EC] p-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="font-en text-[14.5px] font-semibold text-[#2F2D30]">
                            {card.phrase}
                          </div>
                          <p className="font-en text-[12.5px] text-[#524E54] mt-1 leading-relaxed">
                            {card.example}
                          </p>
                          <p className="text-[11.5px] text-[#8E8891] mt-1">{card.scenario}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleSpeakCard(card)}
                          aria-label={`朗读 ${card.phrase}`}
                          className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 cursor-pointer transition ${
                            speakingId === card.id
                              ? 'bg-[#FDF2F4] text-[#C77786]'
                              : 'text-[#8E8891] hover:bg-[#ECE9EC]'
                          }`}
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-xl bg-[#FDF2F4] border border-[#F3DCE1] px-3.5 py-3 flex items-center gap-2.5 text-[12.5px] text-[#A35766]">
                  <Sparkles className="w-4 h-4 shrink-0 text-[#D88C9A]" />
                  <span>
                    {selectedCheckIn.isBackfill
                      ? '已轻松补打保底卡，保持语感比完美更重要。'
                      : '这一天用轻松的方式点亮了打卡，做得真棒。'}
                  </span>
                </div>
              )
            ) : isPastDate(selectedDate) ? (
              <div className="rounded-xl bg-[#F3F1F3] px-3.5 py-3 space-y-2.5">
                <p className="text-[12.5px] text-[#524E54] leading-relaxed">
                  那天没来得及打开也没关系，如果听过英文歌、刷到过短视频或心里默念过，随时可以补一个无压力保底卡。
                </p>
                <button
                  id="btn-backfill-checkin"
                  type="button"
                  onClick={() => onBackfillDate(selectedDate)}
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-[#D88C9A] hover:bg-[#C77786] active:bg-[#C77786] active:scale-[0.98] text-white text-[12.5px] font-medium transition cursor-pointer"
                >
                  <Music className="w-3.5 h-3.5" />
                  <span>补打一个保底卡</span>
                </button>
              </div>
            ) : selectedDate === todayKey ? (
              <div className="rounded-xl bg-[#F3F1F3] px-3.5 py-3 space-y-2.5">
                <p className="text-[12.5px] text-[#524E54] leading-relaxed">
                  今天投喂 1 个表达、随便聊 2 句，或直接点下面听歌保底，都会自动点亮今天哦。
                </p>
                <button
                  type="button"
                  onClick={() => onBackfillDate(selectedDate)}
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-[#D88C9A] hover:bg-[#C77786] active:bg-[#C77786] active:scale-[0.98] text-white text-[12.5px] font-medium transition cursor-pointer"
                >
                  <Music className="w-3.5 h-3.5" />
                  <span>先点亮今日保底卡</span>
                </button>
              </div>
            ) : (
              <p className="text-[12.5px] text-[#8E8891] py-1">
                未来的日子慢慢来，到那天再随手装颗表达进袋子吧。
              </p>
            )}
          </div>
        </div>

        {/* Footer: Native Calendar .ics Export */}
        <div className="px-4 pt-3 pb-[max(16px,env(safe-area-inset-bottom))] border-t border-[#ECE9EC] bg-[#F7F6F7] shrink-0 space-y-2">
          <div className="flex items-center justify-between text-[12px] text-[#8E8891] px-0.5">
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-[#D88C9A]" />
              每日 5 分钟温柔提醒时间
            </span>
            <input
              type="time"
              aria-label="每日提醒时间"
              value={reminderTime}
              onChange={(e) => onChangeReminderTime(e.target.value || '21:00')}
              className="font-en text-[12.5px] font-medium text-[#2F2D30] bg-[#FFFFFF] border border-[#ECE9EC] rounded-lg px-2 py-0.5 focus:outline-none focus:border-[#D88C9A]"
            />
          </div>

          <button
            id="btn-download-ics"
            type="button"
            onClick={handleDownloadIcs}
            className="w-full h-11 rounded-2xl bg-[#2F2D30] hover:bg-[#413E43] active:scale-[0.99] text-white text-[13.5px] font-medium inline-flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <CalendarPlus className="w-4 h-4 shrink-0" />
            <span>添加每日提醒到手机日历</span>
          </button>
        </div>
      </div>
    </div>
  )
}
