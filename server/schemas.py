from __future__ import annotations

from enum import Enum
from typing import Any

from pydantic import BaseModel, Field


# ── Enums ──────────────────────────────────────────────────────────────

class InferenceMode(str, Enum):
    COT = "CoT"
    SINGLE_ICL = "SingleICL"
    DUAL_ICL = "DualICL"


class ModelStatus(str, Enum):
    DOWNLOADED = "downloaded"
    NOT_DOWNLOADED = "not_downloaded"


# ── Inference ──────────────────────────────────────────────────────────

class GenerateRequest(BaseModel):
    model_config = {"extra": "ignore"}

    mode: InferenceMode = InferenceMode.COT
    genre_tags: str
    lyrics: str

    stage1_model: str = "m-a-p/YuE-s1-7B-anneal-en-cot"
    stage2_model: str = "m-a-p/YuE-s2-1B-general"
    max_new_tokens: int = Field(default=3000, ge=256, le=30000)
    repetition_penalty: float = Field(default=1.1, ge=1.0, le=3.0)
    run_n_segments: int = Field(default=2, ge=1, le=20)
    stage2_batch_size: int = Field(default=4, ge=1, le=32)
    seed: int = Field(default=42, ge=0)
    cuda_idx: int = Field(default=0, ge=0)
    keep_intermediate: bool = False
    rescale: bool = False

    audio_prompt: str | None = Field(default=None, description="Base64-encoded audio for single-track prompt")
    vocal_track: str | None = Field(default=None, description="Base64-encoded vocal track for dual-track prompt")
    instrumental_track: str | None = Field(default=None, description="Base64-encoded instrumental track for dual-track prompt")
    prompt_start_time: float = Field(default=0.0, ge=0.0)
    prompt_end_time: float = Field(default=30.0, ge=0.0)


class GenerateResponse(BaseModel):
    job_id: str
    status: str


class JobStatus(BaseModel):
    job_id: str
    stage: str = "queued"
    progress: float = 0.0
    outputs: dict[str, Any] = Field(default_factory=dict)


# ── System ─────────────────────────────────────────────────────────────

class GpuInfo(BaseModel):
    index: int
    name: str
    memory_total: int
    memory_free: int
    compute_capability: str


class ModelInfo(BaseModel):
    model_id: str
    status: ModelStatus
    size_gb: float | None = None


class SystemInfo(BaseModel):
    gpus: list[GpuInfo]
    models: list[ModelInfo]
    xcodec_installed: bool


class TagsResponse(BaseModel):
    genre: list[str] = Field(default_factory=list)
    instrument: list[str] = Field(default_factory=list)
    mood: list[str] = Field(default_factory=list)
    gender: list[str] = Field(default_factory=list)
    timbre: list[str] = Field(default_factory=list)


# ── Fine-tuning ────────────────────────────────────────────────────────

class PreprocessRequest(BaseModel):
    model_config = {"extra": "forbid"}

    input_dir: str
    output_dir: str
    model_path: str = "m-a-p/YuE-s1-7B-anneal-en-cot"
    segment_duration: float = 30.0


class TrainRequest(BaseModel):
    model_config = {"extra": "forbid"}

    model_path: str
    data_path: str
    output_dir: str
    num_epochs: int = Field(default=3, ge=1)
    learning_rate: float = Field(default=1e-4, gt=0)
    batch_size: int = Field(default=1, ge=1)
    lora_rank: int = Field(default=16, ge=1)
    nproc_per_node: int = Field(default=1, ge=1)


# ── Evaluation ─────────────────────────────────────────────────────────

class EvalRequest(BaseModel):
    model_config = {"extra": "forbid"}

    f0_values: list[float]


class DownloadModelRequest(BaseModel):
    model_id: str
