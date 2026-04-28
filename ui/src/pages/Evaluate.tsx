import { useState, useCallback } from 'react'
import { BarChart3, Music2, Activity, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { PitchUpload } from '@/components/evaluate/PitchUpload'
import { PitchChart } from '@/components/evaluate/PitchChart'

interface PitchStats { min: number; max: number; mean: number; range: number; minNote: string; maxNote: string }
interface PitchData { frame: number; frequency: number }

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const

function freqToNote(hz: number): string {
  if (hz <= 0) return '—'
  const semitone = 12 * Math.log2(hz / 440) + 69
  const noteIndex = Math.round(semitone) % 12
  const octave = Math.floor(Math.round(semitone) / 12) - 1
  return `${NOTE_NAMES[(noteIndex + 12) % 12]}${octave}`
}

type AnalysisType = 'pitch_extraction' | 'f0_statistics'

export default function Evaluate() {
  const [file, setFile] = useState<File | null>(null)
  const [analysisType, setAnalysisType] = useState<AnalysisType>('pitch_extraction')
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [stats, setStats] = useState<PitchStats | null>(null)
  const [chartData, setChartData] = useState<PitchData[]>([])

  const handleAnalyze = useCallback(async () => {
    if (!file) return
    setIsAnalyzing(true); setStats(null); setChartData([])
    try {
      const formData = new FormData()
      formData.append('file', file); formData.append('analysis_type', analysisType)
      const res = await fetch('/api/evaluate/analyze', { method: 'POST', body: formData })
      const data = await res.json()
      const frequencies: number[] = data.f0_values ?? []
      const nonZero = frequencies.filter((v: number) => v > 0)
      if (nonZero.length > 0) {
        const min = Math.min(...nonZero), max = Math.max(...nonZero)
        const mean = nonZero.reduce((a: number, b: number) => a + b, 0) / nonZero.length
        setStats({ min, max, mean, range: max - min, minNote: freqToNote(min), maxNote: freqToNote(max) })
        setChartData(frequencies.map((freq: number, i: number) => ({ frame: i, frequency: freq })))
      }
    } catch { /* silent */ } finally { setIsAnalyzing(false) }
  }, [file, analysisType])

  const statCards = stats ? [
    { label: 'Min F0', value: `${stats.min.toFixed(1)} Hz`, sub: stats.minNote, accent: 'text-sky-400' },
    { label: 'Max F0', value: `${stats.max.toFixed(1)} Hz`, sub: stats.maxNote, accent: 'text-rose-400' },
    { label: 'Mean F0', value: `${stats.mean.toFixed(1)} Hz`, sub: freqToNote(stats.mean), accent: 'text-primary' },
    { label: 'Range', value: `${stats.range.toFixed(1)} Hz`, sub: `${stats.minNote} – ${stats.maxNote}`, accent: 'text-violet-400' },
  ] : []

  return (
    <div className="mx-auto max-w-7xl animate-fade-in-up">
      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <div className="space-y-5">
          <PitchUpload onFileSelect={setFile} file={file} />

          <div>
            <label className="mb-2 block text-[11px] font-semibold text-muted-foreground uppercase tracking-[0.15em]">Analysis Type</label>
            <div className="flex flex-col gap-2">
              {([
                { value: 'pitch_extraction' as const, label: 'Pitch Extraction', desc: 'Extract F0 from audio', icon: Music2 },
                { value: 'f0_statistics' as const, label: 'F0 Statistics', desc: 'Analyze existing F0 data', icon: Activity },
              ]).map((opt) => (
                <button key={opt.value} type="button" onClick={() => setAnalysisType(opt.value)}
                  className={cn(
                    'flex items-center gap-3 rounded-xl border px-4 py-3 text-left transition-all',
                    analysisType === opt.value
                      ? 'border-primary/30 bg-primary/5 shadow-[0_0_15px_oklch(0.78_0.16_70/0.05)]'
                      : 'border-border/30 hover:border-border/60 bg-card/20',
                  )}>
                  <opt.icon className={cn('h-4 w-4', analysisType === opt.value ? 'text-primary' : 'text-muted-foreground/50')} />
                  <div>
                    <p className={cn('text-sm font-medium', analysisType === opt.value ? 'text-primary' : 'text-foreground/80')}>{opt.label}</p>
                    <p className="text-[10px] text-muted-foreground">{opt.desc}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <button type="button" disabled={!file || isAnalyzing} onClick={handleAnalyze}
            className={cn(
              'flex w-full items-center justify-center gap-2.5 rounded-xl px-4 py-3 text-sm font-semibold transition-all',
              !file || isAnalyzing
                ? 'cursor-not-allowed bg-secondary/40 text-muted-foreground'
                : 'bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 text-amber-950 shadow-lg shadow-primary/20 hover:shadow-xl hover:scale-[1.01]',
            )}>
            {isAnalyzing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Activity className="h-4 w-4" />}
            {isAnalyzing ? 'Analyzing…' : 'Analyze'}
          </button>
        </div>

        <div className="space-y-5">
          {stats ? (
            <>
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {statCards.map((card, i) => (
                  <div key={card.label}
                    className="rounded-xl border border-border/30 bg-card/30 backdrop-blur-sm p-4 animate-fade-in-up"
                    style={{ animationDelay: `${i * 80}ms` }}>
                    <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">{card.label}</p>
                    <p className="mt-1.5 text-2xl font-bold tabular-nums text-foreground font-mono">{card.value}</p>
                    <p className={cn("mt-0.5 text-sm font-medium", card.accent)}>{card.sub}</p>
                  </div>
                ))}
              </div>
              <PitchChart data={chartData} />
            </>
          ) : (
            <div className="flex h-80 flex-col items-center justify-center rounded-xl border border-dashed border-border/30 bg-card/10">
              <BarChart3 className="h-12 w-12 text-muted-foreground/20" />
              <p className="mt-3 text-sm text-muted-foreground/40">Upload audio to analyze</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
