[CmdletBinding()]
param([string]$NsisPath)
& (Join-Path $PSScriptRoot 'tools/build-installer.ps1') -NsisPath $NsisPath