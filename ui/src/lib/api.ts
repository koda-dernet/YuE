import type {
  GenerateRequest,
  GenerateResponse,
  GpuInfo,
  JobStatus,
  ModelInfo,
  TagsData,
} from './types'

class ApiError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

const MODE_TO_API: Record<GenerateRequest['mode'], string> = {
  cot: 'CoT',
  single_icl: 'SingleICL',
  dual_icl: 'DualICL',
}

function toApiGenerateRequest(request: GenerateRequest) {
  return {
    ...request,
    mode: MODE_TO_API[request.mode],
  }
}

async function fetchJson<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...options?.headers },
    ...options,
  })
  if (!res.ok) {
    const body = await res.text().catch(() => 'Unknown error')
    throw new ApiError(res.status, body)
  }
  return res.json() as Promise<T>
}

async function postJson<T>(url: string, body: unknown): Promise<T> {
  return fetchJson<T>(url, {
    method: 'POST',
    body: JSON.stringify(body),
  })
}

async function uploadFile<T>(
  url: string,
  file: File,
  fieldName = 'file',
): Promise<T> {
  const form = new FormData()
  form.append(fieldName, file)
  const res = await fetch(url, { method: 'POST', body: form })
  if (!res.ok) {
    const body = await res.text().catch(() => 'Unknown error')
    throw new ApiError(res.status, body)
  }
  return res.json() as Promise<T>
}

export function getGpuInfo() {
  return fetchJson<GpuInfo[]>('/api/system/gpu')
}

export function getModels() {
  return fetchJson<ModelInfo[]>('/api/system/models')
}

export function getTags() {
  return fetchJson<TagsData>('/api/system/tags')
}

export function getOutputs() {
  return fetchJson<{ files: string[] }>('/api/outputs')
}

export async function startGeneration(request: GenerateRequest): Promise<GenerateResponse> {
  const formData = new FormData()
  formData.append('config', JSON.stringify(toApiGenerateRequest(request)))

  const response = await fetch('/api/generate', {
    method: 'POST',
    body: formData,
  })

  if (!response.ok) {
    throw new ApiError(response.status, await response.text())
  }

  return response.json() as Promise<GenerateResponse>
}

export function getJobStatus(jobId: string) {
  return fetchJson<JobStatus>(`/api/jobs/${jobId}`)
}

export function downloadModel(modelId: string) {
  return postJson<{ status: string }>('/api/system/download-model', {
    model_id: modelId,
  })
}

export { ApiError, fetchJson, postJson, uploadFile }
