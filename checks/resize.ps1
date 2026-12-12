$ErrorActionPreference='Stop'
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
public static class ResizeProbe {
 public delegate bool EnumProc(IntPtr window,IntPtr data);
 [StructLayout(LayoutKind.Sequential)]public struct Point {public int X,Y;}
 [StructLayout(LayoutKind.Sequential)]public struct Rect {public int Left,Top,Right,Bottom;}
 [StructLayout(LayoutKind.Sequential)]public struct Mouse {public int X,Y;public uint Data,Flags,Time;public UIntPtr Extra;}
 [StructLayout(LayoutKind.Explicit,Size=40)]public struct Input {[FieldOffset(0)]public uint Type;[FieldOffset(8)]public Mouse Mouse;}
 [DllImport("user32.dll")]public static extern bool EnumWindows(EnumProc callback,IntPtr data);
 [DllImport("user32.dll")]public static extern uint GetWindowThreadProcessId(IntPtr window,out uint pid);
 [DllImport("user32.dll")]public static extern bool GetWindowRect(IntPtr window,out Rect rect);
 [DllImport("user32.dll")]public static extern bool GetCursorPos(out Point p);
 [DllImport("user32.dll")]public static extern bool SetCursorPos(int x,int y);
 [DllImport("user32.dll")]public static extern IntPtr GetForegroundWindow();
 [DllImport("user32.dll")]public static extern bool SetForegroundWindow(IntPtr window);
 [DllImport("user32.dll")]public static extern IntPtr SetThreadDpiAwarenessContext(IntPtr context);
 [DllImport("user32.dll")]public static extern uint SendInput(uint count,Input[] data,int size);
 [DllImport("user32.dll")]public static extern bool ShowWindow(IntPtr window,int command);
 public static IntPtr Find(uint pid){IntPtr found=IntPtr.Zero;EnumWindows((w,d)=>{GetWindowThreadProcessId(w,out uint p);if(p==pid){GetWindowRect(w,out Rect r);if(r.Right-r.Left>200&&r.Bottom-r.Top>200)found=w;}return true;},IntPtr.Zero);return found;}
 public static void Button(uint flags){SendInput(1,new[]{new Input{Mouse=new Mouse{Flags=flags}}},40);}
}
'@
$dpiContext=[ResizeProbe]::SetThreadDpiAwarenessContext([IntPtr]::new(-4))
$previewPid=[uint32](Get-Content -LiteralPath (Join-Path $PSScriptRoot '..\artifacts\ui-process-id.txt'))
$window=[ResizeProbe]::Find($previewPid)
if($window -eq [IntPtr]::Zero){throw 'Isolated Todo window not found'}
$before=[ResizeProbe+Rect]::new();[void][ResizeProbe]::GetWindowRect($window,[ref]$before)
$cursor=[ResizeProbe+Point]::new();[void][ResizeProbe]::GetCursorPos([ref]$cursor)
$foreground=[ResizeProbe]::GetForegroundWindow()
try {
 [void][ResizeProbe]::ShowWindow($window,4)
 [void][ResizeProbe]::SetCursorPos($before.Right-2,$before.Bottom-2)
 [ResizeProbe]::Button(2)
 Start-Sleep -Milliseconds 100
 [void][ResizeProbe]::SetCursorPos($before.Right+48,$before.Bottom+38)
 Start-Sleep -Milliseconds 100
 [ResizeProbe]::Button(4)
 Start-Sleep -Milliseconds 200
 $after=[ResizeProbe+Rect]::new();[void][ResizeProbe]::GetWindowRect($window,[ref]$after)
 $result=@{passed=($after.Right-$after.Left -gt $before.Right-$before.Left -and $after.Bottom-$after.Top -gt $before.Bottom-$before.Top);width_before=$before.Right-$before.Left;height_before=$before.Bottom-$before.Top;width_after=$after.Right-$after.Left;height_after=$after.Bottom-$after.Top}
 $result|ConvertTo-Json|Set-Content -LiteralPath (Join-Path $PSScriptRoot '..\artifacts\resize-smoke.json') -Encoding utf8
 $result|ConvertTo-Json
 if(-not $result.passed){throw 'Published Todo did not resize'}
} finally {[ResizeProbe]::Button(4);[void][ResizeProbe]::SetCursorPos($cursor.X,$cursor.Y);[void][ResizeProbe]::SetForegroundWindow($foreground);[void][ResizeProbe]::SetThreadDpiAwarenessContext($dpiContext)}
