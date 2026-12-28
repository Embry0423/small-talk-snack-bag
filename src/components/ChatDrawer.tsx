import { useCallback, useEffect, useRef, useState } from 'react'
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Mic,
  RefreshCw,
  Send,
  Square,
  Volume2,
  X,
} from 'lucide-react'
import {
  generateChatOpening,
  generateChatReply,
  pickBlindBoxTargets,
} from '../services/ai'
import type { ApiConfig, ChatMessage, SnackCard } from '../types'
import {
  isSpeechRecognitionSupported,
  ManualSpeechSession,
  speakEnglish,
  stopSpeaking,
} from '../utils/speech'

interface ChatDrawerProps {
  open: boolean
  cards: SnackCard[]
  apiConfig: ApiConfig
  onCompleteSession: () => void
  onNotify: (msg: string) => void
  onClose: () => void
}

const TARGET_TURNS = 3

export function ChatDrawer({
  open,
  cards,
  apiConfig,
  onCompleteSession,
  onNotify,
  onClose,
}: ChatDrawerProps) {
  const [targets, setTargets] = useState<SnackCard[]>([])
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [draft, setDraft] = useState('')
  const [isThinking, setIsThinking] = useState(false)
  const [isRecording, setIsRecording] = useState(false)
  const [voiceLang, setVoiceLang] = useState<'en-US' | 'zh-CN'>('en-US')
  const [showTargets, setShowTargets] = useState(false)
  const [completed, setCompleted] = useState(false)
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null)
  const [errorHint, setErrorHint] = useState<string | null>(null)

  const speechRef = useRef<ManualSpeechSession | null>(null)
  const scrollEndRef = useRef<HTMLDivElement | null>(null)
  const sessionTokenRef = useRef(0)
  const speechSupported = isSpeechRecognitionSupported()

  const userTurnCount = messages.filter((m) => m.role === 'user').length

  const startFreshSession = useCallback(async () => {
    stopSpeaking()
    speechRef.current?.cancel()
    setIsRecording(false)
    setSpeakingMsgId(null)
    setDraft('')
    setCompleted(false)
    setShowTargets(false)
    setErrorHint(null)

    const token = ++sessionTokenRef.current
    const chosen = pickBlindBoxTargets(cards)
    setTargets(chosen)
    setMessages([])
    setIsThinking(true)

    try {
      const opening = await generateChatOpening(chosen, apiConfig)
      if (token !== sessionTokenRef.current) return
      setMessages([
        {
          id: `ai-open-${Date.now()}`,
          role: 'assistant',
          content: opening.content,
          timestamp: new Date().toISOString(),
        },
      ])
    } catch (err) {
      if (token !== sessionTokenRef.current) return
      setErrorHint(err instanceof Error ? err.message : '开场生成失败，请检查设置或重试')
      setMessages([
        {
          id: `ai-fallback-${Date.now()}`,
          role: 'assistant',
          content: "Hey! How's your day going so far? Anything nice happen today?",
          timestamp: new Date().toISOString(),
        },
      ])
    } finally {
      if (token === sessionTokenRef.current) {
        setIsThinking(false)
      }
    }
  }, [apiConfig, cards])

  useEffect(() => {
    speechRef.current = new ManualSpeechSession({
      onUpdate: (transcript) => {
        setDraft(transcript)
      },
      onError: (msg) => {
        setIsRecording(false)
        onNotify(msg)
      },
    })
    return () => {
      speechRef.current?.cancel()
      stopSpeaking()
    }
  }, [onNotify])

  useEffect(() => {
    if (open) {
      void startFreshSession()
    } else {
      speechRef.current?.cancel()
      stopSpeaking()
      setIsRecording(false)
      setSpeakingMsgId(null)
    }
  }, [open, startFreshSession])

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isThinking, completed])

  if (!open) return null

  const sendMessage = async (rawText: string) => {
    const trimmed = rawText.trim()
    if (!trimmed || isThinking) return

    setErrorHint(null)
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestamp: new Date().toISOString(),
    }

    const nextHistory = [...messages, userMsg]
    const nextUserTurns = nextHistory.filter((m) => m.role === 'user').length
    const token = sessionTokenRef.current

    setMessages(nextHistory)
    setDraft('')
    setIsThinking(true)

    try {
      const reply = await generateChatReply(nextHistory, targets, nextUserTurns, apiConfig)
      if (token !== sessionTokenRef.current) return

      const aiMsg: ChatMessage = {
        id: `ai-${Date.now()}`,
        role: 'assistant',
        content: reply.content,
        tip: reply.tip,
        timestamp: new Date().toISOString(),
      }
      setMessages((prev) => [...prev, aiMsg])

      if (reply.shouldWrapUp && !completed) {
        setCompleted(true)
        onCompleteSession()
      }
    } catch (err) {
      if (token !== sessionTokenRef.current) return
      setErrorHint(err instanceof Error ? err.message : '回复遇到一点小波动，可以重试一次')
    } finally {
      if (token === sessionTokenRef.current) {
        setIsThinking(false)
      }
    }
  }

  // Manual start voice recording — NEVER auto-cuts during thinking pauses
  const handleStartManualVoice = () => {
    if (!speechSupported) {
      onNotify('当前浏览器暂不支持语音输入，可以直接打字聊天（支持中英夹杂）')
      return
    }
    stopSpeaking()
    setSpeakingMsgId(null)
    setErrorHint(null)
    const started = speechRef.current?.start(voiceLang, draft)
    if (started) {
      setIsRecording(true)
    }
  }

  const handleStopAndSend = () => {
    const finalTranscript = speechRef.current?.stop() ?? draft
    setIsRecording(false)
    setDraft(finalTranscript)
    if (finalTranscript.trim()) {
      void sendMessage(finalTranscript)
    } else {
      onNotify('刚才没有听到内容，可以再试一次或直接打字')
    }
  }

  const handleStopKeepDraft = () => {
    const finalTranscript = speechRef.current?.stop() ?? draft
    setIsRecording(false)
    setDraft(finalTranscript)
  }

  const handleCancelRecording = () => {
    speechRef.current?.cancel()
    setIsRecording(false)
  }

  const handleSpeakMessage = (msg: ChatMessage) => {
    if (speakingMsgId === msg.id) {
      stopSpeaking()
      setSpeakingMsgId(null)
      return
    }
    speakEnglish(msg.content, {
      onStart: () => setSpeakingMsgId(msg.id),
      onEnd: () => setSpeakingMsgId((prev) => (prev === msg.id ? null : prev)),
    })
  }

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-[#2F2D30]/28 backdrop-blur-[2px] drawer-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="随便聊 2 句"
    >
      <div
        className="w-full max-w-[430px] h-[86dvh] bg-[#F7F6F7] rounded-t-[28px] border-t border-[#ECE9EC] shadow-2xl flex flex-col overflow-hidden drawer-sheet"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Handle */}
        <div className="flex justify-center pt-2.5 pb-1 shrink-0">
          <div className="w-9 h-1 rounded-full bg-[#DCD8DD]" />
        </div>

        {/* Header */}
        <div className="px-4 pt-1 pb-3 border-b border-[#ECE9EC] shrink-0">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-[16px] font-semibold text-[#2F2D30]">随便聊 2 句</h2>
                <div
                  className="flex items-center gap-1"
                  aria-label={`对话进度 ${Math.min(userTurnCount, TARGET_TURNS)}/${TARGET_TURNS}`}
                >
                  {[0, 1, 2].map((idx) => (
                    <span
                      key={idx}
                      className={`h-1.5 rounded-full transition-all ${
                        idx < userTurnCount
                          ? 'w-3.5 bg-[#D88C9A]'
                          : 'w-1.5 bg-[#DCD8DD]'
                      }`}
                    />
                  ))}
                </div>
              </div>
              <p className="text-[11.5px] text-[#8E8891] mt-0.5">
                允许中英夹杂 · 卡壳直接说中文也能自然接住
              </p>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => void startFreshSession()}
                aria-label="换一个话题"
                title="换一个盲盒话题"
                className="w-8 h-8 rounded-full flex items-center justify-center text-[#8E8891] hover:bg-[#ECE9EC] hover:text-[#2F2D30] cursor-pointer transition"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
              <button
                id="btn-close-chat"
                type="button"
                onClick={onClose}
                aria-label="关闭对话"
                className="w-8 h-8 rounded-full flex items-center justify-center text-[#8E8891] hover:bg-[#ECE9EC] hover:text-[#2F2D30] cursor-pointer transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Blind-box target peek bar */}
          {targets.length > 0 && (
            <div className="mt-2.5 flex items-center justify-between gap-2 rounded-xl bg-[#F3F1F3] px-3 py-1.5">
              <div className="text-[11.5px] text-[#524E54] truncate">
                {showTargets ? (
                  <span>
                    盲盒目标：
                    <span className="font-en font-semibold text-[#A35766]">
                      {targets.map((t) => t.phrase).join(' · ')}
                    </span>
                  </span>
                ) : (
                  <span>已悄悄从袋子抽好 {targets.length} 个隐藏表达</span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setShowTargets((v) => !v)}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-[#A35766] hover:text-[#8B4452] shrink-0 cursor-pointer"
              >
                {showTargets ? (
                  <>
                    <EyeOff className="w-3 h-3" />
                    <span>藏起来</span>
                  </>
                ) : (
                  <>
                    <Eye className="w-3 h-3" />
                    <span>偷看提示</span>
                  </>
                )}
              </button>
            </div>
          )}
        </div>

        {/* Message List */}
        <div className="flex-1 overflow-y-auto no-scrollbar px-4 py-4 space-y-3.5">
          {messages.map((msg) => {
            const isAi = msg.role === 'assistant'
            const isSpeaking = speakingMsgId === msg.id

            if (isAi) {
              return (
                <div key={msg.id} className="flex items-start gap-2 max-w-[92%] soft-enter">
                  <div className="flex-1 card-surface rounded-2xl rounded-tl-md px-3.5 py-2.5">
                    <p className="font-en text-[14.5px] leading-relaxed text-[#2F2D30]">
                      {msg.content}
                    </p>
                    {msg.tip && (
                      <div className="mt-2 pt-2 border-t border-[#F1EEF1] text-[12px] leading-relaxed text-[#A35766]">
                        {msg.tip}
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleSpeakMessage(msg)}
                    aria-label="朗读这条回复"
                    title="朗读"
                    className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-1 transition cursor-pointer ${
                      isSpeaking
                        ? 'bg-[#FDF2F4] text-[#C77786]'
                        : 'bg-[#F3F1F3] text-[#8E8891] hover:bg-[#EAE7EB] hover:text-[#2F2D30]'
                    }`}
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                </div>
              )
            }

            return (
              <div key={msg.id} className="flex justify-end soft-enter">
                <div className="max-w-[84%] rounded-2xl rounded-tr-md bg-[#FDF2F4] border border-[#F3DCE1] px-3.5 py-2.5 text-[14px] leading-relaxed text-[#2F2D30]">
                  {msg.content}
                </div>
              </div>
            )
          })}

          {isThinking && (
            <div className="flex items-center gap-2 text-[12.5px] text-[#8E8891] px-1">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#D88C9A]" />
              <span>对方正在回复...</span>
            </div>
          )}

          {errorHint && (
            <div className="rounded-xl bg-[#F3F1F3] border border-[#ECE9EC] px-3 py-2 text-[12px] text-[#6D5B62]">
              {errorHint}
            </div>
          )}

          {completed && (
            <div className="rounded-2xl bg-[#FDF2F4] border border-[#F3DCE1] p-3.5 soft-enter space-y-2.5">
              <div className="flex items-center gap-2 text-[#A35766] font-semibold text-[14px]">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-[#D88C9A]" />
                <span>今日微输出已完成，日历已自动点亮</span>
              </div>
              <p className="text-[12.5px] text-[#524E54] leading-relaxed">
                每天轻松说这 2 分钟就够啦，想继续聊也可以，或直接收工回零食袋。
              </p>
              <div className="flex items-center gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 h-9 rounded-xl bg-[#D88C9A] hover:bg-[#C77786] text-white text-[13px] font-medium cursor-pointer transition"
                >
                  收工回零食袋
                </button>
                <button
                  type="button"
                  onClick={() => void startFreshSession()}
                  className="h-9 px-3.5 rounded-xl bg-white hover:bg-[#F7F6F7] text-[#524E54] text-[13px] font-medium border border-[#F3DCE1] cursor-pointer transition"
                >
                  再抽一轮
                </button>
              </div>
            </div>
          )}

          <div ref={scrollEndRef} />
        </div>

        {/* Bottom Composer with Strict Manual Start / Manual Stop-and-Send Voice Mode */}
        <div className="px-4 pt-2.5 pb-[max(14px,env(safe-area-inset-bottom))] border-t border-[#ECE9EC] bg-[#F7F6F7] shrink-0">
          {isRecording ? (
            <div className="rounded-2xl bg-[#FDF2F4] border border-[#F3DCE1] p-3 space-y-2.5 soft-enter">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#A35766]">
                  <span className="w-2 h-2 rounded-full bg-[#D88C9A] recording-dot" />
                  正在听你说 · 停顿思考不会被截断
                </span>
                <span className="text-[11px] text-[#8E8891]">
                  {voiceLang === 'en-US' ? '英语优先' : '中英混合'}
                </span>
              </div>

              <div className="min-h-[44px] max-h-[96px] overflow-y-auto rounded-xl bg-white px-3 py-2 text-[13.5px] leading-relaxed text-[#2F2D30] border border-[#F3DCE1]">
                {draft ? (
                  draft
                ) : (
                  <span className="text-[#8E8891]">慢慢说，卡壳夹中文也可以，说完再点下方结束发送...</span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCancelRecording}
                  className="h-10 px-3 rounded-xl bg-white hover:bg-[#F7F6F7] text-[#8E8891] text-[12.5px] font-medium border border-[#ECE9EC] cursor-pointer transition"
                >
                  取消
                </button>
                <button
                  type="button"
                  onClick={handleStopKeepDraft}
                  className="h-10 px-3 rounded-xl bg-white hover:bg-[#F7F6F7] text-[#524E54] text-[12.5px] font-medium border border-[#F3DCE1] cursor-pointer transition"
                >
                  停下编辑
                </button>
                <button
                  id="btn-chat-voice-stop-send"
                  type="button"
                  onClick={handleStopAndSend}
                  className="flex-1 h-10 rounded-xl bg-[#D88C9A] hover:bg-[#C77786] active:bg-[#C77786] active:scale-[0.98] text-white text-[13.5px] font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer transition"
                >
                  <Square className="w-3.5 h-3.5 fill-current" />
                  <span>结束并发送</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center justify-between px-0.5">
                <span className="text-[11px] text-[#8E8891]">
                  手动点开始、说完点结束，放心思考不打断
                </span>
                <button
                  type="button"
                  onClick={() => setVoiceLang((l) => (l === 'en-US' ? 'zh-CN' : 'en-US'))}
                  className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-[#F3F1F3] text-[#524E54] hover:bg-[#EAE7EB] border border-[#ECE9EC] cursor-pointer transition"
                >
                  语音识别：{voiceLang === 'en-US' ? 'EN' : '中英'}
                </button>
              </div>

              <div className="flex items-end gap-2">
                <button
                  id="btn-chat-voice-start"
                  type="button"
                  disabled={isThinking}
                  onClick={handleStartManualVoice}
                  aria-label="开始手动语音输入"
                  className="h-11 px-3 rounded-2xl bg-[#FDF2F4] hover:bg-[#F9E6EA] active:scale-95 text-[#A35766] text-[13px] font-medium inline-flex items-center gap-1.5 border border-[#F3DCE1] shrink-0 cursor-pointer transition disabled:opacity-50"
                >
                  <Mic className="w-4 h-4 text-[#D88C9A]" />
                  <span>说话</span>
                </button>

                <textarea
                  id="input-chat-reply"
                  rows={1}
                  value={draft}
                  style={draft ? undefined : { height: '44px' }}
                  disabled={isThinking}
                  onChange={(e) => {
                    setDraft(e.target.value)
                    e.target.style.height = '44px'
                    e.target.style.height = `${Math.min(e.target.scrollHeight, 96)}px`
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault()
                      void sendMessage(draft)
                    }
                  }}
                  placeholder="打字回复，中英夹杂都行"
                  className="flex-1 h-[44px] max-h-[96px] resize-none rounded-2xl bg-white px-3.5 py-2.5 text-[14px] leading-[22px] text-[#2F2D30] placeholder:text-[#8E8891] border border-[#ECE9EC] focus:border-[#F3DCE1] focus:outline-none transition overflow-y-auto"
                />

                <button
                  id="btn-chat-send"
                  type="button"
                  disabled={isThinking || !draft.trim()}
                  onClick={() => void sendMessage(draft)}
                  aria-label="发送消息"
                  className="w-11 h-11 rounded-2xl bg-[#D88C9A] hover:bg-[#C77786] disabled:bg-[#DDD9DE] text-white flex items-center justify-center shrink-0 active:scale-95 cursor-pointer disabled:cursor-not-allowed transition"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
