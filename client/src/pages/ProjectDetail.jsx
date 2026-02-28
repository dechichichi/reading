import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  getProject, updateWorldbuilding, updateCharacters, updatePowerSystem,
  getChapters, createChapter, deleteChapter, generateChapter, updateChapter,
  aiGenerateWorldbuilding, aiGenerateCharacters, aiGeneratePowerSystem, aiExtractSettings, aiGenerateOutlines
} from '../api'
import { getAISettings } from './Settings'

const TABS = [
  { key: 'chapters', label: '章节管理', icon: '📑' },
  { key: 'worldbuilding', label: '世界观', icon: '🌍' },
  { key: 'characters', label: '角色设定', icon: '👥' },
  { key: 'powerSystem', label: '力量体系', icon: '⚡' },
  { key: 'memory', label: '设定记忆', icon: '🧠' },
]

export default function ProjectDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [project, setProject] = useState(null)
  const [chapters, setChapters] = useState([])
  const [tab, setTab] = useState('chapters')
  const [loading, setLoading] = useState(true)

  useEffect(() => { loadAll() }, [id])

  async function loadAll() {
    try {
      const [proj, chaps] = await Promise.all([getProject(id), getChapters(id)])
      setProject(proj)
      setChapters(chaps)
    } catch (e) {
      alert('项目加载失败')
      navigate('/')
    } finally {
      setLoading(false)
    }
  }

  if (loading || !project) return (
    <div className="flex flex-col items-center justify-center py-32 gap-3">
      <div className="w-8 h-8 border-2 border-[var(--accent)]/30 border-t-[var(--accent)] rounded-full animate-spin" />
      <span className="text-sm text-[var(--text-secondary)]">加载中...</span>
    </div>
  )

  return (
    <div className="animate-fadeIn">
      <div className="mb-8">
        <button onClick={() => navigate('/')} className="text-[var(--text-secondary)] hover:text-[var(--accent)] text-sm mb-3 bg-transparent border-none cursor-pointer flex items-center gap-1.5 group">
          <svg className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
          返回项目列表
        </button>
        <div className="flex items-center gap-4">
          <h2 className="text-3xl font-bold tracking-tight">{project.title}</h2>
          {project.genre && <span className="inline-block text-xs bg-[var(--accent-subtle)] text-[var(--accent)] px-3 py-1 rounded-lg font-medium">{project.genre}</span>}
        </div>
      </div>

      <div className="flex gap-1 mb-8 border-b border-[var(--border)] overflow-x-auto">
        {TABS.map(t => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`px-5 py-3 text-sm border-b-2 transition-all bg-transparent cursor-pointer flex items-center gap-2 whitespace-nowrap ${
              tab === t.key
                ? 'border-[var(--accent)] text-[var(--accent)] font-medium'
                : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-hover)]'
            }`}
          >
            <span className="text-base">{t.icon}</span>
            {t.label}
          </button>
        ))}
      </div>

      <div className="animate-fadeIn" key={tab}>
        {tab === 'chapters' && <ChaptersTab projectId={id} chapters={chapters} onRefresh={loadAll} />}
        {tab === 'worldbuilding' && <WorldbuildingTab projectId={id} data={project.worldbuilding} onSave={loadAll} />}
        {tab === 'characters' && <CharactersTab projectId={id} data={project.characters} onSave={loadAll} />}
        {tab === 'powerSystem' && <PowerSystemTab projectId={id} data={project.powerSystem} onSave={loadAll} />}
        {tab === 'memory' && <MemoryTab data={project.memory} />}
      </div>
    </div>
  )
}

/* AI 按钮组件 */
function AIButton({ onClick, disabled, loading, children, className = '' }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white px-4 py-2 rounded-xl text-sm cursor-pointer border-none disabled:opacity-50 flex items-center gap-2 shadow-md shadow-indigo-500/15 hover:shadow-indigo-500/25 transition-all font-medium ${className}`}
    >
      {loading ? (
        <><span className="inline-block w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> 生成中...</>
      ) : children}
    </button>
  )
}

/* 主按钮组件 */
function PrimaryButton({ onClick, disabled, children, className = '' }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white px-5 py-2.5 rounded-xl text-sm font-medium cursor-pointer border-none disabled:opacity-50 shadow-sm transition-all hover:shadow-md ${className}`}
    >
      {children}
    </button>
  )
}

/* ==================== 章节管理 ==================== */
function ChaptersTab({ projectId, chapters, onRefresh }) {
  const [showAdd, setShowAdd] = useState(false)
  const [form, setForm] = useState({ title: '', outline: '' })
  const [generating, setGenerating] = useState(null)
  const [streamText, setStreamText] = useState('')
  const streamRef = useRef('')
  const [extracting, setExtracting] = useState(false)
  const [outlinesLoading, setOutlinesLoading] = useState(false)
  const [showOutlineGen, setShowOutlineGen] = useState(false)
  const [outlineHint, setOutlineHint] = useState('')
  const [outlineCount, setOutlineCount] = useState(5)
  const [generatedOutlines, setGeneratedOutlines] = useState([])
  const [selectedOutlines, setSelectedOutlines] = useState(new Set())
  const navigate = useNavigate()

  async function handleAdd(e) {
    e.preventDefault()
    if (!form.outline.trim()) return
    await createChapter(projectId, form)
    setForm({ title: '', outline: '' })
    setShowAdd(false)
    onRefresh()
  }

  async function handleDelete(e, chapterId) {
    e.stopPropagation()
    if (!confirm('确定删除此章节？')) return
    await deleteChapter(projectId, chapterId)
    onRefresh()
  }

  function handleGenerate(chapterId) {
    const aiSettings = getAISettings()
    if (!aiSettings.apiKey) {
      alert('请先在设置页配置 API Key')
      return
    }
    setGenerating(chapterId)
    setStreamText('')
    streamRef.current = ''

    generateChapter(
      projectId,
      chapterId,
      (delta) => {
        streamRef.current += delta
        setStreamText(streamRef.current)
      },
      () => {
        setGenerating(null)
        setStreamText('')
        onRefresh()
      },
      (err) => {
        alert('生成失败: ' + err)
        setGenerating(null)
        setStreamText('')
        onRefresh()
      },
      aiSettings
    )
  }

  async function handleExtractSettings() {
    const aiSettings = getAISettings()
    if (!aiSettings.apiKey) {
      alert('请先在设置页配置 API Key')
      return
    }
    setExtracting(true)
    try {
      await aiExtractSettings(projectId, aiSettings)
      alert('设定提取成功！请查看世界观、角色设定和力量体系页面。')
      onRefresh()
    } catch (e) {
      alert('提取失败: ' + e.message)
    } finally {
      setExtracting(false)
    }
  }

  const doneCount = chapters.filter(c => c.status === 'done').length

  async function handleGenerateOutlines() {
    const aiSettings = getAISettings()
    if (!aiSettings.apiKey) {
      alert('请先在设置页配置 API Key')
      return
    }
    setOutlinesLoading(true)
    try {
      const outlines = await aiGenerateOutlines(projectId, outlineHint, outlineCount, aiSettings)
      setGeneratedOutlines(outlines)
      setSelectedOutlines(new Set(outlines.map((_, i) => i)))
    } catch (e) {
      alert('大纲生成失败: ' + e.message)
    } finally {
      setOutlinesLoading(false)
    }
  }

  function toggleOutlineSelect(idx) {
    setSelectedOutlines(prev => {
      const next = new Set(prev)
      if (next.has(idx)) next.delete(idx)
      else next.add(idx)
      return next
    })
  }

  async function handleAddSelectedOutlines() {
    const toAdd = generatedOutlines.filter((_, i) => selectedOutlines.has(i))
    if (toAdd.length === 0) return
    for (const item of toAdd) {
      await createChapter(projectId, { title: item.title, outline: item.outline })
    }
    setGeneratedOutlines([])
    setSelectedOutlines(new Set())
    setShowOutlineGen(false)
    setOutlineHint('')
    onRefresh()
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-3">
          <h3 className="font-bold text-lg">章节列表</h3>
          <span className="text-xs text-[var(--text-muted)] bg-[var(--bg-tertiary)] px-2.5 py-1 rounded-lg">{chapters.length} 章</span>
        </div>
        <div className="flex gap-2.5">
          {doneCount > 0 && (
            <button
              onClick={handleExtractSettings}
              disabled={extracting || generating !== null}
              className="bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white px-4 py-2 rounded-xl text-sm cursor-pointer border-none disabled:opacity-50 flex items-center gap-2 shadow-md shadow-emerald-500/15 hover:shadow-emerald-500/25 transition-all font-medium"
            >
              {extracting ? (
                <><span className="inline-block w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> 提取中...</>
              ) : '🔍 从正文提取设定'}
            </button>
          )}
          <PrimaryButton onClick={() => setShowAdd(true)}>+ 添加章节</PrimaryButton>
          <AIButton onClick={() => { setShowOutlineGen(!showOutlineGen); setGeneratedOutlines([]); setSelectedOutlines(new Set()) }} disabled={outlinesLoading} loading={outlinesLoading}>
            ✨ AI 生成大纲
          </AIButton>
        </div>
      </div>

      {showAdd && (
        <div className="bg-[var(--bg-card)] border border-[var(--border)] rounded-2xl p-5 mb-5 animate-slideDown shadow-lg">
          <form onSubmit={handleAdd} className="flex flex-col gap-3">
            <input
              value={form.title}
              onChange={e => setForm({ ...form, title: e.target.value })}
              className="bg-[var(--bg-primary)] border border-[var(--border)] rounded-xl px-4 py-2.5 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
              placeholder={`章节标题（可选，默认"第${chapters.length + 1}章"）`}
            />
            <textarea
              value={form.outline}
              onChange={e => setForm({ ...form, outline: e.target.value })}
              className="bg-[var(--bg-primary)] border border-[var(--border)] rounded-xl px-4 py-2.5 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)] resize-none h-24"
              placeholder="章节大纲（一两句话描述本章要写什么）*"
              autoFocus
            />
            <div className="flex gap-2 justify-end">
              <button type="button" onClick={() => setShowAdd(false)} className="px-4 py-2 text-sm text-[var(--text-secondary)] bg-transparent border border-[var(--border)] rounded-xl cursor-pointer hover:bg-white/5">取消</button>
              <PrimaryButton>添加</PrimaryButton>
            </div>
          </form>
        </div>
      )}

      {showOutlineGen && (
        <div className="bg-[var(--bg-card)] border border-indigo-500/20 rounded-2xl p-5 mb-5 animate-slideDown shadow-lg">
          <div className="flex flex-col gap-4">
            <div className="flex gap-3 items-end">
              <div className="flex-1">
                <label className="text-xs text-[var(--text-secondary)] mb-1.5 block font-medium">剧情方向提示（可选）</label>
                <input
                  value={outlineHint}
                  onChange={e => setOutlineHint(e.target.value)}
                  className="w-full bg-[var(--bg-primary)] border border-[var(--border)] rounded-xl px-4 py-2.5 text-sm text-[var(--text-primary)] outline-none focus:border-indigo-500"
                  placeholder="如：主角开始复仇计划、引入新反派、感情线推进..."
                />
              </div>
              <div className="w-28">
                <label className="text-xs text-[var(--text-secondary)] mb-1.5 block font-medium">生成数量</label>
                <select
                  value={outlineCount}
                  onChange={e => setOutlineCount(Number(e.target.value))}
                  className="w-full bg-[var(--bg-primary)] border border-[var(--border)] rounded-xl px-3 py-2.5 text-sm text-[var(--text-primary)] outline-none focus:border-indigo-500"
                >
                  {[3, 5, 10, 15, 20].map(n => <option key={n} value={n}>{n}章</option>)}
                </select>
              </div>
            </div>
            <div className="flex gap-2 justify-end">
              <button onClick={() => { setShowOutlineGen(false); setOutlineHint(''); setGeneratedOutlines([]) }} className="px-4 py-2 text-sm text-[var(--text-secondary)] bg-transparent border border-[var(--border)] rounded-xl cursor-pointer hover:bg-white/5">取消</button>
              <AIButton onClick={handleGenerateOutlines} disabled={outlinesLoading} loading={outlinesLoading}>
                开始生成
              </AIButton>
            </div>
          </div>

          {generatedOutlines.length > 0 && (
            <div className="mt-5 border-t border-[var(--border)] pt-5 animate-fadeIn">
              <div className="flex items-center justify-between mb-4">
                <span className="text-sm font-medium text-[var(--text-primary)]">生成结果（点击勾选要添加的章节）</span>
                <div className="flex gap-3 items-center">
                  <button
                    onClick={() => setSelectedOutlines(selectedOutlines.size === generatedOutlines.length ? new Set() : new Set(generatedOutlines.map((_, i) => i)))}
                    className="text-xs text-[var(--accent)] bg-transparent border-none cursor-pointer hover:underline font-medium"
                  >
                    {selectedOutlines.size === generatedOutlines.length ? '取消全选' : '全选'}
                  </button>
                  <PrimaryButton
                    onClick={handleAddSelectedOutlines}
                    disabled={selectedOutlines.size === 0}
                    className="text-xs px-3 py-1.5"
                  >
                    添加选中的 {selectedOutlines.size} 章
                  </PrimaryButton>
                </div>
              </div>
              <div className="flex flex-col gap-2 max-h-80 overflow-y-auto pr-1">
                {generatedOutlines.map((item, i) => (
                  <div
                    key={i}
                    onClick={() => toggleOutlineSelect(i)}
                    className={`flex gap-3 items-start p-4 rounded-xl cursor-pointer border transition-all ${
                      selectedOutlines.has(i)
                        ? 'bg-[var(--accent-subtle)] border-indigo-500/30 shadow-sm'
                        : 'bg-[var(--bg-primary)] border-[var(--border)] hover:border-indigo-500/20'
                    }`}
                  >
                    <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center flex-shrink-0 mt-0.5 transition-all ${
                      selectedOutlines.has(i) ? 'border-[var(--accent)] bg-[var(--accent)] text-white' : 'border-[var(--border)]'
                    }`}>
                      {selectedOutlines.has(i) && <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs text-[var(--text-muted)] font-medium">第{chapters.length + i + 1}章</span>
                        <span className="text-sm font-semibold text-[var(--text-primary)]">{item.title}</span>
                      </div>
                      <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{item.outline}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {generating && streamText && (
        <div className="bg-[var(--bg-card)] border border-indigo-500/20 rounded-2xl p-6 mb-5 glow-accent animate-fadeIn">
          <div className="flex items-center gap-2.5 mb-4">
            <div className="w-2 h-2 bg-[var(--accent)] rounded-full animate-pulse" />
            <span className="text-sm text-[var(--accent)] font-semibold">AI 正在创作中...</span>
          </div>
          <div className="text-sm text-[var(--text-primary)] leading-relaxed whitespace-pre-wrap max-h-96 overflow-y-auto">
            {streamText}
          </div>
        </div>
      )}

      {chapters.length === 0 ? (
        <div className="text-center py-16 text-[var(--text-secondary)]">
          <div className="text-5xl mb-4 opacity-20">📝</div>
          <p className="text-lg">还没有章节</p>
          <p className="text-sm text-[var(--text-muted)] mt-1">添加大纲后让 AI 帮你扩写</p>
        </div>
      ) : (
        <div className="flex flex-col gap-2.5">
          {chapters.map((ch, i) => (
            <div
              key={ch.id}
              className="bg-[var(--bg-card)] border border-[var(--border)] rounded-xl p-4 flex items-center justify-between hover:border-[var(--accent)]/30 transition-all group hover:shadow-md"
              style={{ animationDelay: `${i * 30}ms` }}
            >
              <div className="flex-1 cursor-pointer" onClick={() => ch.status === 'done' && navigate(`/project/${projectId}/chapter/${ch.id}`)}>
                <div className="flex items-center gap-3 mb-1.5">
                  <span className="text-xs font-bold text-[var(--text-muted)] bg-[var(--bg-tertiary)] px-2 py-0.5 rounded-md">第{ch.number}章</span>
                  <span className="font-semibold text-[var(--text-primary)]">{ch.title}</span>
                  <span className={`text-xs px-2.5 py-0.5 rounded-lg font-medium ${
                    ch.status === 'done' ? 'bg-[var(--success-glow)] text-[var(--success)]' :
                    ch.status === 'generating' ? 'bg-[var(--warning-glow)] text-[var(--warning)]' :
                    'bg-[var(--bg-tertiary)] text-[var(--text-muted)]'
                  }`}>
                    {ch.status === 'done' ? '已完成' : ch.status === 'generating' ? '生成中' : '待生成'}
                  </span>
                  {ch.wordCount > 0 && <span className="text-xs text-[var(--text-muted)]">{ch.wordCount}字</span>}
                </div>
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{ch.outline}</p>
              </div>
              <div className="flex gap-2 items-center ml-4">
                {ch.status === 'outline' && (
                  <button
                    onClick={() => handleGenerate(ch.id)}
                    disabled={generating !== null}
                    className="bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white px-3.5 py-1.5 rounded-lg text-xs cursor-pointer border-none disabled:opacity-50 font-medium shadow-sm transition-all"
                  >
                    AI 扩写
                  </button>
                )}
                {ch.status === 'done' && (
                  <button
                    onClick={() => navigate(`/project/${projectId}/chapter/${ch.id}`)}
                    className="text-[var(--accent)] hover:text-[var(--accent-hover)] text-xs bg-transparent border border-[var(--accent)]/30 hover:border-[var(--accent)] px-3 py-1.5 rounded-lg cursor-pointer font-medium transition-all"
                  >
                    查看
                  </button>
                )}
                <button
                  onClick={e => handleDelete(e, ch.id)}
                  disabled={generating === ch.id}
                  className="text-[var(--text-muted)] hover:text-[var(--danger)] text-xs bg-transparent border-none cursor-pointer opacity-0 group-hover:opacity-100 transition-all disabled:opacity-30 p-1.5 rounded hover:bg-[var(--danger-glow)]"
                >
                  删除
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

/* ==================== 世界观设定 ==================== */
function WorldbuildingTab({ projectId, data, onSave }) {
  const [form, setForm] = useState(data || { geography: '', factions: '', rules: '', background: '' })
  const [saving, setSaving] = useState(false)
  const [aiLoading, setAiLoading] = useState(false)
  const [hint, setHint] = useState('')
  const [showHint, setShowHint] = useState(false)

  async function handleSave() {
    setSaving(true)
    await updateWorldbuilding(projectId, form)
    setSaving(false)
    onSave()
  }

  async function handleAiGenerate() {
    const aiSettings = getAISettings()
    if (!aiSettings.apiKey) {
      alert('请先在设置页配置 API Key')
      return
    }
    setAiLoading(true)
    try {
      const result = await aiGenerateWorldbuilding(projectId, hint, aiSettings)
      setForm(result)
      setShowHint(false)
      setHint('')
    } catch (e) {
      alert('AI生成失败: ' + e.message)
    } finally {
      setAiLoading(false)
    }
  }

  const fields = [
    { key: 'background', label: '故事背景', placeholder: '描述故事发生的时代、背景...' , rows: 4 },
    { key: 'geography', label: '地理环境', placeholder: '描述世界的地理格局、重要地点...', rows: 3 },
    { key: 'factions', label: '势力阵营', placeholder: '描述各个势力、组织、国家...', rows: 3 },
    { key: 'rules', label: '世界规则', placeholder: '描述这个世界的特殊规则、限制...', rows: 3 },
  ]

  return (
    <div className="max-w-2xl">
      <div className="flex items-center justify-between mb-5">
        <h3 className="font-bold text-lg">世界观设定</h3>
        <AIButton onClick={() => setShowHint(!showHint)} disabled={aiLoading} loading={aiLoading}>
          ✨ AI 生成
        </AIButton>
      </div>

      {showHint && (
        <div className="bg-[var(--bg-card)] border border-indigo-500/20 rounded-2xl p-5 mb-5 animate-slideDown shadow-lg">
          <label className="text-xs text-[var(--text-secondary)] mb-1.5 block font-medium">额外提示（可选）</label>
          <input
            value={hint}
            onChange={e => setHint(e.target.value)}
            className="w-full bg-[var(--bg-primary)] border border-[var(--border)] rounded-xl px-4 py-2.5 text-sm text-[var(--text-primary)] outline-none focus:border-indigo-500 mb-4"
            placeholder="如：东方玄幻、都市异能、后末日废土..."
          />
          <div className="flex gap-2 justify-end">
            <button onClick={() => { setShowHint(false); setHint('') }} className="px-4 py-2 text-sm text-[var(--text-secondary)] bg-transparent border border-[var(--border)] rounded-xl cursor-pointer hover:bg-white/5">取消</button>
            <AIButton onClick={handleAiGenerate} disabled={aiLoading} loading={aiLoading}>
              开始生成
            </AIButton>
          </div>
        </div>
      )}

      <div className="flex flex-col gap-5">
        {fields.map(f => (
          <div key={f.key}>
            <label className="text-sm text-[var(--text-secondary)] mb-1.5 block font-medium">{f.label}</label>
            <textarea
              value={form[f.key] || ''}
              onChange={e => setForm({ ...form, [f.key]: e.target.value })}
              rows={f.rows}
              className="w-full bg-[var(--bg-card)] border border-[var(--border)] rounded-xl px-4 py-3 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)] resize-y leading-relaxed"
              placeholder={f.placeholder}
            />
          </div>
        ))}
        <PrimaryButton onClick={handleSave} disabled={saving} className="self-start">
          {saving ? '保存中...' : '保存设定'}
        </PrimaryButton>
      </div>
    </div>
  )
}

/* ==================== 角色设定 ==================== */
function CharactersTab({ projectId, data, onSave }) {
  const [chars, setChars] = useState(data || [])
  const [saving, setSaving] = useState(false)
  const [expanded, setExpanded] = useState(null)
  const [aiLoading, setAiLoading] = useState(false)
  const [hint, setHint] = useState('')
  const [showHint, setShowHint] = useState(false)

  function addChar() {
    setChars([...chars, { name: '', identity: '', appearance: '', personality: '', speakStyle: '', ability: '', background: '' }])
    setExpanded(chars.length)
  }

  function updateChar(idx, field, value) {
    const updated = [...chars]
    updated[idx] = { ...updated[idx], [field]: value }
    setChars(updated)
  }

  function removeChar(idx) {
    setChars(chars.filter((_, i) => i !== idx))
  }

  async function handleSave() {
    setSaving(true)
    await updateCharacters(projectId, chars)
    setSaving(false)
    onSave()
  }

  async function handleAiGenerate() {
    const aiSettings = getAISettings()
    if (!aiSettings.apiKey) {
      alert('请先在设置页配置 API Key')
      return
    }
    setAiLoading(true)
    try {
      const result = await aiGenerateCharacters(projectId, hint, aiSettings)
      setChars(result)
      setShowHint(false)
      setHint('')
    } catch (e) {
      alert('AI生成失败: ' + e.message)
    } finally {
      setAiLoading(false)
    }
  }

  const charFields = [
    { key: 'identity', label: '身份', placeholder: '如：天才少年、没落家族继承人...' },
    { key: 'appearance', label: '外貌', placeholder: '关键外貌特征...' },
    { key: 'personality', label: '性格', placeholder: '性格特点和行为模式...' },
    { key: 'speakStyle', label: '说话风格', placeholder: '如：冷淡简短、热情啰嗦、文绉绉...' },
    { key: 'ability', label: '能力/实力', placeholder: '能力和当前实力等级...' },
    { key: 'background', label: '背景故事', placeholder: '角色的过去和动机...' },
  ]

  return (
    <div className="max-w-2xl">
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-3">
          <h3 className="font-bold text-lg">角色设定</h3>
          <span className="text-xs text-[var(--text-muted)] bg-[var(--bg-tertiary)] px-2.5 py-1 rounded-lg">{chars.length} 个角色</span>
        </div>
        <div className="flex gap-2.5">
          <AIButton onClick={() => setShowHint(!showHint)} disabled={aiLoading} loading={aiLoading}>
            ✨ AI 生成
          </AIButton>
          <PrimaryButton onClick={addChar}>+ 添加角色</PrimaryButton>
        </div>
      </div>

      {showHint && (
        <div className="bg-[var(--bg-card)] border border-indigo-500/20 rounded-2xl p-5 mb-5 animate-slideDown shadow-lg">
          <label className="text-xs text-[var(--text-secondary)] mb-1.5 block font-medium">额外提示（可选）</label>
          <input
            value={hint}
            onChange={e => setHint(e.target.value)}
            className="w-full bg-[var(--bg-primary)] border border-[var(--border)] rounded-xl px-4 py-2.5 text-sm text-[var(--text-primary)] outline-none focus:border-indigo-500 mb-4"
            placeholder="如：需要一个反派角色、加入搞笑担当..."
          />
          <div className="flex gap-2 justify-end">
            <button onClick={() => { setShowHint(false); setHint('') }} className="px-4 py-2 text-sm text-[var(--text-secondary)] bg-transparent border border-[var(--border)] rounded-xl cursor-pointer hover:bg-white/5">取消</button>
            <AIButton onClick={handleAiGenerate} disabled={aiLoading} loading={aiLoading}>
              开始生成
            </AIButton>
          </div>
        </div>
      )}

      <div className="flex flex-col gap-3 mb-5">
        {chars.map((c, i) => (
          <div key={i} className="bg-[var(--bg-card)] border border-[var(--border)] rounded-xl overflow-hidden transition-all hover:border-[var(--border-hover)]">
            <div
              className="flex items-center justify-between px-5 py-3.5 cursor-pointer hover:bg-white/[0.02] transition-colors"
              onClick={() => setExpanded(expanded === i ? null : i)}
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-[var(--accent-subtle)] flex items-center justify-center text-sm text-[var(--accent)] font-bold">
                  {(c.name || '?')[0]}
                </div>
                <span className="font-semibold">{c.name || `角色 ${i + 1}`}</span>
                {c.identity && <span className="text-xs text-[var(--text-muted)]">{c.identity}</span>}
              </div>
              <div className="flex items-center gap-3">
                <button onClick={e => { e.stopPropagation(); removeChar(i) }} className="text-[var(--text-muted)] hover:text-[var(--danger)] text-xs bg-transparent border-none cursor-pointer p-1 rounded hover:bg-[var(--danger-glow)]">删除</button>
                <svg className={`w-4 h-4 text-[var(--text-muted)] transition-transform ${expanded === i ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
              </div>
            </div>
            {expanded === i && (
              <div className="px-5 pb-5 flex flex-col gap-4 border-t border-[var(--border)] pt-4 animate-fadeIn">
                <div>
                  <label className="text-xs text-[var(--text-secondary)] mb-1.5 block font-medium">姓名 *</label>
                  <input
                    value={c.name}
                    onChange={e => updateChar(i, 'name', e.target.value)}
                    className="w-full bg-[var(--bg-primary)] border border-[var(--border)] rounded-xl px-4 py-2.5 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                    placeholder="角色姓名"
                  />
                </div>
                {charFields.map(f => (
                  <div key={f.key}>
                    <label className="text-xs text-[var(--text-secondary)] mb-1.5 block font-medium">{f.label}</label>
                    <textarea
                      value={c[f.key] || ''}
                      onChange={e => updateChar(i, f.key, e.target.value)}
                      rows={2}
                      className="w-full bg-[var(--bg-primary)] border border-[var(--border)] rounded-xl px-4 py-2.5 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)] resize-y leading-relaxed"
                      placeholder={f.placeholder}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      <PrimaryButton onClick={handleSave} disabled={saving}>
        {saving ? '保存中...' : '保存角色'}
      </PrimaryButton>
    </div>
  )
}

/* ==================== 力量体系 ==================== */
function PowerSystemTab({ projectId, data, onSave }) {
  const [form, setForm] = useState(data || { name: '', levels: '', rules: '', description: '' })
  const [saving, setSaving] = useState(false)
  const [aiLoading, setAiLoading] = useState(false)
  const [hint, setHint] = useState('')
  const [showHint, setShowHint] = useState(false)

  async function handleSave() {
    setSaving(true)
    await updatePowerSystem(projectId, form)
    setSaving(false)
    onSave()
  }

  async function handleAiGenerate() {
    const aiSettings = getAISettings()
    if (!aiSettings.apiKey) {
      alert('请先在设置页配置 API Key')
      return
    }
    setAiLoading(true)
    try {
      const result = await aiGeneratePowerSystem(projectId, hint, aiSettings)
      setForm(result)
      setShowHint(false)
      setHint('')
    } catch (e) {
      alert('AI生成失败: ' + e.message)
    } finally {
      setAiLoading(false)
    }
  }

  const fields = [
    { key: 'name', label: '体系名称', placeholder: '如：灵气修炼、异能觉醒...', rows: 1, input: true },
    { key: 'levels', label: '等级划分', placeholder: '从低到高的等级名称和特征...', rows: 3 },
    { key: 'rules', label: '规则限制', placeholder: '升级条件、使用限制、副作用...', rows: 3 },
    { key: 'description', label: '详细描述', placeholder: '力量体系的完整描述...', rows: 4 },
  ]

  return (
    <div className="max-w-2xl">
      <div className="flex items-center justify-between mb-5">
        <h3 className="font-bold text-lg">力量体系设定</h3>
        <AIButton onClick={() => setShowHint(!showHint)} disabled={aiLoading} loading={aiLoading}>
          ✨ AI 生成
        </AIButton>
      </div>

      {showHint && (
        <div className="bg-[var(--bg-card)] border border-indigo-500/20 rounded-2xl p-5 mb-5 animate-slideDown shadow-lg">
          <label className="text-xs text-[var(--text-secondary)] mb-1.5 block font-medium">额外提示（可选）</label>
          <input
            value={hint}
            onChange={e => setHint(e.target.value)}
            className="w-full bg-[var(--bg-primary)] border border-[var(--border)] rounded-xl px-4 py-2.5 text-sm text-[var(--text-primary)] outline-none focus:border-indigo-500 mb-4"
            placeholder="如：修仙体系、斗气等级、魔法阶位..."
          />
          <div className="flex gap-2 justify-end">
            <button onClick={() => { setShowHint(false); setHint('') }} className="px-4 py-2 text-sm text-[var(--text-secondary)] bg-transparent border border-[var(--border)] rounded-xl cursor-pointer hover:bg-white/5">取消</button>
            <AIButton onClick={handleAiGenerate} disabled={aiLoading} loading={aiLoading}>
              开始生成
            </AIButton>
          </div>
        </div>
      )}

      <div className="flex flex-col gap-5">
        {fields.map(f => (
          <div key={f.key}>
            <label className="text-sm text-[var(--text-secondary)] mb-1.5 block font-medium">{f.label}</label>
            {f.input ? (
              <input
                value={form[f.key] || ''}
                onChange={e => setForm({ ...form, [f.key]: e.target.value })}
                className="w-full bg-[var(--bg-card)] border border-[var(--border)] rounded-xl px-4 py-3 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                placeholder={f.placeholder}
              />
            ) : (
              <textarea
                value={form[f.key] || ''}
                onChange={e => setForm({ ...form, [f.key]: e.target.value })}
                rows={f.rows}
                className="w-full bg-[var(--bg-card)] border border-[var(--border)] rounded-xl px-4 py-3 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)] resize-y leading-relaxed"
                placeholder={f.placeholder}
              />
            )}
          </div>
        ))}
        <PrimaryButton onClick={handleSave} disabled={saving} className="self-start">
          {saving ? '保存中...' : '保存力量体系'}
        </PrimaryButton>
      </div>
    </div>
  )
}

/* ==================== 设定记忆 ==================== */
function MemoryTab({ data }) {
  const memory = data || { characters: [], settings: [], foreshadowing: [], timeline: [] }

  const sections = [
    { key: 'characters', label: '角色动态', icon: '👤', color: 'indigo' },
    { key: 'settings', label: '已揭示设定', icon: '🌍', color: 'emerald' },
    { key: 'foreshadowing', label: '伏笔记录', icon: '🔮', color: 'purple' },
    { key: 'timeline', label: '时间线', icon: '📅', color: 'amber' },
  ]

  const hasAny = sections.some(s => memory[s.key]?.length > 0)

  if (!hasAny) {
    return (
      <div className="text-center py-16 text-[var(--text-secondary)]">
        <div className="text-5xl mb-4 opacity-20">🧠</div>
        <p className="text-lg">暂无设定记忆</p>
        <p className="text-sm text-[var(--text-muted)] mt-1">AI 生成章节后，会自动记录新出现的设定和角色信息</p>
      </div>
    )
  }

  return (
    <div className="max-w-2xl flex flex-col gap-6">
      {sections.map(s => memory[s.key]?.length > 0 && (
        <div key={s.key} className="animate-fadeIn">
          <h4 className="font-bold mb-3 flex items-center gap-2.5">
            <span className="text-lg">{s.icon}</span>
            <span>{s.label}</span>
            <span className="text-xs text-[var(--text-muted)] bg-[var(--bg-tertiary)] px-2 py-0.5 rounded-lg">({memory[s.key].length})</span>
          </h4>
          <div className="flex flex-col gap-2">
            {memory[s.key].map((item, i) => (
              <div key={i} className="bg-[var(--bg-card)] border border-[var(--border)] rounded-xl px-4 py-3 text-sm leading-relaxed hover:border-[var(--border-hover)] transition-colors">
                {item}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
