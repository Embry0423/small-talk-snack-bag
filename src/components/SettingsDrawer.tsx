import { useEffect, useRef, useState } from 'react'
import {
  Check,
  Download,
  Eye,
  EyeOff,
  Loader2,
  RotateCcw,
  Sparkles,
  Upload,
  X,
} from 'lucide-react'
import { testApiConnection } from '../services/ai'
import type { ApiConfig, ApiProvider } from '../types'

interface SettingsDrawerProps {
  open: boolean
  config: ApiConfig
  onSaveConfig: (next: ApiConfig) => void
  onExportBackup: () => void
  onImportBackup: (fileContent: string) => void
  onResetDemo: () => void
  onNotify: (msg: string) => void
  onClose: () => void
}

const PROVIDER_DEFAULTS: Record<ApiProvider, { baseUrl: string; model: string }> = {
  gemini: {
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    model: 'gemini-2.5-flash',
  },
  openai: {
    baseUrl: 'https://api.openai.com/v1',
    model: 'gpt-4o-mini',
  },
}

export function SettingsDrawer({
  open,
  config,
  onSaveConfig,
  onExportBackup,
  onImportBackup,
  onResetDemo,
  onNotify,
  onClose,
}: SettingsDrawerProps) {
  const [draft, setDraft] = useState<ApiConfig>(config)
  const [showKey, setShowKey] = useState(false)
  const [isTesting, setIsTesting] = useState(false)
  const [testNotice, setTestNotice] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    if (open) {
      setDraft(config)
      setTestNotice(null)
    }
  }, [open, config])

  if (!open) return null

  const isDemoMode = !draft.apiKey.trim()

  const handleSelectProvider = (provider: ApiProvider) => {
    const prevDefaults = PROVIDER_DEFAULTS[draft.provider]
    const nextDefaults = PROVIDER_DEFAULTS[provider]
    setDraft((prev) => ({
      ...prev,
      provider,
      baseUrl:
        !prev.baseUrl.trim() || prev.baseUrl.trim() === prevDefaults.baseUrl
          ? nextDefaults.baseUrl
          : prev.baseUrl,
      model:
        !prev.model.trim() || prev.model.trim() === prevDefaults.model
          ? nextDefaults.model
          : prev.model,
    }))
    setTestNotice(null)
  }

  const handleTest = async () => {
    setIsTesting(true)
    setTestNotice(null)
    try {
      await testApiConnection(draft)
      setTestNotice('连接成功，可以放心保存使用了 ✓')
    } catch (err) {
      setTestNotice(err instanceof Error ? err.message : '连接未成功，请核对地址、模型或 Key')
    } finally {
      setIsTesting(false)
    }
  }

  const handleSave = () => {
    onSaveConfig({
      ...draft,
      apiKey: draft.apiKey.trim(),
      baseUrl: draft.baseUrl.trim() || PROVIDER_DEFAULTS[draft.provider].baseUrl,
      model: draft.model.trim() || PROVIDER_DEFAULTS[draft.provider].model,
    })
    onNotify(draft.apiKey.trim() ? 'API 配置已保存在本地浏览器' : '已切换为内置 Demo 演示模式')
    onClose()
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        onImportBackup(String(reader.result || ''))
      } catch (err) {
        onNotify(err instanceof Error ? err.message : '导入失败，请检查 JSON 文件格式')
      } finally {
        if (fileInputRef.current) fileInputRef.current.value = ''
      }
    }
    reader.readAsText(file, 'utf-8')
  }

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-[#2F2D30]/28 backdrop-blur-[2px] drawer-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="设置与数据备份"
    >
      <div
        className="w-full max-w-[430px] max-h-[88dvh] bg-[#F7F6F7] rounded-t-[28px] border-t border-[#ECE9EC] shadow-2xl flex flex-col overflow-hidden drawer-sheet"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-center pt-2.5 pb-1 shrink-0">
          <div className="w-9 h-1 rounded-full bg-[#DCD8DD]" />
        </div>

        <div className="px-5 pt-1 pb-3 flex items-center justify-between border-b border-[#ECE9EC] shrink-0">
          <div>
            <h2 className="text-[16.5px] font-semibold text-[#2F2D30]">设置与备份</h2>
            <p className="text-[12px] text-[#8E8891] mt-0.5">
              所有记录和密钥均只保存在当前设备浏览器本地
            </p>
          </div>
          <button
            id="btn-close-settings"
            type="button"
            onClick={onClose}
            aria-label="关闭设置"
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#8E8891] hover:bg-[#ECE9EC] hover:text-[#2F2D30] cursor-pointer transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto no-scrollbar px-4 py-4 space-y-4">
          {/* Status Pill */}
          <div
            className={`rounded-2xl px-3.5 py-3 border flex items-start gap-2.5 text-[12.5px] leading-relaxed ${
              isDemoMode
                ? 'bg-[#F3F1F3] border-[#ECE9EC] text-[#524E54]'
                : 'bg-[#FDF2F4] border-[#F3DCE1] text-[#A35766]'
            }`}
          >
            <Sparkles className="w-4 h-4 shrink-0 mt-0.5 text-[#D88C9A]" />
            <div>
              {isDemoMode ? (
                <>
                  <strong className="font-semibold text-[#2F2D30]">当前为内置 Demo 演示模式</strong>
                  <p className="mt-0.5">
                    无需 Key 即可直接体验投喂、2 分钟对话和月历。填入 Gemini 或 OpenAI 兼容 API Key 后立即切换为真实大模型。
                  </p>
                </>
              ) : (
                <>
                  <strong className="font-semibold">已配置自定义 AI 接口</strong>
                  <p className="mt-0.5">
                    清空 API Key 保存后，随时可回到免配置 Demo 模式。
                  </p>
                </>
              )}
            </div>
          </div>

          {/* API Config Form */}
          <div className="card-surface rounded-2xl p-4 space-y-3.5">
            <div className="flex items-center justify-between">
              <span className="text-[13.5px] font-semibold text-[#2F2D30]">模型接口配置</span>
              <div className="inline-flex rounded-xl bg-[#F3F1F3] p-0.5">
                {(['gemini', 'openai'] as ApiProvider[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => handleSelectProvider(p)}
                    className={`px-2.5 py-1 rounded-lg text-[12px] font-medium transition cursor-pointer ${
                      draft.provider === p
                        ? 'bg-white text-[#2F2D30] shadow-xs'
                        : 'text-[#8E8891] hover:text-[#2F2D30]'
                    }`}
                  >
                    {p === 'gemini' ? 'Gemini API' : 'OpenAI 兼容'}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <label htmlFor="cfg-api-key" className="block text-[12px] font-medium text-[#524E54]">
                API Key（留空即使用 Demo 模式）
              </label>
              <div className="relative">
                <input
                  id="cfg-api-key"
                  type={showKey ? 'text' : 'password'}
                  value={draft.apiKey}
                  onChange={(e) => setDraft((prev) => ({ ...prev, apiKey: e.target.value }))}
                  placeholder={draft.provider === 'gemini' ? 'AIza...' : 'sk-...'}
                  className="w-full h-10 rounded-xl bg-[#F3F1F3] pl-3 pr-10 text-[13.5px] font-en text-[#2F2D30] placeholder:text-[#8E8891] border border-transparent focus:border-[#F3DCE1] focus:bg-white focus:outline-none transition"
                />
                <button
                  type="button"
                  onClick={() => setShowKey((v) => !v)}
                  aria-label={showKey ? '隐藏 API Key' : '显示 API Key'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg flex items-center justify-center text-[#8E8891] hover:text-[#2F2D30] cursor-pointer"
                >
                  {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="space-y-1">
              <label htmlFor="cfg-base-url" className="block text-[12px] font-medium text-[#524E54]">
                Base URL
              </label>
              <input
                id="cfg-base-url"
                type="url"
                value={draft.baseUrl}
                onChange={(e) => setDraft((prev) => ({ ...prev, baseUrl: e.target.value }))}
                placeholder={PROVIDER_DEFAULTS[draft.provider].baseUrl}
                className="w-full h-10 rounded-xl bg-[#F3F1F3] px-3 text-[13px] font-en text-[#2F2D30] placeholder:text-[#8E8891] border border-transparent focus:border-[#F3DCE1] focus:bg-white focus:outline-none transition"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="cfg-model" className="block text-[12px] font-medium text-[#524E54]">
                Model 名称
              </label>
              <input
                id="cfg-model"
                type="text"
                value={draft.model}
                onChange={(e) => setDraft((prev) => ({ ...prev, model: e.target.value }))}
                placeholder={PROVIDER_DEFAULTS[draft.provider].model}
                className="w-full h-10 rounded-xl bg-[#F3F1F3] px-3 text-[13px] font-en text-[#2F2D30] placeholder:text-[#8E8891] border border-transparent focus:border-[#F3DCE1] focus:bg-white focus:outline-none transition"
              />
            </div>

            {testNotice && (
              <p className="text-[12px] px-3 py-2 rounded-xl bg-[#F3F1F3] text-[#524E54]">
                {testNotice}
              </p>
            )}

            <div className="flex items-center gap-2 pt-1">
              {!isDemoMode && (
                <button
                  type="button"
                  disabled={isTesting}
                  onClick={() => void handleTest()}
                  className="h-10 px-3.5 rounded-xl bg-[#F3F1F3] hover:bg-[#EAE7EB] text-[#524E54] text-[13px] font-medium inline-flex items-center gap-1.5 cursor-pointer transition disabled:opacity-60"
                >
                  {isTesting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
                  <span>测试连接</span>
                </button>
              )}
              <button
                id="btn-save-settings"
                type="button"
                onClick={handleSave}
                className="flex-1 h-10 rounded-xl bg-[#D88C9A] hover:bg-[#C77786] active:bg-[#C77786] active:scale-[0.99] text-white text-[13.5px] font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer transition"
              >
                <Check className="w-4 h-4" />
                <span>保存配置</span>
              </button>
            </div>
          </div>

          {/* Local Data Backup */}
          <div className="card-surface rounded-2xl p-4 space-y-3">
            <div>
              <h3 className="text-[13.5px] font-semibold text-[#2F2D30]">数据备份与恢复</h3>
              <p className="text-[12px] text-[#8E8891] mt-0.5">
                换手机或清理浏览器缓存前，可以一键导出 JSON 备份
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                id="btn-export-json"
                type="button"
                onClick={onExportBackup}
                className="h-10 rounded-xl bg-[#F3F1F3] hover:bg-[#EAE7EB] border border-[#ECE9EC] text-[#2F2D30] text-[13px] font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer transition"
              >
                <Download className="w-4 h-4 text-[#D88C9A]" />
                <span>导出 JSON</span>
              </button>

              <button
                id="btn-import-json"
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="h-10 rounded-xl bg-[#F3F1F3] hover:bg-[#EAE7EB] border border-[#ECE9EC] text-[#2F2D30] text-[13px] font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer transition"
              >
                <Upload className="w-4 h-4 text-[#D88C9A]" />
                <span>导入 JSON</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>

            <button
              type="button"
              onClick={onResetDemo}
              className="w-full h-9 rounded-xl text-[12px] text-[#8E8891] hover:bg-[#F3F1F3] hover:text-[#524E54] inline-flex items-center justify-center gap-1.5 cursor-pointer transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>重置为初始 Demo 演示数据</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
