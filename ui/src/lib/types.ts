export type GenerateMode = 'cot' | 'single_icl' | 'dual_icl'

export interface GenerateRequest {
  mode: GenerateMode
  genre_tags: string
  lyrics: string
  stage1_model: string
  stage2_model: string
  max_new_tokens?: number
  repetition_penalty?: number
  run_n_segments?: number
  stage2_batch_size?: number
  seed?: number
  cuda_idx?: number
  keep_intermediate?: boolean
  rescale?: boolean
  audio_prompt?: string | null
  vocal_track?: string | null
  instrumental_track?: string | null
  prompt_start_time?: number
  prompt_end_time?: number
}

export interface GenerateResponse {
  job_id: string
  status: string
  message?: string
}

export interface JobStatus {
  job_id: string
  status: 'queued' | 'running' | 'completed' | 'failed'
  stage?: string
  progress: number
  outputs?: Record<string, unknown>
  error?: string
  created_at?: string
  updated_at?: string
}

export interface GpuInfo {
  index: number
  name: string
  memory_total: number
  memory_used?: number
  memory_free: number
  utilization?: number
  compute_capability?: string
}

export interface ModelInfo {
  model_id?: string
  id?: string
  name?: string
  path?: string
  status?: 'downloaded' | 'not_downloaded'
  size?: number
  size_gb?: number | null
  stage?: 'stage1' | 'stage2'
}

export interface SystemInfo {
  gpus: GpuInfo[]
  models?: ModelInfo[]
  cpu_count?: number
  memory_total?: number
  memory_available?: number
  xcodec_installed?: boolean
}

export interface TagsData {
  genre: string[]
  instrument: string[]
  mood: string[]
  gender: string[]
  timbre: string[]
}

export interface WsMessage {
  type?: 'progress' | 'status' | 'output' | 'error' | 'log' | string
  data: Record<string, unknown>
}
