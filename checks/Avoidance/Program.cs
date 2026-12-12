using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Text.Json;
using System.Text.Json.Nodes;
using System.Reflection;
using System.Text;
using TodoApp;

internal static class Program
{
    [DllImport("user32.dll")]static extern IntPtr GetForegroundWindow();
    [DllImport("user32.dll")]static extern uint GetWindowThreadProcessId(IntPtr window,out uint pid);
    [DllImport("shell32.dll")]static extern int SHQueryUserNotificationState(out int state);
    [StructLayout(LayoutKind.Sequential)]struct Rect{public int Left,Top,Right,Bottom;}
    [DllImport("dwmapi.dll")]static extern int DwmGetWindowAttribute(IntPtr window,int attribute,out Rect rect,int bytes);
    [DllImport("user32.dll")]static extern bool GetWindowRect(IntPtr window,out Rect rect);
    [DllImport("user32.dll")]static extern bool IsIconic(IntPtr window);
    [DllImport("user32.dll")]static extern bool IsZoomed(IntPtr window);
    [DllImport("user32.dll")]static extern bool IsWindowVisible(IntPtr window);
    [DllImport("user32.dll",EntryPoint="GetWindowLongW")]static extern int GetWindowLong(IntPtr window,int index);
    [DllImport("user32.dll",CharSet=CharSet.Unicode)]static extern int GetClassName(IntPtr window,StringBuilder name,int length);
    static readonly List<string> checks=[];
    static void Check(bool condition,string description){if(!condition)throw new Exception(description);checks.Add(description);}
    [STAThread]static void Main(string[] args)
    {
        Application.SetHighDpiMode(HighDpiMode.PerMonitorV2);
        bool passed=false;int notificationState=0;
        try{
            Rectangle monitor=new(0,0,1920,1080),normal=new(100,120,1100,720);
            const uint frame=0x00c40000,popup=0x80000000;
            Check(!WindowAvoidance.IsFullscreen(normal,monitor,true,false,false,frame),"Ordinary foreground window permits hover, independent of global busy state");
            Check(!WindowAvoidance.IsFullscreen(monitor,monitor,true,false,true,frame),"Maximized framed app is not fullscreen even with an auto-hidden taskbar");
            Check(WindowAvoidance.IsFullscreen(monitor,monitor,true,false,false,popup),"Borderless foreground fullscreen still blocks automatic opening");
            Check(!WindowAvoidance.IsFullscreen(normal,monitor,true,false,false,frame),"Switching back to an ordinary foreground window clears fullscreen classification");
            Rectangle left=new(-2560,0,2560,1600);
            Check(WindowAvoidance.IsFullscreen(left,left,true,false,false,popup),"Fullscreen classification supports a monitor with negative coordinates");
            Check(!WindowAvoidance.IsFullscreen(new(-100,-100,2200,1300),monitor,true,false,false,frame),"Oversized window spanning monitor edges is not mistaken for fullscreen");
            Check(!WindowAvoidance.IsFullscreen(monitor,monitor,false,false,false,popup)&&!WindowAvoidance.IsFullscreen(monitor,monitor,true,true,false,popup),"Hidden and minimized windows do not suppress hover");

            // This form is never shown: verify the real controller against the
            // user's current foreground/global notification state without UI.
            using var host=new Form{ShowInTaskbar=false,Bounds=new Rectangle(100,100,360,380)};
            _=host.Handle;
            using var edge=new EdgeWindow(host,(_,_)=>{},()=>{});
            SHQueryUserNotificationState(out notificationState);
            var observed=GetForegroundWindow();bool actualFullscreen=false;
            if(observed!=IntPtr.Zero){
                if(DwmGetWindowAttribute(observed,9,out var bounds,Marshal.SizeOf<Rect>())<0)GetWindowRect(observed,out bounds);
                actualFullscreen=WindowAvoidance.IsFullscreen(Rectangle.FromLTRB(bounds.Left,bounds.Top,bounds.Right,bounds.Bottom),Screen.FromHandle(observed).Bounds,IsWindowVisible(observed),IsIconic(observed),IsZoomed(observed),unchecked((uint)GetWindowLong(observed,-16)));
            }
            edge.Configure(JsonNode.Parse("""{"collapse_mode":"desktop","fullscreen_avoid":true,"dnd":false}""")!.AsObject());
            Check(edge.Suppressed==actualFullscreen&&!host.Visible,"Live controller follows foreground fullscreen bounds rather than global busy/presentation state");
            edge.Configure(JsonNode.Parse("""{"collapse_mode":"desktop","fullscreen_avoid":false,"dnd":true}""")!.AsObject());
            Check(edge.Suppressed,"Manual DND remains independent of fullscreen detection");
            edge.Configure(JsonNode.Parse("""{"collapse_mode":"desktop","fullscreen_avoid":false,"dnd":false}""")!.AsObject());
            Check(!edge.Suppressed,"Clearing manual DND releases suppression");
            var foreground=GetForegroundWindow();GetWindowThreadProcessId(foreground,out uint pid);
            if(pid!=0&&pid!=Environment.ProcessId){
                using var process=Process.GetProcessById((int)pid);
                var className=new StringBuilder(128);GetClassName(foreground,className,className.Capacity);
                string nativePath=(string)typeof(EdgeWindow).GetMethod("ProcessPath",BindingFlags.Static|BindingFlags.NonPublic)!.Invoke(null,[(uint)pid])!;
                if(nativePath.Length>0&&className.ToString() is not ("Progman" or "WorkerW" or "Shell_TrayWnd" or "Shell_SecondaryTrayWnd")){
                    edge.Configure(new JsonObject{["collapse_mode"]="desktop",["fullscreen_avoid"]=false,["app_blacklist"]=new JsonArray(Path.GetFileName(nativePath))});
                    if(GetForegroundWindow()==foreground)Check(edge.Suppressed,"Explicit foreground application blacklist remains effective");
                    else checks.Add("Foreground changed during blacklist probe; no assertion made");
                }else checks.Add("Blacklist runtime probe skipped: foreground is desktop/shell or its path is inaccessible");
            }
            passed=true;
        }catch(Exception error){checks.Add("FAIL: "+error);Environment.ExitCode=1;}
        Directory.CreateDirectory(Path.GetDirectoryName(Path.GetFullPath(args[0]))!);
        File.WriteAllText(args[0],JsonSerializer.Serialize(new{passed,notification_state=notificationState,checks},new JsonSerializerOptions{WriteIndented=true}));
        Console.WriteLine(File.ReadAllText(args[0]));
    }
}
