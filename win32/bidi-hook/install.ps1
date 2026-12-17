# install.ps1 — registers bidi_hook.dll via AppInit_DLLs (requires Administrator).
# REBOOT is required for AppInit_DLLs to take effect.
# WARNING: experimental. A broken hook can crash conhost and all console windows.

$ErrorActionPreference = 'Stop'
$dll = Join-Path $PSScriptRoot 'bidi_hook.dll'
if (-not (Test-Path $dll)) {
    Write-Error "bidi_hook.dll not found next to this script. Build it first (MSVC, x64)."
    exit 1
}
$key = 'HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Windows'
reg add $key /v AppInit_DLLs /t REG_SZ /d $dll /f | Out-Null
reg add $key /v LoadAppInit_DLLs /t REG_DWORD /d 1 /f | Out-Null
Write-Host "Registered $dll in AppInit_DLLs. REBOOT required."
Write-Host "WARNING: loads into every process using user32; hooks only activate inside conhost.exe."
