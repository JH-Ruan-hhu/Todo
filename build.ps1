[CmdletBinding()]
param([string]$NsisPath, [switch]$Lite, [string]$UpgradeBase)
& (Join-Path $PSScriptRoot 'tools/build-installer.ps1') -NsisPath $NsisPath -Lite:$Lite -UpgradeBase $UpgradeBase