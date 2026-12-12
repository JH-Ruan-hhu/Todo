using System.Diagnostics;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Text.Json;
using System.Text.Json.Nodes;
using Microsoft.Web.WebView2.Core;
using TodoApp;

internal static class SubtaskChecks
{
 [DllImport("user32.dll")]static extern IntPtr GetForegroundWindow();
 [DllImport("user32.dll")]static extern bool SetForegroundWindow(IntPtr window);
 const BindingFlags Hidden=BindingFlags.Instance|BindingFlags.NonPublic;
 static readonly List<string> checks=[];
 static readonly string root=Path.GetFullPath("artifacts/subtasks-"+typeof(MainForm).Assembly.GetName().Version!.ToString(3));
 static void Check(bool yes,string name){if(!yes)throw new Exception(name);checks.Add(name);}
 static T Field<T>(object owner,string key)=>(T)owner.GetType().GetField(key,Hidden)!.GetValue(owner)!;
 static async Task Until(Func<Task<bool>> condition,int timeout=6000){var watch=Stopwatch.StartNew();while(!await condition()){if(watch.ElapsedMilliseconds>timeout)throw new TimeoutException("Waiting for UI state");await Task.Delay(20);}}
 static JsonObject TaskRow(string id,string title)=>new(){["id"]=id,["title"]=title,["status"]="todo",["deleted"]=false,["quadrant"]=1,["created_at"]=DateParser.Format(DateTimeOffset.Now),["updated_at"]=DateParser.Format(DateTimeOffset.Now),["order"]=int.TryParse(id,out var n)?n:0,["unknown"]="keep"};
 static void Seed(string dir,bool many=false)
 {
  Directory.CreateDirectory(dir);var rows=new JsonArray(TaskRow("parent","完成毕业论文第二章，这是用于检验小窗口下标题、完成数量和操作按钮布局的长标题"),TaskRow("other","无子任务的普通任务"));
  if(many)for(int i=1;i<=35;i++)rows.Add(TaskRow(i.ToString(),"浏览位置任务 "+i));
  File.WriteAllText(Path.Combine(dir,"tasks.json"),new JsonObject{["version"]=2,["custom_root"]=7,["tasks"]=rows}.ToJsonString());
  var work=Screen.AllScreens.OrderBy(s=>s.WorkingArea.Right).Last().WorkingArea;
  File.WriteAllText(Path.Combine(dir,"settings.json"),JsonSerializer.Serialize(new{view="todo",collapse_mode="desktop",fullscreen_avoid=false,opacity=40,last_briefing_date=DateTime.Today.ToString("yyyy-MM-dd"),window=new{x=work.Right-360,y=work.Top+60,width=360,height=480}}));
 }
 [STAThread]static int Main(string[] args)
 {
  Application.SetHighDpiMode(HighDpiMode.PerMonitorV2);Application.EnableVisualStyles();Directory.CreateDirectory(root);
  bool passed=false;string mode=args.FirstOrDefault()??"backend";
  try{if(mode=="backend")Backend();else if(mode=="layout")Layout();else if(mode=="paste")Paste();else Ui();passed=true;}catch(Exception error){checks.Add("FAIL: "+error);}
  string output=Path.Combine(root,mode+".json");File.WriteAllText(output,JsonSerializer.Serialize(new{passed,checks},new JsonSerializerOptions{WriteIndented=true}));Console.WriteLine(JsonSerializer.Serialize(new{passed,checks,output}));return passed?0:1;
 }
 static void Backend()
 {
  string dir=Path.Combine(root,"backend-profile");Environment.SetEnvironmentVariable("TODO_DATA_DIR",dir);Seed(dir);
  var data=new DataStore(dir);var service=new TaskService(data);
  JsonObject Parent()=>((JsonArray)service.Invoke("list_tasks",new())!).OfType<JsonObject>().Single(row=>row["id"]!.GetValue<string>()=="parent");
  string Add(string title){service.Invoke("create_subtask",new(){["id"]="parent",["title"]=title});return Parent()["subtasks"]!.AsArray().Last()!["id"]!.GetValue<string>();}
  string first=Add("整理现场采样数据"),second=Add("绘制污染物浓度图"),third=Add("修改章节内容");
  try{Add(" ");throw new Exception("Empty accepted");}catch(InvalidOperationException){}
  Check(Parent()["subtasks"]!.AsArray().Count==3,"Empty child is rejected; consecutive creates persist immediately");
  service.Invoke("rename_subtask",new(){["id"]="parent",["subtaskId"]=second,["title"]="修改图表"});
  service.Invoke("set_subtask_done",new(){["id"]="parent",["subtaskId"]=first,["completed"]=true});
  var initial=Parent()["subtasks"]!.DeepClone();
  try{service.Invoke("complete_task",new(){["id"]="parent"});throw new Exception("Missing confirmation accepted");}catch(InvalidOperationException){}
  Check(Parent()["status"]!.GetValue<string>()=="todo","Parent completion requires explicit confirmation for unfinished children");
  service.Invoke("complete_task",new(){["id"]="parent",["confirm_subtasks"]=true});service.Invoke("reopen_task",new(){["id"]="parent"});
  Check(JsonNode.DeepEquals(initial,Parent()["subtasks"]),"Complete/reopen preserves every child state and order");
  service.Invoke("reorder_subtasks",new(){["id"]="parent",["ids"]=new JsonArray(third,first,second)});
  try{service.Invoke("reorder_subtasks",new(){["id"]="other",["ids"]=new JsonArray(first)});throw new Exception("Cross parent accepted");}catch(InvalidOperationException){}
  try{service.Invoke("create_subtask",new(){["id"]=first,["title"]="nested"});throw new Exception("Nested accepted");}catch(InvalidOperationException){}
  Check(Parent()["subtasks"]!.AsArray().Single(n=>n!["id"]!.GetValue<string>()==third)!["order"]!.GetValue<int>()==1,"Order is saved; cross-parent moves and nested children are rejected");
  service.Invoke("delete_subtask",new(){["id"]="parent",["subtaskId"]=first});
  var deleted=Parent()["subtasks"]!.AsArray().Single(n=>n!["id"]!.GetValue<string>()==first)!;
  Check(deleted["undo_until"]!.GetValue<long>()-DateTimeOffset.UtcNow.ToUnixTimeMilliseconds() is >7500 and <=8000,"Child deletion offers an eight-second server-side undo window");
  service.Invoke("restore_subtask",new(){["id"]="parent",["subtaskId"]=first});
  var before=Parent()["subtasks"]!.DeepClone();service.Invoke("delete_task",new(){["id"]="parent"});
  Check(((JsonArray)service.Invoke("list_deleted_tasks",new())!).OfType<JsonObject>().Single()["subtasks"]!.AsArray().Count==3,"Trash retains the entire child collection");
  service.Invoke("restore_task",new(){["id"]="parent"});
  Check(JsonNode.DeepEquals(before,Parent()["subtasks"]),"Restoring a parent restores exact contents, completion states and order");
  var reopened=new TaskService(new DataStore(dir));var saved=((JsonArray)reopened.Invoke("list_tasks",new())!).OfType<JsonObject>().Single(t=>t["id"]!.GetValue<string>()=="parent");
  Check(JsonNode.DeepEquals(before,saved["subtasks"])&&saved["subtasks_expanded"]!.GetValue<bool>()&&saved["unknown"]!.GetValue<string>()=="keep","Restart preserves child state, expansion and unknown task fields");
  Check(JsonNode.Parse(File.ReadAllText(Path.Combine(dir,"tasks.json")))!["custom_root"]!.GetValue<int>()==7,"Unknown legacy document fields remain intact");
  string timed=Add("今天晚上九点打印选调推荐表");
  JsonNode Timed()=>Parent()["subtasks"]!.AsArray().Single(c=>c!["id"]!.GetValue<string>()==timed)!;
  Check(Timed()["title"]!.GetValue<string>()=="打印选调推荐表"&&DateTimeOffset.Parse(Timed()["due_at"]!.GetValue<string>()).Hour==21,"Subtask creation reuses natural-language date parsing and removes the recognized phrase");
  string oldDue=Timed()["due_at"]!.GetValue<string>();service.Invoke("rename_subtask",new(){["id"]="parent",["subtaskId"]=timed,["title"]="打印并检查推荐表"});
  Check(Timed()["due_at"]!.GetValue<string>()==oldDue,"Editing ordinary child text preserves its existing time");
  service.Invoke("rename_subtask",new(){["id"]="parent",["subtaskId"]=timed,["title"]="明天上午十点前提交推荐表"});
  Check(Timed()["title"]!.GetValue<string>()=="提交推荐表"&&DateTimeOffset.Parse(Timed()["due_at"]!.GetValue<string>()).Hour==10,"Editing a child can change its recognized time and consumes the deadline suffix");
  string overdue=Add("今天凌晨零点检查材料");string? notice=null;service.CheckReminders((id,_)=>{notice=id;return true;});
  Check(notice is not null&&service.NotificationTarget(notice)==("parent",overdue)&&service.NotificationTaskIds.Contains(notice),"Overdue child reminders resolve to the parent and the exact child");
  service.Invoke("set_subtask_done",new(){["id"]="parent",["subtaskId"]=overdue,["completed"]=true});Check(!service.NotificationTaskIds.Contains(notice!),"Completing a child removes its notification retention");
 }
 static CoreWebView2? web;
 static async Task<JsonNode?> Eval(string code)
 {
  var response=JsonNode.Parse(await web!.CallDevToolsProtocolMethodAsync("Runtime.evaluate",JsonSerializer.Serialize(new{expression=code,awaitPromise=true,returnByValue=true})))!;
  if(response["exceptionDetails"] is not null)throw new Exception(response["exceptionDetails"]!.ToJsonString());return response["result"]?["value"];
 }
 static async Task Click(string selector,int count=1)
 {
  var rect=await Eval("(()=>{const e=document.querySelector("+JsonSerializer.Serialize(selector)+");if(!e)return null;e.scrollIntoView({block:'nearest'});const r=e.getBoundingClientRect();window.__lastClick={selector:"+JsonSerializer.Serialize(selector)+",x:r.x+r.width/2,y:r.y+r.height/2,hit:document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.outerHTML.slice(0,160),width:innerWidth,height:innerHeight,dpr:devicePixelRatio};return{x:r.x+r.width/2,y:r.y+r.height/2}})()");if(rect is null)throw new Exception("Missing click target: "+selector);double x=rect["x"]!.GetValue<double>(),y=rect["y"]!.GetValue<double>();
  await Mouse("mouseMoved",x,y);await Task.Delay(30);
  // A page can still be entering after its DOM exists. Re-observe the target
  // after hovering instead of clicking its earlier animation coordinates.
  for(int stable=0,attempt=0;attempt<30&&stable<2;attempt++){
   var next=await Eval("(()=>{const e=document.querySelector("+JsonSerializer.Serialize(selector)+");if(!e)return null;const r=e.getBoundingClientRect();const x=r.x+r.width/2,y=r.y+r.height/2;return{x,y,hit:e.contains(document.elementFromPoint(x,y))}})()");
   if(next is null)throw new Exception("Click target disappeared: "+selector);double nx=next["x"]!.GetValue<double>(),ny=next["y"]!.GetValue<double>();stable=Math.Abs(nx-x)<.1&&Math.Abs(ny-y)<.1&&next["hit"]!.GetValue<bool>()?stable+1:0;x=nx;y=ny;await Task.Delay(16);
  }
  await Mouse("mousePressed",x,y,"left",1,count);await Mouse("mouseReleased",x,y,"left",0,count);
 }
 static Task Mouse(string type,double x,double y,string button="none",int buttons=0,int clickCount=0)=>web!.CallDevToolsProtocolMethodAsync("Input.dispatchMouseEvent",JsonSerializer.Serialize(new{type,x,y,button,buttons,clickCount}));
 static async Task Key(string key,int code,int modifiers=0){await web!.CallDevToolsProtocolMethodAsync("Input.dispatchKeyEvent",JsonSerializer.Serialize(new{type="keyDown",key,windowsVirtualKeyCode=code,modifiers}));await web.CallDevToolsProtocolMethodAsync("Input.dispatchKeyEvent",JsonSerializer.Serialize(new{type="keyUp",key,windowsVirtualKeyCode=code,modifiers}));}
 static Task Type(string text)=>web!.CallDevToolsProtocolMethodAsync("Input.insertText",JsonSerializer.Serialize(new{text}));
 static async Task<int> Count()=> (await Eval("document.querySelectorAll('[data-id=parent] .todo-subtask').length"))!.GetValue<int>();
 static void Paste()
 {
  string profile=Path.Combine(root,"paste-profile-"+Guid.NewGuid().ToString("N"));
  Environment.SetEnvironmentVariable("TODO_DATA_DIR",profile);Seed(profile);
  var store=new DataStore(profile);
  new TaskService(store).Invoke("create_subtask",new(){["id"]="parent",["title"]="明天上午九点核对会议记录并整理需要补充的所有附件和修改说明"});
  using var host=new MainForm(store,false);Exception? failure=null;
  host.Shown+=async(_,_)=>{try{
   await Until(()=>Task.FromResult(Field<bool>(host,"ready")),30000);
   web=Field<CoreWebView2>(host,"web");
   await Until(async()=>(await Eval("!!document.querySelector('[data-id=parent]')"))!.GetValue<bool>(),15000);
   var result=await Eval("""
    (async()=>{
      const bridge=window.__TAURI_INTERNALS__,original=bridge.invoke.bind(bridge),calls=[];
      bridge.invoke=(name,...args)=>{calls.push(name);return original(name,...args)};
      await document.fonts.ready;
      for(const selector of ['body','#new-task','.todo-subtask-title']){
        const family=getComputedStyle(document.querySelector(selector)).fontFamily;
        if(!family.includes('Microsoft YaHei UI')||document.fonts.size!==0)
          throw Error('Expected Windows fonts on '+selector+': '+family);
      }
      if(performance.getEntriesByType('resource').some(r=>/\.(woff2?|otf|ttf)/i.test(r.name)))
        throw Error('Unexpected font download');
      function childLayout(row){
        const originalWidth=row.style.width;
        try {
          return [248,320,414].map(width=>{
            row.style.width=width+'px';
            const rect=selector=>row.querySelector(selector).getBoundingClientRect();
            const panel=rect('.todo-subtasks'),copy=rect('.todo-subtask-copy');
            const footer=rect('.todo-subtask-footer'),due=row.querySelector('.task__due');
            const right=row.getBoundingClientRect().right-parseFloat(getComputedStyle(row).paddingRight);
            if(!row.querySelector('.todo-subtask-time')||copy.width<100||Math.abs(panel.right-right)>1||
               row.scrollWidth>row.clientWidth+1||panel.top<rect('.task__body').bottom-1||
               (due&&panel.top<due.getBoundingClientRect().bottom-1))
              throw Error('Child layout clipped or overlapping at '+width+'px: '+row.outerHTML.slice(0,350));
            return [copy.width,copy.height,footer.width];
          });
        } finally {row.style.width=originalWidth;}
      }
      const before=childLayout(document.querySelector('[data-id=parent]'));
      const sibling=document.querySelector('[data-id=other]');
      const title=document.querySelector('[data-id=parent] .task__title');
      title.dispatchEvent(new MouseEvent('dblclick',{bubbles:true}));
      const editor=title.querySelector('input.rename');
      if(!editor) throw Error('Could not open title editor');
      editor.value='明天上午十点校对摘要';
      editor.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}));
      for(let i=0;i<150 && editor.isConnected;i++)await new Promise(r=>setTimeout(r,20));
      await new Promise(r=>setTimeout(r,550)); // Cover the former delayed scan.
      const edited=document.querySelector('[data-id=parent]');
      if(edited.querySelector('.task__title')?.textContent!=='校对摘要'||!edited.querySelector('.task__due')||
         sibling!==document.querySelector('[data-id=other]')||
         calls.filter(name=>name==='rename_task').length!==1||
         calls.some(name=>['set_due_task','scan_due','list_tasks','list_upcoming'].includes(name)))
        throw Error('Single title/time edit refreshed other rows: '+JSON.stringify(calls));
      const timed=childLayout(edited);
      edited.querySelector('.task__due-clear').click();
      for(let i=0;i<150 && edited.isConnected;i++)await new Promise(r=>setTimeout(r,20));
      const cleared=document.querySelector('[data-id=parent]');
      const after=childLayout(cleared);
      if(cleared.querySelector('.task__due')||JSON.stringify(before)!==JSON.stringify(timed)||
         JSON.stringify(before)!==JSON.stringify(after))
        throw Error('Parent reminder changed child layout: '+JSON.stringify({before,timed,after}));
      const input=document.querySelector('#new-task');
      const text='1. 明天上午十点交报告\n- 检查图表';
      async function paste(button){
        const data=new DataTransfer();data.setData('text/plain',text);
        input.dispatchEvent(new ClipboardEvent('paste',{clipboardData:data,bubbles:true,cancelable:true}));
        const d=document.querySelector('dialog.todo-paste');
        if(!d?.open)throw Error('Missing dialog for button '+button);
        d.querySelector('input').value='Review';
        d.querySelectorAll('button')[button].click();
        for(let i=0;i<150 && d.open;i++)await new Promise(r=>setTimeout(r,20));
        if(d.open)throw Error('Dialog still open '+d.textContent);
      }
      await paste(3);await paste(0);await paste(1);await paste(2);
      await new Promise(r=>setTimeout(r,550));
      if(calls.some(name=>['scan_due','list_upcoming'].includes(name))) throw Error('Extra scan after paste');
      const rows=await original('list_tasks');
      return {timed,writes:calls.filter(s=>s==='create_batch').length,lists:calls.filter(s=>s==='list_tasks').length,
        total:rows.length,children:rows.find(r=>r.title==='Review')?.subtasks.length,
        timestamp:!!rows.find(r=>r.title==='交报告')?.due_at,raw:rows.some(r=>r.title===text)};
    })()
    """);
   Check(result!["timed"]!.AsArray().Count==3,"Subtask width, wrapping and footer unchanged before, during and after a parent reminder: "+result["timed"]!.ToJsonString());
   Check(result["writes"]!.GetValue<int>()==3 && result["lists"]!.GetValue<int>()==0,"Single title/time edit, preserved sibling DOM, three paste actions and zero list re-fetches");
   Check(result["total"]!.GetValue<int>()==6 && result["children"]!.GetValue<int>()==2 &&
       result["timestamp"]!.GetValue<bool>() && result["raw"]!.GetValue<bool>(),"All paste choices persist the expected rows and time");
  }catch(Exception error){failure=error;}finally{host.GetType().GetField("quitting",Hidden)!.SetValue(host,true);host.Close();}};
  Application.Run(host);if(failure is not null)throw failure;
  var saved=JsonNode.Parse(File.ReadAllText(Path.Combine(profile,"tasks.json")))!;
  Check(saved["tasks"]!.AsArray().Count==6,"Clean exit checkpoints all rows");
 }
 static void Layout()
 {
  string profile=Path.Combine(root,"layout-profile");Environment.SetEnvironmentVariable("TODO_DATA_DIR",profile);Seed(profile);
  var store=new DataStore(profile);var service=new TaskService(store);service.Invoke("rename_task",new(){["id"]="other",["title"]="让杰哥去找工位找一找，确认周围可用的空位后再回复我"});
  service.Invoke("set_due_task",new(){["id"]="other",["dueAt"]=DateParser.Format(DateTimeOffset.Now.Date.AddHours(12))});
  service.Invoke("create_subtask",new(){["id"]="parent",["title"]="今天晚上九点打印选调推荐表，并检查所有需要提交的材料是否齐全"});
  using var host=new MainForm(store,false);Exception? failure=null;
  host.Shown+=async(_,_)=>{try{
   await Until(()=>Task.FromResult(Field<bool>(host,"ready")),20000);web=Field<CoreWebView2>(host,"web");
   await Until(async()=>(await Eval("!!document.querySelector('.todo-subtask-time')&&document.fonts.status==='loaded'"))!.GetValue<bool>());
   host.GetType().GetMethod("ShowManual",Hidden)!.Invoke(host,null);host.Size=new Size((int)(320*host.DeviceDpi/96.0),(int)(520*host.DeviceDpi/96.0));await Task.Delay(250);
   await Eval("document.querySelector('#list').scrollTop=0");
   Check((await Eval("(()=>{const r=document.querySelector('[data-id=other]'),t=r.querySelector('.task__title'),d=r.querySelector('.task__due'),b=t.getBoundingClientRect(),c=d.getBoundingClientRect();return t.scrollWidth<=t.clientWidth+1&&b.right<=c.left+1&&b.height>parseFloat(getComputedStyle(t).lineHeight)&&r.scrollWidth<=r.clientWidth+1})()"))!.GetValue<bool>(),"The reported main title wraps completely beside its due time without overlap");
   using var capture=File.Create(Path.Combine(root,"complete-titles-with-dates.png"));await web.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,capture);
   string childId=(await Eval("document.querySelector('[data-id=parent] .todo-subtask').dataset.subtaskId"))!.GetValue<string>();
   await Click("[data-id=parent] .todo-child-toggle");await Click("[data-view=done]");
   await Until(async()=>(await Eval("document.querySelector('[data-view=done]').classList.contains('is-active')&&!document.querySelector('.task')"))!.GetValue<bool>());
   host.GetType().GetMethod("OpenNotificationTask",Hidden)!.Invoke(host,["subtask:parent:"+Uri.EscapeDataString(childId)]);
   await Until(async()=>(await Eval("document.querySelector('[data-view=todo]').classList.contains('is-active')&&document.activeElement?.classList.contains('todo-subtask-title')===true"))!.GetValue<bool>());
   Check((await Eval("document.activeElement.closest('.todo-subtask').dataset.subtaskId"))!.GetValue<string>()==childId,"Notification activation expands the correct parent and focuses the exact child through the native bridge");
  }catch(Exception error){failure=error;}finally{host.GetType().GetField("quitting",Hidden)!.SetValue(host,true);host.Close();}};
  Application.Run(host);if(failure is not null)throw failure;
 }
 static void Ui()
 {
  string profile=Path.Combine(root,"ui-profile");Environment.SetEnvironmentVariable("TODO_DATA_DIR",profile);Seed(profile,true);
  IntPtr previousForeground=GetForegroundWindow();
  Exception? failure=null;double savedScroll=0;
  for(int launch=0;launch<2;launch++)
  {
   using var host=new MainForm(new DataStore(profile),false);int stage=launch;
   host.Shown+=async(_,_)=>
   {
    try
    {
     await Until(()=>Task.FromResult(Field<bool>(host,"ready")),20000);web=Field<CoreWebView2>(host,"web");
     await Until(async()=>await Eval("typeof window.todoCaptureState==='function'&&document.fonts.status==='loaded'") is JsonValue v&&v.TryGetValue<bool>(out var ready)&&ready);
     host.GetType().GetMethod("ShowManual",Hidden)!.Invoke(host,null);await Task.Delay(100);
     await Until(async()=> (await Eval("document.querySelector('#tabs')?.classList.contains('is-ready')??document.querySelector('.segmented')?.classList.contains('is-ready')??false"))!.GetValue<bool>());
     if(stage==1)
     {
      Check((await Eval("document.querySelector('[data-id=parent] .todo-child-toggle').getAttribute('aria-expanded')"))!.GetValue<string>()=="true","Restart restores each parent's expanded state");
      Check(Math.Abs((await Eval("document.querySelector('#list').scrollTop"))!.GetValue<double>()-savedScroll)<3,"Restart restores the previous list browsing position");
      Check(await Count()==3,"Restart restores all child rows");return;
     }
     await Eval("window.__clickProbe=[];window.__focusProbe=[];window.__bridgeProbe=[];chrome.webview.addEventListener('message',e=>window.__bridgeProbe.push({id:e.data.id,event:e.data.event,error:e.data.error,rows:e.data.result?.length}));for(const type of ['focusin','focusout'])document.addEventListener(type,e=>window.__focusProbe.push({type,target:e.target.className,related:e.relatedTarget?.className}),true);document.addEventListener('click',e=>window.__clickProbe.push({x:e.clientX,y:e.clientY,tag:e.target.tagName,button:e.target.closest('button')?.getAttribute('aria-label'),className:e.target.getAttribute('class')}),true)");
     Check((await Eval("document.querySelector('[type=search]')===null"))!.GetValue<bool>(),"No global search or search entry is added");
     var heights=await Eval("(()=>{const r=document.querySelector('[data-id=other]'),c=r.cloneNode(true);c.querySelector('.todo-add-child').remove();r.after(c);const result=[r.offsetHeight,c.offsetHeight];c.remove();return result})()");
     Check(heights![0]!.GetValue<int>()==heights[1]!.GetValue<int>(),"A task without children retains its original row height: "+heights.ToJsonString());
     await Click("[data-id=parent] > .todo-add-child");
     await Until(async()=> (await Eval("document.activeElement?.classList.contains('todo-subtask-input')"))!.GetValue<bool>());
     var edge=Field<EdgeWindow>(host,"edge");await Until(()=>Task.FromResult(Field<bool>(edge,"held")));
     await Eval("window.__TAURI_INTERNALS__.invoke('set_collapse_mode',{mode:'edge'})");await Task.Delay(650);
     Check(!Field<bool>(edge,"tucked")&&Field<bool>(edge,"held"),"Subtask input pauses real edge hiding");
     await Eval("window.__TAURI_INTERNALS__.invoke('set_collapse_mode',{mode:'desktop'})");
     foreach(string title in new[]{"整理现场采样数据","绘制污染物浓度图","分析沉积物氮素分布"}){int count=await Count();await Type(title);await Key("Enter",13);await Until(async()=>await Count()==count+1);}
     await Key("Enter",13);Check(await Count()==3,"Empty Enter does not create a child");await Type("取消的草稿");await Key("Escape",27);
     await Until(async()=> (await Eval("document.querySelector('.todo-subtask-input')===null"))!.GetValue<bool>());
     Check(await Count()==3&&!Field<bool>(edge,"held"),"Esc discards only the current input and restores edge hiding");
     await Click("[data-id=parent] .todo-subtask:nth-child(2) .todo-subtask-title",2);await Key("a",65,2);await Type("临时编辑");await Key("Escape",27);
     Check((await Eval("document.querySelector('[data-id=parent] .todo-subtask:nth-child(2) .todo-subtask-title').textContent"))!.GetValue<string>()=="绘制污染物浓度图","Esc cancels inline edits");
     await Click("[data-id=parent] .todo-subtask:nth-child(2) .todo-subtask-title",2);await Key("a",65,2);await Type("绘制更新后的浓度图");await Key("Enter",13);
     await Until(async()=> (await Eval("document.querySelector('[data-id=parent] .todo-subtask:nth-child(2) .todo-subtask-title')?.textContent==='绘制更新后的浓度图'"))!.GetValue<bool>());
     Check(true,"Double-click edit and Enter save update the child in place");
     await Click("[data-id=parent] .todo-subtask:nth-child(1) input");await Click("[data-id=parent] .todo-subtask:nth-child(2) input");
     await Until(async()=> (await Eval("document.querySelector('[data-id=parent] .todo-child-count').textContent==='2/3'"))!.GetValue<bool>());
     Check((await Eval("document.querySelector('[data-id=parent] .todo-subtask:first-child').classList.contains('is-child-done')"))!.GetValue<bool>(),"Independent completion updates the count without reordering rows");
     await Click("[data-id=parent] > .task__check");await Until(async()=> (await Eval("!!document.querySelector('dialog[open]')"))!.GetValue<bool>());
     Check((await Eval("document.querySelector('dialog p').textContent"))!.GetValue<string>().Contains("1 项子任务"),"Parent completion confirms the exact number unfinished");await Click("dialog[open] button:first-child");
     await Click("[data-id=parent] .todo-subtask:nth-child(3) input");
     await Until(async()=> (await Eval("!!document.querySelector('.todo-subtask-feedback button')"))!.GetValue<bool>());
     Check((await Eval("document.querySelector('[data-id=parent]')!==null"))!.GetValue<bool>(),"Completing all children offers an action and does not auto-complete the parent");
     await Click("[data-id=parent] .todo-subtask:nth-child(3) input");await Click("[data-id=parent] .todo-subtask:first-child .todo-subtask-delete");
     await Until(async()=>await Count()==2);await Click("#toast-undo");await Until(async()=>await Count()==3);Check(true,"Delete and eight-second undo restore the child row and status");
     var drag=await Eval("(()=>{const r=[...document.querySelectorAll('[data-id=parent] .todo-subtask')];return{before:r.map(e=>e.dataset.subtaskId),grip:(()=>{const b=r[0].querySelector('.todo-subtask-grip').getBoundingClientRect();return{x:b.x+b.width/2,y:b.y+b.height/2}})(),end:r[2].getBoundingClientRect().bottom+1}})()");
     double x=drag!["grip"]!["x"]!.GetValue<double>(),y=drag["grip"]!["y"]!.GetValue<double>();await Mouse("mouseMoved",x,y);await Mouse("mousePressed",x,y,"left",1,1);await Mouse("mouseMoved",x,drag["end"]!.GetValue<double>(),"none",1);await Task.Delay(80);await Mouse("mouseReleased",x,drag["end"]!.GetValue<double>(),"left",0,1);await Task.Delay(100);
     string moved=(await Eval("document.querySelector('[data-id=parent] .todo-subtask:last-child').dataset.subtaskId"))!.GetValue<string>();
     Check(moved==drag["before"]![0]!.GetValue<string>(),"Actual pointer drag reorders children within their parent");
     await Click("[data-id=parent] .todo-child-toggle");await Until(async()=> (await Eval("!document.querySelector('[data-id=parent] .todo-subtasks')"))!.GetValue<bool>());Check(true,"Collapse removes the detailed area while retaining the count");
     await Click("[data-id=parent] .todo-child-toggle");await Until(async()=>await Count()==3);
     var otherRect=await Eval("(()=>{const e=document.querySelector('[data-id=other]');e.scrollIntoView({block:'nearest'});const r=e.getBoundingClientRect();return{x:r.x+80,y:r.y+r.height/2}})()");
     await Mouse("mousePressed",otherRect!["x"]!.GetValue<double>(),otherRect["y"]!.GetValue<double>(),"right",2,1);await Mouse("mouseReleased",otherRect["x"]!.GetValue<double>(),otherRect["y"]!.GetValue<double>(),"right",0,1);
     await Until(async()=> (await Eval("!!document.querySelector('[data-action=add-subtask]')"))!.GetValue<bool>());await Click("[data-action=add-subtask]");
     await Until(async()=> (await Eval("document.activeElement?.getAttribute('aria-label')==='新子任务标题'"))!.GetValue<bool>());await Key("Escape",27);Check(true,"Right-click Add Subtask reuses the menu and focuses the inline editor");
     await Click("[data-id=parent] > .task__check");await Until(async()=> (await Eval("!!document.querySelector('dialog[open]')"))!.GetValue<bool>());await Click("dialog[open] button:last-child");
     await Until(async()=> (await Eval("!document.querySelector('[data-id=parent]')"))!.GetValue<bool>());await Click("[data-view=done]");await Until(async()=>await Count()==3);
     Check((await Eval("document.querySelector('[data-id=parent] .todo-child-count').textContent"))!.GetValue<string>()=="2/3","Confirming main completion retains unfinished child states in Done");
     await Click("[data-id=parent] > .task__check");await Task.Delay(220);await Click("[data-view=todo]");await Until(async()=>await Count()==3&&(await Eval("document.querySelector('[data-view=todo]').classList.contains('is-active')"))!.GetValue<bool>());
     await Task.Delay(200);
     var parentRect=await Eval("(()=>{const e=document.querySelector('[data-id=parent] .task__title');e.scrollIntoView({block:'nearest'});const r=e.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2}})()");
     await Mouse("mouseMoved",parentRect!["x"]!.GetValue<double>(),parentRect["y"]!.GetValue<double>());await Task.Delay(30);
     await Mouse("mousePressed",parentRect["x"]!.GetValue<double>(),parentRect["y"]!.GetValue<double>(),"right",2,1);await Mouse("mouseReleased",parentRect["x"]!.GetValue<double>(),parentRect["y"]!.GetValue<double>(),"right",0,1);await Until(async()=> (await Eval("!!document.querySelector('.ctx-menu .is-danger')"))!.GetValue<bool>());await Click(".ctx-menu .is-danger");
     await Click("#settings-btn");await Until(async()=> (await Eval("!!document.querySelector('.todo-trash-open')"))!.GetValue<bool>());await Click(".todo-trash-open");
     await Until(async()=> (await Eval("!!document.querySelector('.todo-trash-task[data-id=parent]')"))!.GetValue<bool>());await Click(".todo-trash-task[data-id=parent] .todo-subtask-link");await Click(".todo-trash-heading button");await Until(async()=>await Count()==3);
     Check((await Eval("document.querySelector('[data-id=parent] .todo-child-count').textContent"))!.GetValue<string>()=="2/3","Actual trash restore recovers child contents, order and completion states");
     await Click("[data-view=quadrant]");await Until(async()=> (await Eval("!!document.querySelector('.quad__item[data-id=parent] .todo-child-count')"))!.GetValue<bool>());
     Check((await Eval("document.querySelector('.quad__item[data-id=parent] .todo-child-count').textContent==='2/3'&&!document.querySelector('.quad__item .todo-subtasks')"))!.GetValue<bool>(),"Quadrant cards show only compact completion counts");await Click("[data-view=todo]");await Until(async()=>await Count()==3);
     await Eval("(()=>{const id=document.querySelector('[data-id=parent] .todo-subtask').dataset.subtaskId;return window.__TAURI_INTERNALS__.invoke('rename_subtask',{id:'parent',subtaskId:id,title:'今天晚上九点打印选调推荐表，并检查所有需要提交的材料是否齐全'})})()");
     await Until(async()=>(await Eval("!!document.querySelector('[data-id=parent] .todo-subtask-time')"))!.GetValue<bool>());
     Check((await Eval("document.querySelector('[data-id=parent] .todo-subtask-time').textContent==='今天 21:00'"))!.GetValue<bool>(),"Recognized child time renders separately from the complete title");
     Check((await Eval("(()=>{const r=document.querySelector('[data-id=parent] .todo-subtask');return r.querySelector('.todo-subtask-copy').clientWidth-(r.clientWidth-16-15-18-18-12)>=32})()"))!.GetValue<bool>(),"Child text gains at least 32 CSS pixels over the previous reserved action columns");
     Check((await Eval("[...document.querySelectorAll('.task__title')].every(e=>getComputedStyle(e).whiteSpace==='normal'&&e.scrollWidth<=e.clientWidth+1)"))!.GetValue<bool>(),"Main task titles wrap completely without ellipses");
     foreach(var screen in Screen.AllScreens)
     {
      host.Location=new Point(screen.WorkingArea.Left+50,screen.WorkingArea.Top+60);await Task.Delay(100);host.Size=new Size((int)(280*host.DeviceDpi/96.0),(int)(480*host.DeviceDpi/96.0));await Task.Delay(100);
      Check((await Eval("(()=>{const p=document.querySelector('[data-id=parent]'),title=p.querySelector('.task__title').getBoundingClientRect(),count=p.querySelector('.todo-child-count').getBoundingClientRect(),add=p.querySelector('.todo-add-child').getBoundingClientRect();return title.right<=count.left+1&&count.right<=add.left+1&&p.scrollWidth<=p.clientWidth+1&&[...p.querySelectorAll('.todo-subtask')].every(r=>r.scrollWidth<=r.clientWidth+1)})()"))!.GetValue<bool>(),"Small-window layout has no overlaps at native DPI "+host.DeviceDpi);
     }
     foreach(double scale in new[]{1.0,2.0})
     {
      await web.CallDevToolsProtocolMethodAsync("Emulation.setDeviceMetricsOverride",JsonSerializer.Serialize(new{width=280,height=480,deviceScaleFactor=scale,mobile=false}));await Task.Delay(100);
      Check((await Eval("(()=>{const p=document.querySelector('[data-id=parent]');return p.scrollWidth<=p.clientWidth+1&&[...p.querySelectorAll('.todo-subtask')].every(r=>r.scrollWidth<=r.clientWidth+1)})()"))!.GetValue<bool>(),"Narrow layout remains contained at emulated display scale "+scale);
     }
     await web.CallDevToolsProtocolMethodAsync("Emulation.clearDeviceMetricsOverride","{}");await Task.Delay(100);
     await Eval("document.querySelector('#list').scrollTop=0");using(var capture=File.Create(Path.Combine(root,"wrapped-titles-and-time.png")))await web.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,capture);
     Check((await Eval("getComputedStyle(document.querySelector('#vscroll')).display==='none'&&getComputedStyle(document.querySelector('#list')).scrollbarWidth==='none'"))!.GetValue<bool>(),"Right-side native and custom scrollbars are hidden");
     var wheel=await Eval("(()=>{const e=document.querySelector('#list');e.scrollTop=0;const r=e.getBoundingClientRect();return{x:r.x+80,y:r.y+30}})()");
     await web.CallDevToolsProtocolMethodAsync("Input.dispatchMouseEvent",JsonSerializer.Serialize(new{type="mouseWheel",x=wheel!["x"]!.GetValue<double>(),y=wheel["y"]!.GetValue<double>(),deltaX=0,deltaY=160}));await Task.Delay(100);
     Check((await Eval("document.querySelector('#list').scrollTop>0"))!.GetValue<bool>(),"Mouse-wheel scrolling still works with scrollbars hidden");
     using(var capture=File.Create(Path.Combine(root,"small-window.png")))await web.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,capture);
     await Eval("document.querySelector('#list').scrollTop=500");await Task.Delay(350);savedScroll=(await Eval("document.querySelector('#list').scrollTop"))!.GetValue<double>();
     edge.Hide();edge.Reveal(false);await Task.Delay(100);Check(Math.Abs((await Eval("document.querySelector('#list').scrollTop"))!.GetValue<double>()-savedScroll)<3,"Hide and reveal preserve the child-expanded browsing position");
    }
    catch(Exception error){failure=new Exception(error.Message+" suspended="+web?.IsSuspended+" visible="+Field<CoreWebView2Controller>(host,"webController").IsVisible,error);try{if(web is not null){var state=await Eval("({active:document.activeElement?.tagName,activeClass:document.activeElement?.className,editor:document.querySelector('.todo-subtask-editor')?.outerHTML,menu:document.querySelector('.ctx-menu')?.innerText,messages:window.__bridgeProbe,body:document.body.innerText,focus:window.__focusProbe,root:document.documentElement.className,notice:document.querySelector('#notice')?.textContent,clicks:window.__clickProbe,lastClick:window.__lastClick})");File.WriteAllText(Path.Combine(root,"ui-failure-state.json"),state?.ToJsonString());}}catch{}}
    finally{host.GetType().GetField("quitting",Hidden)!.SetValue(host,true);host.Close();}
   };
   Application.Run(host);SetForegroundWindow(previousForeground);if(failure is not null)throw failure;
  }
 }
}
