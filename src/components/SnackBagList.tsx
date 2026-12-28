import { useState } from 'react'
import { CheckCircle2, ChevronDown, ChevronUp, Trash2, Volume2 } from 'lucide-react'
import type { SnackCard } from '../types'
import { formatFriendlyDate } from '../utils/date'
import { speakEnglish, stopSpeaking } from '../utils/speech'

interface SnackBagListProps {
  cards: SnackCard[]
  onToggleMastered: (id: string) => void
  onDelete: (id: string) => void
}

export function SnackBagList({ cards, onToggleMastered, onDelete }: SnackBagListProps) {
  const [speakingId, setSpeakingId] = useState<string | null>(null)
  const [showMastered, setShowMastered] = useState(false)

  const activeCards = cards.filter((c) => !c.mastered)
  const masteredCards = cards.filter((c) => c.mastered)

  const handleSpeak = (card: SnackCard) => {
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

  const renderCard = (card: SnackCard) => {
    const isSpeaking = speakingId === card.id
    return (
      <article
        key={card.id}
        className={`rounded-2xl p-3.5 transition soft-enter ${
          card.mastered
            ? 'bg-[#F5F2EC]/80 border border-[#ECE6DB] opacity-80'
            : 'card-surface'
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <h3
              className={`font-en text-[16px] font-semibold tracking-tight leading-snug ${
                card.mastered ? 'text-[#6C665C]' : 'text-[#2C2925]'
              }`}
            >
              {card.phrase}
            </h3>
          </div>

          <span className="text-[11px] text-[#9A9387] shrink-0 pt-0.5">
            {formatFriendlyDate(card.date)}
          </span>
        </div>

        <p
          className={`font-en text-[13.5px] leading-relaxed mt-1.5 ${
            card.mastered ? 'text-[#7D776C]' : 'text-[#4B4740]'
          }`}
        >
          {card.example}
        </p>

        <div className="flex items-center justify-between gap-2 mt-3 pt-2.5 border-t border-[#F1ECE2]">
          <span className="text-[12px] text-[#7D766A] truncate flex-1">
            {card.scenario}
          </span>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => handleSpeak(card)}
              aria-label={`听发音：${card.phrase}`}
              title="听发音"
              className={`w-8 h-8 rounded-lg flex items-center justify-center transition active:scale-95 cursor-pointer ${
                isSpeaking
                  ? 'bg-[#E8F2E9] text-[#4E7054]'
                  : 'text-[#7D766A] hover:bg-[#F3EFE7] hover:text-[#2C2925]'
              }`}
            >
              <Volume2 className="w-4 h-4" strokeWidth={1.9} />
            </button>

            <button
              type="button"
              onClick={() => onToggleMastered(card.id)}
              aria-label={card.mastered ? '放回常用袋' : '标记为已用顺手'}
              title={card.mastered ? '放回常用袋' : '已用顺手'}
              className={`w-8 h-8 rounded-lg flex items-center justify-center transition active:scale-95 cursor-pointer ${
                card.mastered
                  ? 'bg-[#E8F2E9] text-[#4E7054]'
                  : 'text-[#7D766A] hover:bg-[#E8F2E9]/70 hover:text-[#4E7054]'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" strokeWidth={1.9} />
            </button>

            <button
              type="button"
              onClick={() => onDelete(card.id)}
              aria-label={`移除：${card.phrase}`}
              title="移出袋子"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-[#A49D91] hover:bg-[#EFEAE0] hover:text-[#666056] transition active:scale-95 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" strokeWidth={1.9} />
            </button>
          </div>
        </div>
      </article>
    )
  }

  return (
    <section className="px-4 pb-6 flex-1" aria-label="我的零食袋">
      <div className="flex items-center justify-between mb-2.5 px-0.5">
        <h2 className="text-[13.5px] font-semibold text-[#4A463F]">
          我的零食袋
        </h2>
        <span className="text-[12px] text-[#9A9387]">
          {activeCards.length} 个常翻表达
        </span>
      </div>

      {cards.length === 0 ? (
        <div className="card-surface rounded-2xl p-6 text-center">
          <p className="text-[14px] text-[#6C665C]">零食袋还是空的</p>
          <p className="text-[12.5px] text-[#9A9387] mt-1">
            上方随手丢进一个听到的短语，今天就自动打卡啦
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {activeCards.length === 0 && (
            <div className="rounded-2xl p-4 bg-[#F2F7F2] border border-[#DCEADF] text-center">
              <p className="text-[13px] text-[#4E7054]">
                袋子里的表达都用顺手啦，随时可以再投喂新的进来
              </p>
            </div>
          )}

          {activeCards.map(renderCard)}

          {masteredCards.length > 0 && (
            <div className="pt-2">
              <button
                id="btn-toggle-mastered"
                type="button"
                onClick={() => setShowMastered((v) => !v)}
                className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-[#F1EDE5] hover:bg-[#EAE4D9] text-[12.5px] text-[#787166] transition cursor-pointer"
              >
                <span>已用顺手（{masteredCards.length}）</span>
                {showMastered ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </button>

              {showMastered && (
                <div className="space-y-2.5 mt-2.5">
                  {masteredCards.map(renderCard)}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  )
}
