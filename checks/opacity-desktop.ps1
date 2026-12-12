param([ValidateSet('backdrop','capture')][string]$Mode='capture',[string]$OutputPath='')
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Windows.Forms,System.Drawing
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
public static class OpacityDesktop {
 public delegate bool EnumProc(IntPtr window,IntPtr data);
 [StructLayout(LayoutKind.Sequential)]public struct Rect {public int Left,Top,Right,Bottom;}
 [DllImport("user32.dll")]public static extern bool EnumWindows(EnumProc fn,IntPtr data);
 [DllImport("user32.dll")]public static extern uint GetWindowThreadProcessId(IntPtr window,out uint pid);
 [DllImport("user32.dll")]public static extern bool GetWindowRect(IntPtr window,out Rect rect);
 [DllImport("user32.dll")]public static extern IntPtr SetThreadDpiAwarenessContext(IntPtr context);
 [DllImport("user32.dll")]public static extern bool SetWindowPos(IntPtr window,IntPtr after,int x,int y,int width,int height,uint flags);
 [DllImport("user32.dll")]public static extern bool ShowWindow(IntPtr window,int command);
 public static IntPtr Find(uint pid){IntPtr found=IntPtr.Zero;EnumWindows((w,d)=>{GetWindowThreadProcessId(w,out uint p);if(p==pid){GetWindowRect(w,out Rect r);if(r.Right-r.Left>200&&r.Bottom-r.Top>200)found=w;}return true;},IntPtr.Zero);return found;}
}
'@
[void][OpacityDesktop]::SetThreadDpiAwarenessContext([IntPtr]::new(-4))
$artifactsPath=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\artifacts'))
if($Mode -eq 'backdrop') {
 $form=[Windows.Forms.Form]::new();$form.Text='Todo opacity check backdrop';$form.FormBorderStyle='None';$form.ShowInTaskbar=$false;$form.StartPosition='Manual';$form.Bounds=[Drawing.Rectangle]::new(1500,250,380,420);$form.BackColor=[Drawing.Color]::FromArgb(240,240,240)
 $timer=[Windows.Forms.Timer]::new();$timer.Interval=100
 $timer.Add_Tick({$colorFile=Join-Path $artifactsPath 'opacity-backdrop-color.txt';if(Test-Path -LiteralPath $colorFile){$colorText=[IO.File]::ReadAllText($colorFile).Trim();if($colorText -match '^#[0-9a-fA-F]{6}$'){$form.BackColor=[Drawing.ColorTranslator]::FromHtml($colorText)}}})
 $timer.Start();try{[Windows.Forms.Application]::Run($form)}finally{$timer.Dispose();$form.Dispose()};exit
}
$previewPid=[uint32](Get-Content -LiteralPath (Join-Path $artifactsPath 'opacity-process-id.txt'))
$window=[OpacityDesktop]::Find($previewPid)
if($window -eq [IntPtr]::Zero){throw 'Isolated Todo not found'}
[void][OpacityDesktop]::ShowWindow($window,4)
[void][OpacityDesktop]::SetWindowPos($window,[IntPtr]::new(-1),1510,270,360,380,0x10)
Start-Sleep -Milliseconds 180
$rect=[OpacityDesktop+Rect]::new();[void][OpacityDesktop]::GetWindowRect($window,[ref]$rect)
$bitmap=[Drawing.Bitmap]::new($rect.Right-$rect.Left,$rect.Bottom-$rect.Top)
$graphics=[Drawing.Graphics]::FromImage($bitmap)
try {
 $graphics.CopyFromScreen($rect.Left,$rect.Top,0,0,$bitmap.Size)
 $bitmap.Save($OutputPath,[Drawing.Imaging.ImageFormat]::Png)
 $pixel=$bitmap.GetPixel(300,300)
 @{r=$pixel.R;g=$pixel.G;b=$pixel.B}|ConvertTo-Json -Compress
} finally {$graphics.Dispose();$bitmap.Dispose()}
