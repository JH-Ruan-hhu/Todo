using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;
using System.Reflection;
using TodoApp;

static class SwitchCheck
{
 const BindingFlags Hidden=BindingFlags.Instance|BindingFlags.NonPublic;
 static string root=Path.GetFullPath(Path.Combine(AppContext.BaseDirectory,"../../../../../artifacts/window-switch-1.2.2"));
 [STAThread]static int Main(string[] args)
 {
  Directory.CreateDirectory(root);
  if(args.Contains("--inventory")){Console.WriteLine(JsonSerializer.Serialize(Inventory(),new JsonSerializerOptions{WriteIndented=true}));return 0;}
  Environment.SetEnvironmentVariable("TODO_DATA_DIR",Path.Combine(root,"profile"));Directory.CreateDirectory(Path.Combine(root,"profile"));
  string profile=Path.Combine(root,"profile");
  Application.SetHighDpiMode(HighDpiMode.PerMonitorV2);Application.EnableVisualStyles();
  var work=Screen.AllScreens.OrderBy(s=>s.Bounds.Right).Last().WorkingArea;
  if(!File.Exists(Path.Combine(profile,"settings.json")))File.WriteAllText(Path.Combine(profile,"settings.json"),JsonSerializer.Serialize(new{hide_from_alt_tab=false,collapse_mode="edge",hotkey="Alt+F24",fullscreen_avoid=false,edge_hide_delay_ms=500,last_briefing_date=DateTime.Today.ToString("yyyy-MM-dd"),window=new{x=work.Right-420,y=work.Top+70,width=420,height=420}}));
  using var host=new MainForm(new DataStore(profile),false);host.Text="Todo 切换检查";
  using var control=new Form{Text="Todo 验证控制",StartPosition=FormStartPosition.Manual,Bounds=new Rectangle(work.Left+120,work.Top+100,430,250),ShowInTaskbar=true};
  var controls=new FlowLayoutPanel{Dock=DockStyle.Fill,FlowDirection=FlowDirection.TopDown,Padding=new Padding(12)};control.Controls.Add(controls);
  void Button(string label,Action action){var button=new Button{Text=label,Width=370,Height=38};button.Click+=(_,_)=>action();controls.Controls.Add(button);}
  Button("显示 Todo",()=>typeof(MainForm).GetMethod("ShowManual",Hidden)!.Invoke(host,null));
  Button("开启 Alt+Tab 隐藏",()=>typeof(MainForm).GetMethod("InvokeCommand",Hidden)!.Invoke(host,["set_hide_from_alt_tab",new JsonObject{["on"]=true}]));
  Button("关闭 Alt+Tab 隐藏",()=>typeof(MainForm).GetMethod("InvokeCommand",Hidden)!.Invoke(host,["set_hide_from_alt_tab",new JsonObject{["on"]=false}]));
  Button("系统激活 Todo",()=>SetForegroundWindow(host.Handle));
  control.FormClosed+=(_,_)=>host.Close();
  typeof(MainForm).GetField("quitting",Hidden)!.SetValue(host,true);
  var events=new List<object>();host.Activated+=(_,_)=>events.Add(new{kind="activated",at=Environment.TickCount64,foreground=GetForegroundWindow().ToInt64()});host.Deactivate+=(_,_)=>events.Add(new{kind="deactivated",at=Environment.TickCount64,foreground=GetForegroundWindow().ToInt64()});
  using var timer=new System.Windows.Forms.Timer{Interval=250};
  timer.Tick+=(_,_)=>{var edge=(EdgeWindow)typeof(MainForm).GetField("edge",Hidden)!.GetValue(host)!;object? Read(string field)=>typeof(EdgeWindow).GetField(field,Hidden)?.GetValue(edge);File.WriteAllText(Path.Combine(root,"state.json"),JsonSerializer.Serialize(new{pid=Environment.ProcessId,handle=host.Handle.ToInt64(),bounds=host.Bounds.ToString(),expanded=edge.ExpandedBounds.ToString(),foreground=GetForegroundWindow().ToInt64(),tucked=Read("tucked"),sliding=Read("sliding"),closing=Read("closing"),manualHeld=Read("manualRevealHeld"),setting=typeof(MainForm).GetField("hideFromAltTab",Hidden)!.GetValue(host),events},new JsonSerializerOptions{WriteIndented=true}));};
  host.Shown+=async(_,_)=>{while(!(bool)typeof(MainForm).GetField("ready",Hidden)!.GetValue(host)!)await Task.Delay(25);await Task.Delay(300);typeof(MainForm).GetMethod("ShowManual",Hidden)!.Invoke(host,null);control.Show();timer.Start();File.WriteAllText(Path.Combine(root,"started.json"),JsonSerializer.Serialize(new{pid=Environment.ProcessId,handle=host.Handle.ToInt64(),windows=Inventory()},new JsonSerializerOptions{WriteIndented=true}));};
  Application.Run(host);return 0;
 }
 static object[] Inventory()
 {
  var rows=new List<object>();
  EnumWindows((h,_)=>{
   GetWindowThreadProcessId(h,out uint pid);string title=Title(h),process="";try{using var p=Process.GetProcessById((int)pid);process=p.ProcessName;}catch{}
   if(process!="Todo"&&process!="WindowSwitch"&&!title.StartsWith("Todo"))return true;
   var children=new List<object>();EnumChildWindows(h,(c,_)=>{GetWindowThreadProcessId(c,out uint cp);children.Add(new{hwnd=c.ToInt64(),pid=cp,title=Title(c),className=Class(c),style=unchecked((uint)GetWindowLong(c,-16)).ToString("x8"),exstyle=unchecked((uint)GetWindowLong(c,-20)).ToString("x8"),visible=IsWindowVisible(c)});return true;},IntPtr.Zero);
   GetWindowRect(h,out var rect);DwmGetWindowAttribute(h,14,out int cloaked,4);
   rows.Add(new{hwnd=h.ToInt64(),pid,process,title,className=Class(h),style=unchecked((uint)GetWindowLong(h,-16)).ToString("x8"),exstyle=unchecked((uint)GetWindowLong(h,-20)).ToString("x8"),visible=IsWindowVisible(h),owner=GetWindow(h,4).ToInt64(),rootOwner=GetAncestor(h,3).ToInt64(),bounds=new[]{rect.Left,rect.Top,rect.Right,rect.Bottom},cloaked,children});return true;
  },IntPtr.Zero);return rows.ToArray();
 }
 static string Title(IntPtr h){var b=new StringBuilder(512);GetWindowText(h,b,b.Capacity);return b.ToString();}
 static string Class(IntPtr h){var b=new StringBuilder(256);GetClassName(h,b,b.Capacity);return b.ToString();}
 delegate bool EnumCallback(IntPtr h,IntPtr data);
 [StructLayout(LayoutKind.Sequential)]struct Rect{public int Left,Top,Right,Bottom;}
 [DllImport("user32.dll")]static extern bool EnumWindows(EnumCallback callback,IntPtr data);
 [DllImport("user32.dll")]static extern bool EnumChildWindows(IntPtr parent,EnumCallback callback,IntPtr data);
 [DllImport("user32.dll")]static extern uint GetWindowThreadProcessId(IntPtr h,out uint pid);
 [DllImport("user32.dll",CharSet=CharSet.Unicode)]static extern int GetWindowText(IntPtr h,StringBuilder text,int count);
 [DllImport("user32.dll",CharSet=CharSet.Unicode)]static extern int GetClassName(IntPtr h,StringBuilder text,int count);
 [DllImport("user32.dll",EntryPoint="GetWindowLongW")]static extern int GetWindowLong(IntPtr h,int index);
 [DllImport("user32.dll")]static extern IntPtr GetWindow(IntPtr h,uint command);
 [DllImport("user32.dll")]static extern IntPtr GetAncestor(IntPtr h,uint command);
 [DllImport("user32.dll")]static extern bool IsWindowVisible(IntPtr h);
 [DllImport("user32.dll")]static extern bool GetWindowRect(IntPtr h,out Rect rect);
 [DllImport("user32.dll")]static extern IntPtr GetForegroundWindow();
 [DllImport("user32.dll")]static extern bool SetForegroundWindow(IntPtr h);
 [DllImport("dwmapi.dll")]static extern int DwmGetWindowAttribute(IntPtr h,int attribute,out int value,int size);
}
