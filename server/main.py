from __future__ import annotations

import logging
from contextlib import asynccontextmanager
from pathlib import Path
from typing import AsyncGenerator

import uvicorn
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from server.config import OUTPUT_DIR
from server.routers import evaluate, finetune, inference, system

logger = logging.getLogger("yue.server")

UI_DIST = Path(__file__).resolve().parent.parent / "ui" / "dist"


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncGenerator[None, None]:
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    logger.info("YuE server starting – output dir: %s", OUTPUT_DIR)
    yield
    logger.info("YuE server shutting down")


app = FastAPI(
    title="YuE Music Generation API",
    version="0.1.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(inference.router)
app.include_router(system.router)
app.include_router(finetune.router)
app.include_router(evaluate.router)

if UI_DIST.is_dir():
    app.mount("/", StaticFiles(directory=str(UI_DIST), html=True), name="ui")


def cli() -> None:
    """Entry-point for ``yue-server`` console script."""
    uvicorn.run(
        "server.main:app",
        host="0.0.0.0",
        port=8765,
        reload=False,
        log_level="info",
    )


if __name__ == "__main__":
    cli()
