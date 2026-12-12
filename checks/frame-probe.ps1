param([ValidateSet('inspect','focus','capture','resize')][string]$Mode='inspect',[string]$OutputPath='')
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Drawing
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
public static class FrameProbe {
 public delegate bool EnumProc(IntPtr window,IntPtr data);
 [StructLayout(LayoutKind.Sequential)]public struct Point {public int X,Y;}
 [StructLayout(LayoutKind.Sequential)]public struct Rect {public int Left,Top,Right,Bottom;}
 [StructLayout(LayoutKind.Sequential)]public struct Mouse {public int X,Y;public uint Data,Flags,Time;public UIntPtr Extra;}
 [StructLayout(LayoutKind.Explicit,Size=40)]public struct Input {[FieldOffset(0)]public uint Type;[FieldOffset(8)]public Mouse Mouse;}
 [DllImport("user32.dll")]public static extern bool EnumWindows(EnumProc callback,IntPtr data);
 [DllImport("user32.dll")]public static extern uint GetWindowThreadProcessId(IntPtr window,out uint pid);
 [DllImport("user32.dll")]public static extern bool GetWindowRect(IntPtr window,out Rect rect);
 [DllImport("user32.dll")]public static extern bool GetClientRect(IntPtr window,out Rect rect);
 [DllImport("user32.dll")]public static extern bool ClientToScreen(IntPtr window,ref Point point);
 [DllImport("user32.dll")]public static extern IntPtr SetThreadDpiAwarenessContext(IntPtr context);
 [DllImport("user32.dll")]public static extern IntPtr SendMessage(IntPtr window,uint message,IntPtr w,IntPtr l);
 [DllImport("user32.dll")]public static extern bool ShowWindow(IntPtr window,int mode);
 [DllImport("user32.dll")]public static extern bool SetForegroundWindow(IntPtr window);
 [DllImport("user32.dll")]public static extern IntPtr GetForegroundWindow();
 [DllImport("user32.dll")]public static extern bool GetCursorPos(out Point point);
 [DllImport("user32.dll")]public static extern bool SetCursorPos(int x,int y);
 [DllImport("user32.dll")]public static extern uint SendInput(uint count,Input[] inputs,int bytes);
 public static IntPtr Find(uint pid){IntPtr found=IntPtr.Zero;EnumWindows((w,d)=>{GetWindowThreadProcessId(w,out uint p);if(p==pid){GetWindowRect(w,out Rect r);if(r.Right-r.Left>200&&r.Bottom-r.Top>200)found=w;}return true;},IntPtr.Zero);return found;}
 public static void Button(uint flags){SendInput(1,new[]{new Input{Mouse=new Mouse{Flags=flags}}},40);}
 public static bool NcCalcKeepsFullClient(IntPtr hwnd){GetWindowRect(hwnd,out Rect r);IntPtr memory=Marshal.AllocHGlobal(16);try{Marshal.StructureToPtr(r,memory,false);SendMessage(hwnd,0x83,IntPtr.Zero,memory);var client=Marshal.PtrToStructure<Rect>(memory);return r.Left==client.Left&&r.Top==client.Top&&r.Right==client.Right&&r.Bottom==client.Bottom;}finally{Marshal.FreeHGlobal(memory);}}
}
'@
$oldDpi=[FrameProbe]::SetThreadDpiAwarenessContext([IntPtr]::new(-4))
$previewPid=[uint32](Get-Content -LiteralPath (Join-Path $PSScriptRoot '..\artifacts\frame-process-id.txt'))
$window=[FrameProbe]::Find($previewPid);if($window -eq [IntPtr]::Zero){throw 'Isolated Todo not found'}
try {
 if($Mode -eq 'focus'){
  [void][FrameProbe]::ShowWindow($window,4);[void][FrameProbe]::SetForegroundWindow($window)
  [void][FrameProbe]::SendMessage($window,0x86,[IntPtr]::new(1),[IntPtr]::Zero)
  [void][FrameProbe]::SendMessage($window,0x85,[IntPtr]::new(1),[IntPtr]::Zero)
  Start-Sleep -Milliseconds 80
 }
 $rect=[FrameProbe+Rect]::new();$client=[FrameProbe+Rect]::new();$origin=[FrameProbe+Point]::new()
 [void][FrameProbe]::GetWindowRect($window,[ref]$rect);[void][FrameProbe]::GetClientRect($window,[ref]$client);[void][FrameProbe]::ClientToScreen($window,[ref]$origin)
 if($Mode -eq 'capture'){
  $bitmap=[Drawing.Bitmap]::new($rect.Right-$rect.Left,$rect.Bottom-$rect.Top);$graphics=[Drawing.Graphics]::FromImage($bitmap)
  try{$graphics.CopyFromScreen($rect.Left,$rect.Top,0,0,$bitmap.Size);$bitmap.Save($OutputPath,[Drawing.Imaging.ImageFormat]::Png)}finally{$graphics.Dispose();$bitmap.Dispose()}
 }
 if($Mode -eq 'resize'){
  $cursor=[FrameProbe+Point]::new();[void][FrameProbe]::GetCursorPos([ref]$cursor);$previous=[FrameProbe]::GetForegroundWindow()
  try{
   # Stay inside the HTML corner handle, away from DWM's transparent outer tip.
   [void][FrameProbe]::SetCursorPos($rect.Right-9,$rect.Bottom-9);$pressedAt=[FrameProbe+Point]::new();[void][FrameProbe]::GetCursorPos([ref]$pressedAt);[FrameProbe]::Button(2);Start-Sleep -Milliseconds 100
   [void][FrameProbe]::SetCursorPos($rect.Right+35,$rect.Bottom+30);Start-Sleep -Milliseconds 100;[FrameProbe]::Button(4);Start-Sleep -Milliseconds 100
   $after=[FrameProbe+Rect]::new();[void][FrameProbe]::GetWindowRect($window,[ref]$after)
   @{resized=($after.Right-$after.Left -gt $rect.Right-$rect.Left -and $after.Bottom-$after.Top -gt $rect.Bottom-$rect.Top);before=@(($rect.Right-$rect.Left),($rect.Bottom-$rect.Top));after=@(($after.Right-$after.Left),($after.Bottom-$after.Top));press=@($pressedAt.X,$pressedAt.Y);expected=@(($rect.Right-9),($rect.Bottom-9))}|ConvertTo-Json -Compress
   exit
  }finally{[FrameProbe]::Button(4);[void][FrameProbe]::SetCursorPos($cursor.X,$cursor.Y);[void][FrameProbe]::SetForegroundWindow($previous)}
 }
 @{left_inset=$origin.X-$rect.Left;top_inset=$origin.Y-$rect.Top;width=$rect.Right-$rect.Left;height=$rect.Bottom-$rect.Top;client_width=$client.Right;client_height=$client.Bottom;false_nccalc_full=[FrameProbe]::NcCalcKeepsFullClient($window)}|ConvertTo-Json -Compress
}finally{[void][FrameProbe]::SetThreadDpiAwarenessContext($oldDpi)}
