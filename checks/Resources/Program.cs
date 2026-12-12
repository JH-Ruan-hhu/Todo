using System.Diagnostics;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Text.Json;
using System.Text.Json.Nodes;
using Microsoft.Web.WebView2.Core;
using TodoApp;
using Windows.Data.Xml.Dom;
using Windows.UI.Notifications;
using Microsoft.Win32;

static class ResourceChecks
{
 const BindingFlags Private=BindingFlags.NonPublic|BindingFlags.Instance;
 static readonly List<string> checks=[];
 static string output="",profile="";
 static bool baseline;
 static int stressCycles=12;
 static MainForm host=null!;
 static CoreWebView2 core=null!;
 static EdgeWindow edge=null!;
 static DateTimeOffset? soakStarted,expectedCompletion;
 static string browserVersion="";
 static volatile bool powerInterrupted;
 static void PowerChanged(object sender,PowerModeChangedEventArgs args){if(args.Mode is PowerModes.Suspend or PowerModes.Resume)powerInterrupted=true;}
 static readonly Stopwatch elapsed=Stopwatch.StartNew();
 static T Field<T>(object value,string name)=>(T)value.GetType().GetField(name,Private)!.GetValue(value)!;
 static void Check(bool ok,string text){if(!ok)throw new Exception(text);checks.Add(text);}
 static async Task<JsonNode?> Eval(string expression)
 {
  var json=JsonNode.Parse(await core.CallDevToolsProtocolMethodAsync("Runtime.evaluate",JsonSerializer.Serialize(new{expression,awaitPromise=true,returnByValue=true})))!;
  if(json["exceptionDetails"] is not null)throw new Exception(json["exceptionDetails"]!.ToJsonString());return json["result"]?["value"];
 }
 static async Task Until(string expression,int ms=15000)
 {
  var watch=Stopwatch.StartNew();while((await Eval(expression))?.GetValue<bool>()!=true){if(watch.ElapsedMilliseconds>ms)throw new TimeoutException(expression);await Task.Delay(30);}
 }
 static Task Invoke(string expression)=>Eval(expression);
 static async Task View(string view)
 {
  await Invoke("document.querySelector('[data-view="+view+"]').click()");await Until("document.querySelector('[data-view="+view+"]').classList.contains('is-active')");await Task.Delay(100);
 }
 static void Seed()
 {
  Directory.CreateDirectory(profile);var rows=new JsonArray();DateTimeOffset now=DateTimeOffset.Now;
  for(int i=0;i<4020;i++)
  {
   string kind=i<2000?"done":i<4000?"trash":"todo";int index=i<2000?i:i<4000?i-2000:i-4000;
   var row=new JsonObject{["id"]=kind+"-"+index,["title"]=(index%5==0?"完整的长标题用于检查不同高度的任务和滚动位置，以及中文显示是否保持一致 ":"资源检查任务 ")+index,["status"]=kind=="done"?"done":"todo",["deleted"]=kind=="trash",["quadrant"]=1,["order"]=index,["created_at"]=now.AddDays(-3).ToString("O"),["updated_at"]=now.ToString("O"),["completed_at"]=kind=="done"?now.AddSeconds(-index).ToString("O"):null,["custom"]="keep"};
   if(index%25==0){row["subtasks_expanded"]=true;row["subtasks"]=new JsonArray(Enumerable.Range(1,3).Select(n=>(JsonNode)new JsonObject{["id"]=kind+"-"+index+"-child-"+n,["title"]="检查长标题与已保存的子任务内容 "+n,["completed"]=n<3,["order"]=n,["due_at"]=now.Date.AddHours(21).ToString("O")}).ToArray());}rows.Add(row);
  }
  File.WriteAllText(Path.Combine(profile,"tasks.json"),new JsonObject{["version"]=2,["custom_root"]="keep",["tasks"]=rows}.ToJsonString());
  var area=Screen.AllScreens.OrderBy(s=>s.WorkingArea.Right).Last().WorkingArea;
  File.WriteAllText(Path.Combine(profile,"settings.json"),JsonSerializer.Serialize(new{view="todo",collapse_mode="desktop",fullscreen_avoid=false,hotkey="Alt+F24",last_briefing_date=DateTime.Today.ToString("yyyy-MM-dd"),window=new{x=area.Right-460,y=area.Top+80,width=440,height=520}}));
 }
 static async Task<object> Snapshot(string phase,bool collect=false)
 {
  if(collect)await core.CallDevToolsProtocolMethodAsync("HeapProfiler.collectGarbage","{}");
  var dom=JsonNode.Parse(await core.CallDevToolsProtocolMethodAsync("Memory.getDOMCounters","{}"));
  var heap=JsonNode.Parse(await core.CallDevToolsProtocolMethodAsync("Runtime.getHeapUsage","{}"));
  var ui=await Eval("({rows:document.querySelectorAll('#list .task').length,fonts:[...document.fonts].filter(f=>f.status==='loaded').map(f=>({family:f.family,weight:f.weight})),resources:performance.getEntriesByType('resource').filter(r=>/woff2|otf/.test(r.name)).map(r=>r.name),scrollTop:document.querySelector('#list').scrollTop})");
  return new{phase,utc=DateTimeOffset.UtcNow,elapsed_seconds=elapsed.Elapsed.TotalSeconds,dom,heap,ui,managed_bytes=GC.GetTotalMemory(collect),memory=Memory()};
 }
 static object Memory()
 {
  var processes=new List<object>();ulong resident=0,commit=0;double cpu=0;
  foreach(var (pid,kind) in core.Environment.GetProcessInfos().Select(p=>((int)p.ProcessId,p.Kind.ToString())).Append((Environment.ProcessId,"host")).Distinct())
   try{using var p=Process.GetProcessById(pid);var info=new Counters{Cb=(uint)Marshal.SizeOf<Counters>()};if(!GetProcessMemoryInfo(p.Handle,ref info,info.Cb))continue;resident+=info.PrivateWorkingSetSize;commit+=info.PrivateUsage;cpu+=p.TotalProcessorTime.TotalMilliseconds;processes.Add(new{pid,kind,resident=info.PrivateWorkingSetSize,commit=info.PrivateUsage,cpu_ms=p.TotalProcessorTime.TotalMilliseconds,handles=p.HandleCount});}catch(ArgumentException){}
  return new{private_resident_bytes=resident,private_commit_bytes=commit,cpu_ms=cpu,processes};
 }
 static readonly List<object> samples=[];
 static void Save(string state,string? error=null)
 {
  var result=new{state,baseline,cycles=stressCycles,version=typeof(MainForm).Assembly.GetName().Version?.ToString(),browser_version=browserVersion,elapsed_seconds=elapsed.Elapsed.TotalSeconds,soak_started=soakStarted,expected_completion=expectedCompletion,pid=Environment.ProcessId,profile,checks,samples,error};
  string file=Path.Combine(output,"status.json");File.WriteAllText(file+".tmp",JsonSerializer.Serialize(result,new JsonSerializerOptions{WriteIndented=true}));File.Move(file+".tmp",file,true);
 }
 static async Task Cycle(int index)
 {
  await View("done");await Invoke("document.querySelector('#list').scrollTop=document.querySelector('#list').scrollHeight");await Task.Delay(80);
  await View("todo");await Invoke("window.todoOpenTrash()");await Until("!!document.querySelector('.todo-trash-heading')");
  await Invoke("document.querySelector('#list').scrollTop=document.querySelector('#list').scrollHeight");await Task.Delay(60);
  await View("todo");
  if(index%3==0){await Invoke("document.querySelector('#settings-btn').click()");await Until("!!document.querySelector('.todo-trash-open')");await core.CallDevToolsProtocolMethodAsync("Input.dispatchKeyEvent","{\"type\":\"keyDown\",\"key\":\"Escape\",\"windowsVirtualKeyCode\":27}");await Task.Delay(50);}
  if(index%10==0){await Invoke("window.__TAURI_INTERNALS__.invoke('set_subtask_done',{id:'todo-0',subtaskId:'todo-0-child-3',completed:"+(index%20==0?"true":"false")+"})");await Invoke("window.__TAURI_INTERNALS__.invoke('rename_subtask',{id:'todo-0',subtaskId:'todo-0-child-3',title:'压力编辑 "+index+"'})");await Invoke("window.__TAURI_INTERNALS__.invoke('delete_subtask',{id:'todo-0',subtaskId:'todo-0-child-3'})");await Invoke("window.__TAURI_INTERNALS__.invoke('restore_subtask',{id:'todo-0',subtaskId:'todo-0-child-3'})");}
 }
 static async Task Run(double duration)
 {
  while(!Field<bool>(host,"ready"))await Task.Delay(20);core=Field<CoreWebView2>(host,"web");edge=Field<EdgeWindow>(host,"edge");
  browserVersion=core.Environment.BrowserVersionString;
  await Until("typeof window.todoCaptureState==='function'&&document.fonts.status==='loaded'");
  ReleaseKeys(host);
  await Invoke("(()=>{const invoke=window.__TAURI_INTERNALS__.invoke;window.__TAURI_INTERNALS__.invoke=(command,args={})=>command==='resume_hotkey'||command==='pause_hotkey'?Promise.resolve(null):invoke(command,args)})()");
  Field<NotifyIcon>(host,"tray").Visible=false;edge.SetHold(true);edge.Reveal(false);
  await View("done");await Task.Delay(300);samples.Add(await Snapshot("done-initial",true));
  if(!baseline)Check((await Eval("document.querySelectorAll('#list .task').length<150"))!.GetValue<bool>(),"Completed list bounds mounted rows for 2000 tasks");
  await Invoke("document.querySelector('#list').scrollTop=document.querySelector('#list').scrollHeight");await Task.Delay(250);
  Check((await Eval("!!document.querySelector('[data-id=done-1999]')"))!.GetValue<bool>(),"The end of the completed list remains reachable");
  if(!baseline)Check((await Eval("document.querySelector('[data-id=done-1999]').getBoundingClientRect().bottom<=document.querySelector('#list').getBoundingClientRect().bottom+2"))!.GetValue<bool>(),"Variable-height measurement keeps the final row fully in view");
  using(var image=File.Create(Path.Combine(output,"completed-bottom.png")))await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,image);
  await Invoke("window.todoOpenTrash()");await Until("!!document.querySelector('.todo-trash-heading')");await Task.Delay(200);samples.Add(await Snapshot("trash-initial",true));
  if(!baseline)Check((await Eval("document.querySelectorAll('#list .task').length<150"))!.GetValue<bool>(),"Recycle bin bounds mounted rows for 2000 tasks");
  for(int i=0;i<stressCycles;i++){await Cycle(i);if(i%10==9)Save("cycling-"+(i+1));}
  await View("done");await Invoke("document.querySelector('#list').scrollTop=0");await Task.Delay(250);samples.Add(await Snapshot("after-"+stressCycles+"-cycles-raw"));samples.Add(await Snapshot("after-"+stressCycles+"-cycles",true));Save("running");
  if(!baseline){
   var fonts=Field<object>(host,"fonts");Check(!(bool)fonts.GetType().GetProperty("IsValueCreated")!.GetValue(fonts)!,"Native MiSans is not loaded until a native menu needs it");
   Check((await Eval("performance.getEntriesByType('resource').filter(r=>/Harmony|\\.otf/.test(r.name)).length===0"))!.GetValue<bool>(),"WebView loads no unused HarmonyOS or native OpenType fonts");
   var first=JsonSerializer.SerializeToNode(samples[0])!;var last=JsonSerializer.SerializeToNode(samples[^1])!;
   Check(last["dom"]!["jsEventListeners"]!.GetValue<int>()<=first["dom"]!["jsEventListeners"]!.GetValue<int>()+80,"Event listeners remain bounded after repeated view and settings cycles");
   Check(last["heap"]!["usedSize"]!.GetValue<double>()<first["heap"]!["usedSize"]!.GetValue<double>()+3*1024*1024,"Collected JavaScript heap does not accumulate old task views");
   int tries=0;host.GetType().GetField("SuspendAttempt",Private)!.SetValue(host,(Func<Task<bool>>)(()=>++tries<3?Task.FromResult(false):core.TrySuspendAsync()));
  }
  await Invoke("window.__resourceEvents=0;chrome.webview.addEventListener('message',e=>{if(e.data.event==='tasks-changed')window.__resourceEvents++})");
  edge.SetHold(false);edge.Hide();for(int n=0;n<250&&!core.IsSuspended;n++)await Task.Delay(20);Check(core.IsSuspended,"Hidden renderer is actually suspended");
  if(!baseline){Check((int)host.GetType().GetProperty("SuspendAttempts",Private)!.GetValue(host)!>=3,"False suspension results are retried with a bounded backoff");host.GetType().GetField("SuspendAttempt",Private)!.SetValue(host,null);}
  for(int i=0;i<20;i++)host.Emit("tasks-changed",null);samples.Add(new{phase="hidden",suspended=core.IsSuspended,memory=Memory()});
  edge.SetHold(true);edge.Reveal(false);await Task.Delay(600);
  if(!baseline)Check((await Eval("window.__resourceEvents<=2"))!.GetValue<bool>(),"Repeated hidden updates are coalesced before waking");
  if(!baseline&&duration<=0){
   for(int i=0;i<40;i++){edge.SetHold(false);edge.Hide();await Task.Delay(20);edge.SetHold(true);edge.Reveal(false);await Task.Delay(20);}await Task.Delay(1500);
   Check(!core.IsSuspended,"Forty rapid hide/reveal cycles leave the visible renderer awake");
   var entered=new TaskCompletionSource<bool>(TaskCreationOptions.RunContinuationsAsynchronously);var release=new TaskCompletionSource<bool>(TaskCreationOptions.RunContinuationsAsynchronously);bool settled=false;
   host.GetType().GetField("SuspendAttempt",Private)!.SetValue(host,(Func<Task<bool>>)(async()=>{entered.TrySetResult(true);await release.Task;bool result=await core.TrySuspendAsync();settled=true;return result;}));
   edge.SetHold(false);edge.Hide();for(int i=0;i<200&&!entered.Task.IsCompleted;i++)await Task.Delay(20);Check(entered.Task.IsCompleted,"A suspension request can be held in flight for the reversal check");
   edge.SetHold(true);edge.Reveal(false);await Task.Delay(50);edge.SetHold(false);edge.Hide();release.SetResult(true);
   for(int i=0;i<40&&!settled;i++)await Task.Delay(20);await Task.Delay(50);
   Check(settled&&core.IsSuspended,"An obsolete suspension completion cannot wake a newer hide request");
   await Task.Delay(1300);Check(core.IsSuspended,"The newest hidden state stays suspended after queued requests finish");
   edge.SetHold(true);edge.Reveal(false);host.GetType().GetField("SuspendAttempt",Private)!.SetValue(host,null);
   await Invoke("window.__TAURI_INTERNALS__.invoke('set_collapse_mode',{mode:'edge'})");
   var work=Screen.FromControl(host).WorkingArea;edge.SetHold(true);host.Location=new Point(work.Right-host.Width,work.Top+80);await Task.Delay(100);
   var pointer=Field<object>(edge,"pointer");bool Available()=>(bool)pointer.GetType().GetProperty("Available")!.GetValue(pointer)!;
   Check(!Available(),"An editing hold releases the unnecessary global pointer hook");
   var watch=Stopwatch.StartNew();edge.SetHold(false);while(!Available()&&watch.ElapsedMilliseconds<100)await Task.Delay(2);
   Check(Available(),"Ending an editing hold promptly restores edge detection without waiting for maintenance");
   edge.SetHold(true);await Invoke("window.__TAURI_INTERNALS__.invoke('set_collapse_mode',{mode:'desktop'})");
  }
  if(duration<=0)return;
  await View("todo");await Task.Delay(200);var retainedStart=JsonSerializer.SerializeToNode(await Snapshot("soak-start-collected",true))!;
  double target=elapsed.Elapsed.TotalSeconds+duration;int cycles=0;double previous=elapsed.Elapsed.TotalSeconds;soakStarted=DateTimeOffset.Now;expectedCompletion=soakStarted.Value.AddSeconds(duration);
  Save("running-24h");
  while(elapsed.Elapsed.TotalSeconds<target)
  {
   edge.SetHold(false);edge.Hide();await Task.Delay(30000);
   if(powerInterrupted)throw new OperationCanceledException("Continuous test interrupted by a system sleep/resume event.");
   if(File.Exists(Path.Combine(output,"cancel.txt")))throw new OperationCanceledException("Continuous test interrupted by cancellation.");
   double now=elapsed.Elapsed.TotalSeconds;if(now-previous>120)throw new Exception("Continuous run interrupted by sleep or process suspension; elapsed wall time is not accepted as pressure-test time.");
   if(!core.IsSuspended)throw new Exception("Periodic hidden suspension failed at cycle "+cycles);
   edge.SetHold(true);edge.Reveal(false);await Cycle(cycles++);
   if(cycles%10==0){samples.Add(await Snapshot("soak-"+cycles));File.AppendAllText(Path.Combine(output,"samples.jsonl"),JsonSerializer.Serialize(samples[^1])+Environment.NewLine);if(samples.Count>12)samples.RemoveRange(0,samples.Count-12);}
   previous=elapsed.Elapsed.TotalSeconds;Save("running-24h");
  }
  samples.Add(await Snapshot("soak-complete-raw"));var retainedEnd=JsonSerializer.SerializeToNode(await Snapshot("soak-complete-collected",true))!;samples.Add(retainedEnd);
  Check(retainedEnd["dom"]!["jsEventListeners"]!.GetValue<int>()<=retainedStart["dom"]!["jsEventListeners"]!.GetValue<int>()+100,"Final collected listener count remains bounded after the full workload");
  Check(retainedEnd["heap"]!["usedSize"]!.GetValue<double>()<=retainedStart["heap"]!["usedSize"]!.GetValue<double>()+3*1024*1024,"Final retained JavaScript heap stays within the 3 MiB growth check");
  Check(retainedEnd["managed_bytes"]!.GetValue<long>()<=retainedStart["managed_bytes"]!.GetValue<long>()+8*1024*1024,"Final retained managed heap stays within the 8 MiB growth check");
 }
 [STAThread]static int Main(string[] args)
 {
  Application.SetHighDpiMode(HighDpiMode.PerMonitorV2);Application.EnableVisualStyles();
  baseline=args.Contains("--baseline");string label=baseline?"baseline":"candidate";double duration=0;
  for(int i=0;i<args.Length-1;i++){if(args[i]=="--output")label=args[++i];else if(args[i]=="--soak-seconds")duration=double.Parse(args[++i],System.Globalization.CultureInfo.InvariantCulture);else if(args[i]=="--cycles")stressCycles=int.Parse(args[++i]);}
  output=Path.GetFullPath(Path.Combine("artifacts/resources-1.3.3",label));profile=Path.Combine(output,"profile");Directory.CreateDirectory(output);Environment.SetEnvironmentVariable("TODO_DATA_DIR",profile);Seed();
  SystemEvents.PowerModeChanged+=PowerChanged;
  AppDomain.CurrentDomain.UnhandledException+=(_,error)=>File.WriteAllText(Path.Combine(output,"fatal.txt"),error.ExceptionObject.ToString());
  Exception? failure=null;bool finished=false;using(host=new MainForm(new DataStore(profile),false))
  {
   host.Text="Todo 资源检查（隔离）";
   host.HandleCreated+=(_,_)=>ReleaseKeys(host);if(host.IsHandleCreated)ReleaseKeys(host);
   host.Shown+=async(_,_)=>{try{await Run(duration);}catch(Exception e){failure=e;}finally{finished=true;host.GetType().GetField("quitting",Private)!.SetValue(host,true);host.Close();}};
   Save("starting");Application.Run(host);
  }
  if(!finished)failure=new Exception("Test window closed before workload completed; run interrupted.");
  host=null!;core=null!;edge=null!;
  if(failure is null&&!baseline&&duration<=0)try{ReleaseChecks();}catch(Exception error){failure=error;}
  SystemEvents.PowerModeChanged-=PowerChanged;
  Save(failure is null?"passed":!finished||failure.Message.Contains("interrupted")?"interrupted":"failed",failure?.ToString());return failure is null?0:1;
 }
 [System.Runtime.CompilerServices.MethodImpl(System.Runtime.CompilerServices.MethodImplOptions.NoInlining)]
 static WeakReference ClosedForm(string data,bool show)
 {
  using var form=new MainForm(new DataStore(data),false);var weak=new WeakReference(form);
  form.HandleCreated+=(_,_)=>ReleaseKeys(form);if(form.IsHandleCreated)ReleaseKeys(form);
  if(show){form.Shown+=async(_,_)=>{while(!Field<bool>(form,"ready"))await Task.Delay(20);form.GetType().GetField("quitting",Private)!.SetValue(form,true);form.Close();};Application.Run(form);}return weak;
 }
 static void ReleaseChecks()
 {
  string cleanup=Path.Combine(output,"cleanup-profile");Directory.CreateDirectory(cleanup);Environment.SetEnvironmentVariable("TODO_DATA_DIR",cleanup);
  File.WriteAllText(Path.Combine(cleanup,"settings.json"),JsonSerializer.Serialize(new{fullscreen_avoid=false,hotkey="Alt+F24",collapse_mode="desktop",last_briefing_date=DateTime.Today.ToString("yyyy-MM-dd")}));
  var references=new List<WeakReference>();for(int i=0;i<8;i++){File.AppendAllText(Path.Combine(output,"release-trace.txt"),"creating "+i+Environment.NewLine);references.Add(ClosedForm(cleanup,i>=4));File.AppendAllText(Path.Combine(output,"release-trace.txt"),"closed "+i+Environment.NewLine);}
  for(int i=0;i<4;i++){Application.DoEvents();Thread.Sleep(100);GC.Collect();GC.WaitForPendingFinalizers();GC.Collect();}
  int retained=references.Count(r=>r.IsAlive);Check(retained<=1,"Closed and never-shown hosts release their .NET object graphs (retained "+retained+" of 8)");
  using var notifications=new WindowsNotifications(cleanup,"Todo.ResourceCheck."+Guid.NewGuid().ToString("N"),Guid.NewGuid());
  try{
   var toastRefs=TrackToasts(notifications);notifications.KeepTasks([]);GC.Collect();GC.WaitForPendingFinalizers();GC.Collect();
   int toastsRetained=toastRefs.Count(r=>r.IsAlive);Check(toastsRetained<=1,"Notification event objects are collectible after release (retained "+toastsRetained+" of 160)");
  }finally{notifications.Dispose();notifications.RemoveDiagnosticRegistration();}
 }
 [System.Runtime.CompilerServices.MethodImpl(System.Runtime.CompilerServices.MethodImplOptions.NoInlining)]
 static List<WeakReference> TrackToasts(WindowsNotifications notifications)
 {
  var references=new List<WeakReference>();var method=notifications.GetType().GetMethod("TrackToast",Private)!;var tracked=(System.Collections.IDictionary)notifications.GetType().GetField("live",Private)!.GetValue(notifications)!;
  for(int i=0;i<160;i++){var xml=new XmlDocument();xml.LoadXml("<toast><visual><binding template='ToastGeneric'><text>Isolated resource check</text></binding></visual></toast>");var toast=new ToastNotification(xml);string id="check-"+i;method.Invoke(notifications,[id,toast]);references.Add(new(tracked[id]));}
  Check(tracked.Count==128,"Retained notification callbacks are capped without posting test notifications");return references;
 }
 [StructLayout(LayoutKind.Sequential)]struct Counters{public uint Cb,PageFaultCount;public ulong PeakWorkingSetSize,WorkingSetSize,QuotaPeakPagedPoolUsage,QuotaPagedPoolUsage,QuotaPeakNonPagedPoolUsage,QuotaNonPagedPoolUsage,PagefileUsage,PeakPagefileUsage,PrivateUsage,PrivateWorkingSetSize,SharedCommitUsage;}
 [DllImport("psapi.dll",SetLastError=true)]static extern bool GetProcessMemoryInfo(IntPtr process,ref Counters info,uint size);
 static void ReleaseKeys(Form form){if(form.IsHandleCreated){UnregisterHotKey(form.Handle,1);UnregisterHotKey(form.Handle,2);}}
 [DllImport("user32.dll")]static extern bool UnregisterHotKey(IntPtr window,int id);
}
