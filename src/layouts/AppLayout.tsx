import { NavLink, Outlet } from 'react-router'

const navItems = [
  { to: '/', label: 'Genel Bakış' },
  { to: '/calls', label: 'Çağrılar' },
  { to: '/models', label: 'Modeller' },
]

function AppLayout() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 md:flex">
      <aside className="border-b border-slate-800 p-4 md:w-56 md:shrink-0 md:border-r md:border-b-0">
        <p className="mb-4 px-3 font-bold">AI Usage Dashboard</p>
        <nav aria-label="Ana menü" className="flex gap-1 md:flex-col">
          {navItems.map(({ to, label }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `rounded-md px-3 py-2 text-sm ${
                  isActive
                    ? 'bg-slate-800 font-medium text-white'
                    : 'text-slate-400 hover:bg-slate-900 hover:text-slate-100'
                }`
              }
            >
              {label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <main className="min-w-0 flex-1 p-6">
        <Outlet />
      </main>
    </div>
  )
}

export default AppLayout
