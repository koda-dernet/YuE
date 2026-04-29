from __future__ import annotations

import asyncio
import json
from pathlib import Path
from typing import Any

from fastapi import APIRouter, HTTPException

from server.config import (
    OUTPUT_DIR,
    STAGE1_MODELS,
    STAGE2_MODEL,
    TOP_200_TAGS_PATH,
    UPSAMPLER_MODEL,
    XCODEC_DIR,
    get_gpu_info,
)
from server.schemas import (
    DownloadModelRequest,
    GpuInfo,
    ModelInfo,
    ModelStatus,
    SystemInfo,
    TagsResponse,
)

router = APIRouter(prefix="/api/system", tags=["system"])


def _check_model_downloaded(model_id: str) -> bool:
    """Heuristic: a HuggingFace model is downloaded if its cache directory exists."""
    try:
        from huggingface_hub import try_to_load_from_cache
        result = try_to_load_from_cache(model_id, "config.json")
        return result is not None and isinstance(result, str)
    except Exception:
        return False


def _check_xcodec_downloaded() -> bool:
    """Validate files imported by infer.py, not just the checkpoint directory."""
    required_paths = [
        XCODEC_DIR / "models" / "soundstream_hubert_new.py",
        XCODEC_DIR / "vocoder.py",
        XCODEC_DIR / "final_ckpt" / "config.yaml",
        XCODEC_DIR / "final_ckpt" / "ckpt_00360000.pth",
        XCODEC_DIR / "decoders" / "config.yaml",
        XCODEC_DIR / "decoders" / "decoder_131000.pth",
        XCODEC_DIR / "decoders" / "decoder_151000.pth",
    ]
    return all(path.exists() for path in required_paths)


@router.get("/gpu", response_model=list[GpuInfo])
async def gpu_info() -> list[GpuInfo]:
    return [GpuInfo(**g) for g in get_gpu_info()]


@router.get("/models", response_model=list[ModelInfo])
async def models_info() -> list[ModelInfo]:
    all_ids = list(STAGE1_MODELS.values()) + [STAGE2_MODEL, UPSAMPLER_MODEL]
    return [
        ModelInfo(
            model_id=mid,
            status=ModelStatus.DOWNLOADED if _check_model_downloaded(mid) else ModelStatus.NOT_DOWNLOADED,
        )
        for mid in all_ids
    ]


@router.get("/xcodec")
async def xcodec_info() -> dict[str, Any]:
    return {"present": _check_xcodec_downloaded(), "path": str(XCODEC_DIR)}


@router.get("/tags", response_model=TagsResponse)
async def tags() -> TagsResponse:
    if not TOP_200_TAGS_PATH.exists():
        raise HTTPException(status_code=404, detail="top_200_tags.json not found")
    data = json.loads(TOP_200_TAGS_PATH.read_text(encoding="utf-8"))
    return TagsResponse(**data)


@router.get("/info", response_model=SystemInfo)
async def system_info() -> SystemInfo:
    gpus = [GpuInfo(**g) for g in get_gpu_info()]
    all_ids = list(STAGE1_MODELS.values()) + [STAGE2_MODEL, UPSAMPLER_MODEL]
    models = [
        ModelInfo(
            model_id=mid,
            status=ModelStatus.DOWNLOADED if _check_model_downloaded(mid) else ModelStatus.NOT_DOWNLOADED,
        )
        for mid in all_ids
    ]
    xcodec_ok = _check_xcodec_downloaded()
    return SystemInfo(gpus=gpus, models=models, xcodec_installed=xcodec_ok)


@router.post("/download-model")
async def download_model(req: DownloadModelRequest) -> dict[str, str]:
    async def _download() -> None:
        from huggingface_hub import snapshot_download
        snapshot_download(req.model_id)

    asyncio.create_task(_download())
    return {"status": "downloading", "model_id": req.model_id}


@router.post("/download-xcodec")
async def download_xcodec() -> dict[str, str]:
    async def _download() -> None:
        from huggingface_hub import snapshot_download

        XCODEC_DIR.mkdir(parents=True, exist_ok=True)
        await asyncio.to_thread(
            snapshot_download,
            repo_id="m-a-p/xcodec_mini_infer",
            local_dir=str(XCODEC_DIR),
        )

    asyncio.create_task(_download())
    return {"status": "downloading", "path": str(XCODEC_DIR)}
