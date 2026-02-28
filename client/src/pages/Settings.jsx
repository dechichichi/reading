import { useState } from 'react'

const STORAGE_KEY = 'ai-settings'

export function getAISettings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) return JSON.parse(raw)
  } catch (e) {}
  return { apiKey: '', baseUrl: 'https://ark.cn-beijing.volces.com', model: 'deepseek-v3-2-251201' }
}

export default function Settings() {
  const [form, setForm] = useState(() => getAISettings())
  const [msg, setMsg] = useState('')

  function handleSave(e) {
    e.preventDefault()
    if (!form.apiKey) {
      setMsg('请输入 API Key')
      setTimeout(() => setMsg(''), 2000)
      return
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(form))
    setMsg('保存成功')
    setTimeout(() => setMsg(''), 2000)
  }

  const masked = form.apiKey
    ? form.apiKey.slice(0, 6) + '***' + form.apiKey.slice(-4)
    : ''

  return (
    <div className="max-w-lg animate-fadeIn">
      <div className="mb-8">
        <h2 className="text-3xl font-bold tracking-tight mb-2">API 设置</h2>
        <p className="text-[var(--text-secondary)] text-sm leading-relaxed">
          配置火山引擎 ARK API 以启用 AI 写作功能
          <span className="inline-flex items-center gap-1 ml-2 text-xs text-[var(--text-muted)] bg-[var(--bg-tertiary)] px-2 py-0.5 rounded-lg">
            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
            仅保存在浏览器本地
          </span>
        </p>
      </div>

      <form onSubmit={handleSave} className="flex flex-col gap-6">
        <div>
          <label className="text-sm text-[var(--text-secondary)] mb-2 block font-medium">API Key</label>
          <input
            type="password"
            value={form.apiKey}
            onChange={e => setForm({ ...form, apiKey: e.target.value })}
            className="w-full bg-[var(--bg-card)] border border-[var(--border)] rounded-xl px-4 py-3 text-[var(--text-primary)] text-sm outline-none focus:border-[var(--accent)]"
            placeholder="输入你的 API Key"
          />
          {masked && <p className="text-xs text-[var(--text-muted)] mt-2 flex items-center gap-1.5">
            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
            当前: {masked}
          </p>}
        </div>
        <div>
          <label className="text-sm text-[var(--text-secondary)] mb-2 block font-medium">API Base URL</label>
          <input
            value={form.baseUrl}
            onChange={e => setForm({ ...form, baseUrl: e.target.value })}
            className="w-full bg-[var(--bg-card)] border border-[var(--border)] rounded-xl px-4 py-3 text-[var(--text-primary)] text-sm outline-none focus:border-[var(--accent)]"
          />
        </div>
        <div>
          <label className="text-sm text-[var(--text-secondary)] mb-2 block font-medium">模型</label>
          <input
            value={form.model}
            onChange={e => setForm({ ...form, model: e.target.value })}
            className="w-full bg-[var(--bg-card)] border border-[var(--border)] rounded-xl px-4 py-3 text-[var(--text-primary)] text-sm outline-none focus:border-[var(--accent)]"
          />
        </div>
        <div className="flex items-center gap-4 mt-1">
          <button
            type="submit"
            className="bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white px-6 py-2.5 rounded-xl text-sm font-medium cursor-pointer border-none shadow-lg shadow-indigo-500/20 hover:shadow-indigo-500/30 transition-all"
          >
            保存设置
          </button>
          {msg && (
            <span className={`text-sm font-medium animate-fadeIn ${
              msg.includes('失败') || msg.includes('请')
                ? 'text-[var(--danger)]'
                : 'text-[var(--success)]'
            }`}>
              {msg.includes('成功') && '✓ '}{msg}
            </span>
          )}
        </div>
      </form>
    </div>
  )
}
