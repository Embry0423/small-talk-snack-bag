import { ChevronRight, Mic } from 'lucide-react'

interface SmallTalkTriggerProps {
  activeCardCount: number
  onStartChat: () => void
}

export function SmallTalkTrigger({ activeCardCount, onStartChat }: SmallTalkTriggerProps) {
  return (
    <section className="px-4 pb-3" aria-label="2分钟盲盒微输出">
      <button
        id="btn-start-smalltalk"
        type="button"
        onClick={onStartChat}
        className="w-full text-left rounded-2xl p-4 bg-gradient-to-br from-[#EAF3EB] via-[#F1F7F1] to-[#F7FAF6] border border-[#CFE2D2] hover:border-[#B7D3BC] active:scale-[0.99] transition shadow-[0_3px_14px_rgba(105,141,111,0.08)] cursor-pointer group"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-[#698D6F] text-white flex items-center justify-center shrink-0 shadow-xs group-hover:bg-[#5A7E60] transition">
              <Mic className="w-5 h-5" strokeWidth={2.1} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-[15.5px] font-semibold text-[#253628]">
                  随便聊 2 句
                </span>
                <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-white/80 text-[#4E7054] border border-[#D4E6D7]">
                  2 分钟盲盒
                </span>
              </div>
              <p className="text-[12px] text-[#5B725F] mt-0.5 leading-snug">
                {activeCardCount > 0
                  ? '随机抽 1-2 个表达开聊 · 允许中英夹杂'
                  : '轻松模拟海外朋友闲聊 · 允许中英夹杂'}
              </p>
            </div>
          </div>

          <ChevronRight
            className="w-5 h-5 text-[#698D6F] shrink-0 group-hover:translate-x-0.5 transition-transform"
            strokeWidth={2}
          />
        </div>
      </button>
    </section>
  )
}
