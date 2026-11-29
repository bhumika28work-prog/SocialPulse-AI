
import { NavLink } from 'react-router-dom'
import {
  Activity,
  BarChart3,
  Brain,
  LayoutDashboard,
  MessageSquareText,
  Settings,
  TrendingUp,
  WandSparkles,
} from 'lucide-react'

const navigationItems = [
  { label: 'Dashboard', to: '/', icon: LayoutDashboard },
  { label: 'Social Media Analytics', to: '/analytics', icon: BarChart3 },
  { label: 'Engagement Prediction', to: '/predictions', icon: Brain },
  { label: 'Sentiment Analysis', to: '/sentiment', icon: MessageSquareText },
  { label: 'Trend Detection', to: '/trends', icon: TrendingUp },
  { label: 'AI Content Studio', to: '/content-studio', icon: WandSparkles },
  { label: 'Settings', to: '/settings', icon: Settings },
]

function Sidebar({ mobileOpen, onNavigate }) {
  const position = mobileOpen
    ? 'fixed inset-y-0 left-0 z-50 flex lg:static'
    : 'hidden lg:sticky lg:top-0 lg:flex'

  return (
    <aside
      aria-label="Primary navigation"
      className={`${position} h-screen w-[256px] shrink-0 flex-col border-r border-slate-200/80 bg-white px-4 py-5 dark:border-slate-800 dark:bg-slate-900`}
    >
      <NavLink className="flex items-center gap-3 px-2 py-1" onClick={onNavigate} to="/">
        <span className="grid size-10 place-items-center rounded-lg bg-violet-600 text-white shadow-sm shadow-violet-200">
          <Activity aria-hidden="true" size={21} strokeWidth={2.2} />
        </span>
        <span className="min-w-0">
          <span className="block text-[15px] font-bold leading-tight text-slate-900 dark:text-white">
            SocialPulse <span className="text-violet-600">AI</span>
          </span>
          <span className="mt-1 block text-[11px] font-medium text-slate-400">
            SOCIAL INTELLIGENCE
          </span>
        </span>
      </NavLink>

      <div className="mb-3 mt-9 px-3 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
        Workspace
      </div>

      <nav aria-label="Workspace" className="flex flex-col gap-1">
        {navigationItems.map(({ label, to, icon: Icon }) => (
          <NavLink
            aria-label={label}
            className={({ isActive }) =>
              `group flex min-h-10 items-center gap-3 rounded-lg px-3 text-[13px] font-medium transition-colors ${isActive
                ? 'bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
              }`
            }
            end={to === '/'}
            key={to}
            onClick={onNavigate}
            to={to}
          >
            <Icon aria-hidden="true" className="shrink-0" size={18} strokeWidth={1.8} />
            <span className="truncate">{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="mt-auto rounded-lg border border-violet-100 bg-violet-50/70 p-3.5 dark:border-violet-500/20 dark:bg-violet-500/10">
        <div className="flex items-center gap-2 text-violet-800 dark:text-violet-300">
          <WandSparkles aria-hidden="true" size={16} />
          <span className="text-xs font-semibold">Your insights, amplified</span>
        </div>
        <p className="mt-1.5 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
          One clear view of what your audience cares about.
        </p>
      </div>
    </aside>
  )
}

export default Sidebar

