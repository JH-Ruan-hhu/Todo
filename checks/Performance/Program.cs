using System.Diagnostics;
using System.Reflection;
using System.Xml.Linq;
using System.Runtime.InteropServices;
using System.Text.Json;
using System.Text.Json.Nodes;
using Microsoft.Web.WebView2.Core;
using TodoApp;

static class PerformanceCheck
{
 const BindingFlags Hidden=BindingFlags.Instance|BindingFlags.NonPublic;
 static readonly string root=Path.GetFullPath(Path.Combine(AppContext.BaseDirectory,"../../../../../artifacts/performance-"+typeof(MainForm).Assembly.GetName().Version!.ToString(3)));
 static readonly List<string> checks=[];
 static T Field<T>(object o,string key)=>(T)o.GetType().GetField(key,Hidden)!.GetValue(o)!;
 static void Check(bool condition,string name){if(!condition)throw new Exception(name);checks.Add(name);}
 static async Task Until(Func<bool> condition,int timeout=20000){var clock=Stopwatch.StartNew();while(!condition()){if(clock.ElapsedMilliseconds>timeout)throw new TimeoutException();await Task.Delay(10);}}
 [STAThread]static int Main(string[] args)
 {
  Directory.CreateDirectory(root);bool baseline=args.Contains("--baseline");
  if(args.Length>1&&args[0]=="--scheduled-probe"){File.WriteAllText(args[1],JsonSerializer.Serialize(new{pid=Environment.ProcessId,arguments=args}));return 0;}
  if(args.Contains("--startup"))return Startup();
  if(args.Length>2&&args[0]=="--package-memory")return PackageMemory(args[1],args[2]);
  if(args.Length>2&&args[0]=="--inspect-process"){
   int pid=int.Parse(args[1]);using var process=Process.GetProcessById(pid);string executable=process.MainModule!.FileName;
   if(FileVersionInfo.GetVersionInfo(executable).ProductName!="Todo")return 2;
   var first=SnapshotTree(pid);Thread.Sleep(2000);var second=SnapshotTree(pid);
   File.WriteAllText(Path.Combine(root,"package-"+args[2]+".json"),JsonSerializer.Serialize(new{passed=true,executable,version=FileVersionInfo.GetVersionInfo(executable).ProductVersion,first,second},new JsonSerializerOptions{WriteIndented=true}));return 0;
  }
  Application.SetHighDpiMode(HighDpiMode.PerMonitorV2);Application.EnableVisualStyles();
  string profile=Path.Combine(root,baseline?"baseline-profile":"candidate-profile");Directory.CreateDirectory(profile);Environment.SetEnvironmentVariable("TODO_DATA_DIR",profile);
  var work=Screen.AllScreens.OrderBy(s=>s.Bounds.Right).Last().WorkingArea;
  File.WriteAllText(Path.Combine(profile,"settings.json"),JsonSerializer.Serialize(new{view="done",collapse_mode="edge",edge_hide_delay_ms=3000,hotkey="Alt+F24",fullscreen_avoid=false,opacity=40,last_briefing_date=DateTime.Today.ToString("yyyy-MM-dd"),window=new{x=work.Right-420,y=work.Top+80,width=420,height=420},custom_setting="keep"}));
  File.WriteAllText(Path.Combine(profile,"tasks.json"),JsonSerializer.Serialize(new{version=2,custom_document="keep",tasks=Enumerable.Range(1,70).Select(i=>new{id="task-"+i,title="资源与浏览位置检查 "+i,status="done",quadrant=1,deleted=false,order=i,created_at="2026-12-10T09:00:00+08:00",completed_at="2026-12-10T10:00:00+08:00",updated_at="2026-12-10T10:00:00+08:00",custom="keep"})}));
  var watch=Stopwatch.StartNew();var store=new DataStore(profile);using var host=new MainForm(store,false);bool passed=false;object? open=null,hidden=null,resumed=null;double firstMove=0;long initializeMs=0;
  host.Shown+=async(_,_)=>{
   try{
    await Until(()=>Field<bool>(host,"ready"));initializeMs=watch.ElapsedMilliseconds;var web=Field<CoreWebView2>(host,"web");var edge=Field<EdgeWindow>(host,"edge");edge.SetHold(true);edge.Reveal(false);
    for(int i=0;i<100;i++){if(await web.ExecuteScriptAsync("typeof window.todoCaptureState==='function'&&document.fonts.status==='loaded'")=="true")break;await Task.Delay(30);}
    await Until(()=>!Field<bool>(edge,"sliding"));await web.ExecuteScriptAsync("document.querySelector('#list').scrollTop=800");await Task.Delay(2000);
    string layout="JSON.stringify((()=>{const e=document.querySelector('#list'),w=document.querySelector('.window');return{top:e.scrollTop,width:e.clientWidth,height:e.clientHeight,rows:e.querySelectorAll('[data-id]').length,radius:getComputedStyle(w).borderRadius,bg:getComputedStyle(w).backgroundColor}})())";
    string before=await web.ExecuteScriptAsync(layout);open=Snapshot(web,"visible");
    edge.SetHold(false);edge.Hide();await Until(()=>Field<bool>(edge,"tucked")&&!Field<bool>(edge,"sliding"));await Task.Delay(3500);
    hidden=Snapshot(web,"hidden");if(!baseline)Check(web.IsSuspended&&!Field<CoreWebView2Controller>(host,"webController").IsVisible,"Hidden WebView is genuinely suspended and not rendering");
    var oldBounds=host.Bounds;long trigger=Stopwatch.GetTimestamp(),first=0;void Moved(object? a,EventArgs b){if(first==0&&host.Bounds!=oldBounds)first=Stopwatch.GetTimestamp();}
    host.LocationChanged+=Moved;edge.SetHold(true);edge.Reveal(false);await Until(()=>!Field<bool>(edge,"sliding")&&!Field<bool>(edge,"tucked"));host.LocationChanged-=Moved;
    firstMove=first==0?-1:Stopwatch.GetElapsedTime(trigger,first).TotalMilliseconds;
    Check(!web.IsSuspended,"Reveal resumes the same WebView before interaction");Check(await web.ExecuteScriptAsync(layout)==before,"Suspension/resume preserves content, scroll position, dimensions and backdrop CSS");
    Check(firstMove>=0&&firstMove<50,"Controller reveal begins native movement within 50 ms after sleeping (not a physical mouse latency measurement)");
    await Task.Delay(600);resumed=Snapshot(web,"resumed");
    for(int i=0;i<3;i++){edge.SetHold(false);edge.Hide();await Task.Delay(45);edge.SetHold(true);edge.Reveal(false);await Task.Delay(45);}await Until(()=>!Field<bool>(edge,"sliding"));await Task.Delay(1500);
    Check(!web.IsSuspended&&Field<CoreWebView2Controller>(host,"webController").IsVisible,"Rapid hide/reveal cancels pending sleep without suspending an open window");
    await web.ExecuteScriptAsync("document.querySelector('#settings-btn').click()");await Task.Delay(200);
    bool updatePresent=await web.ExecuteScriptAsync("[...document.querySelectorAll('button')].some(b=>b.textContent.includes('安装更新包'))")=="true";
    if(!baseline){Check(!updatePresent,"Settings no longer offers package installation");var tray=Field<NotifyIcon>(host,"tray");Check(!tray.ContextMenuStrip!.Items.Cast<ToolStripItem>().Any(i=>i.Text?.Contains("安装更新包")==true),"Tray no longer offers package installation");}
    Check(store.Get("custom_setting","")=="keep"&&JsonNode.Parse(File.ReadAllText(Path.Combine(profile,"tasks.json")))!["custom_document"]!.GetValue<string>()=="keep","Existing settings and task fields remain intact");
    passed=true;
   }catch(Exception error){checks.Add("FAIL: "+error);}
   finally{typeof(MainForm).GetField("quitting",Hidden)!.SetValue(host,true);host.Close();}
  };
  Application.Run(host);string output=Path.Combine(root,baseline?"baseline.json":"candidate.json");
  var result=new{passed,baseline,initialize_ms=initializeMs,reveal_to_first_native_move_ms=firstMove,metric="Sum of private working set (resident, non-shared) and private commit for host plus WebView2 environment processes; excludes crashpad.",open,hidden,resumed,checks};
  File.WriteAllText(output,JsonSerializer.Serialize(result,new JsonSerializerOptions{WriteIndented=true}));Console.WriteLine(JsonSerializer.Serialize(result));return passed?0:1;
 }
 static int Startup()
 {
  string name="Todo.Check."+Guid.NewGuid().ToString("N"),output=Path.Combine(root,"scheduled-probe.json"),alias=Path.Combine(AppContext.BaseDirectory,"Performance check.exe");
  bool passed=false;try
  {
   if(File.Exists(output))File.Delete(output);
   string executable=Environment.ProcessPath!;string arguments="--scheduled-probe \""+output+"\"";
   AutostartRegistration.Register(executable,true,name,arguments);var status=AutostartRegistration.Read(name);var xml=XDocument.Parse(status.Xml);XNamespace ns=xml.Root!.Name.Namespace;
   Check(status.Enabled&&status.Executable==executable,"Per-user startup registration stores the actual executable");
   Check(xml.Descendants(ns+"LogonTrigger").Single().Element(ns+"Delay")!.Value=="PT15S","Whole process is delayed 15 seconds after user logon");
   File.WriteAllText(Path.Combine(root,"startup-task.xml"),status.Xml);
   Check(xml.Descendants(ns+"LogonType").Single().Value=="InteractiveToken"&&(xml.Descendants(ns+"RunLevel").SingleOrDefault()?.Value??"LeastPrivilege")=="LeastPrivilege","Startup uses the current interactive user without elevation or a saved password");
   AutostartRegistration.RunForCheck(name);var clock=Stopwatch.StartNew();while(!File.Exists(output)&&clock.ElapsedMilliseconds<15000)Thread.Sleep(50);
   Check(File.Exists(output),"Windows Task Scheduler actually launches the registered executable and arguments");
   AutostartRegistration.Register(executable,false,name,arguments);Check(!AutostartRegistration.Read(name).Enabled,"Disabling startup is reflected in the registered task");
   File.Copy(executable,alias,true);AutostartRegistration.Register(alias,true,name,arguments);Check(AutostartRegistration.Read(name).Executable==alias,"Registering a replacement program repairs the startup path");
   AutostartRegistration.Remove(name);Check(!AutostartRegistration.Read(name).Exists,"Removing startup deletes only the diagnostic task");passed=true;
  }
  catch(Exception error){checks.Add("FAIL: "+error);}
  finally{try{AutostartRegistration.Remove(name);}catch{}if(File.Exists(alias))File.Delete(alias);}
  File.WriteAllText(Path.Combine(root,"startup.json"),JsonSerializer.Serialize(new{passed,checks},new JsonSerializerOptions{WriteIndented=true}));return passed?0:1;
 }
 static int PackageMemory(string executable,string label)
 {
  executable=Path.GetFullPath(executable);string profile=Path.Combine(root,"package-"+label);Directory.CreateDirectory(profile);
  File.WriteAllText(Path.Combine(profile,"settings.json"),JsonSerializer.Serialize(new{view="done",collapse_mode="edge",edge_hide_delay_ms=500,hotkey="Alt+F23",fullscreen_avoid=false,opacity=40,last_briefing_date=DateTime.Today.ToString("yyyy-MM-dd"),window=new{x=2100,y=80,width=420,height=420}}));
  File.WriteAllText(Path.Combine(profile,"tasks.json"),JsonSerializer.Serialize(new{version=2,custom_document="keep",tasks=Enumerable.Range(1,70).Select(i=>new{id="task-"+i,title="资源与浏览位置检查 "+i,status="done",quadrant=1,deleted=false,order=i,created_at="2026-12-10T09:00:00+08:00",completed_at="2026-12-10T10:00:00+08:00",updated_at="2026-12-10T10:00:00+08:00",custom="keep"})}));
  var start=new ProcessStartInfo(executable){UseShellExecute=false,CreateNoWindow=true,WindowStyle=ProcessWindowStyle.Hidden,WorkingDirectory=Path.GetDirectoryName(executable)!};start.ArgumentList.Add("--autostart");start.Environment["TODO_DATA_DIR"]=profile;
  using var process=Process.Start(start)!;bool passed=false;object? first=null,second=null;
  try
  {
   Thread.Sleep(7000);Check(!process.HasExited,"Actual packaged application remains running after startup");first=SnapshotTree(process.Id);Thread.Sleep(2000);second=SnapshotTree(process.Id);passed=true;
  }
  catch(Exception error){checks.Add("FAIL: "+error);}
  finally{if(!process.HasExited&&string.Equals(process.MainModule?.FileName,executable,StringComparison.OrdinalIgnoreCase)){process.Kill(true);process.WaitForExit(5000);}}
  File.WriteAllText(Path.Combine(root,"package-"+label+".json"),JsonSerializer.Serialize(new{passed,executable,version=FileVersionInfo.GetVersionInfo(executable).ProductVersion,first,second,checks},new JsonSerializerOptions{WriteIndented=true}));return passed?0:1;
 }
 static object SnapshotTree(int rootPid)
 {
  IntPtr snapshot=CreateToolhelp32Snapshot(2,0);var parents=new Dictionary<int,int>();
  try{var entry=new ProcessEntry{Size=(uint)Marshal.SizeOf<ProcessEntry>()};if(Process32First(snapshot,ref entry))do{parents[(int)entry.Pid]=(int)entry.ParentPid;}while(Process32Next(snapshot,ref entry));}finally{CloseHandle(snapshot);}
  var pids=new HashSet<int>{rootPid};bool added;do{added=false;foreach(var pair in parents)if(pids.Contains(pair.Value)&&pids.Add(pair.Key))added=true;}while(added);
  var rows=new List<object>();ulong privateWs=0,commit=0;double cpu=0;
  foreach(int pid in pids)try{using var p=Process.GetProcessById(pid);var c=new Counters{Cb=(uint)Marshal.SizeOf<Counters>()};if(!GetProcessMemoryInfo(p.Handle,ref c,c.Cb))throw new Exception("Memory counter unavailable");privateWs+=c.PrivateWorkingSetSize;commit+=c.PrivateUsage;cpu+=p.TotalProcessorTime.TotalMilliseconds;rows.Add(new{pid,kind=pid==rootPid?"host":"WebView2",private_working_set_bytes=c.PrivateWorkingSetSize,private_commit_bytes=c.PrivateUsage,cpu_ms=p.TotalProcessorTime.TotalMilliseconds});}catch(ArgumentException){}
  return new{private_working_set_bytes=privateWs,private_commit_bytes=commit,cpu_ms=cpu,processes=rows};
 }
 static object Snapshot(CoreWebView2 web,string phase)
 {
  var processes=new List<object>();ulong privateWs=0,commit=0;double cpu=0;
  var ids=web.Environment.GetProcessInfos().Select(p=>((int)p.ProcessId,p.Kind.ToString())).Append((Environment.ProcessId,"host")).Distinct().ToArray();
  foreach(var (pid,kind) in ids){try{using var p=Process.GetProcessById(pid);var c=new Counters{Cb=(uint)Marshal.SizeOf<Counters>()};Check(GetProcessMemoryInfo(p.Handle,ref c,c.Cb),"Memory counters available: "+kind);privateWs+=c.PrivateWorkingSetSize;commit+=c.PrivateUsage;cpu+=p.TotalProcessorTime.TotalMilliseconds;processes.Add(new{pid,kind,private_working_set_bytes=c.PrivateWorkingSetSize,private_commit_bytes=c.PrivateUsage,cpu_ms=p.TotalProcessorTime.TotalMilliseconds});}catch(ArgumentException){}}
  return new{phase,private_working_set_bytes=privateWs,private_commit_bytes=commit,cpu_ms=cpu,suspended=web.IsSuspended,processes};
 }
 [StructLayout(LayoutKind.Sequential)]struct Counters{public uint Cb,PageFaultCount;public ulong PeakWorkingSetSize,WorkingSetSize,QuotaPeakPagedPoolUsage,QuotaPagedPoolUsage,QuotaPeakNonPagedPoolUsage,QuotaNonPagedPoolUsage,PagefileUsage,PeakPagefileUsage,PrivateUsage,PrivateWorkingSetSize,SharedCommitUsage;}
 [DllImport("psapi.dll",SetLastError=true)]static extern bool GetProcessMemoryInfo(IntPtr process,ref Counters counters,uint bytes);
 [StructLayout(LayoutKind.Sequential,CharSet=CharSet.Unicode)]struct ProcessEntry{public uint Size,Usage,Pid;public UIntPtr Heap;public uint Module,Threads,ParentPid;public int Priority;public uint Flags;[MarshalAs(UnmanagedType.ByValTStr,SizeConst=260)]public string Exe;}
 [DllImport("kernel32.dll")]static extern IntPtr CreateToolhelp32Snapshot(uint flags,uint pid);
 [DllImport("kernel32.dll",EntryPoint="Process32FirstW",CharSet=CharSet.Unicode)]static extern bool Process32First(IntPtr snapshot,ref ProcessEntry entry);
 [DllImport("kernel32.dll",EntryPoint="Process32NextW",CharSet=CharSet.Unicode)]static extern bool Process32Next(IntPtr snapshot,ref ProcessEntry entry);
 [DllImport("kernel32.dll")]static extern bool CloseHandle(IntPtr handle);
}
