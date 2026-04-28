from __future__ import annotations

import asyncio
import sys
from pathlib import Path
from typing import AsyncGenerator

from server.config import REPO_ROOT

FINETUNE_DIR = REPO_ROOT / "finetune"
FINETUNE_CORE = FINETUNE_DIR / "core"
FINETUNE_TOOLS = FINETUNE_DIR / "tools"
FINETUNE_SCRIPTS = FINETUNE_DIR / "scripts"


async def _stream_subprocess(
    cmd: list[str],
    cwd: str | Path | None = None,
    env: dict[str, str] | None = None,
) -> AsyncGenerator[str, None]:
    """Run *cmd* and yield stdout/stderr lines as they arrive."""
    import os

    merged_env = {**os.environ, **(env or {})}
    process = await asyncio.create_subprocess_exec(
        *cmd,
        stdout=asyncio.subprocess.PIPE,
        stderr=asyncio.subprocess.STDOUT,
        cwd=str(cwd) if cwd else None,
        env=merged_env,
    )

    assert process.stdout is not None
    async for raw in process.stdout:
        yield raw.decode("utf-8", errors="replace").rstrip("\n")

    await process.wait()
    yield f"[exit_code:{process.returncode}]"


async def run_preprocess(
    input_dir: str,
    output_dir: str,
    model_path: str,
    segment_duration: float = 30.0,
) -> AsyncGenerator[str, None]:
    """Run the preprocessing pipeline (mirrors ``preprocess_data.sh``)."""
    script = FINETUNE_CORE / "preprocess_data_conditional_xcodec_segment.py"
    cmd = [
        sys.executable, str(script),
        "--input_dir", input_dir,
        "--output_dir", output_dir,
        "--model_path", model_path,
        "--segment_duration", str(segment_duration),
    ]
    async for line in _stream_subprocess(cmd, cwd=FINETUNE_DIR):
        yield line


async def count_tokens(mmap_dir: str) -> AsyncGenerator[str, None]:
    """Run ``count_mmap_token.py`` and stream output."""
    script = FINETUNE_TOOLS / "count_mmap_token.py"
    cmd = [sys.executable, str(script), "--data_dir", mmap_dir]
    async for line in _stream_subprocess(cmd, cwd=FINETUNE_DIR):
        yield line


async def parse_mixture(yaml_path: str) -> AsyncGenerator[str, None]:
    """Run ``parse_mixture.py`` on a YAML config and yield computed values."""
    script = FINETUNE_CORE / "parse_mixture.py"
    cmd = [sys.executable, str(script), "--config", yaml_path]
    async for line in _stream_subprocess(cmd, cwd=FINETUNE_DIR):
        yield line


async def run_training(
    model_path: str,
    data_path: str,
    output_dir: str,
    num_epochs: int = 3,
    learning_rate: float = 1e-4,
    batch_size: int = 1,
    lora_rank: int = 16,
    nproc_per_node: int = 1,
) -> AsyncGenerator[str, None]:
    """Launch LoRA training via ``torchrun``."""
    script = FINETUNE_SCRIPTS / "train_lora.py"
    cmd = [
        sys.executable, "-m", "torch.distributed.run",
        "--nproc_per_node", str(nproc_per_node),
        str(script),
        "--model_path", model_path,
        "--data_path", data_path,
        "--output_dir", output_dir,
        "--num_epochs", str(num_epochs),
        "--learning_rate", str(learning_rate),
        "--batch_size", str(batch_size),
        "--lora_rank", str(lora_rank),
    ]
    async for line in _stream_subprocess(cmd, cwd=FINETUNE_DIR):
        yield line
