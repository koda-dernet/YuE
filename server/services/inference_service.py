from __future__ import annotations

import asyncio
import base64
import os
import re
import sys
import tempfile
import uuid
from pathlib import Path
from typing import Any, Callable, Coroutine

from server.config import INFERENCE_DIR, OUTPUT_DIR, InferenceSettings


ProgressCallback = Callable[[dict[str, Any]], Coroutine[Any, Any, None]]


class YuEGenerator:
    """Wraps ``inference/infer.py`` as a subprocess to avoid module-level side-effects."""

    def __init__(self, output_dir: Path | None = None) -> None:
        self.output_dir = output_dir or OUTPUT_DIR

    async def run_generation(
        self,
        request: Any,
        progress_cb: ProgressCallback | None = None,
    ) -> dict[str, Any]:
        """Build CLI args, launch ``infer.py`` as a subprocess, and stream progress."""
        job_id = uuid.uuid4().hex[:12]
        job_output_dir = self.output_dir / job_id
        job_output_dir.mkdir(parents=True, exist_ok=True)

        with tempfile.TemporaryDirectory() as tmpdir:
            genre_path = os.path.join(tmpdir, "genre.txt")
            lyrics_path = os.path.join(tmpdir, "lyrics.txt")

            with open(genre_path, "w", encoding="utf-8") as f:
                f.write(request.genre_tags)
            with open(lyrics_path, "w", encoding="utf-8") as f:
                f.write(request.lyrics)

            cmd = self._build_command(request, genre_path, lyrics_path, str(job_output_dir), tmpdir)

            process = await asyncio.create_subprocess_exec(
                *cmd,
                stdout=asyncio.subprocess.PIPE,
                stderr=asyncio.subprocess.STDOUT,
                cwd=str(INFERENCE_DIR),
            )

            stage = "stage1"
            progress = 0.0

            assert process.stdout is not None
            async for raw_line in process.stdout:
                line = raw_line.decode("utf-8", errors="replace").strip()
                if not line:
                    continue

                new_stage, new_progress = self._parse_progress(line)
                if new_stage:
                    stage = new_stage
                if new_progress is not None:
                    progress = new_progress

                if progress_cb:
                    await progress_cb(
                        {"stage": stage, "progress": progress, "log": line}
                    )

            return_code = await process.wait()

            if progress_cb:
                status = "completed" if return_code == 0 else "failed"
                await progress_cb(
                    {"stage": stage, "progress": 100.0 if return_code == 0 else progress, "status": status}
                )

        outputs = self.get_output_files(job_output_dir)
        return {"job_id": job_id, "return_code": return_code, "outputs": outputs}

    def _build_command(
        self,
        request: Any,
        genre_path: str,
        lyrics_path: str,
        output_dir: str,
        tmpdir: str,
    ) -> list[str]:
        defaults = InferenceSettings()
        cmd: list[str] = [
            sys.executable,
            str(INFERENCE_DIR / "infer.py"),
            "--stage1_model", request.stage1_model,
            "--stage2_model", request.stage2_model,
            "--genre_txt", genre_path,
            "--lyrics_txt", lyrics_path,
            "--output_dir", output_dir,
            "--max_new_tokens", str(request.max_new_tokens),
            "--repetition_penalty", str(request.repetition_penalty),
            "--run_n_segments", str(request.run_n_segments),
            "--stage2_batch_size", str(request.stage2_batch_size),
            "--seed", str(request.seed),
            "--cuda_idx", str(request.cuda_idx),
            "--basic_model_config", defaults.basic_model_config,
            "--resume_path", defaults.resume_path,
            "--config_path", defaults.config_path,
            "--vocal_decoder_path", defaults.vocal_decoder_path,
            "--inst_decoder_path", defaults.inst_decoder_path,
        ]

        if request.keep_intermediate:
            cmd.append("--keep_intermediate")
        if request.rescale:
            cmd.append("--rescale")

        if request.audio_prompt:
            audio_path = os.path.join(tmpdir, "audio_prompt.wav")
            self._write_base64(request.audio_prompt, audio_path)
            cmd.extend(["--use_audio_prompt", "--audio_prompt_path", audio_path])
            cmd.extend(["--prompt_start_time", str(request.prompt_start_time)])
            cmd.extend(["--prompt_end_time", str(request.prompt_end_time)])

        if request.vocal_track and request.instrumental_track:
            vocal_path = os.path.join(tmpdir, "vocal_track.wav")
            inst_path = os.path.join(tmpdir, "instrumental_track.wav")
            self._write_base64(request.vocal_track, vocal_path)
            self._write_base64(request.instrumental_track, inst_path)
            cmd.extend([
                "--use_dual_tracks_prompt",
                "--vocal_track_prompt_path", vocal_path,
                "--instrumental_track_prompt_path", inst_path,
            ])
            cmd.extend(["--prompt_start_time", str(request.prompt_start_time)])
            cmd.extend(["--prompt_end_time", str(request.prompt_end_time)])

        return cmd

    @staticmethod
    def _write_base64(data: str, path: str) -> None:
        with open(path, "wb") as f:
            f.write(base64.b64decode(data))

    @staticmethod
    def _parse_progress(line: str) -> tuple[str | None, float | None]:
        """Extract stage / progress info from ``infer.py`` stdout."""
        stage: str | None = None
        progress: float | None = None

        if "Stage 1" in line or "stage1" in line.lower():
            stage = "stage1"
        elif "Stage 2" in line or "stage2" in line.lower():
            stage = "stage2"
        elif "vocoder" in line.lower() or "upsampl" in line.lower():
            stage = "post_processing"

        pct = re.search(r"(\d+(?:\.\d+)?)\s*%", line)
        if pct:
            progress = float(pct.group(1))

        tqdm_match = re.search(r"(\d+)/(\d+)", line)
        if tqdm_match and progress is None:
            current, total = int(tqdm_match.group(1)), int(tqdm_match.group(2))
            if total > 0:
                progress = round(current / total * 100, 1)

        return stage, progress

    @staticmethod
    def get_output_files(output_dir: Path | str) -> dict[str, list[str]]:
        output_dir = Path(output_dir)
        result: dict[str, list[str]] = {"stage1": [], "stage2": [], "final": []}

        for child in sorted(output_dir.rglob("*")):
            if child.suffix.lower() not in {".wav", ".mp3"}:
                continue
            rel = child.relative_to(output_dir).as_posix()
            if "stage1" in rel:
                result["stage1"].append(rel)
            elif "stage2" in rel:
                result["stage2"].append(rel)
            else:
                result["final"].append(rel)
        return result
