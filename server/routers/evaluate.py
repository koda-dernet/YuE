from __future__ import annotations

import tempfile
from typing import Any

from fastapi import APIRouter, File, UploadFile

from server.schemas import EvalRequest
from server.services.eval_service import analyze_f0, extract_pitch

router = APIRouter(prefix="/api/evaluate", tags=["evaluate"])


@router.post("/pitch")
async def pitch_from_upload(file: UploadFile = File(...)) -> dict[str, Any]:
    """Accept an audio file upload and return extracted F0 values."""
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
        content = await file.read()
        tmp.write(content)
        tmp.flush()
        f0 = extract_pitch(tmp.name)

    stats = analyze_f0(f0)
    return {"f0": f0, "stats": stats}


@router.post("/analyze")
async def analyze(req: EvalRequest) -> dict[str, Any]:
    """Accept pre-computed F0 values and return summary statistics."""
    return analyze_f0(req.f0_values)
