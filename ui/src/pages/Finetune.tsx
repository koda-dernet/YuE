import { useState, useCallback } from 'react'
import {
  Database,
  Hash,
  FileCode2,
  GraduationCap,
  Check,
  ChevronDown,
  FolderOpen,
  Loader2,
  Play,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { DataPrepForm } from '@/components/finetune/DataPrepForm'
import type { DataPrepConfig } from '@/components/finetune/DataPrepForm'
import { TrainConfigForm } from '@/components/finetune/TrainConfigForm'
import type { TrainConfig } from '@/components/finetune/TrainConfigForm'
import { TrainLogViewer } from '@/components/finetune/TrainLogViewer'

interface StepState {
  completed: boolean
  running: boolean
}

const STEPS = [
  { icon: Database, title: 'Data Preparation', desc: 'Process audio into training format' },
  { icon: Hash, title: 'Count Tokens', desc: 'Measure dataset size' },
  { icon: FileCode2, title: 'Configure Mixture', desc: 'Define data mix ratios' },
  { icon: GraduationCap, title: 'Train', desc: 'Run LoRA finetuning' },
] as const

const DEFAULT_YAML = `TOKEN_COUNT_LOG_DIR: ./count_token_logs
GLOBAL_BATCH_SIZE: 8
SEQ_LEN: 8192

1_ROUND:
  - ./path/to/data.bin
`

const inputCn = "w-full rounded-lg bg-background/60 border border-border/40 px-3 py-2 text-sm text-foreground outline-none transition-all placeholder:text-muted-foreground/50 focus:border-primary/20 focus:ring-1 focus:ring-primary/30"

export default function Finetune() {
  const [activeStep, setActiveStep] = useState(0)
  const [stepStates, setStepStates] = useState<StepState[]>(
    STEPS.map(() => ({ completed: false, running: false })),
  )
  const [prepLogs, setPrepLogs] = useState<string[]>([])
  const [mmapDir, setMmapDir] = useState('')
  const [tokenCounting, setTokenCounting] = useState(false)
  const [tokenResults, setTokenResults] = useState<{ path: string; count: number }[]>([])
  const [yaml, setYaml] = useState(DEFAULT_YAML)
  const [mixtureOutput, setMixtureOutput] = useState<{ dataPath: string; trainIters: number } | null>(null)
  const [parsingMixture, setParsingMixture] = useState(false)
  const [trainLogs, setTrainLogs] = useState<string[]>([])
  const [trainingRunning, setTrainingRunning] = useState(false)

  function markStep(index: number, updates: Partial<StepState>) {
    setStepStates((prev) => prev.map((s, i) => (i === index ? { ...s, ...updates } : s)))
  }

  const handlePreprocess = useCallback(async (_config: DataPrepConfig) => {
    markStep(0, { running: true }); setPrepLogs(['Starting preprocessing…'])
    try {
      const res = await fetch('/api/finetune/preprocess', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(_config) })
      const data = await res.json()
      setPrepLogs((prev) => [...prev, ...(data.logs ?? ['Done.'])]); markStep(0, { running: false, completed: true })
    } catch (err) { setPrepLogs((prev) => [...prev, `Error: ${err instanceof Error ? err.message : 'Unknown'}`]); markStep(0, { running: false }) }
  }, [])

  const handleCountTokens = useCallback(async () => {
    setTokenCounting(true); markStep(1, { running: true }); setTokenResults([])
    try {
      const res = await fetch('/api/finetune/count-tokens', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ directory: mmapDir }) })
      const data = await res.json(); setTokenResults(data.results ?? []); markStep(1, { running: false, completed: true })
    } catch { markStep(1, { running: false }) } finally { setTokenCounting(false) }
  }, [mmapDir])

  const handleParseMixture = useCallback(async () => {
    setParsingMixture(true); markStep(2, { running: true })
    try {
      const res = await fetch('/api/finetune/parse-mixture', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ yaml_content: yaml }) })
      const data = await res.json(); setMixtureOutput({ dataPath: data.data_path ?? '', trainIters: data.train_iters ?? 0 }); markStep(2, { running: false, completed: true })
    } catch { markStep(2, { running: false }) } finally { setParsingMixture(false) }
  }, [yaml])

  const handleStartTraining = useCallback(async (_config: TrainConfig) => {
    setTrainingRunning(true); markStep(3, { running: true }); setTrainLogs(['Initializing training…'])
    try {
      const res = await fetch('/api/finetune/train', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(_config) })
      const data = await res.json(); setTrainLogs((prev) => [...prev, ...(data.logs ?? ['Training started.'])])
    } catch (err) { setTrainLogs((prev) => [...prev, `Error: ${err instanceof Error ? err.message : 'Unknown'}`]); setTrainingRunning(false); markStep(3, { running: false }) }
  }, [])

  const handleStopTraining = useCallback(async () => {
    try { await fetch('/api/finetune/stop', { method: 'POST' }); setTrainLogs((prev) => [...prev, 'Training stopped by user.']) } catch { /* ignore */ }
    setTrainingRunning(false); markStep(3, { running: false })
  }, [])

  return (
    <div className="mx-auto max-w-4xl space-y-6 animate-fade-in-up">
      <div className="flex items-center gap-4">
        <div className="flex h-1.5 flex-1 rounded-full bg-secondary overflow-hidden">
          {STEPS.map((_, i) => (
            <div key={i} className={cn("flex-1 transition-all duration-500", stepStates[i].completed ? "bg-primary" : "bg-transparent")} />
          ))}
        </div>
        <span className="text-[10px] font-mono text-muted-foreground tabular-nums">
          {stepStates.filter(s => s.completed).length}/{STEPS.length}
        </span>
      </div>

      <div className="space-y-3">
        {STEPS.map((step, i) => {
          const Icon = step.icon
          const isActive = activeStep === i
          const state = stepStates[i]

          return (
            <div key={i} className={cn(
              "overflow-hidden rounded-xl border transition-all",
              isActive ? "border-border/60 bg-card/40" : "border-border/30 bg-card/20",
            )}>
              <button
                type="button"
                onClick={() => setActiveStep(prev => prev === i ? -1 : i)}
                className="flex w-full items-center gap-4 px-5 py-4 text-left transition-colors hover:bg-secondary/20"
              >
                <div className={cn(
                  'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sm font-semibold transition-all',
                  state.completed ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/20'
                    : isActive ? 'bg-primary/15 text-primary border border-primary/20'
                    : 'bg-secondary/60 text-muted-foreground border border-border/30',
                )}>
                  {state.completed ? <Check className="h-4 w-4" /> : i + 1}
                </div>
                <Icon className={cn("h-4 w-4", isActive ? "text-foreground/70" : "text-muted-foreground/50")} />
                <div className="flex-1">
                  <span className="text-sm font-medium text-foreground">{step.title}</span>
                  <span className="ml-2 text-[11px] text-muted-foreground hidden sm:inline">{step.desc}</span>
                </div>
                {state.running && <Loader2 className="h-4 w-4 animate-spin text-primary" />}
                <ChevronDown className={cn('h-4 w-4 text-muted-foreground/40 transition-transform', isActive && 'rotate-180')} />
              </button>

              {isActive && (
                <div className="border-t border-border/30 px-5 py-5">
                  {i === 0 && (
                    <div className="space-y-4">
                      <DataPrepForm onSubmit={handlePreprocess} isRunning={state.running} />
                      {prepLogs.length > 0 && <TrainLogViewer logs={prepLogs} isRunning={state.running} />}
                    </div>
                  )}

                  {i === 1 && (
                    <div className="space-y-4">
                      <div>
                        <label className="mb-1.5 block text-[11px] font-medium text-muted-foreground uppercase tracking-wider">MMAP Directory</label>
                        <div className="flex items-center gap-2">
                          <FolderOpen className="h-4 w-4 shrink-0 text-muted-foreground/50" />
                          <input type="text" value={mmapDir} onChange={(e) => setMmapDir(e.target.value)}
                            placeholder="/path/to/mmap/directory" className={inputCn} />
                        </div>
                      </div>
                      <button type="button" disabled={tokenCounting || !mmapDir} onClick={handleCountTokens}
                        className={cn(
                          'inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-all',
                          tokenCounting || !mmapDir
                            ? 'cursor-not-allowed bg-secondary/40 text-muted-foreground'
                            : 'bg-primary/15 text-primary border border-primary/20 hover:bg-primary/25',
                        )}>
                        {tokenCounting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Hash className="h-4 w-4" />}
                        {tokenCounting ? 'Counting…' : 'Count Tokens'}
                      </button>

                      {tokenResults.length > 0 && (
                        <div className="overflow-hidden rounded-xl border border-border/30">
                          <table className="w-full text-sm">
                            <thead>
                              <tr className="border-b border-border/30 bg-secondary/20">
                                <th className="px-4 py-2.5 text-left text-[11px] font-medium text-muted-foreground uppercase tracking-wider">File Path</th>
                                <th className="px-4 py-2.5 text-right text-[11px] font-medium text-muted-foreground uppercase tracking-wider">Tokens</th>
                              </tr>
                            </thead>
                            <tbody>
                              {tokenResults.map((row, ri) => (
                                <tr key={ri} className="border-b border-border/20 last:border-0 hover:bg-secondary/10 transition-colors">
                                  <td className="px-4 py-2 font-mono text-[11px] text-foreground/70">{row.path}</td>
                                  <td className="px-4 py-2 text-right font-mono text-[11px] tabular-nums text-foreground">{row.count.toLocaleString()}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )}

                  {i === 2 && (
                    <div className="space-y-4">
                      <div>
                        <label className="mb-1.5 block text-[11px] font-medium text-muted-foreground uppercase tracking-wider">Mixture Configuration (YAML)</label>
                        <textarea value={yaml} onChange={(e) => setYaml(e.target.value)} rows={12} spellCheck={false}
                          className="w-full rounded-xl bg-background/80 border border-border/40 p-4 font-mono text-[11px] text-foreground leading-relaxed outline-none transition-all focus:border-primary/20 focus:ring-1 focus:ring-primary/30" />
                      </div>
                      <button type="button" disabled={parsingMixture} onClick={handleParseMixture}
                        className={cn(
                          'inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-all',
                          parsingMixture ? 'cursor-not-allowed bg-secondary/40 text-muted-foreground'
                            : 'bg-primary/15 text-primary border border-primary/20 hover:bg-primary/25',
                        )}>
                        {parsingMixture ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
                        {parsingMixture ? 'Parsing…' : 'Parse Mixture'}
                      </button>

                      {mixtureOutput && (
                        <div className="rounded-xl border border-emerald-500/15 bg-emerald-500/5 p-4 space-y-1.5 font-mono text-[11px]">
                          <div><span className="text-muted-foreground">DATA_PATH: </span><span className="text-foreground">{mixtureOutput.dataPath}</span></div>
                          <div><span className="text-muted-foreground">TRAIN_ITERS: </span><span className="text-foreground">{mixtureOutput.trainIters.toLocaleString()}</span></div>
                        </div>
                      )}
                    </div>
                  )}

                  {i === 3 && (
                    <div className="space-y-6">
                      <TrainConfigForm onSubmit={handleStartTraining} isRunning={trainingRunning} />
                      <TrainLogViewer logs={trainLogs} isRunning={trainingRunning} onStop={handleStopTraining} />
                    </div>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
