import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { getChapter, updateChapter, createChapter, generateChapter } from '../api'

export default function ChapterView() {
  const { id, chapterId } = useParams()
  const navigate = useNavigate()
  const [chapter, setChapter] = useState(null)
  const [editing, setEditing] = useState(false)
  const [editContent, setEditContent] = useState('')
  const [saving, setSaving] = useState(false)
  const [showNextModal, setShowNextModal] = useState(false)
  const [nextForm, setNextForm] = useState({ title: '', outline: '' })
  const [generating, setGenerating] = useState(false)
  const [streamText, setStreamText] = useState('')
  const streamRef = useRef('')

  useEffect(() => {
    getChapter(id, chapterId).then(setChapter).catch(() => navigate(`/project/${id}`))
  }, [id, chapterId])

  async function handleSave() {
    setSaving(true)
    await updateChapter(id, chapterId, { content: editContent })
    setChapter({ ...chapter, content: editContent, wordCount: editContent.length })
    setEditing(false)
    setSaving(false)
  }

  if (!chapter) return (
    <div className="flex flex-col items-center justify-center py-32 gap-3">
      <div className="w-8 h-8 border-2 border-[var(--accent)]/30 border-t-[var(--accent)] rounded-full animate-spin" />
      <span className="text-sm text-[var(--text-secondary)]">加载中...</span>
    </div>
  )

  return (
    <div className="max-w-3xl mx-auto animate-fadeIn">
      <button onClick={() => navigate(`/project/${id}`)} className="text-[var(--text-secondary)] hover:text-[var(--accent)] text-sm mb-5 bg-transparent border-none cursor-pointer flex items-center gap-1.5 group">
        <svg className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
        返回章节列表
      </button>

      <div className="flex items-start justify-between mb-8">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <span className="text-xs font-bold text-[var(--text-muted)] bg-[var(--bg-tertiary)] px-2.5 py-1 rounded-lg">第{chapter.number}章</span>
            <h2 className="text-2xl font-bold tracking-tight">{chapter.title}</h2>
          </div>
          <p className="text-sm text-[var(--text-secondary)] mb-1.5 leading-relaxed">大纲：{chapter.outline}</p>
          <span className="text-xs text-[var(--text-muted)]">{chapter.wordCount || 0} 字</span>
        </div>
        <button
          onClick={() => { if (editing) { handleSave() } else { setEditContent(chapter.content); setEditing(true) }}}
          disabled={saving}
          className={`px-5 py-2.5 rounded-xl text-sm font-medium cursor-pointer border-none disabled:opacity-50 transition-all shadow-sm ${
            editing
              ? 'bg-[var(--success)] hover:bg-emerald-600 text-white shadow-emerald-500/20'
              : 'bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white shadow-indigo-500/20'
          }`}
        >
          {saving ? '保存中...' : editing ? '保存修改' : '编辑正文'}
        </button>
      </div>

      {editing ? (
        <div className="animate-fadeIn">
          <textarea
            value={editContent}
            onChange={e => setEditContent(e.target.value)}
            className="w-full bg-[var(--bg-card)] border border-[var(--border)] rounded-2xl px-6 py-5 text-[var(--text-primary)] text-sm leading-[2] outline-none focus:border-[var(--accent)] resize-y min-h-[65vh] font-[inherit] shadow-lg"
          />
          <div className="flex gap-3 mt-4">
            <button onClick={() => setEditing(false)} className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-sm bg-transparent border border-[var(--border)] rounded-xl px-4 py-2 cursor-pointer hover:bg-white/5 transition-all">取消编辑</button>
          </div>
        </div>
      ) : (
        <div className="bg-[var(--bg-card)] border border-[var(--border)] rounded-2xl px-8 py-7 shadow-lg">
          <div className="text-sm leading-[2] whitespace-pre-wrap text-[var(--text-primary)]">
            {chapter.content || '暂无内容'}
          </div>
        </div>
      )}

      {chapter.appendix && (
        <div className="mt-10 animate-fadeIn">
          <h3 className="font-bold text-lg mb-5 flex items-center gap-2.5">
            <div className="w-1 h-5 bg-gradient-to-b from-indigo-500 to-purple-600 rounded-full" />
            章节附录
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {chapter.appendix.newCharacters?.length > 0 && (
              <AppendixCard title="新出场角色" items={chapter.appendix.newCharacters} icon="👤" />
            )}
            {chapter.appendix.newSettings?.length > 0 && (
              <AppendixCard title="新增设定" items={chapter.appendix.newSettings} icon="🌍" />
            )}
            {chapter.appendix.characterChanges?.length > 0 && (
              <AppendixCard title="角色状态变化" items={chapter.appendix.characterChanges} icon="⚡" />
            )}
            {chapter.appendix.foreshadowing?.length > 0 && (
              <AppendixCard title="伏笔记录" items={chapter.appendix.foreshadowing} icon="🔮" />
            )}
          </div>

          {chapter.appendix.nextChapterSuggestion && (
            <div className="bg-[var(--bg-card)] border border-[var(--border)] rounded-2xl p-6 mt-4 hover:border-[var(--border-hover)] transition-colors">
              <h4 className="font-bold mb-4 text-[var(--accent)] flex items-center gap-2">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" /></svg>
                下章衔接建议
              </h4>
              <div className="flex flex-col gap-3 text-sm">
                {chapter.appendix.nextChapterSuggestion.emotionDirection && (
                  <p className="leading-relaxed"><span className="text-[var(--text-muted)] font-medium">情绪方向：</span>{chapter.appendix.nextChapterSuggestion.emotionDirection}</p>
                )}
                {chapter.appendix.nextChapterSuggestion.pendingThreads?.length > 0 && (
                  <div>
                    <span className="text-[var(--text-muted)] font-medium">待推进线索：</span>
                    <ul className="mt-2 flex flex-col gap-1.5">
                      {chapter.appendix.nextChapterSuggestion.pendingThreads.map((t, i) => (
                        <li key={i} className="flex items-start gap-2 text-[var(--text-secondary)]">
                          <span className="text-[var(--accent)] mt-1">•</span>
                          {t}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {chapter.appendix.nextChapterSuggestion.paceAdvice && (
                  <p className="leading-relaxed"><span className="text-[var(--text-muted)] font-medium">节奏建议：</span>{chapter.appendix.nextChapterSuggestion.paceAdvice}</p>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {chapter.status === 'done' && !editing && (
        <div className="mt-10 border-t border-[var(--border)] pt-8 flex flex-col items-center gap-5">
          {generating && streamText && (
            <div className="w-full bg-[var(--bg-card)] border border-indigo-500/20 rounded-2xl p-6 glow-accent animate-fadeIn">
              <div className="flex items-center gap-2.5 mb-4">
                <div className="w-2 h-2 bg-[var(--accent)] rounded-full animate-pulse" />
                <span className="text-sm text-[var(--accent)] font-semibold">AI 正在创作第{chapter.number + 1}章...</span>
              </div>
              <div className="text-sm text-[var(--text-primary)] leading-relaxed whitespace-pre-wrap max-h-96 overflow-y-auto">
                {streamText}
              </div>
            </div>
          )}
          <button
            onClick={() => {
              const suggestion = chapter.appendix?.nextChapterSuggestion
              let prefill = ''
              if (suggestion) {
                const parts = []
                if (suggestion.pendingThreads?.length) parts.push(suggestion.pendingThreads.join('；'))
                if (suggestion.emotionDirection) parts.push(suggestion.emotionDirection)
                prefill = parts.join('。')
              }
              setNextForm({ title: `第${chapter.number + 1}章`, outline: prefill })
              setShowNextModal(true)
            }}
            disabled={generating}
            className="bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white px-8 py-3 rounded-xl text-sm font-medium cursor-pointer border-none disabled:opacity-50 transition-all shadow-lg shadow-emerald-500/20 hover:shadow-emerald-500/30 hover:-translate-y-0.5 active:translate-y-0"
          >
            {generating ? '正在生成中...' : '续写下一章'}
          </button>
        </div>
      )}

      {showNextModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 animate-fadeIn" onClick={() => !generating && setShowNextModal(false)}>
          <div className="bg-[var(--bg-secondary)] rounded-2xl p-7 w-full max-w-lg border border-[var(--border-hover)] shadow-2xl animate-scaleIn" onClick={e => e.stopPropagation()}>
            <h3 className="text-xl font-bold mb-1">续写下一章</h3>
            <p className="text-sm text-[var(--text-secondary)] mb-6">基于当前章节的衔接建议，编写下一章大纲</p>
            <form onSubmit={async (e) => {
              e.preventDefault()
              if (!nextForm.outline.trim()) return
              setShowNextModal(false)
              setGenerating(true)
              setStreamText('')
              streamRef.current = ''
              try {
                const newChapter = await createChapter(id, nextForm)
                generateChapter(
                  id,
                  newChapter.id,
                  (delta) => {
                    streamRef.current += delta
                    setStreamText(streamRef.current)
                  },
                  () => {
                    setGenerating(false)
                    setStreamText('')
                    navigate(`/project/${id}/chapter/${newChapter.id}`)
                  },
                  (err) => {
                    alert('生成失败: ' + err)
                    setGenerating(false)
                    setStreamText('')
                  }
                )
              } catch (err) {
                alert('创建章节失败: ' + err.message)
                setGenerating(false)
              }
            }} className="flex flex-col gap-5">
              <div>
                <label className="text-sm text-[var(--text-secondary)] mb-1.5 block font-medium">章节标题</label>
                <input
                  value={nextForm.title}
                  onChange={e => setNextForm({ ...nextForm, title: e.target.value })}
                  className="w-full bg-[var(--bg-primary)] border border-[var(--border)] rounded-xl px-4 py-2.5 text-[var(--text-primary)] text-sm outline-none focus:border-[var(--accent)]"
                  placeholder="章节标题（可选）"
                />
              </div>
              <div>
                <label className="text-sm text-[var(--text-secondary)] mb-1.5 block font-medium">章节大纲 *</label>
                <textarea
                  value={nextForm.outline}
                  onChange={e => setNextForm({ ...nextForm, outline: e.target.value })}
                  className="w-full bg-[var(--bg-primary)] border border-[var(--border)] rounded-xl px-4 py-2.5 text-[var(--text-primary)] text-sm outline-none focus:border-[var(--accent)] resize-none h-32 leading-relaxed"
                  placeholder="描述下一章要写什么..."
                  autoFocus
                />
                <p className="text-xs text-[var(--text-muted)] mt-1.5">已根据上一章的衔接建议预填，你可以自行修改</p>
              </div>
              <div className="flex gap-3 justify-end mt-1">
                <button type="button" onClick={() => setShowNextModal(false)} className="px-5 py-2.5 text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer bg-transparent border border-[var(--border)] rounded-xl hover:bg-white/5">取消</button>
                <button type="submit" className="bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white px-6 py-2.5 rounded-xl text-sm font-medium cursor-pointer border-none shadow-lg shadow-emerald-500/20">创建并开始扩写</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

function AppendixCard({ title, items, icon }) {
  return (
    <div className="bg-[var(--bg-card)] border border-[var(--border)] rounded-2xl p-5 hover:border-[var(--border-hover)] transition-colors">
      <h4 className="font-bold text-sm mb-3 flex items-center gap-2">
        <span className="text-base">{icon}</span> {title}
      </h4>
      <ul className="flex flex-col gap-2">
        {items.map((item, i) => (
          <li key={i} className="text-sm text-[var(--text-secondary)] flex items-start gap-2 leading-relaxed">
            <span className="text-[var(--accent)] mt-0.5 flex-shrink-0">•</span>
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
