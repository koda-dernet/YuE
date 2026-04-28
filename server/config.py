from __future__ import annotations

import os
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parent.parent
INFERENCE_DIR = REPO_ROOT / "inference"
XCODEC_DIR = INFERENCE_DIR / "xcodec_mini_infer"
OUTPUT_DIR = REPO_ROOT / "output"
TOP_200_TAGS_PATH = REPO_ROOT / "top_200_tags.json"

STAGE1_MODELS: dict[str, str] = {
    "en-cot": "m-a-p/YuE-s1-7B-anneal-en-cot",
    "en-icl": "m-a-p/YuE-s1-7B-anneal-en-icl",
    "zh-cot": "m-a-p/YuE-s1-7B-anneal-zh-cot",
    "zh-icl": "m-a-p/YuE-s1-7B-anneal-zh-icl",
    "jp-kr-cot": "m-a-p/YuE-s1-7B-anneal-jp-kr-cot",
    "jp-kr-icl": "m-a-p/YuE-s1-7B-anneal-jp-kr-icl",
}
STAGE2_MODEL = "m-a-p/YuE-s2-1B-general"
UPSAMPLER_MODEL = "m-a-p/YuE-upsampler"


def get_gpu_info() -> list[dict[str, Any]]:
    """Return a list of detected CUDA GPUs with memory / capability info."""
    try:
        import torch
    except ImportError:
        return []

    if not torch.cuda.is_available():
        return []

    gpus: list[dict[str, Any]] = []
    for i in range(torch.cuda.device_count()):
        props = torch.cuda.get_device_properties(i)
        free, total = torch.cuda.mem_get_info(i)
        gpus.append(
            {
                "index": i,
                "name": props.name,
                "memory_total": total,
                "memory_free": free,
                "compute_capability": f"{props.major}.{props.minor}",
            }
        )
    return gpus


@dataclass
class InferenceSettings:
    """Default values mirroring the argparse defaults in ``infer.py``."""

    stage1_model: str = STAGE1_MODELS["en-cot"]
    stage2_model: str = STAGE2_MODEL
    max_new_tokens: int = 3000
    repetition_penalty: float = 1.1
    run_n_segments: int = 2
    stage2_batch_size: int = 4
    seed: int = 42
    cuda_idx: int = 0
    keep_intermediate: bool = False
    rescale: bool = False
    output_dir: str = field(default_factory=lambda: str(OUTPUT_DIR))

    basic_model_config: str = field(
        default_factory=lambda: str(XCODEC_DIR / "final_ckpt" / "config.yaml")
    )
    resume_path: str = field(
        default_factory=lambda: str(XCODEC_DIR / "final_ckpt" / "ckpt_00360000.pth")
    )
    config_path: str = field(
        default_factory=lambda: str(XCODEC_DIR / "decoders" / "config.yaml")
    )
    vocal_decoder_path: str = field(
        default_factory=lambda: str(XCODEC_DIR / "decoders" / "decoder_131000.pth")
    )
    inst_decoder_path: str = field(
        default_factory=lambda: str(XCODEC_DIR / "decoders" / "decoder_151000.pth")
    )
