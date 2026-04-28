from __future__ import annotations

import asyncio
import base64
import json
import uuid
from pathlib import Path
from typing import Any

from fastapi import APIRouter, File, Form, UploadFile, WebSocket, WebSocketDisconnect
from fastapi.responses import FileResponse

from server.config import OUTPUT_DIR
from server.schemas import GenerateRequest, GenerateResponse, JobStatus
from server.services.inference_service import YuEGenerator
from server.ws import manager

router = APIRouter(prefix="/api", tags=["inference"])

_jobs: dict[str, JobStatus] = {}
_generator = YuEGenerator()


@router.post("/generate", response_model=GenerateResponse)
async def generate(
    config: str = Form(...),
    audio_prompt: UploadFile | None = File(None),
    vocal_track: UploadFile | None = File(None),
    instrumental_track: UploadFile | None = File(None),
) -> GenerateResponse:
    data = json.loads(config)
    if audio_prompt:
        data["audio_prompt"] = base64.b64encode(await audio_prompt.read()).decode()
    if vocal_track:
        data["vocal_track"] = base64.b64encode(await vocal_track.read()).decode()
    if instrumental_track:
        data["instrumental_track"] = base64.b64encode(await instrumental_track.read()).decode()
    request = GenerateRequest(**data)
    job_id = uuid.uuid4().hex[:12]
    _jobs[job_id] = JobStatus(job_id=job_id, stage="queued", progress=0.0)

    asyncio.create_task(_run_job(job_id, request))
    return GenerateResponse(job_id=job_id, status="queued")


async def _run_job(job_id: str, request: GenerateRequest) -> None:
    _jobs[job_id].stage = "running"

    async def _progress(data: dict[str, Any]) -> None:
        status = _jobs.get(job_id)
        if status is None:
            return
        if "stage" in data:
            status.stage = data["stage"]
        if "progress" in data:
            status.progress = data["progress"]
        await manager.broadcast_to_job(job_id, {"job_id": job_id, **data})

    try:
        result = await _generator.run_generation(request, progress_cb=_progress)
        status = _jobs.get(job_id)
        if status:
            status.stage = "completed" if result["return_code"] == 0 else "failed"
            status.progress = 100.0 if result["return_code"] == 0 else status.progress
            status.outputs = result.get("outputs", {})
    except Exception as exc:
        status = _jobs.get(job_id)
        if status:
            status.stage = "failed"
            status.outputs = {"error": str(exc)}
        await manager.broadcast_to_job(
            job_id, {"job_id": job_id, "stage": "failed", "error": str(exc)}
        )


@router.get("/jobs/{job_id}", response_model=JobStatus)
async def get_job(job_id: str) -> JobStatus:
    if job_id not in _jobs:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Job not found")
    return _jobs[job_id]


@router.get("/outputs")
async def list_outputs() -> dict[str, Any]:
    if not OUTPUT_DIR.exists():
        return {"files": []}
    files = sorted(
        str(p.relative_to(OUTPUT_DIR).as_posix())
        for p in OUTPUT_DIR.rglob("*")
        if p.suffix.lower() in {".wav", ".mp3", ".npy"}
    )
    return {"files": files}


_AUDIO_MIMES = {".wav": "audio/wav", ".mp3": "audio/mpeg", ".npy": "application/octet-stream"}


@router.get("/outputs/{filename:path}")
async def get_output(filename: str) -> FileResponse:
    path = OUTPUT_DIR / filename
    if not path.exists() or not path.is_file():
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="File not found")
    mime = _AUDIO_MIMES.get(path.suffix.lower(), "application/octet-stream")
    return FileResponse(path, media_type=mime, filename=path.name)


@router.websocket("/ws/jobs/{job_id}")
async def ws_job(ws: WebSocket, job_id: str) -> None:
    await manager.connect(job_id, ws)
    try:
        while True:
            await ws.receive_text()
    except WebSocketDisconnect:
        await manager.disconnect(job_id, ws)
