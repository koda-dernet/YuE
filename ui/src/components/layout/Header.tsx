import { useLocation } from 'react-router-dom'
import { Music, SlidersHorizontal, BarChart3, Settings } from 'lucide-react'

const routes: Record<string, { title: string; subtitle: string; icon: typeof Music }> = {
  '/': { title: 'Generate', subtitle: 'Compose lyrics, shape the sound, create music', icon: Music },
  '/finetune': { title: 'Finetune', subtitle: 'Prepare data and train custom models', icon: SlidersHorizontal },
  '/evaluate': { title: 'Evaluate', subtitle: 'Analyze pitch, range, and quality', icon: BarChart3 },
  '/settings': { title: 'Settings', subtitle: 'GPU, models, and system configuration', icon: Settings },
}

export default function Header() {
  const { pathname } = useLocation()
  const route = routes[pathname] ?? routes['/']
  const Icon = route.icon

  return (
    <header className="flex h-16 shrink-0 items-center gap-4 border-b border-border/50 px-8 bg-card/30 backdrop-blur-sm">
      <Icon className="h-5 w-5 text-primary/70" />
      <div className="flex items-baseline gap-3">
        <h1 className="text-lg font-semibold text-foreground tracking-tight">{route.title}</h1>
        <span className="text-xs text-muted-foreground hidden sm:block">{route.subtitle}</span>
      </div>
    </header>
  )
}
