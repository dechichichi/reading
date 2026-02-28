import { Outlet, Link, useLocation } from 'react-router-dom'

export default function Layout() {
  const location = useLocation()

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-primary)]">
      <header className="glass border-b border-[var(--border)] px-6 py-3 flex items-center justify-between sticky top-0 z-50">
        <Link to="/" className="flex items-center gap-3 no-underline group">
          <div className="w-9 h-9 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center text-white font-bold text-sm shadow-lg shadow-indigo-500/20 group-hover:shadow-indigo-500/40 transition-shadow">
            AI
          </div>
          <h1 className="text-lg font-semibold text-[var(--text-primary)] tracking-tight">
            AI<span className="text-[var(--text-secondary)] font-normal ml-0.5">小说工坊</span>
          </h1>
        </Link>
        <nav className="flex gap-1">
          <NavLink to="/" label="我的项目" active={location.pathname === '/'} />
          <NavLink to="/settings" label="设置" active={location.pathname === '/settings'} />
        </nav>
      </header>
      <main className="flex-1 px-6 py-8 max-w-7xl mx-auto w-full">
        <Outlet />
      </main>
      <footer className="text-center text-xs text-[var(--text-muted)] py-4 border-t border-[var(--border)]">
        Powered by AI - 让创作更自由
      </footer>
    </div>
  )
}

function NavLink({ to, label, active }) {
  return (
    <Link
      to={to}
      className={`text-sm px-4 py-2 rounded-lg transition-all no-underline font-medium ${
        active
          ? 'bg-[var(--accent)] text-white shadow-md shadow-indigo-500/25'
          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-white/5'
      }`}
    >
      {label}
    </Link>
  )
}
