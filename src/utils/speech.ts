// Lightweight Web Speech API wrappers:
// 1. SpeechSynthesis (TTS) for crisp English pronunciation
// 2. ManualSpeechSession (STT) with strict manual start / manual stop-and-send
//    that NEVER cuts off or auto-sends during user thinking pauses.

interface SpeechRecognitionEventLike extends Event {
  resultIndex: number
  results: {
    length: number
    [index: number]: {
      isFinal: boolean
      0: { transcript: string }
    }
  }
}

interface SpeechRecognitionErrorEventLike extends Event {
  error: string
}

interface SpeechRecognitionLike extends EventTarget {
  lang: string
  continuous: boolean
  interimResults: boolean
  maxAlternatives: number
  start: () => void
  stop: () => void
  abort: () => void
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null
  onerror: ((ev: SpeechRecognitionErrorEventLike) => void) | null
  onend: (() => void) | null
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor
    webkitSpeechRecognition?: SpeechRecognitionCtor
  }
  return w.SpeechRecognition || w.webkitSpeechRecognition || null
}

export function isSpeechRecognitionSupported(): boolean {
  return Boolean(getSpeechRecognitionCtor())
}

export function isSpeechSynthesisSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window
}

let activeUtterance: SpeechSynthesisUtterance | null = null

export function stopSpeaking(): void {
  if (!isSpeechSynthesisSupported()) return
  window.speechSynthesis.cancel()
  activeUtterance = null
}

function pickEnglishVoice(): SpeechSynthesisVoice | null {
  if (!isSpeechSynthesisSupported()) return null
  const voices = window.speechSynthesis.getVoices()
  if (!voices.length) return null

  const preferredNames = ['Samantha', 'Google US English', 'Aria', 'Jenny', 'Alex', 'Daniel']
  for (const name of preferredNames) {
    const found = voices.find((v) => v.name.includes(name) && v.lang.startsWith('en'))
    if (found) return found
  }
  return (
    voices.find((v) => v.lang === 'en-US') ||
    voices.find((v) => v.lang.startsWith('en')) ||
    null
  )
}

export function speakEnglish(
  text: string,
  callbacks?: { onStart?: () => void; onEnd?: () => void }
): void {
  if (!isSpeechSynthesisSupported()) {
    callbacks?.onEnd?.()
    return
  }

  window.speechSynthesis.cancel()
  const cleaned = text.replace(/💡[\s\S]*$/m, '').trim()
  if (!cleaned) {
    callbacks?.onEnd?.()
    return
  }

  const utterance = new SpeechSynthesisUtterance(cleaned)
  utterance.lang = 'en-US'
  utterance.rate = 0.96
  utterance.pitch = 1

  const voice = pickEnglishVoice()
  if (voice) utterance.voice = voice

  utterance.onstart = () => callbacks?.onStart?.()
  utterance.onend = () => {
    activeUtterance = null
    callbacks?.onEnd?.()
  }
  utterance.onerror = () => {
    activeUtterance = null
    callbacks?.onEnd?.()
  }

  activeUtterance = utterance
  window.speechSynthesis.speak(utterance)
  // Keep reference alive for Safari GC safety
  void activeUtterance
}

function joinTranscripts(base: string, addition: string): string {
  const a = base.trim()
  const b = addition.trim()
  if (!a) return b
  if (!b) return a
  // Add space between Latin characters, no extra space around CJK
  const needsSpace = /[A-Za-z0-9,.!?]$/.test(a) && /^[A-Za-z0-9]/.test(b)
  return needsSpace ? `${a} ${b}` : `${a}${b}`
}

/**
 * Manual-control voice recorder:
 * Keeps listening continuously across thinking pauses (restarting automatically if
 * the mobile browser pauses on silence) until the user explicitly taps Stop.
 */
export class ManualSpeechSession {
  private recognition: SpeechRecognitionLike | null = null
  private active = false
  private committedText = ''
  private interimText = ''
  private lang = 'en-US'
  private restartTimer: number | null = null
  private onUpdate: (text: string) => void
  private onError: (msg: string) => void

  constructor(callbacks: { onUpdate: (text: string) => void; onError: (msg: string) => void }) {
    this.onUpdate = callbacks.onUpdate
    this.onError = callbacks.onError
  }

  public isActive(): boolean {
    return this.active
  }

  public getTranscript(): string {
    return joinTranscripts(this.committedText, this.interimText)
  }

  public start(lang = 'en-US', initialText = ''): boolean {
    const Ctor = getSpeechRecognitionCtor()
    if (!Ctor) {
      this.onError('当前浏览器暂不支持语音识别，可以直接打字输入哦。')
      return false
    }

    this.cancel()
    this.active = true
    this.lang = lang
    this.committedText = initialText.trim()
    this.interimText = ''
    this.spawnRecognition(Ctor)
    return true
  }

  private spawnRecognition(Ctor: SpeechRecognitionCtor): void {
    if (!this.active) return

    const rec = new Ctor()
    rec.lang = this.lang
    rec.continuous = true
    rec.interimResults = true
    rec.maxAlternatives = 1

    let sessionFinals = ''

    rec.onresult = (event) => {
      if (!this.active) return
      let nextFinals = ''
      let nextInterim = ''

      for (let i = 0; i < event.results.length; i++) {
        const res = event.results[i]
        const chunk = res[0]?.transcript || ''
        if (res.isFinal) {
          nextFinals = joinTranscripts(nextFinals, chunk)
        } else {
          nextInterim = joinTranscripts(nextInterim, chunk)
        }
      }

      sessionFinals = nextFinals
      this.interimText = joinTranscripts(sessionFinals, nextInterim)
      this.onUpdate(this.getTranscript())
    }

    rec.onerror = (event) => {
      if (!this.active) return
      // 'no-speech' and 'aborted' are normal during thinking pauses; never cut off!
      if (event.error === 'no-speech' || event.error === 'aborted') {
        return
      }
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        this.active = false
        this.onError('麦克风权限未开启，可以在浏览器地址栏允许后重试，或直接打字。')
      } else if (event.error === 'audio-capture') {
        this.active = false
        this.onError('未检测到可用麦克风，请先打字输入。')
      }
    }

    rec.onend = () => {
      // Commit whatever this engine session captured
      if (sessionFinals) {
        this.committedText = joinTranscripts(this.committedText, sessionFinals)
        sessionFinals = ''
        this.interimText = ''
        this.onUpdate(this.getTranscript())
      } else if (this.interimText) {
        this.committedText = joinTranscripts(this.committedText, this.interimText)
        this.interimText = ''
        this.onUpdate(this.getTranscript())
      }

      // If user has NOT clicked Stop, seamlessly keep listening across thinking pauses!
      if (this.active) {
        const NextCtor = getSpeechRecognitionCtor()
        if (NextCtor) {
          this.restartTimer = window.setTimeout(() => {
            if (this.active) this.spawnRecognition(NextCtor)
          }, 180)
        }
      }
    }

    this.recognition = rec
    try {
      rec.start()
    } catch {
      // Retry gently once if browser was mid-teardown
      this.restartTimer = window.setTimeout(() => {
        if (this.active) {
          try {
            rec.start()
          } catch {
            this.active = false
            this.onError('语音输入启动未成功，请再点一次或改用打字。')
          }
        }
      }, 260)
    }
  }

  public stop(): string {
    this.active = false
    if (this.restartTimer !== null) {
      window.clearTimeout(this.restartTimer)
      this.restartTimer = null
    }
    const finalTranscript = this.getTranscript()
    if (this.recognition) {
      try {
        this.recognition.onend = null
        this.recognition.stop()
      } catch {
        // ignore
      }
      this.recognition = null
    }
    this.committedText = finalTranscript
    this.interimText = ''
    return finalTranscript
  }

  public cancel(): void {
    this.active = false
    if (this.restartTimer !== null) {
      window.clearTimeout(this.restartTimer)
      this.restartTimer = null
    }
    if (this.recognition) {
      try {
        this.recognition.onend = null
        this.recognition.abort()
      } catch {
        // ignore
      }
      this.recognition = null
    }
    this.committedText = ''
    this.interimText = ''
  }
}
