"""
YuE Studio — single-command launcher.

Usage:
    python start.py              # build UI + start server on :8765
    python start.py --dev        # start backend + vite dev server (hot-reload)
    python start.py --port 9000  # custom port
    python start.py --no-build   # skip UI build, serve existing dist/
"""
from __future__ import annotations

import argparse
import os
import signal
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent
UI_DIR = ROOT / "ui"
UI_DIST = UI_DIR / "dist"


def find_npm() -> str:
    for candidate in ["npm.cmd", "npm"]:
        if any((Path(d) / candidate).is_file() for d in os.environ.get("PATH", "").split(os.pathsep)):
            return candidate
    nvm_path = Path(r"C:\nvm4w\nodejs\npm.cmd")
    if nvm_path.exists():
        return str(nvm_path)
    print("[!] npm not found in PATH. Install Node.js or set PATH.")
    sys.exit(1)


def build_ui(npm: str) -> None:
    if not (UI_DIR / "node_modules").is_dir():
        print("[*] Installing frontend dependencies…")
        subprocess.run([npm, "install"], cwd=str(UI_DIR), check=True)

    print("[*] Building frontend…")
    subprocess.run([npm, "run", "build"], cwd=str(UI_DIR), check=True)
    print(f"[+] Frontend built → {UI_DIST}")


def start_server(port: int, reload: bool = False) -> subprocess.Popen:
    env = {**os.environ, "YUE_PORT": str(port)}
    cmd = [
        sys.executable, "-m", "uvicorn",
        "server.main:app",
        "--host", "0.0.0.0",
        "--port", str(port),
        "--log-level", "info",
    ]
    if reload:
        cmd.append("--reload")
    return subprocess.Popen(cmd, cwd=str(ROOT), env=env)


def start_vite_dev(npm: str) -> subprocess.Popen:
    if not (UI_DIR / "node_modules").is_dir():
        print("[*] Installing frontend dependencies…")
        subprocess.run([npm, "install"], cwd=str(UI_DIR), check=True)

    print("[*] Starting Vite dev server…")
    return subprocess.Popen([npm, "run", "dev"], cwd=str(UI_DIR))


def main() -> None:
    parser = argparse.ArgumentParser(description="YuE Studio launcher")
    parser.add_argument("--dev", action="store_true", help="Dev mode: vite HMR + backend with reload")
    parser.add_argument("--port", type=int, default=8765, help="Backend port (default: 8765)")
    parser.add_argument("--no-build", action="store_true", help="Skip frontend build")
    args = parser.parse_args()

    npm = find_npm()
    procs: list[subprocess.Popen] = []

    def cleanup(*_: object) -> None:
        for p in procs:
            try:
                p.terminate()
            except OSError:
                pass
        sys.exit(0)

    signal.signal(signal.SIGINT, cleanup)
    signal.signal(signal.SIGTERM, cleanup)

    if args.dev:
        print(f"[*] Starting YuE Studio in DEV mode")
        print(f"    Backend  → http://localhost:{args.port}")
        print(f"    Frontend → http://localhost:5173  (proxy → :{args.port})")
        print()
        procs.append(start_server(args.port, reload=True))
        time.sleep(1)
        procs.append(start_vite_dev(npm))
    else:
        if not args.no_build:
            build_ui(npm)
        elif not UI_DIST.is_dir():
            print("[!] ui/dist/ not found. Run without --no-build first, or run 'npm run build' in ui/.")
            sys.exit(1)

        print(f"\n[*] Starting YuE Studio → http://localhost:{args.port}")
        print(f"    Press Ctrl+C to stop.\n")
        procs.append(start_server(args.port))

    try:
        for p in procs:
            p.wait()
    except KeyboardInterrupt:
        cleanup()


if __name__ == "__main__":
    main()
