$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Net.Http
$fontClient=[Net.Http.HttpClient]::new()
$fontUri='https://hyperos.mi.com/font-download/MiSans.zip'
function Read-FontRange([long]$start,[long]$end){
 $request=[Net.Http.HttpRequestMessage]::new([Net.Http.HttpMethod]::Get,$fontUri)
 $request.Headers.Range=[Net.Http.Headers.RangeHeaderValue]::new($start,$end)
 $response=$fontClient.SendAsync($request,[Net.Http.HttpCompletionOption]::ResponseHeadersRead).GetAwaiter().GetResult()
 try{
  if([int]$response.StatusCode -ne 206){throw "字体服务器未按范围返回数据：$($response.StatusCode)"}
  return ,$response.Content.ReadAsByteArrayAsync().GetAwaiter().GetResult()
 }finally{$response.Dispose();$request.Dispose()}
}
try{
 $head=$fontClient.SendAsync([Net.Http.HttpRequestMessage]::new([Net.Http.HttpMethod]::Head,$fontUri)).GetAwaiter().GetResult()
 $length=[long]$head.Content.Headers.ContentLength;$head.Dispose()
 $tail=Read-FontRange ($length-65536) ($length-1)
 $eocd=-1
 for($i=$tail.Length-22;$i -ge 0;$i--){if([BitConverter]::ToUInt32($tail,$i) -eq 0x06054b50){$eocd=$i;break}}
 if($eocd -lt 0){throw '未找到官方字体 ZIP 目录'}
 $centralLength=[BitConverter]::ToUInt32($tail,$eocd+12);$centralOffset=[BitConverter]::ToUInt32($tail,$eocd+16)
 $central=Read-FontRange $centralOffset ($centralOffset+$centralLength-1)
 $entries=@();$position=0
 while($position -lt $central.Length -and [BitConverter]::ToUInt32($central,$position) -eq 0x02014b50){
  $nameLength=[BitConverter]::ToUInt16($central,$position+28);$extra=[BitConverter]::ToUInt16($central,$position+30);$comment=[BitConverter]::ToUInt16($central,$position+32)
  $entryName=[Text.Encoding]::UTF8.GetString($central,$position+46,$nameLength)
  $entries+= [pscustomobject]@{Name=$entryName;Method=[BitConverter]::ToUInt16($central,$position+10);Compressed=[BitConverter]::ToUInt32($central,$position+20);Bytes=[BitConverter]::ToUInt32($central,$position+24);Offset=[BitConverter]::ToUInt32($central,$position+42)}
  $position+=46+$nameLength+$extra+$comment
 }
 if($args.Count -eq 0){$entries|Where-Object{$_.Name -match 'woff2|License|许可|VF'}|ConvertTo-Json;return}
 $fontOutput=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../src/Todo/fonts'));[IO.Directory]::CreateDirectory($fontOutput)|Out-Null
 foreach($requested in $args){
  $entry=@($entries|Where-Object{[IO.Path]::GetFileName($_.Name) -eq $requested})
  if($entry.Count -ne 1){throw "字体文件匹配不唯一：$requested"}
  $entry=$entry[0];$header=Read-FontRange $entry.Offset ($entry.Offset+29)
  $headerLength=30+[BitConverter]::ToUInt16($header,26)+[BitConverter]::ToUInt16($header,28)
  $data=Read-FontRange ($entry.Offset+$headerLength) ($entry.Offset+$headerLength+$entry.Compressed-1)
  $destination=Join-Path $fontOutput ([IO.Path]::GetFileName($entry.Name))
  if($entry.Method -eq 0){[IO.File]::WriteAllBytes($destination,$data)}
  elseif($entry.Method -eq 8){$input=[IO.MemoryStream]::new($data);$inflate=[IO.Compression.DeflateStream]::new($input,[IO.Compression.CompressionMode]::Decompress);$output=[IO.File]::Create($destination);try{$inflate.CopyTo($output)}finally{$output.Dispose();$inflate.Dispose();$input.Dispose()}}
  else{throw '不支持的字体 ZIP 压缩方式'}
  if((Get-Item -LiteralPath $destination).Length -ne $entry.Bytes){throw '字体解压长度不匹配'}
  [pscustomobject]@{file=$requested;bytes=$entry.Bytes;sha256=(Get-FileHash -LiteralPath $destination -Algorithm SHA256).Hash.ToLowerInvariant();source=$fontUri}
 }
}finally{$fontClient.Dispose()}
