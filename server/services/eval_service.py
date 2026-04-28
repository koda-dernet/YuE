from __future__ import annotations

from typing import Any

import numpy as np


def extract_pitch(audio_path: str, sr: int = 22050) -> list[float]:
    """Extract fundamental frequency (F0) from an audio file.

    Uses a simplified autocorrelation-based approach so we don't pull in
    heavy dependencies like ``crepe`` or ``librosa`` at import time.
    Falls back to scipy for the actual audio loading.
    """
    from scipy.io import wavfile

    file_sr, data = wavfile.read(audio_path)
    if data.ndim > 1:
        data = data.mean(axis=1)
    data = data.astype(np.float64)

    if file_sr != sr:
        ratio = sr / file_sr
        n_samples = int(len(data) * ratio)
        indices = np.linspace(0, len(data) - 1, n_samples)
        data = np.interp(indices, np.arange(len(data)), data)

    frame_len = int(0.04 * sr)
    hop = int(0.01 * sr)
    min_period = int(sr / 600)   # ~600 Hz upper bound
    max_period = int(sr / 60)    # ~60 Hz lower bound

    f0_values: list[float] = []
    for start in range(0, len(data) - frame_len, hop):
        frame = data[start : start + frame_len]
        frame = frame - frame.mean()

        norm = np.sqrt(np.sum(frame ** 2))
        if norm < 1e-6:
            f0_values.append(0.0)
            continue

        corr = np.correlate(frame, frame, mode="full")
        corr = corr[len(corr) // 2 :]
        corr = corr / (norm ** 2)

        search = corr[min_period:max_period]
        if len(search) == 0:
            f0_values.append(0.0)
            continue

        peak_idx = int(np.argmax(search)) + min_period
        if corr[peak_idx] < 0.3:
            f0_values.append(0.0)
        else:
            f0_values.append(round(sr / peak_idx, 2))

    return f0_values


def analyze_f0(f0_values: list[float]) -> dict[str, Any]:
    """Compute summary statistics for an F0 contour."""
    voiced = [v for v in f0_values if v > 0]
    if not voiced:
        return {
            "min": 0.0,
            "max": 0.0,
            "mean": 0.0,
            "range": 0.0,
            "voiced_frames": 0,
            "total_frames": len(f0_values),
        }

    arr = np.array(voiced)
    return {
        "min": round(float(arr.min()), 2),
        "max": round(float(arr.max()), 2),
        "mean": round(float(arr.mean()), 2),
        "range": round(float(arr.max() - arr.min()), 2),
        "voiced_frames": len(voiced),
        "total_frames": len(f0_values),
    }
