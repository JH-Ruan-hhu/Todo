param([switch]$MeasureMemory,[string]$Version,[switch]$Lite)
$suffix=if($Lite){'-lite'}else{''}
$ErrorActionPreference='Stop'
$workspace=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
if(!$Version){[xml]$project=Get-Content -LiteralPath (Join-Path $workspace 'src\Todo\Todo.csproj') -Raw;$Version=[string]$project.Project.PropertyGroup.Version}
$root=Join-Path $workspace ('artifacts\installer-check-'+$Version+$suffix)
$install=Join-Path $root 'Todo'
$profile=Join-Path $root 'data'
[IO.Directory]::CreateDirectory($profile)|Out-Null
$env:TODO_DATA_DIR=$profile
$setup=Join-Path $workspace ('delivery\Todo-v'+$Version+$suffix+'-setup.exe')
$checks=[Collections.Generic.List[string]]::new()
function Assert-Check([bool]$ok,[string]$name){if(!$ok){throw $name};$checks.Add($name)}
function Install-Test {
    $process=Start-Process -FilePath $setup -ArgumentList @('/S','/ISOLATED',('/D='+$install)) -WindowStyle Hidden -PassThru
    if(!$process.WaitForExit(60000)){throw 'Installer timed out'}
    Assert-Check ($process.ExitCode -eq 0) 'NSIS installation exits successfully'
}
$passed=$false
try {
    [IO.File]::WriteAllText((Join-Path $profile 'tasks.json'),'{"version":2,"custom_root":"keep","tasks":[{"id":"kept","title":"安装保留任务","status":"todo","deleted":false,"quadrant":1,"order":1,"subtasks_expanded":true,"subtasks":[{"id":"a","title":"第一项","completed":true,"order":2},{"id":"b","title":"第二项","completed":false,"order":1,"due_at":"2026-12-20T21:00:00+08:00"}],"custom":"keep"}]}')
    @{view='todo';collapse_mode='desktop';hide_from_alt_tab=$true;hotkey='Alt+F23';custom_setting='keep';last_briefing_date=(Get-Date -Format 'yyyy-MM-dd')} | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $profile 'settings.json') -Encoding utf8
    Install-Test
    $app=Join-Path $install 'Todo.exe'
    Assert-Check ((Get-Item -LiteralPath $app).VersionInfo.ProductVersion -eq $Version) ('Installed application has version '+$Version)
    Assert-Check (Test-Path -LiteralPath (Join-Path $install 'Todo.dll')) 'Installed application uses file-backed assemblies'
    [IO.File]::WriteAllText((Join-Path $install 'unrelated.txt'),'preserve')
    Assert-Check ((Test-Path -LiteralPath (Join-Path $install 'coreclr.dll')) -eq (!$Lite)) 'Correct runtime variant'
    Assert-Check (!(Test-Path -LiteralPath (Join-Path $install 'licenses\MiSans-License.pdf'))) 'No packaged font license on clean install'
    $cache=Join-Path $profile 'fonts'
    [IO.Directory]::CreateDirectory($cache)|Out-Null
    $unrelated=Join-Path $cache 'MiSans-Regular.otf'
    [IO.File]::WriteAllText($unrelated,'unrelated')
    $running=Start-Process -FilePath $app -WindowStyle Hidden -PassThru
    Start-Sleep -Milliseconds 3500
    Assert-Check (!$running.HasExited) 'Installed program runs before the overwrite update'
    Install-Test
    Assert-Check ([IO.File]::ReadAllText($unrelated) -eq 'unrelated') 'Preserves unrelated user files with the previous cache name'
    Assert-Check ($running.HasExited) 'Overwrite installer gracefully closes the running installed program'
    $tasks=Get-Content -LiteralPath (Join-Path $profile 'tasks.json') -Raw | ConvertFrom-Json
    $settings=Get-Content -LiteralPath (Join-Path $profile 'settings.json') -Raw | ConvertFrom-Json
    Assert-Check ($tasks.custom_root -eq 'keep' -and $tasks.tasks[0].id -eq 'kept' -and $tasks.tasks[0].custom -eq 'keep') 'Overwrite update preserves task IDs and unknown fields'
    Assert-Check ($tasks.tasks[0].subtasks.Count -eq 2 -and $tasks.tasks[0].subtasks[0].completed -and $tasks.tasks[0].subtasks[0].order -eq 2 -and $tasks.tasks[0].subtasks[1].due_at) 'Overwrite update preserves child content, order, completion and due time'
    Assert-Check ($settings.custom_setting -eq 'keep' -and $settings.hide_from_alt_tab) 'Overwrite update preserves existing settings'
    Assert-Check ((Get-ChildItem -LiteralPath (Join-Path $profile 'installation-backups') -Directory).Count -ge 2) 'Each installation snapshots task and settings files'
    if($MeasureMemory){
        $performance=Join-Path $workspace 'checks\Performance\bin\Release\net10.0-windows10.0.19041.0\Performance.exe'
        $measurement=Start-Process -FilePath $performance -ArgumentList @('--package-memory',('"'+$app+'"'),('installed-'+$Version)) -WindowStyle Hidden -PassThru
        if(!$measurement.WaitForExit(30000)){throw 'Installed memory measurement timed out'}
        Assert-Check ($measurement.ExitCode -eq 0) 'Final installed payload memory was measured with an isolated profile'
    }
    $uninstaller=Join-Path $install 'Uninstall.exe'
    $remove=Start-Process -FilePath $uninstaller -ArgumentList @('/S','/ISOLATED') -WindowStyle Hidden -PassThru
    $remove.WaitForExit(30000)|Out-Null
    $clock=[Diagnostics.Stopwatch]::StartNew()
    while((Test-Path -LiteralPath $app)-and $clock.ElapsedMilliseconds -lt 20000){Start-Sleep -Milliseconds 100}
    Assert-Check (!(Test-Path -LiteralPath $app)) 'Uninstaller removes its application files'
    Assert-Check ((Test-Path -LiteralPath (Join-Path $profile 'tasks.json')) -and (Test-Path -LiteralPath (Join-Path $profile 'settings.json'))) 'Uninstaller preserves user data'
    Assert-Check (Test-Path -LiteralPath (Join-Path $install 'unrelated.txt')) 'Uninstaller leaves unrelated files in the install directory intact'
    $passed=$true
}catch{$checks.Add('FAIL: '+$_);throw}
finally{[ordered]@{passed=$passed;checks=@($checks)}|ConvertTo-Json -Depth 4|Set-Content -LiteralPath (Join-Path $root 'check.json') -Encoding utf8}
