import { NavLink } from 'react-router-dom'
import { Music, SlidersHorizontal, BarChart3, Settings, Disc3 } from 'lucide-react'
import { cn } from '@/lib/utils'

const navItems = [
  { to: '/', label: 'Generate', icon: Music, description: 'Create music' },
  { to: '/finetune', label: 'Finetune', icon: SlidersHorizontal, description: 'Train models' },
  { to: '/evaluate', label: 'Evaluate', icon: BarChart3, description: 'Analyze output' },
  { to: '/settings', label: 'Settings', icon: Settings, description: 'Configuration' },
] as const

export default function Sidebar() {
  return (
    <aside className="flex h-screen w-64 flex-col bg-card/60 backdrop-blur-xl border-r border-border/50">
      <div className="flex h-20 items-center gap-3.5 px-6">
        <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 border border-primary/20">
          <Disc3 className="h-5 w-5 text-primary" />
          <div className="absolute inset-0 rounded-xl bg-primary/5 animate-pulse-glow" />
        </div>
        <div>
          <span className="text-xl font-bold tracking-tight text-foreground">
            YuE
          </span>
          <p className="text-[10px] font-medium text-muted-foreground tracking-widest uppercase">
            Studio
          </p>
        </div>
      </div>

      <div className="px-4 py-2">
        <div className="h-px bg-gradient-to-r from-transparent via-border to-transparent" />
      </div>

      <nav className="flex flex-1 flex-col gap-1 px-3 pt-2">
        {navItems.map(({ to, label, icon: Icon, description }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              cn(
                'group relative flex items-center gap-3.5 rounded-xl px-4 py-3 text-sm font-medium transition-all duration-200',
                isActive
                  ? 'bg-primary/10 text-primary border border-primary/15 shadow-[inset_0_1px_0_0_oklch(0.78_0.16_70/0.1)]'
                  : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground border border-transparent',
              )
            }
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <div className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-r-full bg-primary shadow-[0_0_8px_oklch(0.78_0.16_70/0.5)]" />
                )}
                <Icon className={cn("h-[18px] w-[18px] transition-colors", isActive ? "text-primary" : "text-muted-foreground group-hover:text-foreground")} />
                <div className="flex flex-col">
                  <span>{label}</span>
                  <span className={cn("text-[10px] font-normal transition-colors", isActive ? "text-primary/60" : "text-muted-foreground/50")}>{description}</span>
                </div>
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="px-4 py-2">
        <div className="h-px bg-gradient-to-r from-transparent via-border to-transparent" />
      </div>

      <div className="px-6 py-4">
        <div className="flex items-center gap-2">
          <div className="h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_6px_oklch(0.7_0.2_155)]" />
          <p className="text-[11px] text-muted-foreground font-medium">
            System Online
          </p>
        </div>
      </div>
    </aside>
  )
}
