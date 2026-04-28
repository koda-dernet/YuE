from __future__ import annotations

from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from fastapi.responses import StreamingResponse

from server.schemas import PreprocessRequest, TrainRequest
from server.services import finetune_service as ft
from server.ws import manager

router = APIRouter(prefix="/api/finetune", tags=["finetune"])


async def _stream_lines(gen):
    """Wrap an async generator into an SSE-style streaming response."""
    async for line in gen:
        yield f"data: {line}\n\n"


@router.post("/preprocess")
async def preprocess(req: PreprocessRequest) -> StreamingResponse:
    gen = ft.run_preprocess(
        input_dir=req.input_dir,
        output_dir=req.output_dir,
        model_path=req.model_path,
        segment_duration=req.segment_duration,
    )
    return StreamingResponse(_stream_lines(gen), media_type="text/event-stream")


@router.post("/count-tokens")
async def count_tokens(body: dict) -> StreamingResponse:
    gen = ft.count_tokens(mmap_dir=body["mmap_dir"])
    return StreamingResponse(_stream_lines(gen), media_type="text/event-stream")


@router.post("/parse-mixture")
async def parse_mixture(body: dict) -> StreamingResponse:
    gen = ft.parse_mixture(yaml_path=body["yaml_path"])
    return StreamingResponse(_stream_lines(gen), media_type="text/event-stream")


@router.post("/train")
async def train(req: TrainRequest) -> StreamingResponse:
    gen = ft.run_training(
        model_path=req.model_path,
        data_path=req.data_path,
        output_dir=req.output_dir,
        num_epochs=req.num_epochs,
        learning_rate=req.learning_rate,
        batch_size=req.batch_size,
        lora_rank=req.lora_rank,
        nproc_per_node=req.nproc_per_node,
    )
    return StreamingResponse(_stream_lines(gen), media_type="text/event-stream")


@router.websocket("/ws/preprocess")
async def ws_preprocess(ws: WebSocket) -> None:
    await ws.accept()
    try:
        data = await ws.receive_json()
        gen = ft.run_preprocess(
            input_dir=data["input_dir"],
            output_dir=data["output_dir"],
            model_path=data.get("model_path", "m-a-p/YuE-s1-7B-anneal-en-cot"),
            segment_duration=data.get("segment_duration", 30.0),
        )
        async for line in gen:
            await ws.send_json({"log": line})
        await ws.send_json({"status": "done"})
    except WebSocketDisconnect:
        pass


@router.websocket("/ws/train")
async def ws_train(ws: WebSocket) -> None:
    await ws.accept()
    try:
        data = await ws.receive_json()
        gen = ft.run_training(
            model_path=data["model_path"],
            data_path=data["data_path"],
            output_dir=data["output_dir"],
            num_epochs=data.get("num_epochs", 3),
            learning_rate=data.get("learning_rate", 1e-4),
            batch_size=data.get("batch_size", 1),
            lora_rank=data.get("lora_rank", 16),
            nproc_per_node=data.get("nproc_per_node", 1),
        )
        async for line in gen:
            await ws.send_json({"log": line})
        await ws.send_json({"status": "done"})
    except WebSocketDisconnect:
        pass
