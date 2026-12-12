using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Text.Json;
using System.Text.Json.Nodes;
using TodoApp;

class Smoke
{
    [DllImport("user32.dll")]static extern bool SetCursorPos(int x,int y);
    [DllImport("user32.dll")]static extern bool GetCursorPos(out Point p);
    [DllImport("user32.dll")]static extern IntPtr GetForegroundWindow();
    [DllImport("user32.dll")]static extern bool SetForegroundWindow(IntPtr h);
    [StructLayout(LayoutKind.Sequential)]struct MouseInput{public int X,Y;public uint Data,Flags,Time;public UIntPtr Extra;}
    [StructLayout(LayoutKind.Explicit,Size=40)]struct Input{[FieldOffset(0)]public uint Type;[FieldOffset(8)]public MouseInput Mouse;}
    [DllImport("user32.dll")]static extern uint SendInput(uint count,Input[] inputs,int size);
    static void MoveCursor(int x,int y){var b=SystemInformation.VirtualScreen;var input=new Input{Mouse=new MouseInput{X=(int)(((x-b.Left+.5)*65536)/b.Width),Y=(int)(((y-b.Top+.5)*65536)/b.Height),Flags=0x8000|0x4000|0x2000|1}};if(SendInput(1,[input],40)!=1)throw new Exception("Mouse input unavailable");}
    static readonly List<string> checks=[];static readonly List<double> latency=[];
    static void Check(bool value,string name){if(!value)throw new Exception(name);checks.Add(name);}
    static async Task Until(Func<bool> fn,int ms=1500){var w=Stopwatch.StartNew();while(!fn()){if(w.ElapsedMilliseconds>ms)throw new Exception("Timeout");await Task.Delay(1);}}
    class HoverForm:Form{protected override bool ShowWithoutActivation=>true;}
    [STAThread]static void Main(string[] args)
    {
        var output=Path.GetFullPath(args[0]);Directory.CreateDirectory(Path.GetDirectoryName(output)!);
        Application.SetHighDpiMode(HighDpiMode.PerMonitorV2);Application.EnableVisualStyles();
        using var host=new HoverForm{FormBorderStyle=FormBorderStyle.None,ShowInTaskbar=false,StartPosition=FormStartPosition.Manual};
        var area=Screen.AllScreens.OrderBy(s=>s.Bounds.Left).First().WorkingArea;host.Bounds=new Rectangle(area.Left,area.Top+80,360,380);
        host.Shown+=async(_,_)=>{
            GetCursorPos(out var cursor);var previous=GetForegroundWindow();
            try{CheckData(Path.Combine(Path.GetDirectoryName(output)!,"data"));await CheckWindow(host,area);}
            catch(Exception ex){checks.Add("FAIL: "+ex);Environment.ExitCode=1;}
            finally{SetCursorPos(cursor.X,cursor.Y);SetForegroundWindow(previous);File.WriteAllText(output,JsonSerializer.Serialize(new{passed=Environment.ExitCode==0,checks,latency_ms=latency,max_latency_ms=latency.DefaultIfEmpty().Max()},new JsonSerializerOptions{WriteIndented=true}));host.Close();}
        };Application.Run(host);
    }
    static void CheckData(string dir)
    {
        Directory.CreateDirectory(dir);Environment.SetEnvironmentVariable("TODO_DATA_DIR",dir);
        File.WriteAllText(Path.Combine(dir,"tasks.json"),"""{"version":2,"custom_root":7,"tasks":[{"id":"old","title":"原任务","status":"todo","quadrant":1,"created_at":"2026-12-06T09:00:00+08:00","updated_at":"2026-12-06T09:00:00+08:00","deleted":false,"order":1,"custom_task":"保留"}]}""");
        var store=new DataStore(dir);var tasks=new TaskService(store);
        Check(store.Get("edge_reveal_delay_ms",-1)==0&&store.Get("edge_hide_delay_ms",-1)==500&&store.Get("edge_animation_ms",-1)==120,"New edge settings default to 0 / 500 / 120 ms");
        tasks.Invoke("complete_task",new(){["id"]="old"});tasks.Invoke("reopen_task",new(){["id"]="old"});
        tasks.Flush();
        var saved=JsonNode.Parse(File.ReadAllText(Path.Combine(dir,"tasks.json")))!;
        Check(saved["custom_root"]!.GetValue<int>()==7&&saved["tasks"]![0]!["custom_task"]!.GetValue<string>()=="保留","Task changes preserve unknown legacy data");
        Check(saved["tasks"]![0]!["status"]!.GetValue<string>()=="todo"&&File.Exists(Path.Combine(dir,"tasks.json.bak")),"Task completion, reopen and backup save");
        store.Set("browser_state",JsonNode.Parse("""{"view":"done","pages":{"done:all":{"top":580,"id":"old","offset":-12}}}"""));
        Check(new DataStore(dir).Settings["browser_state"]!["pages"]!["done:all"]!["top"]!.GetValue<int>()==580,"Browsing position survives data reload");
    }
    static async Task CheckWindow(Form host,Rectangle area)
    {
        using var edge=new EdgeWindow(host,(name,payload)=>{if(name is "suppression-changed" or "window-hidden")checks.Add(name+": "+JsonSerializer.Serialize(payload));},()=>{});
        using var foreground=new Form{Text="Todo check",ShowInTaskbar=false,StartPosition=FormStartPosition.Manual,Bounds=new Rectangle(area.Left+450,area.Top+100,360,240)};
        foreground.Show();foreground.Activate();SetForegroundWindow(foreground.Handle);
        edge.Configure(JsonNode.Parse("""{"collapse_mode":"edge","fullscreen_avoid":true,"edge_animation_ms":120}""")!.AsObject());
        MoveCursor(area.Left+700,area.Top+550);await Task.Delay(700);
        checks.Add("Initial native state: bounds="+host.Bounds+", expanded="+edge.ExpandedBounds+", suppressed="+edge.Suppressed+", cursor="+Cursor.Position);
        Check(host.Left<area.Left-100,"Window tucks to the desktop edge");
        for(int i=0;i<6;i++){
            MoveCursor(area.Left+700,area.Top+550);edge.Hide();await Task.Delay(140);foreground.Activate();SetForegroundWindow(foreground.Handle);
            int initial=host.Left;var w=Stopwatch.StartNew();MoveCursor(area.Left+1,area.Top+180);await Until(()=>host.Left!=initial);latency.Add(w.Elapsed.TotalMilliseconds);
            Check(GetForegroundWindow()==foreground.Handle,"Hover preserves external input focus "+i);await Task.Delay(130);
            Check(host.Left==area.Left,"Reveal ends at saved position "+i);
        }
        Check(latency.Max()<50,"Mouse to first movement below 50 ms in six samples");
        MoveCursor(area.Left+700,area.Top+550);edge.Hide();await Task.Delay(30);int closing=host.Left;
        MoveCursor(area.Left+1,area.Top+180);await Until(()=>host.Left>closing,100);await Task.Delay(130);
        Check(host.Left==area.Left,"Closing can immediately reverse to reveal");
        MoveCursor(area.Left+700,area.Top+550);
        edge.Configure(JsonNode.Parse("""{"collapse_mode":"edge","fullscreen_avoid":true,"edge_animation_ms":0,"edge_hide_delay_ms":0,"edge_reveal_delay_ms":200}""")!.AsObject());
        await Until(()=>host.Left<area.Left-100);int tucked=host.Left;
        var delayed=Stopwatch.StartNew();MoveCursor(area.Left+1,area.Top+180);
        await Task.Delay(120);Check(host.Left==tucked,"Configured 200 ms reveal delay waits before opening");
        await Until(()=>host.Left==area.Left,250);Check(delayed.Elapsed.TotalMilliseconds>=190&&delayed.Elapsed.TotalMilliseconds<350,"Configured reveal delay and animation-off execute");
        MoveCursor(area.Left+700,area.Top+550);await Until(()=>host.Left==tucked,150);
        Check(true,"Zero hide delay and animation-off tuck immediately");
        edge.Configure(JsonNode.Parse("""{"collapse_mode":"edge","fullscreen_avoid":true,"edge_animation_ms":120}""")!.AsObject());
        foreground.FormBorderStyle=FormBorderStyle.None;foreground.Bounds=Screen.FromControl(host).Bounds;foreground.Activate();SetForegroundWindow(foreground.Handle);
        await Until(()=>edge.Suppressed&&!host.Visible);MoveCursor(area.Left+1,area.Top+180);await Task.Delay(100);
        Check(!host.Visible&&GetForegroundWindow()==foreground.Handle,"Fullscreen blocks hover and hides Todo");
        foreground.Bounds=new Rectangle(area.Left+450,area.Top+100,360,240);await Until(()=>!edge.Suppressed&&host.Visible);
        edge.SetDnd(true);await Until(()=>!host.Visible);Check(edge.Suppressed,"DND suppresses windowed-game hover");
        edge.SetDnd(false);await Until(()=>host.Visible);
        edge.Reveal(false);await Task.Delay(130);Check(edge.HitTest(new Point(host.Right-1,host.Bottom-1))==17,"Bottom-right window resizing remains available");
    }
}
