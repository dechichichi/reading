import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { getProjects, createProject, deleteProject } from '../api'

export default function Home() {
  const [projects, setProjects] = useState([])
  const [showCreate, setShowCreate] = useState(false)
  const [form, setForm] = useState({ title: '', genre: '', description: '' })
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()

  useEffect(() => {
    loadProjects()
  }, [])

  async function loadProjects() {
    try {
      const data = await getProjects()
      setProjects(data)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  async function handleCreate(e) {
    e.preventDefault()
    if (!form.title.trim()) return
    try {
      const project = await createProject(form)
      navigate(`/project/${project.id}`)
    } catch (e) {
      alert(e.message)
    }
  }

  async function handleDelete(e, id) {
    e.stopPropagation()
    if (!confirm('确定要删除这个项目吗？所有章节和设定都会丢失。')) return
    await deleteProject(id)
    loadProjects()
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-32 gap-3">
        <div className="w-8 h-8 border-2 border-[var(--accent)]/30 border-t-[var(--accent)] rounded-full animate-spin" />
        <span className="text-sm text-[var(--text-secondary)]">加载中...</span>
      </div>
    )
  }

  return (
    <div className="animate-fadeIn">
      <div className="flex items-center justify-between mb-10">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">我的小说项目</h2>
          <p className="text-[var(--text-secondary)] text-sm mt-2">创建项目，设定世界观和角色，让AI帮你写小说</p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white px-6 py-2.5 rounded-xl text-sm font-medium transition-all cursor-pointer border-none shadow-lg shadow-indigo-500/20 hover:shadow-indigo-500/30 hover:-translate-y-0.5 active:translate-y-0"
        >
          + 新建项目
        </button>
      </div>

      {showCreate && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 animate-fadeIn" onClick={() => setShowCreate(false)}>
          <div className="bg-[var(--bg-secondary)] rounded-2xl p-7 w-full max-w-md border border-[var(--border-hover)] shadow-2xl animate-scaleIn" onClick={e => e.stopPropagation()}>
            <h3 className="text-xl font-bold mb-1">创建新项目</h3>
            <p className="text-sm text-[var(--text-secondary)] mb-6">开始你的创作之旅</p>
            <form onSubmit={handleCreate} className="flex flex-col gap-5">
              <div>
                <label className="text-sm text-[var(--text-secondary)] mb-1.5 block font-medium">小说名称 *</label>
                <input
                  value={form.title}
                  onChange={e => setForm({ ...form, title: e.target.value })}
                  className="w-full bg-[var(--bg-primary)] border border-[var(--border)] rounded-xl px-4 py-2.5 text-[var(--text-primary)] text-sm outline-none focus:border-[var(--accent)]"
                  placeholder="输入小说名称"
                  autoFocus
                />
              </div>
              <div>
                <label className="text-sm text-[var(--text-secondary)] mb-1.5 block font-medium">类型</label>
                <input
                  value={form.genre}
                  onChange={e => setForm({ ...form, genre: e.target.value })}
                  className="w-full bg-[var(--bg-primary)] border border-[var(--border)] rounded-xl px-4 py-2.5 text-[var(--text-primary)] text-sm outline-none focus:border-[var(--accent)]"
                  placeholder="如：玄幻、都市、科幻..."
                />
              </div>
              <div>
                <label className="text-sm text-[var(--text-secondary)] mb-1.5 block font-medium">简介</label>
                <textarea
                  value={form.description}
                  onChange={e => setForm({ ...form, description: e.target.value })}
                  className="w-full bg-[var(--bg-primary)] border border-[var(--border)] rounded-xl px-4 py-2.5 text-[var(--text-primary)] text-sm outline-none focus:border-[var(--accent)] resize-none h-28"
                  placeholder="简单描述故事梗概..."
                />
              </div>
              <div className="flex gap-3 justify-end mt-1">
                <button type="button" onClick={() => setShowCreate(false)} className="px-5 py-2.5 text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer bg-transparent border border-[var(--border)] rounded-xl hover:bg-white/5">取消</button>
                <button type="submit" className="bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white px-6 py-2.5 rounded-xl text-sm font-medium cursor-pointer border-none shadow-lg shadow-indigo-500/20">创建项目</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {projects.length === 0 ? (
        <div className="text-center py-24">
          <div className="text-6xl mb-5 opacity-20">📖</div>
          <p className="text-[var(--text-secondary)] text-lg">还没有项目</p>
          <p className="text-[var(--text-muted)] text-sm mt-1">点击上方按钮创建你的第一部小说</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {projects.map((p, i) => (
            <div
              key={p.id}
              onClick={() => navigate(`/project/${p.id}`)}
              className="bg-[var(--bg-card)] border border-[var(--border)] rounded-2xl p-6 cursor-pointer hover:border-[var(--accent)]/40 transition-all group hover:shadow-lg hover:shadow-indigo-500/5 hover:-translate-y-0.5"
              style={{ animationDelay: `${i * 50}ms` }}
            >
              <div className="flex items-start justify-between mb-3">
                <h3 className="font-bold text-base group-hover:text-[var(--accent)] transition-colors leading-tight">{p.title}</h3>
                <button
                  onClick={e => handleDelete(e, p.id)}
                  className="text-[var(--text-muted)] hover:text-[var(--danger)] text-xs opacity-0 group-hover:opacity-100 transition-all bg-transparent border-none cursor-pointer p-1 rounded hover:bg-[var(--danger-glow)]"
                >
                  删除
                </button>
              </div>
              {p.genre && (
                <span className="inline-block text-xs bg-[var(--accent-subtle)] text-[var(--accent)] px-2.5 py-1 rounded-lg mb-3 font-medium">{p.genre}</span>
              )}
              {p.description && (
                <p className="text-[var(--text-secondary)] text-sm line-clamp-2 mb-4 leading-relaxed">{p.description}</p>
              )}
              <div className="flex items-center gap-4 text-xs text-[var(--text-muted)] pt-3 border-t border-[var(--border)]">
                <span className="flex items-center gap-1">
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                  {p.chapterCount || 0} 章
                </span>
                <span className="flex items-center gap-1">
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                  {new Date(p.updatedAt).toLocaleDateString()}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
