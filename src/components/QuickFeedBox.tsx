import { useEffect, useRef, useState } from 'react'
import { Loader2, Mic, Sparkles, Square } from 'lucide-react'
import { isSpeechRecognitionSupported, ManualSpeechSession } from '../utils/speech'

interface QuickFeedBoxProps {
  onFeed: (rawInput: string) => Promise<void>
  onNotify: (msg: string) => void
}

export function QuickFeedBox({ onFeed, onNotify }: QuickFeedBoxProps) {
  const [text, setText] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isListening, setIsListening] = useState(false)
  const [errorHint, setErrorHint] = useState<string | null>(null)

  const speechRef = useRef<ManualSpeechSession | null>(null)
  const speechSupported = isSpeechRecognitionSupported()

  useEffect(() => {
    speechRef.current = new ManualSpeechSession({
      onUpdate: (transcript) => {
        setText(transcript)
      },
      onError: (msg) => {
        setIsListening(false)
        onNotify(msg)
      },
    })
    return () => {
      speechRef.current?.cancel()
    }
  }, [onNotify])

  const handleToggleVoice = () => {
    if (!speechSupported) {
      onNotify('当前浏览器暂不支持语音转文字，可以直接打字输入哦')
      return
    }
    if (isListening) {
      const captured = speechRef.current?.stop() || text
      setText(captured)
      setIsListening(false)
      return
    }
    setErrorHint(null)
    const started = speechRef.current?.start('zh-CN', text)
    if (started) {
      setIsListening(true)
    }
  }

  const handleSubmit = async () => {
    if (isListening) {
      const captured = speechRef.current?.stop() || text
      setText(captured)
      setIsListening(false)
      if (!captured.trim()) return
      await submitText(captured)
      return
    }
    if (!text.trim() || isSubmitting) return
    await submitText(text)
  }

  const submitText = async (value: string) => {
    setErrorHint(null)
    setIsSubmitting(true)
    try {
      await onFeed(value)
      setText('')
    } catch (err) {
      setErrorHint(err instanceof Error ? err.message : '提炼没有成功，请稍后再试一次')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section className="px-4 pb-3" aria-label="极速投喂框">
      <div className="card-surface rounded-2xl p-3.5">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[12.5px] font-medium text-[#524E54]">
            极速投喂 · 10 秒攒一个表达
          </span>
          {isListening && (
            <span className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-[#A35766]">
              <span className="w-2 h-2 rounded-full bg-[#D88C9A] recording-dot" />
              正在收音，说完再点停止
            </span>
          )}
        </div>

        <textarea
          id="input-quick-feed"
          rows={2}
          value={text}
          disabled={isSubmitting}
          onChange={(e) => {
            setText(e.target.value)
            if (errorHint) setErrorHint(null)
          }}
          onKeyDown={(e) => {
            if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
              e.preventDefault()
              void handleSubmit()
            }
          }}
          placeholder="刷视频或听歌时随手记一句，如：刚听到 hit the spot 形容食物特别合胃口"
          className="w-full resize-none rounded-xl bg-[#F3F1F3] px-3 py-2.5 text-[14px] leading-relaxed text-[#2F2D30] placeholder:text-[#8E8891] border border-transparent focus:border-[#F3DCE1] focus:bg-white focus:outline-none transition"
        />

        {errorHint && (
          <p className="mt-2 text-[12px] text-[#6D5B62] bg-[#F6F3F5] border border-[#ECE9EC] px-2.5 py-1.5 rounded-lg">
            {errorHint}
          </p>
        )}

        <div className="flex items-center justify-between gap-2 mt-2.5">
          <button
            id="btn-feed-voice"
            type="button"
            disabled={isSubmitting}
            onClick={handleToggleVoice}
            className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-xl text-[13px] font-medium transition active:scale-[0.98] cursor-pointer border ${
              isListening
                ? 'bg-[#FDF2F4] border-[#F3DCE1] text-[#A35766]'
                : 'bg-[#F3F1F3] hover:bg-[#EAE7EB] border-[#ECE9EC] text-[#524E54]'
            }`}
          >
            {isListening ? (
              <>
                <Square className="w-3.5 h-3.5 fill-current text-[#D88C9A]" />
                <span>停止语音</span>
              </>
            ) : (
              <>
                <Mic className="w-3.5 h-3.5 text-[#D88C9A]" strokeWidth={2} />
                <span>语音输入</span>
              </>
            )}
          </button>

          <button
            id="btn-feed-submit"
            type="button"
            disabled={isSubmitting || (!text.trim() && !isListening)}
            onClick={() => void handleSubmit()}
            className="inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-xl bg-[#D88C9A] hover:bg-[#C77786] active:bg-[#C77786] disabled:bg-[#DDD9DE] disabled:text-[#F7F6F7] text-white text-[13px] font-medium transition active:scale-[0.98] cursor-pointer disabled:cursor-not-allowed"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>提炼装袋中...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5" strokeWidth={2} />
                <span>扔进袋子</span>
              </>
            )}
          </button>
        </div>
      </div>
    </section>
  )
}
