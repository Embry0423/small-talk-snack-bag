import { useState } from 'react'
import { Check, CheckCircle2, ChevronDown, ChevronUp, Pencil, Trash2, Volume2, X } from 'lucide-react'
import type { SnackCard } from '../types'
import { formatFriendlyDate } from '../utils/date'
import { speakEnglish, stopSpeaking } from '../utils/speech'

interface SnackBagListProps {
  cards: SnackCard[]
  onToggleMastered: (id: string) => void
  onUpdate: (id: string, patch: { phrase: string; example: string; scenario: string }) => void
  onDelete: (id: string) => void
}

export function SnackBagList({ cards, onToggleMastered, onUpdate, onDelete }: SnackBagListProps) {
  const [speakingId, setSpeakingId] = useState<string | null>(null)
  const [showMastered, setShowMastered] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editPhrase, setEditPhrase] = useState('')
  const [editExample, setEditExample] = useState('')
  const [editScenario, setEditScenario] = useState('')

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

  const startEditing = (card: SnackCard) => {
    stopSpeaking()
    setSpeakingId(null)
    setEditingId(card.id)
    setEditPhrase(card.phrase)
    setEditExample(card.example)
    setEditScenario(card.scenario)
  }

  const cancelEditing = () => {
    setEditingId(null)
  }

  const saveEditing = (id: string) => {
    const phrase = editPhrase.trim()
    const example = editExample.trim()
    const scenario = editScenario.trim()
    if (!phrase || !example) return
    onUpdate(id, {
      phrase,
      example,
      scenario: scenario || '日常口语地道表达',
    })
    setEditingId(null)
  }

  const renderCard = (card: SnackCard) => {
    const isSpeaking = speakingId === card.id
    const isEditing = editingId === card.id

    if (isEditing) {
      const canSave = Boolean(editPhrase.trim() && editExample.trim())
      return (
        <article
          key={card.id}
          className="rounded-2xl p-3.5 bg-white border border-[#F3DCE1] shadow-[0_3px_14px_rgba(216,140,154,0.08)] space-y-2.5 soft-enter"
          onKeyDown={(e) => {
            if (e.key === 'Escape') cancelEditing()
          }}
        >
          <div className="space-y-1">
            <label className="block text-[11px] font-medium text-[#8E8891]" htmlFor={`edit-phrase-${card.id}`}>
              短语
            </label>
            <input
              id={`edit-phrase-${card.id}`}
              type="text"
              value={editPhrase}
              onChange={(e) => setEditPhrase(e.target.value)}
              placeholder="核心英文短语"
              className="w-full h-9 rounded-xl bg-[#F3F1F3] px-3 text-[14.5px] font-en font-semibold text-[#2F2D30] placeholder:text-[#8E8891] border border-transparent focus:border-[#F3DCE1] focus:bg-white focus:outline-none transition"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-[11px] font-medium text-[#8E8891]" htmlFor={`edit-example-${card.id}`}>
              例句
            </label>
            <textarea
              id={`edit-example-${card.id}`}
              rows={2}
              value={editExample}
              onChange={(e) => setEditExample(e.target.value)}
              placeholder="1 句自然口语例句"
              className="w-full resize-none rounded-xl bg-[#F3F1F3] px-3 py-2 text-[13.5px] font-en leading-relaxed text-[#524E54] placeholder:text-[#8E8891] border border-transparent focus:border-[#F3DCE1] focus:bg-white focus:outline-none transition"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-[11px] font-medium text-[#8E8891]" htmlFor={`edit-scenario-${card.id}`}>
              中文场景
            </label>
            <input
              id={`edit-scenario-${card.id}`}
              type="text"
              value={editScenario}
              onChange={(e) => setEditScenario(e.target.value)}
              placeholder="简短使用场景说明"
              className="w-full h-9 rounded-xl bg-[#F3F1F3] px-3 text-[13px] text-[#524E54] placeholder:text-[#8E8891] border border-transparent focus:border-[#F3DCE1] focus:bg-white focus:outline-none transition"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={cancelEditing}
              className="h-8 px-3 rounded-xl bg-[#F3F1F3] hover:bg-[#EAE7EB] text-[#524E54] text-[12.5px] font-medium inline-flex items-center gap-1 cursor-pointer transition"
            >
              <X className="w-3.5 h-3.5" />
              <span>取消</span>
            </button>
            <button
              type="button"
              disabled={!canSave}
              onClick={() => saveEditing(card.id)}
              className="h-8 px-3.5 rounded-xl bg-[#D88C9A] hover:bg-[#C77786] disabled:bg-[#DDD9DE] text-white text-[12.5px] font-medium inline-flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed transition"
            >
              <Check className="w-3.5 h-3.5" />
              <span>保存</span>
            </button>
          </div>
        </article>
      )
    }

    return (
      <article
        key={card.id}
        className={`rounded-2xl p-3.5 transition soft-enter ${
          card.mastered
            ? 'bg-[#F3F1F3]/75 border border-[#ECE9EC] opacity-80'
            : 'card-surface'
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <h3
              className={`font-en text-[16px] font-semibold tracking-tight leading-snug ${
                card.mastered ? 'text-[#8E8891]' : 'text-[#2F2D30]'
              }`}
            >
              {card.phrase}
            </h3>
          </div>

          <span className="text-[11px] text-[#8E8891] shrink-0 pt-0.5">
            {formatFriendlyDate(card.date)}
          </span>
        </div>

        <p
          className={`font-en text-[13.5px] leading-relaxed mt-1.5 ${
            card.mastered ? 'text-[#8E8891]' : 'text-[#524E54]'
          }`}
        >
          {card.example}
        </p>

        <div className="flex items-center justify-between gap-2 mt-3 pt-2.5 border-t border-[#F1EEF1]">
          <span className="text-[12px] text-[#8E8891] truncate flex-1">
            {card.scenario}
          </span>

          <div className="flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              onClick={() => handleSpeak(card)}
              aria-label={`听发音：${card.phrase}`}
              title="听发音"
              className={`w-8 h-8 rounded-lg flex items-center justify-center transition active:scale-95 cursor-pointer ${
                isSpeaking
                  ? 'bg-[#FDF2F4] text-[#C77786]'
                  : 'text-[#8E8891] hover:bg-[#F3F1F3] hover:text-[#2F2D30]'
              }`}
            >
              <Volume2 className="w-4 h-4" strokeWidth={1.9} />
            </button>

            <button
              type="button"
              onClick={() => startEditing(card)}
              aria-label={`编辑：${card.phrase}`}
              title="轻编辑"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-[#8E8891] hover:bg-[#FDF2F4] hover:text-[#C77786] transition active:scale-95 cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" strokeWidth={1.9} />
            </button>

            <button
              type="button"
              onClick={() => onToggleMastered(card.id)}
              aria-label={card.mastered ? '放回常用袋' : '标记为已用顺手'}
              title={card.mastered ? '放回常用袋' : '已用顺手'}
              className={`w-8 h-8 rounded-lg flex items-center justify-center transition active:scale-95 cursor-pointer ${
                card.mastered
                  ? 'bg-[#FDF2F4] text-[#C77786]'
                  : 'text-[#8E8891] hover:bg-[#FDF2F4] hover:text-[#C77786]'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" strokeWidth={1.9} />
            </button>

            <button
              type="button"
              onClick={() => onDelete(card.id)}
              aria-label={`移除：${card.phrase}`}
              title="移出袋子"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-[#A9A3AC] hover:bg-[#F3F1F3] hover:text-[#524E54] transition active:scale-95 cursor-pointer"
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
        <h2 className="text-[13.5px] font-semibold text-[#2F2D30]">
          我的零食袋
        </h2>
        <span className="text-[12px] text-[#8E8891]">
          {activeCards.length} 个常翻表达
        </span>
      </div>

      {cards.length === 0 ? (
        <div className="card-surface rounded-2xl p-6 text-center">
          <p className="text-[14px] text-[#524E54]">零食袋还是空的</p>
          <p className="text-[12.5px] text-[#8E8891] mt-1">
            上方随手丢进一个听到的短语，今天就自动打卡啦
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {activeCards.length === 0 && (
            <div className="rounded-2xl p-4 bg-[#FDF2F4] border border-[#F3DCE1] text-center">
              <p className="text-[13px] text-[#A35766]">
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
                className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-[#F3F1F3] hover:bg-[#EAE7EB] text-[12.5px] text-[#524E54] transition cursor-pointer"
              >
                <span>已用顺手（{masteredCards.length}）</span>
                {showMastered ? (
                  <ChevronUp className="w-4 h-4 text-[#8E8891]" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-[#8E8891]" />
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
