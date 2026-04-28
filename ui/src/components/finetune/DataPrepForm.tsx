import { useState } from 'react'
import {
  Upload,
  FolderOpen,
  Play,
  Loader2,
} from 'lucide-react'
import { cn } from '@/lib/utils'

interface DataPrepFormProps {
  onSubmit: (config: DataPrepConfig) => void
  isRunning: boolean
}

export interface DataPrepConfig {
  jsonlFile: File | null
  npyDirectory: string
  preprocessingMode: 'cot' | 'icl_cot'
  audioPromptModes: string[]
  tokenizerModelPath: string
}

const AUDIO_PROMPT_OPTIONS = [
  { value: 'dual', label: 'Dual' },
  { value: 'inst', label: 'Instrumental' },
  { value: 'vocal', label: 'Vocal' },
  { value: 'mixture', label: 'Mixture' },
] as const

export function DataPrepForm({ onSubmit, isRunning }: DataPrepFormProps) {
  const [jsonlFile, setJsonlFile] = useState<File | null>(null)
  const [npyDirectory, setNpyDirectory] = useState('')
  const [preprocessingMode, setPreprocessingMode] = useState<'cot' | 'icl_cot'>('cot')
  const [audioPromptModes, setAudioPromptModes] = useState<string[]>([])
  const [tokenizerModelPath, setTokenizerModelPath] = useState('')
  const [isDragOver, setIsDragOver] = useState(false)

  function handleDrop(e: React.DragEvent) {
    e.preventDefault()
    setIsDragOver(false)
    const file = e.dataTransfer.files[0]
    if (file?.name.endsWith('.jsonl')) setJsonlFile(file)
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (file) setJsonlFile(file)
  }

  function toggleAudioMode(mode: string) {
    setAudioPromptModes((prev) =>
      prev.includes(mode) ? prev.filter((m) => m !== mode) : [...prev, mode],
    )
  }

  function handleSubmit() {
    onSubmit({
      jsonlFile,
      npyDirectory,
      preprocessingMode,
      audioPromptModes,
      tokenizerModelPath,
    })
  }

  return (
    <div className="space-y-5">
      {/* JSONL Upload */}
      <div>
        <label className="mb-1.5 block text-sm font-medium text-foreground/80">
          JSONL Training Data
        </label>
        <div
          onDrop={handleDrop}
          onDragOver={(e) => { e.preventDefault(); setIsDragOver(true) }}
          onDragLeave={() => setIsDragOver(false)}
          className={cn(
            'flex cursor-pointer flex-col items-center gap-2 rounded-lg border-2 border-dashed p-6 transition-colors',
            isDragOver
              ? 'border-primary bg-primary/5'
              : 'border-border hover:border-primary/50',
          )}
          onClick={() => document.getElementById('jsonl-upload')?.click()}
        >
          <Upload className="h-8 w-8 text-muted-foreground" />
          {jsonlFile ? (
            <p className="text-sm text-foreground">
              {jsonlFile.name}{' '}
              <span className="text-muted-foreground">
                ({(jsonlFile.size / 1024).toFixed(1)} KB)
              </span>
            </p>
          ) : (
            <p className="text-sm text-muted-foreground">
              Drop a .jsonl file here or click to browse
            </p>
          )}
          <input
            id="jsonl-upload"
            type="file"
            accept=".jsonl"
            className="hidden"
            onChange={handleFileChange}
          />
        </div>
      </div>

      {/* NPY Directory */}
      <div>
        <label className="mb-1.5 block text-sm font-medium text-foreground/80">
          NPY Files Directory
        </label>
        <div className="flex items-center gap-2">
          <FolderOpen className="h-4 w-4 shrink-0 text-muted-foreground" />
          <input
            type="text"
            value={npyDirectory}
            onChange={(e) => setNpyDirectory(e.target.value)}
            placeholder="/path/to/npy/files"
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none transition-colors placeholder:text-muted-foreground focus:border-ring"
          />
        </div>
      </div>

      {/* Preprocessing Mode */}
      <div>
        <label className="mb-1.5 block text-sm font-medium text-foreground/80">
          Preprocessing Mode
        </label>
        <div className="flex gap-3">
          {(['cot', 'icl_cot'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setPreprocessingMode(mode)}
              className={cn(
                'rounded-md border px-4 py-2 text-sm font-medium transition-colors',
                preprocessingMode === mode
                  ? 'border-primary bg-primary/10 text-primary'
                  : 'border-border text-muted-foreground hover:border-primary/50',
              )}
            >
              {mode === 'cot' ? 'CoT' : 'ICL + CoT'}
            </button>
          ))}
        </div>
      </div>

      {/* Audio Prompt Modes (ICL+CoT only) */}
      {preprocessingMode === 'icl_cot' && (
        <div>
          <label className="mb-1.5 block text-sm font-medium text-foreground/80">
            Audio Prompt Modes
          </label>
          <div className="flex flex-wrap gap-3">
            {AUDIO_PROMPT_OPTIONS.map((opt) => (
              <label
                key={opt.value}
                className="flex items-center gap-2 text-sm text-foreground/80"
              >
                <input
                  type="checkbox"
                  checked={audioPromptModes.includes(opt.value)}
                  onChange={() => toggleAudioMode(opt.value)}
                  className="h-4 w-4 rounded border-border accent-primary"
                />
                {opt.label}
              </label>
            ))}
          </div>
        </div>
      )}

      {/* Tokenizer Model Path */}
      <div>
        <label className="mb-1.5 block text-sm font-medium text-foreground/80">
          Tokenizer Model Path
        </label>
        <input
          type="text"
          value={tokenizerModelPath}
          onChange={(e) => setTokenizerModelPath(e.target.value)}
          placeholder="m-a-p/YuE-s1-7B-anneal-en-cot"
          className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none transition-colors placeholder:text-muted-foreground focus:border-ring"
        />
      </div>

      {/* Submit */}
      <button
        type="button"
        disabled={isRunning}
        onClick={handleSubmit}
        className={cn(
          'inline-flex items-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition-colors',
          isRunning
            ? 'cursor-not-allowed bg-muted text-muted-foreground'
            : 'bg-primary text-primary-foreground hover:bg-primary/90',
        )}
      >
        {isRunning ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Play className="h-4 w-4" />
        )}
        {isRunning ? 'Preprocessing…' : 'Run Preprocessing'}
      </button>
    </div>
  )
}
