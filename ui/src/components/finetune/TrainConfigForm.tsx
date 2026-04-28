import { useState } from 'react'
import { Play, Loader2, Eye, EyeOff } from 'lucide-react'
import { cn } from '@/lib/utils'

interface TrainConfigFormProps {
  onSubmit: (config: TrainConfig) => void
  isRunning: boolean
}

export interface TrainConfig {
  model: string
  loraRank: number
  loraAlpha: number
  loraDropout: number
  targetModules: string
  numGpus: number
  batchSize: number
  epochs: number
  learningRate: string
  seqLength: number
  wandbEnabled: boolean
  wandbApiKey: string
  outputDir: string
}

const STAGE1_MODELS = [
  { value: 'm-a-p/YuE-s1-7B-anneal-en-cot', label: 'English CoT' },
  { value: 'm-a-p/YuE-s1-7B-anneal-en-icl', label: 'English ICL' },
  { value: 'm-a-p/YuE-s1-7B-anneal-zh-cot', label: 'Chinese CoT' },
  { value: 'm-a-p/YuE-s1-7B-anneal-zh-icl', label: 'Chinese ICL' },
  { value: 'm-a-p/YuE-s1-7B-anneal-jp-kr-cot', label: 'JP/KR CoT' },
  { value: 'm-a-p/YuE-s1-7B-anneal-jp-kr-icl', label: 'JP/KR ICL' },
] as const

export function TrainConfigForm({ onSubmit, isRunning }: TrainConfigFormProps) {
  const [model, setModel] = useState<string>(STAGE1_MODELS[0].value)
  const [loraRank, setLoraRank] = useState(64)
  const [loraAlpha, setLoraAlpha] = useState(32)
  const [loraDropout, setLoraDropout] = useState(0.1)
  const [targetModules, setTargetModules] = useState('q_proj k_proj v_proj o_proj')
  const [numGpus, setNumGpus] = useState(1)
  const [batchSize, setBatchSize] = useState(1)
  const [epochs, setEpochs] = useState(10)
  const [learningRate, setLearningRate] = useState('2e-5')
  const [seqLength, setSeqLength] = useState(8192)
  const [wandbEnabled, setWandbEnabled] = useState(false)
  const [wandbApiKey, setWandbApiKey] = useState('')
  const [showApiKey, setShowApiKey] = useState(false)
  const [outputDir, setOutputDir] = useState('./output/lora')

  function handleSubmit() {
    onSubmit({
      model,
      loraRank,
      loraAlpha,
      loraDropout,
      targetModules,
      numGpus,
      batchSize,
      epochs,
      learningRate,
      seqLength,
      wandbEnabled,
      wandbApiKey,
      outputDir,
    })
  }

  const inputClass =
    'w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none transition-colors placeholder:text-muted-foreground focus:border-ring'

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {/* Model */}
        <div className="sm:col-span-2 lg:col-span-3">
          <label className="mb-1.5 block text-sm font-medium text-foreground/80">
            Model
          </label>
          <select
            value={model}
            onChange={(e) => setModel(e.target.value)}
            className={inputClass}
          >
            {STAGE1_MODELS.map((m) => (
              <option key={m.value} value={m.value}>
                {m.value} ({m.label})
              </option>
            ))}
          </select>
        </div>

        {/* LoRA Rank */}
        <div>
          <label className="mb-1.5 block text-sm font-medium text-foreground/80">
            LoRA Rank
          </label>
          <input
            type="number"
            value={loraRank}
            onChange={(e) => setLoraRank(Number(e.target.value))}
            className={inputClass}
          />
        </div>

        {/* LoRA Alpha */}
        <div>
          <label className="mb-1.5 block text-sm font-medium text-foreground/80">
            LoRA Alpha
          </label>
          <input
            type="number"
            value={loraAlpha}
            onChange={(e) => setLoraAlpha(Number(e.target.value))}
            className={inputClass}
          />
        </div>

        {/* LoRA Dropout */}
        <div>
          <label className="mb-1.5 block text-sm font-medium text-foreground/80">
            LoRA Dropout
          </label>
          <input
            type="number"
            step="0.01"
            value={loraDropout}
            onChange={(e) => setLoraDropout(Number(e.target.value))}
            className={inputClass}
          />
        </div>

        {/* Target Modules */}
        <div className="sm:col-span-2 lg:col-span-3">
          <label className="mb-1.5 block text-sm font-medium text-foreground/80">
            Target Modules
          </label>
          <input
            type="text"
            value={targetModules}
            onChange={(e) => setTargetModules(e.target.value)}
            className={inputClass}
          />
        </div>

        {/* Number of GPUs */}
        <div>
          <label className="mb-1.5 block text-sm font-medium text-foreground/80">
            Number of GPUs
          </label>
          <input
            type="number"
            min={1}
            value={numGpus}
            onChange={(e) => setNumGpus(Number(e.target.value))}
            className={inputClass}
          />
        </div>

        {/* Batch Size */}
        <div>
          <label className="mb-1.5 block text-sm font-medium text-foreground/80">
            Batch Size
          </label>
          <input
            type="number"
            min={1}
            value={batchSize}
            onChange={(e) => setBatchSize(Number(e.target.value))}
            className={inputClass}
          />
        </div>

        {/* Training Epochs */}
        <div>
          <label className="mb-1.5 block text-sm font-medium text-foreground/80">
            Training Epochs
          </label>
          <input
            type="number"
            min={1}
            value={epochs}
            onChange={(e) => setEpochs(Number(e.target.value))}
            className={inputClass}
          />
        </div>

        {/* Learning Rate */}
        <div>
          <label className="mb-1.5 block text-sm font-medium text-foreground/80">
            Learning Rate
          </label>
          <input
            type="text"
            value={learningRate}
            onChange={(e) => setLearningRate(e.target.value)}
            placeholder="2e-5"
            className={inputClass}
          />
        </div>

        {/* Sequence Length */}
        <div>
          <label className="mb-1.5 block text-sm font-medium text-foreground/80">
            Sequence Length
          </label>
          <input
            type="number"
            value={seqLength}
            onChange={(e) => setSeqLength(Number(e.target.value))}
            className={inputClass}
          />
        </div>

        {/* Output Directory */}
        <div>
          <label className="mb-1.5 block text-sm font-medium text-foreground/80">
            Output Directory
          </label>
          <input
            type="text"
            value={outputDir}
            onChange={(e) => setOutputDir(e.target.value)}
            className={inputClass}
          />
        </div>
      </div>

      {/* WandB Toggle */}
      <div className="space-y-3">
        <label className="flex items-center gap-3 text-sm font-medium text-foreground/80">
          <button
            type="button"
            role="switch"
            aria-checked={wandbEnabled}
            onClick={() => setWandbEnabled((v) => !v)}
            className={cn(
              'relative h-5 w-9 rounded-full transition-colors',
              wandbEnabled ? 'bg-primary' : 'bg-muted',
            )}
          >
            <span
              className={cn(
                'absolute top-0.5 left-0.5 h-4 w-4 rounded-full bg-white transition-transform',
                wandbEnabled && 'translate-x-4',
              )}
            />
          </button>
          Weights &amp; Biases Logging
        </label>

        {wandbEnabled && (
          <div>
            <label className="mb-1.5 block text-sm font-medium text-foreground/80">
              WandB API Key
            </label>
            <div className="relative">
              <input
                type={showApiKey ? 'text' : 'password'}
                value={wandbApiKey}
                onChange={(e) => setWandbApiKey(e.target.value)}
                placeholder="Enter your WandB API key"
                className={cn(inputClass, 'pr-10')}
              />
              <button
                type="button"
                onClick={() => setShowApiKey((v) => !v)}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                {showApiKey ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Submit */}
      <button
        type="button"
        disabled={isRunning}
        onClick={handleSubmit}
        className={cn(
          'inline-flex items-center gap-2 rounded-md px-5 py-2.5 text-sm font-medium transition-colors',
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
        {isRunning ? 'Training…' : 'Start Training'}
      </button>
    </div>
  )
}
