import { CalendarDays, Check, Music, Settings } from 'lucide-react'

interface HeaderBarProps {
  monthCheckedDays: number
  totalCards: number
  isTodayChecked: boolean
  isTodayMusicChecked: boolean
  isDemoMode: boolean
  onOpenCalendar: () => void
  onMusicCheckIn: () => void
  onOpenSettings: () => void
}

export function HeaderBar({
  monthCheckedDays,
  totalCards,
  isTodayChecked,
  isTodayMusicChecked,
  isDemoMode,
  onOpenCalendar,
  onMusicCheckIn,
  onOpenSettings,
}: HeaderBarProps) {
  return (
    <header className="px-4 pt-4 pb-3">
      {/* Top row: Brand + tiny settings button */}
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-[#FDF2F4] flex items-center justify-center shrink-0 border border-[#F3DCE1]">
            <svg viewBox="0 0 32 32" className="w-5 h-5" aria-hidden="true">
              <path
                d="M9 11.5C9 10.67 9.67 10 10.5 10H21.5C22.33 10 23 10.67 23 11.5L24.2 24C24.33 25.38 23.24 26.5 21.85 26.5H10.15C8.76 26.5 7.67 25.38 7.8 24L9 11.5Z"
                fill="#D88C9A"
              />
              <path d="M10 7.5H22L21.3 10H10.7L10 7.5Z" fill="#C77786" />
              <rect x="11.5" y="14.5" width="9" height="6" rx="2.5" fill="#FFFFFF" />
              <circle cx="14.2" cy="17.5" r="0.85" fill="#D88C9A" />
              <circle cx="16" cy="17.5" r="0.85" fill="#E5AAB5" />
              <circle cx="17.8" cy="17.5" r="0.85" fill="#D88C9A" />
            </svg>
          </div>
          <div className="min-w-0">
            <h1 className="text-[16.5px] font-semibold tracking-tight text-[#2F2D30] whitespace-nowrap">
              Small Talk 零食袋
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {isTodayChecked && (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-[#FDF2F4] text-[#A35766] border border-[#F3DCE1] shrink-0">
              <Check className="w-3 h-3" strokeWidth={2.5} />
              今日已点亮
            </span>
          )}
          <button
            id="btn-open-settings"
            type="button"
            onClick={onOpenSettings}
            aria-label="打开设置"
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#8E8891] hover:text-[#2F2D30] hover:bg-[#ECE9EC] active:scale-95 transition cursor-pointer shrink-0"
          >
            <Settings className="w-[17px] h-[17px]" strokeWidth={1.8} />
          </button>
        </div>
      </div>

      {/* Compact guilt-free check-in strip */}
      <div className="card-surface rounded-2xl p-3.5">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-baseline gap-1 text-[12.5px] text-[#524E54] whitespace-nowrap">
            <span>本月已打卡</span>
            <span className="font-en text-[14.5px] font-semibold text-[#C77786]">
              {monthCheckedDays}
            </span>
            <span>天</span>
            <span className="text-[#D9D4DB] mx-0.5">/</span>
            <span>累计收集</span>
            <span className="font-en text-[14.5px] font-semibold text-[#2F2D30]">
              {totalCards}
            </span>
            <span>个表达</span>
          </div>
          {isDemoMode && (
            <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-[#F3F1F3] text-[#8E8891] shrink-0">
              Demo
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            id="btn-open-calendar"
            type="button"
            onClick={onOpenCalendar}
            className="flex-1 inline-flex items-center justify-center gap-1.5 h-10 px-3.5 rounded-xl bg-[#D88C9A] hover:bg-[#C77786] active:bg-[#C77786] active:scale-[0.98] text-white text-[13.5px] font-medium shadow-xs transition cursor-pointer"
          >
            <CalendarDays className="w-4 h-4 shrink-0" strokeWidth={2} />
            <span>打卡日历</span>
          </button>

          <button
            id="btn-music-checkin"
            type="button"
            onClick={onMusicCheckIn}
            className={`inline-flex items-center justify-center gap-1.5 h-10 px-3 rounded-xl text-[13px] font-medium transition active:scale-[0.98] cursor-pointer shrink-0 border ${
              isTodayMusicChecked
                ? 'bg-[#FDF2F4] border-[#F3DCE1] text-[#A35766]'
                : 'bg-[#F3F1F3] hover:bg-[#EAE7EB] border-[#ECE9EC] text-[#524E54]'
            }`}
          >
            <Music className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
            <span>{isTodayMusicChecked ? '今日已保底' : '听歌/保底打卡'}</span>
          </button>
        </div>
      </div>
    </header>
  )
}
