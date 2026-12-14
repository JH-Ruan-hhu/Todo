param([switch]$Prepare)
$ErrorActionPreference='Stop'
$workspace=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$root=Join-Path $workspace 'artifacts\upgrade-check'
$install=Join-Path $root 'Todo'
$profile=Join-Path $root 'data'
$app=Join-Path $install 'Todo.exe'
$env:TODO_DATA_DIR=$profile
function Invoke-Setup([string]$File,[string]$Target,[int]$Expected=0) {
    $process=Start-Process -FilePath $File -ArgumentList @('/S','/ISOLATED',('/D='+$Target)) -WindowStyle Hidden -PassThru
    if(!$process.WaitForExit(60000) -or $process.ExitCode -ne $Expected){
        throw "Unexpected setup result for $File ($($process.ExitCode))"
    }
}
if($Prepare){
    $old=Join-Path $workspace 'artifacts\previous\Todo-v1.3.3-setup.exe'
    if((Get-FileHash -LiteralPath $old).Hash -ne 'B81AA4D07A14D89ED50ED2E2CFE3236A64A4E1E3F15923ECBA28692609827994'){
        throw 'Previous installer identity mismatch'
    }
    [IO.Directory]::CreateDirectory($profile)|Out-Null
    Invoke-Setup $old $install
    if((Get-Item -LiteralPath $app).VersionInfo.ProductVersion -ne '1.3.3'){throw 'Incorrect base version'}
    $cache=Join-Path $profile 'fonts'
    [IO.Directory]::CreateDirectory($cache)|Out-Null
    $assembly=[Reflection.Assembly]::Load([IO.File]::ReadAllBytes((Join-Path $install 'Todo.dll')))
    $source=$assembly.GetManifestResourceStream('native/MiSans-Regular.otf')
    $output=[IO.File]::Create((Join-Path $cache 'MiSans-Regular.otf'))
    try{$source.CopyTo($output)}finally{$source.Dispose();$output.Dispose()}
    [IO.File]::WriteAllText((Join-Path $cache 'other.txt'),'keep')
    [IO.File]::WriteAllText((Join-Path $profile 'tasks.json'),'{"version":2,"tasks":[{"id":"saved","title":"核对中文","status":"todo","deleted":false,"quadrant":1,"order":1,"subtasks_expanded":true,"subtasks":[{"id":"a","title":"保留提醒","completed":false,"order":1,"due_at":"2031-11-30T10:00:00+08:00"}]}]}')
    @{view='todo';custom_setting='keep';last_briefing_date=(Get-Date -Format 'yyyy-MM-dd')}|ConvertTo-Json|Set-Content -LiteralPath (Join-Path $profile 'settings.json') -Encoding utf8
    return
}
$path=Join-Path $workspace 'delivery\Todo-v1.3.5-from-1.3.3-setup.exe'
$empty=Join-Path $root 'empty'
Invoke-Setup $path $empty 6
if(Test-Path -LiteralPath (Join-Path $empty 'Todo.exe')){throw 'Patch should reject a missing base'}
$running=Start-Process -FilePath $app -WindowStyle Hidden -PassThru
Start-Sleep -Seconds 4
if($running.HasExited){throw 'Old version failed to start'}
Invoke-Setup $path $install
if(!$running.HasExited){throw 'Old app did not close'}
if((Get-Item -LiteralPath $app).VersionInfo.ProductVersion -ne '1.3.5'){throw 'Unexpected upgrade version'}
Invoke-Setup $path $install 6
$published=Join-Path $workspace 'artifacts\publish'
foreach($file in Get-ChildItem -LiteralPath $published -File -Recurse){
    $target=Join-Path $install ([IO.Path]::GetRelativePath($published,$file.FullName))
    if((Get-FileHash -LiteralPath $target).Hash -ne (Get-FileHash -LiteralPath $file.FullName).Hash){throw "Mismatched file: $target"}
}
$running=Start-Process -FilePath $app -WindowStyle Hidden -PassThru
Start-Sleep -Seconds 4
if($running.HasExited){throw 'Updated app failed to start'}
if((Test-Path -LiteralPath (Join-Path $profile 'fonts\MiSans-Regular.otf')) -or !(Test-Path -LiteralPath (Join-Path $profile 'fonts\other.txt'))){throw 'Cache cleanup failed'}
$tasks=Get-Content -LiteralPath (Join-Path $profile 'tasks.json') -Raw|ConvertFrom-Json
$settings=Get-Content -LiteralPath (Join-Path $profile 'settings.json') -Raw|ConvertFrom-Json
if($tasks.tasks[0].title -ne '核对中文' -or !$tasks.tasks[0].subtasks[0].due_at -or $settings.custom_setting -ne 'keep'){throw 'Data lost on upgrade'}
$stop=Start-Process -FilePath $app -ArgumentList @('--prepare-install',('"'+$install+'"')) -WindowStyle Hidden -PassThru
if(!$stop.WaitForExit(30000) -or $stop.ExitCode -ne 0 -or !$running.HasExited){throw 'Updated app did not exit'}
Write-Output 'PASS released 1.3.3 -> 1.3.5: version guard, running app, SHA256 of all published files, old font cache retirement, unrelated files, Chinese tasks, child reminder and settings'
