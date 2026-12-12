[CmdletBinding()]
param([string]$NsisPath)
$ErrorActionPreference='Stop'
$buildWorkspace=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
[xml]$buildProject=Get-Content -LiteralPath (Join-Path $buildWorkspace 'src\Todo\Todo.csproj') -Raw
$buildVersion=[string]$buildProject.Project.PropertyGroup.Version
$env:NUGET_PACKAGES=Join-Path $buildWorkspace '.nuget'
$env:DOTNET_CLI_HOME=Join-Path $buildWorkspace '.dotnet'
$env:APPDATA=Join-Path $buildWorkspace '.build-profile'
$env:DOTNET_CLI_TELEMETRY_OPTOUT='1'
if(!$NsisPath){$NsisPath=Join-Path ([Environment]::GetFolderPath('LocalApplicationData')) 'tauri\NSIS\Bin\makensis.exe'}
if(!(Test-Path -LiteralPath $NsisPath)){throw '缺少 NSIS 编译器，请通过 -NsisPath 指定 makensis.exe。'}
Push-Location $buildWorkspace
try {
    & node tools/build-ui.cjs
    if($LASTEXITCODE -ne 0){throw '界面构建失败'}
    & node --check src/Todo/web/assets/app.js
    if($LASTEXITCODE -ne 0){throw '界面语法检查失败'}
    $publishDirectory=[IO.Path]::GetFullPath((Join-Path $buildWorkspace 'artifacts\publish'))
    $expectedPublish=[IO.Path]::Combine($buildWorkspace,'artifacts','publish')
    if($publishDirectory -ne $expectedPublish -or !$publishDirectory.StartsWith($buildWorkspace+[IO.Path]::DirectorySeparatorChar,[StringComparison]::OrdinalIgnoreCase)){throw '发布目录超出工作区'}
    if(Test-Path -LiteralPath $publishDirectory){
        $publishItem=Get-Item -LiteralPath $publishDirectory
        if($publishItem.Attributes -band [IO.FileAttributes]::ReparsePoint){throw '发布目录不能是链接'}
        Remove-Item -LiteralPath $publishDirectory -Recurse -Force
    }
    & dotnet restore src/Todo/Todo.csproj --runtime win-x64 --configfile NuGet.Config --ignore-failed-sources -p:SelfContained=true -p:PublishSingleFile=false
    if($LASTEXITCODE -ne 0){throw '依赖还原失败'}
    # The installer compresses distribution; installed assemblies stay file-backed.
    & dotnet publish src/Todo/Todo.csproj -c Release -r win-x64 --self-contained true --no-restore -o $publishDirectory -p:PublishSingleFile=false -p:DebugType=None -p:DebugSymbols=false
    if($LASTEXITCODE -ne 0){throw '程序构建失败'}
    $licenseDirectory=Join-Path $publishDirectory 'licenses'
    [IO.Directory]::CreateDirectory($licenseDirectory)|Out-Null
    Copy-Item -LiteralPath src/Todo/fonts/MiSans-License.pdf -Destination $licenseDirectory -Force
    Copy-Item -LiteralPath src/Todo/fonts/NOTICE.txt -Destination $licenseDirectory -Force
    $installerDirectory=Join-Path $buildWorkspace 'artifacts\installer'
    [IO.Directory]::CreateDirectory($installerDirectory)|Out-Null
    $uninstallInclude=Join-Path $installerDirectory 'uninstall-files.nsh'
    $payloadFiles=Get-ChildItem -LiteralPath $publishDirectory -File -Recurse
    $uninstallLines=[Collections.Generic.List[string]]::new()
    foreach($payloadFile in $payloadFiles){$relative=[IO.Path]::GetRelativePath($publishDirectory,$payloadFile.FullName).Replace('$','$$');$uninstallLines.Add('Delete "$INSTDIR\'+$relative+'"')}
    foreach($directory in (Get-ChildItem -LiteralPath $publishDirectory -Directory -Recurse | Sort-Object {$_.FullName.Length} -Descending)){$relative=[IO.Path]::GetRelativePath($publishDirectory,$directory.FullName).Replace('$','$$');$uninstallLines.Add('RMDir "$INSTDIR\'+$relative+'"')}
    [IO.File]::WriteAllLines($uninstallInclude,$uninstallLines,[Text.UTF8Encoding]::new($true))
    [IO.Directory]::CreateDirectory((Join-Path $buildWorkspace 'delivery'))|Out-Null
    $setupPath=Join-Path $buildWorkspace "delivery\Todo-v$buildVersion-setup.exe"
    $payloadBytes=($payloadFiles|Measure-Object Length -Sum).Sum
    $installerScript=Join-Path $installerDirectory 'Todo.nsi'
    [IO.File]::WriteAllText($installerScript,[IO.File]::ReadAllText((Join-Path $buildWorkspace 'installer\Todo.nsi')),[Text.UTF8Encoding]::new($true))
    $nsisArguments=@('/V2',"/DVERSION=$buildVersion","/DSOURCE_DIR=$buildWorkspace","/DAPP_DIR=$publishDirectory","/DOUTPUT_FILE=$setupPath","/DUNINSTALL_FILE=$uninstallInclude","/DINSTALL_SIZE_KB=$([math]::Ceiling($payloadBytes/1KB))",$installerScript)
    & $NsisPath @nsisArguments
    if($LASTEXITCODE -ne 0){throw '安装包构建失败'}
    $release=Get-Item -LiteralPath $setupPath
    [ordered]@{product='Todo';version=$buildVersion;format='NSIS installer';runtime='win-x64';self_contained=$true;layout='file-backed folder';file=$release.Name;bytes=$release.Length;installed_bytes=$payloadBytes;sha256=(Get-FileHash -LiteralPath $release.FullName -Algorithm SHA256).Hash.ToLowerInvariant()}|ConvertTo-Json|Set-Content -LiteralPath delivery/Todo-build.json -Encoding utf8
    Write-Output "安装包：$setupPath"
} finally { Pop-Location }
