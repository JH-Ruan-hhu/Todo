param([int]$Seconds=86400,[switch]$Attach)
$ErrorActionPreference='Stop'
if($Seconds -lt 1){throw 'Seconds must be positive'}
$workspace=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$root=Join-Path $workspace 'artifacts\resources-1.3.1'
$candidateRunner=Join-Path $root 'candidate-runner\Resources.exe'
$baselineRunner=Join-Path $root 'baseline-current-runner\Resources.exe'
$report=Join-Path $workspace 'delivery\Todo-v1.3.1-24小时测试.md'
$runInfo=Join-Path $root 'soak-run.json'
function Status([string]$name){$file=Join-Path $root ($name+'\status.json');try{if(Test-Path -LiteralPath $file){return Get-Content -LiteralPath $file -Raw | ConvertFrom-Json}}catch [IO.IOException]{};return $null}
function Write-Report($before,$after,[bool]$done){
    $lines=[Collections.Generic.List[string]]::new()
    $lines.Add('# Todo v1.3.1 长时间测试')
    $lines.Add('')
    $lines.Add('更新时间：'+([DateTimeOffset]::UtcNow.ToOffset([TimeSpan]::FromHours(8)).ToString('yyyy-MM-dd HH:mm:ss zzz')))
    $lines.Add('')
    $lines.Add('目标时长：'+$Seconds+' 秒；只有 86400 秒及以上的完整运行才满足本次 24 小时要求。')
    $lines.Add('')
    $lines.Add('| 对象 | 状态 | 目标结束时间（北京时间） |')
    $lines.Add('| --- | --- | --- |')
    foreach($entry in @(@{name='v1.3.0 基线';value=$before},@{name='v1.3.1 优化版';value=$after})){
        $status=$entry.value;$state=if($status){$status.state}else{'starting'}
        $end=if($status.expected_completion){([DateTimeOffset]$status.expected_completion).ToOffset([TimeSpan]::FromHours(8)).ToString('MM-dd HH:mm:ss')}else{'准备中'}
        $lines.Add('| '+$entry.name+' | '+$state+' | '+$end+' |')
    }
    $lines.Add('')
    if($done -and $before.state -eq 'passed' -and $after.state -eq 'passed'){$lines.Add('两个隔离副本已完成目标时长；结果以状态文件、逐次采样及下面的统计为准。')}
    elseif($done){$lines.Add('测试未全部通过或已中断，不能视为完成目标时长。')}
    else{$lines.Add('测试进行中。当前短时检查不能代替完整 24 小时结论。')}
    $lines.Add('')
    $lines.Add('负载：各自使用 2000 条已完成、2000 条回收站及 20 条待办，含不同长度标题和一级子任务。每轮隐藏休眠 30 秒，再切换列表、浏览末尾、开关设置；定期修改测试子任务。所有数据与真实 Todo 隔离，测试副本不显示托盘图标、不会发送测试通知。')
    $lines.Add('')
    $lines.Add('过程每约五分钟记录 DOM 数、监听器、JavaScript 堆、.NET 堆及进程组私有驻留/提交内存。长时循环不强制 GC；仅预检及最终保留对象检查单独采集 GC 后的数据。运行时、版本和 UTC 时间记录在原始状态中。系统睡眠、窗口提前关闭或进程退出会记为中断/失败，不能用墙上时钟凑足时长。')
    $lines.Add('');$lines.Add('检查器临时请求保持系统唤醒，显示器仍可熄屏；没有更改电源计划。请求在检查器结束后释放，手动睡眠或关机仍会中断测试。')
    foreach($name in @('soak-baseline','soak-candidate')){
        $path=Join-Path $root ($name+'\samples.jsonl');if(!(Test-Path -LiteralPath $path)){continue}
        $rows=@(Get-Content -LiteralPath $path | Where-Object {$_} | ForEach-Object {$_|ConvertFrom-Json})
        if(!$rows.Count){continue}
        $memory=@($rows | ForEach-Object {$_.memory.private_resident_bytes/1MB})
        $lines.Add('');$lines.Add('## '+$name)
        $lines.Add('')
        $lines.Add('已记录 '+$rows.Count+' 次采样；私有驻留内存范围 '+[math]::Round(($memory|Measure-Object -Minimum).Minimum,1)+'～'+[math]::Round(($memory|Measure-Object -Maximum).Maximum,1)+' MiB。')
        $first=$rows[0];$last=$rows[-1]
        $lines.Add('首/末次 DOM 节点：'+$first.dom.nodes+' / '+$last.dom.nodes+'；监听器：'+$first.dom.jsEventListeners+' / '+$last.dom.jsEventListeners+'。')
        $lines.Add('首/末次 JavaScript 已用堆：'+[math]::Round($first.heap.usedSize/1MB,2)+' / '+[math]::Round($last.heap.usedSize/1MB,2)+' MiB；.NET 已用堆：'+[math]::Round($first.managed_bytes/1MB,2)+' / '+[math]::Round($last.managed_bytes/1MB,2)+' MiB。')
    }
    foreach($status in @($before,$after)){if($status.error){$lines.Add('');$lines.Add('错误：`'+$status.error.Replace('`','')+'`')}}
    $lines.Add('');$lines.Add('原始记录：`artifacts/resources-1.3.1/soak-baseline`、`soak-candidate`。内存随系统回收和用户前台负载变化，单次采样下降不能证明没有泄漏。')
    [IO.File]::WriteAllLines($report+'.tmp',$lines,[Text.UTF8Encoding]::new($false));[IO.File]::Move($report+'.tmp',$report,$true)
}
Set-Location $workspace
if($Attach){
    $prior=Get-Content -LiteralPath $runInfo -Raw|ConvertFrom-Json;$Seconds=[int]$prior.seconds;$started=$prior.started
    $old=Get-Process -Id $prior.baseline_pid;$new=Get-Process -Id $prior.candidate_pid
    if($old.Path -ne $baselineRunner -or $new.Path -ne $candidateRunner){throw '检查器路径不匹配'}
}else{
    if(Test-Path -LiteralPath $runInfo){$prior=Get-Content -LiteralPath $runInfo -Raw|ConvertFrom-Json;foreach($id in @($prior.baseline_pid,$prior.candidate_pid)){try{$p=Get-Process -Id $id -ErrorAction Stop;if($p.Path -in @($candidateRunner,$baselineRunner)){throw '已有隔离长时测试在运行，停止重复启动。'}}catch [Microsoft.PowerShell.Commands.ProcessCommandException]{}}}
    $old=Start-Process -FilePath $baselineRunner -ArgumentList @('--baseline','--output','soak-baseline','--soak-seconds',$Seconds) -WindowStyle Hidden -PassThru
    $new=Start-Process -FilePath $candidateRunner -ArgumentList @('--output','soak-candidate','--soak-seconds',$Seconds) -WindowStyle Hidden -PassThru
    $started=[DateTimeOffset]::UtcNow.ToString('O')
}
Add-Type -TypeDefinition 'using System.Runtime.InteropServices; public static class TodoSoakExecutionState { [DllImport("kernel32.dll")] public static extern uint SetThreadExecutionState(uint flags); }'
$powerHeld=[TodoSoakExecutionState]::SetThreadExecutionState([uint32]2147483649) -ne 0
[ordered]@{seconds=$Seconds;started=$started;coordinator_pid=$PID;temporary_keep_awake=$powerHeld;baseline_pid=$old.Id;candidate_pid=$new.Id;baseline_runner=$baselineRunner;candidate_runner=$candidateRunner;report=$report} | ConvertTo-Json | Set-Content -LiteralPath $runInfo -Encoding utf8
try{
    $limit=[Diagnostics.Stopwatch]::StartNew()
    do{
        $a=Status 'soak-baseline';$b=Status 'soak-candidate';$finished=$old.HasExited -and $new.HasExited
        foreach($entry in @(@{process=$old;status=$a},@{process=$new;status=$b})){
            if($entry.process.HasExited -and $entry.status -and $entry.status.state -notin @('passed','failed','interrupted')){$entry.status.state='interrupted';$entry.status.error='Test process ended before writing a completion result; exit code '+$entry.process.ExitCode}
        }
        if(!$finished -and $limit.Elapsed.TotalSeconds -gt $Seconds+600){
            foreach($entry in @(@{process=$old;path=$baselineRunner},@{process=$new;path=$candidateRunner})){
                if(!$entry.process.HasExited -and $entry.process.MainModule.FileName -eq $entry.path){$entry.process.Kill($true);$entry.process.WaitForExit(5000)|Out-Null}
            }
            if($a){$a.state='failed';$a.error='The isolated test exceeded its completion deadline.'};if($b){$b.state='failed';$b.error='The isolated test exceeded its completion deadline.'};$finished=$true
        }
        Write-Report $a $b $finished
        if(($old.HasExited -and $a.state -ne 'passed') -or ($new.HasExited -and $b.state -ne 'passed')){
            foreach($label in @('soak-baseline','soak-candidate')){$directory=Join-Path $root $label;[IO.Directory]::CreateDirectory($directory)|Out-Null;[IO.File]::WriteAllText((Join-Path $directory 'cancel.txt'),'Peer check failed; stop this isolated test.')}
        }
        if(!$finished){Start-Sleep -Seconds 30}
    }while(!$finished)
    if(!$a -or !$b -or $a.state -ne 'passed' -or $b.state -ne 'passed'){exit 1}
}finally{[TodoSoakExecutionState]::SetThreadExecutionState([uint32]2147483648)|Out-Null;$old.Dispose();$new.Dispose()}
