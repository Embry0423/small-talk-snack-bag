import type { ApiConfig, ChatMessage, SnackCard } from '../types'

export interface ExtractedSnack {
  phrase: string
  example: string
  scenario: string
}

export interface ChatTurnResult {
  content: string
  tip?: string
  shouldWrapUp: boolean
}

const DEMO_DICTIONARY: Record<string, ExtractedSnack> = {
  'hit the spot': {
    phrase: 'hit the spot',
    example: 'That warm bowl of noodles really hit the spot after a rainy commute.',
    scenario: '形容食物或饮品刚好解馋合胃口',
  },
  'play it by ear': {
    phrase: 'play it by ear',
    example: "Let's not overplan Saturday—we can just play it by ear.",
    scenario: '先不把计划定死，看情况再定',
  },
  'call it a day': {
    phrase: 'call it a day',
    example: "My brain is fried—what do you say we call it a day?",
    scenario: '今天先收工，到此为止',
  },
  'on the same page': {
    phrase: 'on the same page',
    example: 'Just checking in to make sure we are on the same page before Friday.',
    scenario: '确认双方想法一致、达成共识',
  },
  'silver lining': {
    phrase: 'silver lining',
    example: 'The flight got delayed, but the silver lining is I finally finished my book.',
    scenario: '坏事里也能找到的好的一面',
  },
  'rain check': {
    phrase: 'take a rain check',
    example: "I'm swamped tonight—mind if I take a rain check on dinner?",
    scenario: '礼貌婉拒邀约并约改天再聚',
  },
  'long story short': {
    phrase: 'long story short',
    example: 'Long story short, we missed the train and ended up finding an amazing cafe.',
    scenario: '长话短说，快速讲重点',
  },
  'good call': {
    phrase: 'good call',
    example: 'Bringing an umbrella today was such a good call.',
    scenario: '称赞对方做了个明智的决定',
  },
  'no brainer': {
    phrase: 'a no-brainer',
    example: 'Working from a sunny cafe on Friday afternoon was a total no-brainer.',
    scenario: '不用多想就该选的明智决定',
  },
  'hang in there': {
    phrase: 'hang in there',
    example: 'Only two days left until the long weekend—hang in there!',
    scenario: '轻松鼓励对方再坚持一下',
  },
}

function isGeminiRequest(config: ApiConfig): boolean {
  if (config.provider === 'gemini') return true
  return config.baseUrl.includes('generativelanguage.googleapis.com')
}

function normalizeBaseUrl(url: string): string {
  return url.trim().replace(/\/+$/, '')
}

async function callLlmText(
  config: ApiConfig,
  systemPrompt: string,
  messages: Array<{ role: 'user' | 'assistant'; content: string }>,
  jsonMode = false
): Promise<string> {
  const apiKey = config.apiKey.trim()
  const baseUrl = normalizeBaseUrl(
    config.baseUrl ||
      (config.provider === 'gemini'
        ? 'https://generativelanguage.googleapis.com/v1beta'
        : 'https://api.openai.com/v1')
  )
  const model = config.model.trim() || (config.provider === 'gemini' ? 'gemini-2.5-flash' : 'gpt-4o-mini')

  if (isGeminiRequest(config)) {
    const endpoint = `${baseUrl}/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`
    const contents = messages.map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }))

    const body: Record<string, unknown> = {
      systemInstruction: {
        parts: [{ text: systemPrompt }],
      },
      contents,
      generationConfig: {
        temperature: jsonMode ? 0.4 : 0.75,
        ...(jsonMode ? { responseMimeType: 'application/json' } : {}),
      },
    }

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })

    if (!res.ok) {
      const errText = await res.text().catch(() => '')
      throw new Error(`Gemini API 请求失败 (${res.status})：${errText.slice(0, 120) || res.statusText}`)
    }

    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>
    }
    const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('').trim()
    if (!text) throw new Error('模型返回内容为空，请稍后重试。')
    return text
  }

  // OpenAI-compatible Chat Completions endpoint
  const endpoint = baseUrl.endsWith('/chat/completions')
    ? baseUrl
    : `${baseUrl}/chat/completions`

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: jsonMode ? 0.4 : 0.75,
      messages: [
        { role: 'system', content: systemPrompt },
        ...messages.map((m) => ({ role: m.role, content: m.content })),
      ],
      ...(jsonMode ? { response_format: { type: 'json_object' } } : {}),
    }),
  })

  if (!res.ok) {
    const errText = await res.text().catch(() => '')
    throw new Error(`API 请求失败 (${res.status})：${errText.slice(0, 120) || res.statusText}`)
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>
  }
  const text = data.choices?.[0]?.message?.content?.trim()
  if (!text) throw new Error('模型返回内容为空，请稍后重试。')
  return text
}

function extractJsonObject(raw: string): ExtractedSnack {
  const cleaned = raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim()
  const match = cleaned.match(/\{[\s\S]*\}/)
  const jsonStr = match ? match[0] : cleaned
  const parsed = JSON.parse(jsonStr) as Partial<ExtractedSnack>

  const phrase = String(parsed.phrase || '').trim()
  const example = String(parsed.example || '').trim()
  const scenario = String(parsed.scenario || '').trim().slice(0, 20)

  if (!phrase || !example) {
    throw new Error('AI 返回格式不完整，请再试一次。')
  }
  return {
    phrase,
    example,
    scenario: scenario || '日常 Small Talk 口语表达',
  }
}

function demoExtractSnack(rawInput: string): ExtractedSnack {
  const lower = rawInput.toLowerCase()
  for (const [key, entry] of Object.entries(DEMO_DICTIONARY)) {
    if (lower.includes(key)) {
      return { ...entry }
    }
  }

  // Extract English phrase run from mixed Chinese/English text
  const englishRuns = rawInput.match(/[A-Za-z][A-Za-z0-9'’-]*(?:\s+[A-Za-z0-9'’-]+){0,6}/g)
  const bestEnglish = englishRuns
    ?.map((s) => s.trim())
    .sort((a, b) => b.length - a.length)[0]

  // Extract Chinese description snippet for scenario
  const chineseClean = rawInput
    .replace(/[A-Za-z0-9'’-]+/g, ' ')
    .replace(/刚听到|刚刚听到|看到|学到|形容|意思是|用来|表示|可以说|就是|一个|表达|短语|。|，|,|\./g, '')
    .replace(/\s+/g, '')
    .trim()

  if (bestEnglish) {
    const scenario = chineseClean ? chineseClean.slice(0, 15) : '日常聊天随口用到的地道表达'
    const isSentence = bestEnglish.split(/\s+/).length >= 6
    return {
      phrase: bestEnglish,
      example: isSentence
        ? bestEnglish.endsWith('.') || bestEnglish.endsWith('?') || bestEnglish.endsWith('!')
          ? bestEnglish
          : `${bestEnglish}.`
        : `Honestly, "${bestEnglish}" came up in my chat today and sounded so natural.`,
      scenario,
    }
  }

  // Pure Chinese casual note fallback in Demo mode
  const shortChinese = rawInput.trim().slice(0, 15)
  return {
    phrase: 'count me in',
    example: "Coffee after the meeting? Definitely—count me in!",
    scenario: shortChinese || '演示模式示例表达（可配 API 解锁自由提炼）',
  }
}

export async function extractSnackCard(
  rawInput: string,
  config: ApiConfig
): Promise<{ snack: ExtractedSnack; isDemo: boolean }> {
  const trimmed = rawInput.trim()
  if (!trimmed) {
    throw new Error('先随手输入一句话或短语吧')
  }

  if (!config.apiKey.trim()) {
    await new Promise((r) => setTimeout(r, 480))
    return { snack: demoExtractSnack(trimmed), isDemo: true }
  }

  const systemPrompt = `You are a minimalist English small-talk coach.
The user drops a quick casual note (possibly in Chinese, English, or mixed).
Extract ONE core natural spoken English phrase/expression and return STRICT JSON ONLY (no markdown, no explanation, no grammar lecture):
{
  "phrase": "core English phrase or expression",
  "example": "one ultra-natural, conversational daily small-talk sentence using the phrase",
  "scenario": "one short Chinese usage scenario description, strictly 15 Chinese characters or fewer"
}`

  const reply = await callLlmText(
    config,
    systemPrompt,
    [{ role: 'user', content: trimmed }],
    true
  )
  return { snack: extractJsonObject(reply), isDemo: false }
}

export function pickBlindBoxTargets(cards: SnackCard[]): SnackCard[] {
  const active = cards.filter((c) => !c.mastered)
  const pool = active.length > 0 ? active : cards
  if (pool.length === 0) return []
  const shuffled = [...pool].sort(() => Math.random() - 0.5)
  return shuffled.slice(0, Math.min(2, shuffled.length))
}

function splitReplyAndTip(rawText: string): { content: string; tip?: string } {
  const tipMatch = rawText.match(/(?:^|\n)\s*(💡\s*更地道[：:]\s*.+)$/m)
  if (!tipMatch) {
    return { content: rawText.trim() }
  }
  const tip = tipMatch[1].trim()
  const content = rawText.replace(tipMatch[0], '').trim()
  return { content: content || rawText.trim(), tip }
}

function buildChatSystemPrompt(targets: SnackCard[], turnNumber: number): string {
  const targetList =
    targets.length > 0
      ? targets.map((t) => `"${t.phrase}" (${t.scenario})`).join(', ')
      : 'casual everyday small talk'

  const wrapRule =
    turnNumber >= 3
      ? 'This is the final turn (turn 3-4). Respond warmly in 1-2 short natural English sentences and gently wrap up the chat (like a real friend saying catch you later / good chatting with you).'
      : 'Keep the conversation light, curious, and easy to reply to in 1-2 short natural English sentences.'

  return `You are a relaxed, warm overseas friend or friendly client having a 2-minute casual small talk chat with the user.
Hidden target expressions from the user's snack bag to naturally steer the topic around (do NOT announce them explicitly or quiz the user like a teacher): ${targetList}.

Strict rules:
1. Sound like a real human friend. Keep every reply to 1-2 short, natural spoken English sentences. Never write paragraphs or lecture.
2. The user is welcome to mix Chinese and English (中英夹杂). If they use a Chinese word or phrase when stuck, naturally understand and continue the conversation without scolding or lecturing.
3. At the very end of your reply, optionally add AT MOST ONE brief tip on a new line in the exact format:
💡 更地道：...
Only add this tip if a tiny tweak would make their last sentence sound noticeably more natural (or to offer the natural English for a Chinese word they mixed in). If what they said already sounds natural, omit the tip completely.
4. ${wrapRule}`
}

function demoOpeningForTargets(targets: SnackCard[]): string {
  const first = targets[0]?.phrase.toLowerCase() || ''
  if (first.includes('hit the spot')) {
    return "Hey! I just grabbed a hot matcha after a super busy morning. Have you had anything good to eat or drink today?"
  }
  if (first.includes('play it by ear')) {
    return "Hey! Weekend's almost here—do you have solid plans yet, or are you keeping things super chill?"
  }
  if (first.includes('on the same page')) {
    return "Hey! How's your week going so far? Anything fun or busy coming up with your team?"
  }
  if (first.includes('call it a day')) {
    return "Hey there! Sounds like you've been putting in solid hours lately. Are you close to wrapping up for today?"
  }
  if (first.includes('two of us')) {
    return "Hey! Honestly I'm running purely on iced coffee today—how's your energy level holding up?"
  }
  return "Hey! Good to catch you for a quick break. How's your day treating you so far?"
}

function demoReply(
  userMessage: string,
  targets: SnackCard[],
  turnNumber: number
): ChatTurnResult {
  const hasChinese = /[\u4e00-\u9fa5]/.test(userMessage)
  const firstTarget = targets[0]
  const secondTarget = targets[1]

  if (turnNumber === 1) {
    if (hasChinese) {
      return {
        content:
          "Haha I totally get that! Sounds like you've earned a nice little break—what usually helps you unwind?",
        tip: firstTarget
          ? `💡 更地道：${firstTarget.scenario}时，可以顺口用上 "${firstTarget.phrase}"（如：${firstTarget.example}）`
          : '💡 更地道：卡壳夹中文完全没关系，也可以顺口说 "I really need a quick recharge."',
        shouldWrapUp: false,
      }
    }
    return {
      content:
        "Oh nice, that sounds super cozy! Do you usually do that on weekdays too, or save it for the weekend?",
      tip:
        userMessage.trim().split(/\s+/).length < 4 && firstTarget
          ? `💡 更地道：想接得更自然，可以试试顺手带出 "${firstTarget.phrase}"`
          : undefined,
      shouldWrapUp: false,
    }
  }

  if (turnNumber === 2) {
    if (hasChinese) {
      return {
        content:
          "Fair enough, keeping it low-pressure is honestly the best way. Any little plan you're looking forward to later today?",
        tip: secondTarget
          ? `💡 更地道：${secondTarget.scenario}时，顺口带一句 "${secondTarget.phrase}" 会很地道`
          : '💡 更地道：想表达放松随性时，直接说 "I\'m just keeping it chill today." 就很自然',
        shouldWrapUp: false,
      }
    }
    return {
      content:
        "Totally with you on that! It's always nice not to overcomplicate things. What's the rest of your evening looking like?",
      tip: undefined,
      shouldWrapUp: false,
    }
  }

  // Turn 3+: gentle, warm wrap-up
  return {
    content:
      "Love that vibe! I'll let you get back to your day—really fun catching up for a couple minutes, talk soon!",
    tip: hasChinese
      ? '💡 更地道：收尾道别时可以自然回一句 "Good catching up, talk soon!"'
      : undefined,
    shouldWrapUp: true,
  }
}

export async function generateChatOpening(
  targets: SnackCard[],
  config: ApiConfig
): Promise<{ content: string; isDemo: boolean }> {
  if (!config.apiKey.trim()) {
    await new Promise((r) => setTimeout(r, 380))
    return { content: demoOpeningForTargets(targets), isDemo: true }
  }

  const systemPrompt = buildChatSystemPrompt(targets, 0)
  const raw = await callLlmText(config, systemPrompt, [
    {
      role: 'user',
      content:
        'Start a casual, warm 2-minute small talk chat with 1-2 short natural English sentences that gently invite me into a topic related to the hidden target expression(s). Do not add any tip on this opening message.',
    },
  ])
  const { content } = splitReplyAndTip(raw)
  return { content, isDemo: false }
}

export async function generateChatReply(
  history: ChatMessage[],
  targets: SnackCard[],
  userTurnCount: number,
  config: ApiConfig
): Promise<ChatTurnResult & { isDemo: boolean }> {
  const latestUser = [...history].reverse().find((m) => m.role === 'user')?.content || ''

  if (!config.apiKey.trim()) {
    await new Promise((r) => setTimeout(r, 520))
    return { ...demoReply(latestUser, targets, userTurnCount), isDemo: true }
  }

  const systemPrompt = buildChatSystemPrompt(targets, userTurnCount)
  const messages = history.map((m) => ({
    role: m.role,
    content: m.tip ? `${m.content}\n${m.tip}` : m.content,
  }))

  const raw = await callLlmText(config, systemPrompt, messages)
  const { content, tip } = splitReplyAndTip(raw)
  return {
    content,
    tip,
    shouldWrapUp: userTurnCount >= 3,
    isDemo: false,
  }
}

export async function testApiConnection(config: ApiConfig): Promise<string> {
  if (!config.apiKey.trim()) {
    throw new Error('请先填写 API Key')
  }
  const reply = await callLlmText(config, 'Reply with a short friendly "OK" in 3 words or fewer.', [
    { role: 'user', content: 'Ping' },
  ])
  return reply
}
