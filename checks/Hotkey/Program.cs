using System.Diagnostics;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Text.Json;
using System.Text.Json.Nodes;
using Microsoft.Web.WebView2.Core;
using TodoApp;

internal static class HotkeyChecks
{
    const BindingFlags Hidden=BindingFlags.Instance|BindingFlags.NonPublic;
    static readonly List<string> checks=[];
    static readonly List<string> altTabChecks=[];
    static readonly List<object> events=[];
    static string phase="initial";
    static ushort hotkey=0x51;
    static T Field<T>(object owner,string key)=>(T)owner.GetType().GetField(key,Hidden)!.GetValue(owner)!;
    static void Check(bool yes,string name){if(!yes)throw new Exception(name);checks.Add(name);}
    static async Task Until(Func<bool> test,int timeout=5000){var watch=Stopwatch.StartNew();while(!test()){if(watch.ElapsedMilliseconds>timeout)throw new TimeoutException(phase);await Task.Delay(10);}}
    static async Task UntilAsync(Func<Task<bool>> test,int timeout=5000){var watch=Stopwatch.StartNew();while(!await test()){if(watch.ElapsedMilliseconds>timeout)throw new TimeoutException(phase);await Task.Delay(20);}}
    static void AltCheck(bool yes,string name){if(!yes)throw new Exception(name);altTabChecks.Add(name);}
    static async Task Toggle(CoreWebView2 web)
    {
        await web.ExecuteScriptAsync("(()=>{const e=document.querySelector('[role=switch][aria-label=\"在 Alt + Tab 中隐藏\"]');e.scrollIntoView({block:'center'});e.focus()})()");
        foreach(string type in new[]{"keyDown","keyUp"})await web.CallDevToolsProtocolMethodAsync("Input.dispatchKeyEvent",JsonSerializer.Serialize(new{type,key=" ",code="Space",windowsVirtualKeyCode=32}));
    }
    [STAThread]static int Main(string[] args)
    {
        bool baseline=args.Contains("--baseline"),passed=false;
        string root=Path.GetFullPath("artifacts/hotkey-1.2.1"),profile=Path.Combine(root,"profile");Directory.CreateDirectory(profile);
        Environment.SetEnvironmentVariable("TODO_DATA_DIR",profile);
        Application.SetHighDpiMode(HighDpiMode.PerMonitorV2);Application.EnableVisualStyles();
        Rectangle work=Screen.AllScreens.OrderBy(s=>s.Bounds.Right).Last().WorkingArea;
        var originalCursor=Cursor.Position;IntPtr originalForeground=GetForegroundWindow();
        File.WriteAllText(Path.Combine(profile,"settings.json"),JsonSerializer.Serialize(new{view="todo",hotkey="Alt+Q",opacity=40,collapse_mode="edge",edge_reveal_delay_ms=0,edge_hide_delay_ms=500,edge_animation_ms=-1,fullscreen_avoid=false,last_briefing_date=DateTime.Today.ToString("yyyy-MM-dd"),window=new{x=work.Right-420,y=work.Top+90,width=420,height=420}}));
        File.WriteAllText(Path.Combine(profile,"tasks.json"),"""{"version":2,"tasks":[]}""");
        var store=new DataStore(profile);
        using var host=new MainForm(store,false);
        using var other=new Form{Text="Todo hotkey isolated foreground",ShowInTaskbar=false,StartPosition=FormStartPosition.Manual,Bounds=new Rectangle(work.Left+60,work.Top+100,380,300)};
        var messages=new HotkeyMessages();Application.AddMessageFilter(messages);
        Exception? failure=null;
        host.Shown+=async(_,_)=>
        {
            try
            {
                await Until(()=>Field<bool>(host,"ready"),20000);
                var web=Field<CoreWebView2>(host,"web");
                for(int i=0;i<100;i++){if(await web.ExecuteScriptAsync("typeof window.todoCaptureState==='function'")=="true")break;await Task.Delay(20);}
                var edge=Field<EdgeWindow>(host,"edge");
                typeof(EdgeWindow).GetProperty("Trace",Hidden)!.SetValue(edge,(Action<string,object>)((kind,value)=>{if(kind=="start")events.Add(new{phase,kind,data=value,foreground=GetForegroundWindow().ToInt64()});}));
                typeof(MainForm).GetMethod("ShowManual",Hidden)!.Invoke(host,null);await Task.Delay(100);
                if(Field<bool>(host,"hotkeyOk"))checks.Add("Alt+Q registered with the actual Windows hotkey API");
                else
                {
                    Check((bool)typeof(MainForm).GetMethod("TryRegisterKey",Hidden)!.Invoke(host,["Alt+F24",1])!,"Live Todo owns Alt+Q; isolated test registers Alt+F24 without disturbing it");
                    hotkey=0x87;
                }
                void FocusOther(){other.Show();uint current=GetCurrentThreadId(),foreground=GetWindowThreadProcessId(GetForegroundWindow(),out _);bool attached=foreground!=current&&AttachThreadInput(current,foreground,true);try{SetForegroundWindow(other.Handle);other.Activate();}finally{if(attached)AttachThreadInput(current,foreground,false);}}
                FocusOther();
                await Until(()=>GetForegroundWindow()==other.Handle);
                Point outside=new(work.Left+90,work.Top+200),inside=new(edge.ExpandedBounds.Left+100,edge.ExpandedBounds.Top+120),trigger=new(work.Right-1,inside.Y);
                async Task Tuck(){FocusOther();await Until(()=>GetForegroundWindow()==other.Handle);Move(outside);edge.Hide();await Until(()=>Field<bool>(edge,"tucked")&&!Field<bool>(edge,"sliding"));await Task.Delay(40);}
                async Task Hotkey(){int before=messages.Count;KeysDown();await Task.Delay(30);KeysUp();await Until(()=>messages.Count>before);}
                async Task Open(){await Until(()=>!Field<bool>(edge,"sliding")&&!Field<bool>(edge,"tucked")&&host.Bounds==edge.ExpandedBounds);}
                if(!baseline)
                {
                    phase="alt-tab-setting";edge.Reveal(true);await Open();
                    AltCheck(!store.Get("hide_from_alt_tab",false)&&(GetWindowLong(host.Handle,-20)&0x80)==0,"Existing profiles keep their original Alt+Tab visibility by default");
                    IntPtr handle=host.Handle;Rectangle bounds=host.Bounds;string backdrop=edge.BackdropMode;
                    host.Emit("open-settings",null);
                    await UntilAsync(async()=>await web.ExecuteScriptAsync("!!document.querySelector('[role=switch][aria-label=\"在 Alt + Tab 中隐藏\"]')")=="true");
                    await Toggle(web);await Until(()=>store.Get("hide_from_alt_tab",false));
                    await UntilAsync(async()=>await web.ExecuteScriptAsync("document.querySelector('[role=switch][aria-label=\"在 Alt + Tab 中隐藏\"]').getAttribute('aria-checked')==='true'")=="true");
                    AltCheck((GetWindowLong(host.Handle,-20)&0x40080)==0x80,"Settings switch applies WS_EX_TOOLWINDOW and clears WS_EX_APPWINDOW immediately");
                    AltCheck(host.Handle==handle&&host.Bounds==bounds&&Field<CoreWebView2>(host,"web")==web&&edge.BackdropMode==backdrop,"Applying Alt+Tab visibility preserves the HWND, WebView, size and backdrop");
                    AltCheck(new DataStore(profile).Get("hide_from_alt_tab",false),"Alt+Tab setting is saved to the existing settings file");
                    await web.ExecuteScriptAsync("document.querySelector('#settings-back').click()");await Task.Delay(220);
                }
                phase="default-500ms";await Tuck();await Hotkey();
                if(baseline)
                {
                    await Task.Delay(1000);
                    Check(Field<bool>(edge,"tucked"),"Reproduced: Alt+Q opens then re-tucks with the pointer outside");
                    Check(GetForegroundWindow()==host.Handle,"Reproduced while Todo still owns keyboard focus");
                }
                else
                {
                    await Open();await Task.Delay(900);
                    Check(!Field<bool>(edge,"tucked")&&!Field<bool>(edge,"sliding")&&GetForegroundWindow()==host.Handle,"Alt+Q stays fully open beyond the configured hide delay, with keyboard focus");
                    Check(await web.ExecuteScriptAsync("document.activeElement?.tagName==='INPUT' && !document.activeElement.disabled")=="true","Manual reveal focuses the existing new-task input");
                    Move(inside);await Task.Delay(50);Move(outside);await Until(()=>Field<bool>(edge,"tucked")&&!Field<bool>(edge,"sliding"));
                    Check(true,"Pointer entry then exit restores normal edge auto-hide");
                    await Hotkey();await Open();await Task.Delay(50);FocusOther();await Until(()=>Field<bool>(edge,"tucked")&&!Field<bool>(edge,"sliding"));
                    Check(true,"Switching to another application releases the manual reveal hold");
                    phase="hover-no-focus";Move(trigger);await Open();
                    Check(GetForegroundWindow()==other.Handle,"Ordinary edge hover still opens immediately without taking keyboard focus");
                    Move(outside);await Until(()=>Field<bool>(edge,"tucked")&&!Field<bool>(edge,"sliding"));
                    phase="zero-hide-delay";store.Set("edge_hide_delay_ms",JsonValue.Create(0));edge.Configure(store.Settings);await Tuck();await Hotkey();await Open();await Task.Delay(350);
                    Check(!Field<bool>(edge,"tucked")&&!Field<bool>(edge,"sliding"),"Zero hide delay cannot reverse a keyboard-triggered opening");
                    phase="repeat-hotkey";await Hotkey();await Task.Delay(250);
                    Check(host.Bounds==edge.ExpandedBounds&&!Field<bool>(edge,"sliding"),"Repeated Alt+Q preserves the open position");
                    phase="reverse-closing";Move(inside);await Task.Delay(40);Move(outside);await Until(()=>Field<bool>(edge,"sliding")&&Field<bool>(edge,"closing"));await Hotkey();await Open();await Task.Delay(300);
                    Check(!Field<bool>(edge,"tucked")&&host.Bounds==edge.ExpandedBounds,"Alt+Q reverses a closing animation and remains open");
                    phase="explicit-hide";edge.Hide();await Until(()=>Field<bool>(edge,"tucked")&&!Field<bool>(edge,"sliding"));
                    Check(true,"Explicit Hide still works after keyboard reveal");
                    phase="alt-q-message";FocusOther();await Until(()=>GetForegroundWindow()==other.Handle);
                    PostMessage(host.Handle,0x312,new IntPtr(1),new IntPtr((0x51<<16)|1));await Open();await Task.Delay(350);
                    Check(host.Bounds==edge.ExpandedBounds&&!Field<bool>(edge,"sliding"),"Exact Alt+Q WM_HOTKEY payload also remains fully open");
                }
                passed=true;
            }
            catch(Exception error){failure=error;checks.Add("FAIL: "+error);events.Add(new{phase,foreground=GetForegroundWindow().ToInt64(),host=host.Handle.ToInt64(),other=other.Handle.ToInt64(),cursor=Cursor.Position.ToString(),work=work.ToString(),otherBounds=other.Bounds.ToString()});}
            finally{KeysUp();typeof(MainForm).GetField("quitting",Hidden)!.SetValue(host,true);host.Close();}
        };
        try{Application.Run(host);}finally{Application.RemoveMessageFilter(messages);other.Close();Move(originalCursor);if(originalForeground!=IntPtr.Zero)SetForegroundWindow(originalForeground);}
        if(passed&&!baseline)
        {
            using var restored=new MainForm(new DataStore(profile),false);
            restored.Shown+=async(_,_)=>
            {
                try
                {
                    phase="alt-tab-restart";await Until(()=>Field<bool>(restored,"ready"),20000);
                    var web=Field<CoreWebView2>(restored,"web");
                    typeof(MainForm).GetMethod("ShowManual",Hidden)!.Invoke(restored,null);restored.Emit("open-settings",null);
                    await UntilAsync(async()=>await web.ExecuteScriptAsync("document.querySelector('[role=switch][aria-label=\"在 Alt + Tab 中隐藏\"]')?.getAttribute('aria-checked')==='true'")=="true");
                    AltCheck((GetWindowLong(restored.Handle,-20)&0x40080)==0x80,"A real restart restores the hidden Alt+Tab window style and switch state");
                    await Toggle(web);await Until(()=>!Field<bool>(restored,"hideFromAltTab"));
                    AltCheck((GetWindowLong(restored.Handle,-20)&0x80)==0&&!new DataStore(profile).Get("hide_from_alt_tab",true),"Switching off restores the original native style and saves the choice");
                }
                catch(Exception error){failure=error;passed=false;altTabChecks.Add("FAIL: "+error);}
                finally{typeof(MainForm).GetField("quitting",Hidden)!.SetValue(restored,true);restored.Close();}
            };
            try{Application.Run(restored);}finally{Move(originalCursor);if(originalForeground!=IntPtr.Zero)SetForegroundWindow(originalForeground);}
        }
        string output=Path.Combine(root,baseline?"baseline.json":"check.json");
        File.WriteAllText(output,JsonSerializer.Serialize(new{passed,baseline,checks,alt_tab_checks=altTabChecks,events},new JsonSerializerOptions{WriteIndented=true}));
        Console.WriteLine(JsonSerializer.Serialize(new{passed,checks,alt_tab_checks=altTabChecks,output}));return failure is null&&passed?0:1;
    }
    static void KeysDown()=>Input([Key(0x12),Key(hotkey)]);
    static void KeysUp()=>Input([Key(hotkey,true),Key(0x12,true)]);
    static NativeInput Key(ushort key,bool up=false)=>new(){Type=1,Keyboard=new Keyboard{Key=key,Flags=up?2u:0u}};
    static void Move(Point point){Rectangle d=SystemInformation.VirtualScreen;Input([new NativeInput{Mouse=new Mouse{X=(int)((point.X-d.Left+.5)*65536/d.Width),Y=(int)((point.Y-d.Top+.5)*65536/d.Height),Flags=0x8000|0x4000|0x2000|1}}]);}
    static void Input(NativeInput[] values){if(SendInput((uint)values.Length,values,Marshal.SizeOf<NativeInput>())!=values.Length)throw new Exception("Native SendInput failed");}
    sealed class HotkeyMessages:IMessageFilter{public int Count;public bool PreFilterMessage(ref Message m){if(m.Msg==0x312&&m.WParam.ToInt32()==1)Count++;return false;}}
    [StructLayout(LayoutKind.Sequential)]struct Keyboard{public ushort Key,Scan;public uint Flags,Time;public UIntPtr Extra;}
    [StructLayout(LayoutKind.Sequential)]struct Mouse{public int X,Y;public uint Data,Flags,Time;public UIntPtr Extra;}
    [StructLayout(LayoutKind.Explicit,Size=40)]struct NativeInput{[FieldOffset(0)]public uint Type;[FieldOffset(8)]public Mouse Mouse;[FieldOffset(8)]public Keyboard Keyboard;}
    [DllImport("user32.dll")]static extern uint SendInput(uint count,NativeInput[] values,int size);
    [DllImport("user32.dll")]static extern IntPtr GetForegroundWindow();
    [DllImport("user32.dll")]static extern bool SetForegroundWindow(IntPtr window);
    [DllImport("user32.dll")]static extern bool PostMessage(IntPtr window,uint message,IntPtr w,IntPtr l);
    [DllImport("user32.dll")]static extern uint GetWindowThreadProcessId(IntPtr window,out uint pid);
    [DllImport("kernel32.dll")]static extern uint GetCurrentThreadId();
    [DllImport("user32.dll")]static extern bool AttachThreadInput(uint first,uint second,bool attach);
    [DllImport("user32.dll",EntryPoint="GetWindowLongW")]static extern int GetWindowLong(IntPtr window,int index);
}
