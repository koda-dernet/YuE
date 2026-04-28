import { useEffect, useState, useCallback } from 'react'
import {
  Cpu, HardDrive, Download, Check, X, AlertTriangle,
  ExternalLink, Loader2, RefreshCw, Disc3,
} from 'lucide-react'
import { cn } from '@/lib/utils'

interface GpuData {
  index: number; name: string; memory_total: number; memory_used: number
  memory_free: number; compute_capability?: string; utilization?: number
}

interface ModelEntry { id: string; type: string; label: string; downloaded: boolean }

const ALL_MODELS: Omit<ModelEntry, 'downloaded'>[] = [
  { id: 'm-a-p/YuE-s1-7B-anneal-en-cot', type: 'Stage 1', label: 'English CoT' },
  { id: 'm-a-p/YuE-s1-7B-anneal-en-icl', type: 'Stage 1', label: 'English ICL' },
  { id: 'm-a-p/YuE-s1-7B-anneal-zh-cot', type: 'Stage 1', label: 'Chinese CoT' },
  { id: 'm-a-p/YuE-s1-7B-anneal-zh-icl', type: 'Stage 1', label: 'Chinese ICL' },
  { id: 'm-a-p/YuE-s1-7B-anneal-jp-kr-cot', type: 'Stage 1', label: 'JP/KR CoT' },
  { id: 'm-a-p/YuE-s1-7B-anneal-jp-kr-icl', type: 'Stage 1', label: 'JP/KR ICL' },
  { id: 'm-a-p/YuE-s2-1B-general', type: 'Stage 2', label: 'General' },
  { id: 'm-a-p/YuE-upsampler', type: 'Upsampler', label: 'Upsampler' },
]

const LINKS = [
  { label: 'GitHub', url: 'https://github.com/multimodal-art-projection/YuE' },
  { label: 'Paper', url: 'https://arxiv.org/abs/2503.08638' },
  { label: 'Demo', url: 'https://map-yue.github.io' },
  { label: 'Discord', url: 'https://discord.gg/yue-music' },
]

function formatMemory(mb: number): string {
  return mb >= 1024 ? `${(mb / 1024).toFixed(1)} GB` : `${mb.toFixed(0)} MB`
}

export default function Settings() {
  const [gpus, setGpus] = useState<GpuData[]>([])
  const [gpuLoading, setGpuLoading] = useState(true)
  const [models, setModels] = useState<ModelEntry[]>([])
  const [modelLoading, setModelLoading] = useState(true)
  const [downloading, setDownloading] = useState<Set<string>>(new Set())
  const [xcodecPresent, setXcodecPresent] = useState<boolean | null>(null)

  const fetchGpus = useCallback(async () => {
    setGpuLoading(true)
    try { const res = await fetch('/api/system/gpu'); setGpus(await res.json()) } catch { setGpus([]) } finally { setGpuLoading(false) }
  }, [])

  const fetchModels = useCallback(async () => {
    setModelLoading(true)
    try {
      const res = await fetch('/api/system/models'); const downloaded: string[] = await res.json()
      setModels(ALL_MODELS.map((m) => ({ ...m, downloaded: downloaded.includes(m.id) })))
    } catch { setModels(ALL_MODELS.map((m) => ({ ...m, downloaded: false }))) } finally { setModelLoading(false) }
  }, [])

  const fetchXcodec = useCallback(async () => {
    try { const data = await (await fetch('/api/system/xcodec')).json(); setXcodecPresent(data.present ?? false) } catch { setXcodecPresent(null) }
  }, [])

  useEffect(() => { fetchGpus(); fetchModels(); fetchXcodec() }, [fetchGpus, fetchModels, fetchXcodec])

  async function downloadModel(modelId: string) {
    setDownloading((prev) => new Set(prev).add(modelId))
    try { await fetch('/api/system/download-model', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ model_id: modelId }) }); setModels((prev) => prev.map((m) => (m.id === modelId ? { ...m, downloaded: true } : m))) } catch { /* */ }
    finally { setDownloading((prev) => { const next = new Set(prev); next.delete(modelId); return next }) }
  }

  async function downloadXcodec() {
    try { await fetch('/api/system/download-xcodec', { method: 'POST' }); setXcodecPresent(true) } catch { /* */ }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-10 animate-fade-in-up">

      {/* GPU */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Cpu className="h-4 w-4 text-primary/70" />
            <h2 className="text-sm font-semibold text-foreground tracking-tight">GPU Information</h2>
          </div>
          <button type="button" onClick={fetchGpus}
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] text-muted-foreground transition-all hover:bg-secondary/40 hover:text-foreground">
            <RefreshCw className={cn('h-3 w-3', gpuLoading && 'animate-spin')} /> Refresh
          </button>
        </div>
        <div className="h-px bg-gradient-to-r from-border/50 via-border to-border/50" />

        {gpuLoading ? (
          <div className="flex items-center justify-center py-12"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground/40" /></div>
        ) : gpus.length === 0 ? (
          <div className="mt-4 flex items-center gap-3 rounded-xl border border-amber-500/15 bg-amber-500/5 p-4">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-500" />
            <div>
              <p className="text-sm font-medium text-foreground">No GPUs Detected</p>
              <p className="text-[11px] text-muted-foreground">CUDA-capable GPU required for training and generation.</p>
            </div>
          </div>
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {gpus.map((gpu) => {
              const usedPct = gpu.memory_total > 0 ? ((gpu.memory_used / gpu.memory_total) * 100) : 0
              return (
                <div key={gpu.index} className="rounded-xl border border-border/30 bg-card/30 backdrop-blur-sm p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold text-foreground">{gpu.name}</p>
                    <span className="rounded-lg bg-secondary/60 border border-border/30 px-2 py-0.5 text-[10px] font-mono tabular-nums text-muted-foreground">
                      CUDA:{gpu.index}
                    </span>
                  </div>
                  <div>
                    <div className="mb-1.5 flex justify-between text-[10px] text-muted-foreground font-mono">
                      <span>Memory</span>
                      <span>{formatMemory(gpu.memory_free)} free / {formatMemory(gpu.memory_total)}</span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-secondary/60">
                      <div className={cn('h-full rounded-full transition-all duration-500',
                        usedPct > 90 ? 'bg-destructive' : usedPct > 70 ? 'bg-amber-500' : 'bg-primary',
                      )} style={{ width: `${usedPct}%` }} />
                    </div>
                  </div>
                  {gpu.compute_capability && <p className="text-[10px] text-muted-foreground/60 font-mono">CC {gpu.compute_capability}</p>}
                </div>
              )
            })}
          </div>
        )}
      </section>

      {/* Models */}
      <section>
        <div className="mb-4 flex items-center gap-2.5">
          <HardDrive className="h-4 w-4 text-primary/70" />
          <h2 className="text-sm font-semibold text-foreground tracking-tight">Model Management</h2>
        </div>
        <div className="h-px bg-gradient-to-r from-border/50 via-border to-border/50" />

        {modelLoading ? (
          <div className="flex items-center justify-center py-12"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground/40" /></div>
        ) : (
          <div className="mt-4 space-y-2">
            {models.map((m) => (
              <div key={m.id} className="flex items-center gap-4 rounded-xl border border-border/30 bg-card/20 px-4 py-3 transition-colors hover:bg-card/30">
                <div className="flex-1 min-w-0">
                  <p className="font-mono text-[11px] text-foreground/80 truncate">{m.id}</p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-[10px] text-muted-foreground">{m.label}</span>
                    <span className="rounded bg-secondary/60 px-1.5 py-0.5 text-[9px] font-mono text-muted-foreground/70">{m.type}</span>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  {m.downloaded ? (
                    <span className="flex items-center gap-1 text-[10px] font-medium text-emerald-400">
                      <Check className="h-3 w-3" /> Ready
                    </span>
                  ) : (
                    <button type="button" disabled={downloading.has(m.id)} onClick={() => downloadModel(m.id)}
                      className={cn(
                        'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-medium transition-all',
                        downloading.has(m.id)
                          ? 'cursor-wait bg-secondary/40 text-muted-foreground'
                          : 'bg-primary/10 text-primary border border-primary/20 hover:bg-primary/20',
                      )}>
                      {downloading.has(m.id) ? <Loader2 className="h-3 w-3 animate-spin" /> : <Download className="h-3 w-3" />}
                      {downloading.has(m.id) ? 'Downloading…' : 'Download'}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* xcodec */}
      <section>
        <div className="mb-4 flex items-center gap-2.5">
          <Disc3 className="h-4 w-4 text-primary/70" />
          <h2 className="text-sm font-semibold text-foreground tracking-tight">Audio Codec</h2>
        </div>
        <div className="h-px bg-gradient-to-r from-border/50 via-border to-border/50" />

        <div className="mt-4 rounded-xl border border-border/30 bg-card/30 p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {xcodecPresent === null ? (
                <Loader2 className="h-4 w-4 animate-spin text-muted-foreground/40" />
              ) : xcodecPresent ? (
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/10 border border-emerald-500/15">
                  <Check className="h-4 w-4 text-emerald-400" />
                </div>
              ) : (
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-destructive/10 border border-destructive/15">
                  <X className="h-4 w-4 text-destructive" />
                </div>
              )}
              <div>
                <p className="text-sm font-medium text-foreground">xcodec_mini_infer</p>
                <p className="text-[10px] text-muted-foreground">
                  {xcodecPresent === null ? 'Checking…' : xcodecPresent ? 'Codec model is available' : 'Codec model not found'}
                </p>
              </div>
            </div>
            {xcodecPresent === false && (
              <button type="button" onClick={downloadXcodec}
                className="inline-flex items-center gap-1.5 rounded-lg bg-primary/10 border border-primary/20 px-3 py-1.5 text-[11px] font-medium text-primary transition-all hover:bg-primary/20">
                <Download className="h-3 w-3" /> Download
              </button>
            )}
          </div>
        </div>
      </section>

      {/* About */}
      <section>
        <div className="rounded-xl border border-border/20 bg-card/15 p-6 space-y-4">
          <div>
            <p className="text-lg font-bold text-foreground tracking-tight">YuE</p>
            <p className="text-[11px] text-muted-foreground">Full-Song Music Generation with Lyrics & Genre Control</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {LINKS.map((link) => (
              <a key={link.label} href={link.url} target="_blank" rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-secondary/40 border border-border/30 px-3 py-1.5 text-[11px] font-medium text-foreground/70 transition-all hover:text-foreground hover:bg-secondary/60">
                {link.label} <ExternalLink className="h-2.5 w-2.5 text-muted-foreground/50" />
              </a>
            ))}
          </div>
          <div className="space-y-0.5 text-[10px] text-muted-foreground/50">
            <p>License: Apache 2.0</p>
            <p>Credits: HKUST / M-A-P</p>
          </div>
        </div>
      </section>
    </div>
  )
}
