#requires -Version 5.1
<#
.SYNOPSIS
  YuE Windows setup: pick uv or conda, install CUDA PyTorch deps, fetch checkpoints.

.DESCRIPTION
  - Chooses environment manager (uv recommended; conda alternative).
  - Offers to install Miniconda or uv if missing (winget or official installers).
  - Installs project dependencies (matches pyproject.toml: Python 3.10–3.12, PyTorch cu128).
  - Ensures Node.js LTS for the Vite/React UI and runs npm ci in ui/ (optional; use -SkipUi to skip).
  - Downloads xcodec_mini_infer into inference/xcodec_mini_infer (required for inference).
  - Optionally pre-downloads Hugging Face LM weights into the HF cache.

.EXAMPLE
  .\install-windows.ps1
.EXAMPLE
  .\install-windows.ps1 -NonInteractive -EnvManager uv -DownloadLmWeights
#>
[CmdletBinding()]
param(
    [ValidateSet('uv', 'conda')]
    [string]$EnvManager = '',
    [switch]$DownloadLmWeights,
    [switch]$SkipXcodec,
    [switch]$SkipUi,
    [switch]$NonInteractive
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

function Write-Step([string]$Message) {
    Write-Host "`n=== $Message ===" -ForegroundColor Cyan
}

function Test-Cmd([string]$Name) {
    return [bool](Get-Command $Name -ErrorAction SilentlyContinue)
}

function Read-YesNo([string]$Prompt, [bool]$Default = $false) {
    if ($NonInteractive) { return $Default }
    $hint = if ($Default) { '[Y/n]' } else { '[y/N]' }
    $r = Read-Host "$Prompt $hint"
    if ([string]::IsNullOrWhiteSpace($r)) { return $Default }
    return $r -match '^(y|yes)$'
}

$RepoRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
if (-not $RepoRoot) { $RepoRoot = Get-Location }

$InferenceDir = Join-Path $RepoRoot 'inference'
$XcodecDir = Join-Path $InferenceDir 'xcodec_mini_infer'
$PyProject = Join-Path $RepoRoot 'pyproject.toml'
$Requirements = Join-Path $RepoRoot 'requirements.txt'

if (-not (Test-Path $PyProject)) {
    Write-Error "Could not find pyproject.toml at $RepoRoot. Run this script from the YuE repo root."
}

# --- 1. Choose env manager ---
Write-Step 'Environment manager'
if (-not $EnvManager) {
    if ($NonInteractive) {
        $EnvManager = 'uv'
        Write-Host 'NonInteractive: using uv.'
    }
    else {
        Write-Host @'
Select how to manage Python and dependencies:
  [1] uv  (recommended; matches pyproject.toml PyTorch cu128 index)
  [2] conda
'@
        $choice = Read-Host 'Enter 1 or 2'
        $EnvManager = if ($choice -eq '2') { 'conda' } else { 'uv' }
    }
}

# --- Ensure uv or conda ---
if ($EnvManager -eq 'uv') {
    if (-not (Test-Cmd 'uv')) {
        Write-Host 'uv was not found on PATH.'
        if (-not $NonInteractive -and (Read-YesNo 'Install uv now? (official install.ps1)' $true)) {
            if (Test-Cmd 'winget') {
                Write-Host 'Installing uv via winget...'
                winget install --id Astral.uv -e --accept-package-agreements --accept-source-agreements
            }
            else {
                Write-Host 'Downloading uv installer...'
                try {
                    irm https://astral.sh/uv/install.ps1 | iex
                }
                catch {
                    Write-Error "uv install failed: $_`nInstall manually: https://docs.astral.sh/uv/getting-started/installation/"
                }
            }
            $uvExe = Join-Path $env:USERPROFILE '.local\bin\uv.exe'
            if (Test-Path $uvExe) {
                $env:PATH = "$(Split-Path $uvExe);$env:PATH"
            }
        }
        if (-not (Test-Cmd 'uv')) {
            Write-Error 'uv is still not available. Open a new terminal or add uv to PATH, then re-run.'
        }
    }
}
else {
    # conda
    $condaExe = $null
    foreach ($name in @('conda')) {
        if (Test-Cmd $name) {
            $condaExe = (Get-Command conda).Source
            break
        }
    }
    if (-not $condaExe) {
        $candidates = @(
            (Join-Path $env:USERPROFILE 'Miniconda3\Scripts\conda.exe'),
            (Join-Path $env:USERPROFILE 'miniconda3\Scripts\conda.exe'),
            (Join-Path $env:LOCALAPPDATA 'Miniconda3\Scripts\conda.exe'),
            (Join-Path $env:USERPROFILE 'Anaconda3\Scripts\conda.exe'),
            (Join-Path $env:LOCALAPPDATA 'Anaconda3\Scripts\conda.exe')
        )
        foreach ($p in $candidates) {
            if (Test-Path $p) {
                $condaExe = $p
                $condaBat = Join-Path (Split-Path (Split-Path $p)) 'condabin\conda.bat'
                if (Test-Path $condaBat) {
                    $env:PATH = "$(Split-Path $condaBat);$env:PATH"
                }
                break
            }
        }
    }

    if (-not $condaExe -or -not (Test-Path $condaExe)) {
        Write-Host 'conda was not found.'
        if (-not $NonInteractive -and (Read-YesNo 'Install Miniconda3 now? (winget or browser download)' $true)) {
            $installer = Join-Path $env:TEMP 'Miniconda3-latest-Windows-x86_64.exe'
            if (Test-Cmd 'winget') {
                Write-Host 'Installing Miniconda via winget...'
                winget install --id Anaconda.Miniconda3 -e --accept-package-agreements --accept-source-agreements
            }
            else {
                $url = 'https://repo.anaconda.com/miniconda/Miniconda3-latest-Windows-x86_64.exe'
                Write-Host "Downloading Miniconda from $url ..."
                Invoke-WebRequest -Uri $url -OutFile $installer -UseBasicParsing
                $target = Join-Path $env:USERPROFILE 'Miniconda3'
                Write-Host "Installing silently to $target ..."
                Start-Process -FilePath $installer -ArgumentList @('/InstallationType=JustMe', '/RegisterPython=0', '/S', "/D=$target") -Wait
            }
            $condaExe = Join-Path $env:USERPROFILE 'Miniconda3\Scripts\conda.exe'
            if (-not (Test-Path $condaExe)) {
                Write-Error 'Miniconda install finished but conda.exe was not found. Restart the terminal and run again.'
            }
            $env:PATH = "$(Join-Path $env:USERPROFILE 'Miniconda3');$(Join-Path $env:USERPROFILE 'Miniconda3\Scripts');$(Join-Path $env:USERPROFILE 'Miniconda3\condabin');$env:PATH"
        }
        else {
            Write-Error 'Install Miniconda or Anaconda, then re-run: https://docs.conda.io/en/latest/miniconda.html'
        }
    }
}

# --- 2. Install Python deps ---
Write-Step 'Installing dependencies'

if ($EnvManager -eq 'uv') {
    Push-Location $RepoRoot
    try {
        uv sync
    }
    finally {
        Pop-Location
    }
}
else {
    $CondaEnvName = 'yue'
    $condaCmd = if ($condaExe) { $condaExe } else { 'conda' }
    & $condaCmd env list 2>$null | Out-Null
    $envExists = & $condaCmd env list 2>$null | Select-String -Pattern "^\s*$CondaEnvName\s"
    if (-not $envExists) {
        Write-Host "Creating conda env '$CondaEnvName' (Python 3.11) ..."
        & $condaCmd create -n $CondaEnvName python=3.11 pip -y
    }

    $ReqFiltered = Join-Path $env:TEMP "yue-requirements-filtered.txt"
    if (Test-Path $Requirements) {
        Get-Content $Requirements | Where-Object {
            $_ -notmatch '^\s*torch\s*$' -and $_ -notmatch '^\s*torchaudio\s*$' -and $_ -notmatch '^\s*$'
        } | Set-Content -Encoding utf8 $ReqFiltered
    }

    Write-Host 'Installing PyTorch (CUDA 12.8 wheels) and other packages ...'
    $pipInstall = @(
        'install',
        'torch', 'torchaudio',
        '--index-url', 'https://download.pytorch.org/whl/cu128'
    )
    & $condaCmd run -n $CondaEnvName --no-capture-output python -m pip @pipInstall
    if (Test-Path $ReqFiltered) {
        & $condaCmd run -n $CondaEnvName --no-capture-output python -m pip install -r $ReqFiltered
    }
}

# --- 3. Web UI (Node.js + npm dependencies) ---
if (-not $SkipUi) {
    Write-Step 'Web UI (Node.js)'
    $UiDir = Join-Path $RepoRoot 'ui'
    $UiPackageJson = Join-Path $UiDir 'package.json'
    if (-not (Test-Path $UiPackageJson)) {
        Write-Host "No ui/package.json at $UiPackageJson; skipping UI setup."
    }
    else {
        function Refresh-PathEnv {
            $machine = [System.Environment]::GetEnvironmentVariable('Path', 'Machine')
            $user = [System.Environment]::GetEnvironmentVariable('Path', 'User')
            $env:PATH = "$machine;$user"
        }

        $haveNode = (Test-Cmd 'node') -and (Test-Cmd 'npm')
        if (-not $haveNode) {
            Write-Host 'Node.js or npm was not found on PATH.'
            $doInstall = $NonInteractive -or (Read-YesNo 'Install Node.js LTS now? (winget: OpenJS.NodeJS.LTS)' $true)
            if ($doInstall -and (Test-Cmd 'winget')) {
                Write-Host 'Installing Node.js LTS via winget...'
                winget install --id OpenJS.NodeJS.LTS -e --accept-package-agreements --accept-source-agreements
                Refresh-PathEnv
            }
            elseif ($doInstall) {
                Write-Host 'winget is not available. Install Node.js from https://nodejs.org/ (LTS), then re-run this script or run: cd ui; npm ci'
            }
            $haveNode = (Test-Cmd 'node') -and (Test-Cmd 'npm')
        }

        if ($haveNode) {
            Push-Location $UiDir
            try {
                $lock = Join-Path $UiDir 'package-lock.json'
                if (Test-Path $lock) {
                    Write-Host 'Running npm ci in ui/ ...'
                    npm ci
                }
                else {
                    Write-Host 'Running npm install in ui/ (no package-lock.json) ...'
                    npm install
                }
            }
            finally {
                Pop-Location
            }
        }
        else {
            Write-Warning 'Node.js/npm still not on PATH; skipped UI dependencies. Install Node.js, open a new terminal if needed, then: cd ui; npm ci'
        }
    }
}

# Helper: run Python -c string
function Invoke-YuePython([string]$Code) {
    if ($EnvManager -eq 'uv') {
        Push-Location $RepoRoot
        try {
            uv run python -c $Code
        }
        finally {
            Pop-Location
        }
    }
    else {
        $condaCmd = if ($condaExe) { $condaExe } else { 'conda' }
        & $condaCmd run -n $CondaEnvName --no-capture-output python -c $Code
    }
}

# --- 4. xcodec_mini_infer (required local checkpoint tree) ---
if (-not $SkipXcodec) {
    Write-Step 'Codec checkpoints (xcodec_mini_infer)'
    if (Test-Path (Join-Path $XcodecDir 'final_ckpt')) {
        Write-Host "Already present: $XcodecDir"
    }
    else {
        $doDownload = $true
        if (-not $NonInteractive) {
            $doDownload = Read-YesNo "Download m-a-p/xcodec_mini_infer into inference folder (~few GB)?" $true
        }
        if ($doDownload) {
            if (-not (Test-Path $InferenceDir)) {
                New-Item -ItemType Directory -Path $InferenceDir | Out-Null
            }
            $prev = $env:YUE_XCODEC_DEST
            $env:YUE_XCODEC_DEST = $XcodecDir
            try {
                $pyDl = @'
import os
from pathlib import Path
from huggingface_hub import snapshot_download
dest = Path(os.environ["YUE_XCODEC_DEST"])
dest.parent.mkdir(parents=True, exist_ok=True)
snapshot_download(repo_id="m-a-p/xcodec_mini_infer", local_dir=str(dest))
print("OK:", dest)
'@
                Invoke-YuePython $pyDl
            }
            finally {
                if ($null -eq $prev) { Remove-Item Env:YUE_XCODEC_DEST -ErrorAction SilentlyContinue }
                else { $env:YUE_XCODEC_DEST = $prev }
            }
        }
        else {
            Write-Host @'
Skipped. For manual setup, from the inference folder run:
  git clone https://huggingface.co/m-a-p/xcodec_mini_infer
(or install Git LFS if large files are missing).
'@
        }
    }
}

# --- 5. Optional LM weights ---
$lmDefault = @(
    'm-a-p/YuE-s1-7B-anneal-en-cot',
    'm-a-p/YuE-s2-1B-general'
)

if ($DownloadLmWeights -or ((-not $NonInteractive) -and (Read-YesNo 'Pre-download Stage 1 & 2 LM weights from Hugging Face? (large; optional — inference downloads on first run)' $false))) {
    Write-Step 'LM checkpoints (Hugging Face cache)'
    foreach ($rid in $lmDefault) {
        Write-Host "Downloading $rid ..."
        $prev = $env:YUE_HF_REPO_ID
        $env:YUE_HF_REPO_ID = $rid
        try {
            $pyLm = @'
import os
from huggingface_hub import snapshot_download
snapshot_download(os.environ["YUE_HF_REPO_ID"])
print("done:", os.environ["YUE_HF_REPO_ID"])
'@
            Invoke-YuePython $pyLm
        }
        finally {
            if ($null -eq $prev) { Remove-Item Env:YUE_HF_REPO_ID -ErrorAction SilentlyContinue }
            else { $env:YUE_HF_REPO_ID = $prev }
        }
    }
}

Write-Step 'Done'
Write-Host @"
Next steps (run from repo root: $RepoRoot):

  Web UI:  cd ui
           npm run dev

  CLI inference:  cd inference
                    uv run python infer.py --cuda_idx 0 --genre_txt ..\prompt_egs\genre.txt --lyrics_txt ..\prompt_egs\lyrics.txt --output_dir ..\output

If you use conda instead of uv: conda activate yue  then  python infer.py ...  from the inference folder.

See README.md for full CLI options.
"@
if ($EnvManager -eq 'conda') {
    Write-Host 'Conda: run `conda activate yue` before python commands.'
}
