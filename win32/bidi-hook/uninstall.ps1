# uninstall.ps1 — removes the AppInit_DLLs registration (requires Administrator).
# REBOOT required afterwards.

$ErrorActionPreference = 'Stop'
$key = 'HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Windows'
reg delete $key /v AppInit_DLLs /f 2>$null | Out-Null
reg delete $key /v LoadAppInit_DLLs /f 2>$null | Out-Null
Write-Host "bidi_hook registration removed. REBOOT required."
