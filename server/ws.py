from __future__ import annotations

import asyncio
import json
from typing import Any

from fastapi import WebSocket


class ConnectionManager:
    """Thread-safe WebSocket connection manager keyed by *job_id*."""

    def __init__(self) -> None:
        self._lock = asyncio.Lock()
        self._connections: dict[str, list[WebSocket]] = {}

    async def connect(self, job_id: str, ws: WebSocket) -> None:
        await ws.accept()
        async with self._lock:
            self._connections.setdefault(job_id, []).append(ws)

    async def disconnect(self, job_id: str, ws: WebSocket) -> None:
        async with self._lock:
            conns = self._connections.get(job_id, [])
            if ws in conns:
                conns.remove(ws)
            if not conns:
                self._connections.pop(job_id, None)

    async def broadcast_to_job(self, job_id: str, data: dict[str, Any]) -> None:
        async with self._lock:
            conns = list(self._connections.get(job_id, []))

        payload = json.dumps(data)
        stale: list[WebSocket] = []
        for ws in conns:
            try:
                await ws.send_text(payload)
            except Exception:
                stale.append(ws)

        if stale:
            async with self._lock:
                for ws in stale:
                    bucket = self._connections.get(job_id, [])
                    if ws in bucket:
                        bucket.remove(ws)


manager = ConnectionManager()
