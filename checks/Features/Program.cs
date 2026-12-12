using System.Diagnostics;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Text.Json;
using System.Text.Json.Nodes;
using Microsoft.Web.WebView2.Core;
using TodoApp;
using Windows.UI.Notifications;

internal static class Features
{
    const BindingFlags Hidden=BindingFlags.NonPublic|BindingFlags.Instance;
    static readonly List<string> checks=[];
    static void Check(bool ok,string name){if(!ok)throw new Exception(name);checks.Add(name);}
    static T Field<T>(object value,string name)=>(T)value.GetType().GetField(name,Hidden)!.GetValue(value)!;
    static async Task Until(Func<bool> condition,int timeout=15000){var watch=Stopwatch.StartNew();while(!condition()){if(watch.ElapsedMilliseconds>timeout)throw new TimeoutException();await Task.Delay(10);}}
    [STAThread]static int Main(string[] args)
    {
        if(args.Length>0&&args[0]=="--activate")
        {
            object? target=null;
            try{target=Activator.CreateInstance(Type.GetTypeFromCLSID(Guid.Parse(args[1]))!);((INotificationActivation)target!).Activate(args[2],"task=notification-test",IntPtr.Zero,0);return 0;}
            finally{if(target is not null&&Marshal.IsComObject(target))Marshal.FinalReleaseComObject(target);}
        }
        if(args.Length>0&&args[0]=="--notification-activation")return 1;
        Application.SetHighDpiMode(HighDpiMode.PerMonitorV2);Application.EnableVisualStyles();
        string root=Path.GetFullPath("artifacts/features-"+typeof(MainForm).Assembly.GetName().Version!.ToString(3)),mode=args.FirstOrDefault()??"logic";Directory.CreateDirectory(root);
        Environment.SetEnvironmentVariable("TODO_DATA_DIR",Path.Combine(root,"profile"));
        bool passed=false;
        try
        {
            if(mode=="logic")Logic(root);
            else if(mode=="ui")Ui(root);

            else throw new ArgumentException(mode);
            passed=true;
        }
        catch(Exception error){checks.Add("FAIL: "+error);}
        string output=Path.Combine(root,mode+".json");File.WriteAllText(output,JsonSerializer.Serialize(new{passed,checks},new JsonSerializerOptions{WriteIndented=true}));
        Console.WriteLine(JsonSerializer.Serialize(new{passed,checks,output}));return passed?0:1;
    }
    static void Logic(string root)
    {
        var resources=typeof(MainForm).Assembly.GetManifestResourceNames();
        Check(!resources.Any(name=>new[]{".woff2",".woff",".otf",".ttf"}.Contains(Path.GetExtension(name),StringComparer.OrdinalIgnoreCase)),
            "No embedded browser or native font files");
        Check(resources.Any(name=>name.Replace('\\','/')=="web/index.html")&&resources.Any(name=>name.Replace('\\','/').EndsWith("/todo.css")),"Web app and stylesheet are embedded");
        var offset=TimeZoneInfo.Local.GetUtcOffset(new DateTime(2026,12,6));
        DateTimeOffset Now(int hour)=>new(2026,12,6,hour,0,0,offset);
        void Parse(string text,int nowHour,int day,int hour,int minute,string title)
        {
            var value=DateParser.Parse(text,Now(nowHour))??throw new Exception("Not parsed: "+text);
            var due=DateTimeOffset.Parse(value["due_at"]!.GetValue<string>());
            Check(due.Day==day&&due.Hour==hour&&due.Minute==minute&&value["title"]!.GetValue<string>()==title,"Date: "+text+" -> "+due.ToString("dd HH:mm")+" / "+title);
        }
        Parse("今天十点前交报告",15,6,22,0,"交报告");Parse("今天10点前交报告",8,6,10,0,"交报告");
        Parse("今天十点前交报告",23,6,22,0,"交报告");Parse("今天上午十点前交报告",15,6,10,0,"交报告");
        Parse("明天十点交报告",15,7,10,0,"交报告");Parse("十点之前交报告",15,6,22,0,"交报告");
        Parse("晚上十点十五分前提交",15,6,22,15,"提交");Parse("今天10点一并提交",15,6,22,0,"一并提交");
        Parse("十点一刻前提交",15,6,22,15,"提交");Parse("十点三刻前提交",15,6,22,45,"提交");
        Parse("今天10：30前提交",15,6,10,30,"提交");Parse("今天15点30提交",15,6,15,30,"提交");
        Parse("今天十点前检查前端接口",15,6,22,0,"检查前端接口");Parse("今天10点前台报到",15,6,22,0,"前台报到");
        Parse("一个半小时后休息",15,6,16,30,"休息");Parse("半小时后休息",15,6,15,30,"休息");
        Check(DateParser.Parse("今天25点交报告",Now(15)) is null&&DateParser.Parse("100点提交",Now(15)) is null,"Invalid clock values are rejected");
        string migration=Path.Combine(root,"migration");Directory.CreateDirectory(migration);
        string current=Path.Combine(migration,"current.json"),legacy=Path.Combine(migration,"original.json");
        File.WriteAllText(current,"""{"version":2,"custom":7,"tasks":[{"id":"same","title":"edited","status":"todo","deleted":true,"unknown":"keep"}]}""");
        File.WriteAllText(legacy,"""{"version":2,"tasks":[{"id":"same","title":"old","status":"todo","deleted":false},{"id":"missing","title":"recovered","status":"todo","deleted":false}]}""");
        string legacyHash=Hash(legacy);
        Check(DataStore.MergeMissingLegacyTasks(current,legacy,Path.Combine(migration,"backups"))==1,"Recover exactly the missing legacy task after initial migration");
        var merged=JsonNode.Parse(File.ReadAllText(current))!;
        Check(merged["tasks"]!.AsArray().Count==2&&merged["custom"]!.GetValue<int>()==7&&merged["tasks"]![0]!["title"]!.GetValue<string>()=="edited"&&merged["tasks"]![0]!["deleted"]!.GetValue<bool>(),"Recovery preserves edits, tombstones and unknown fields");
        Check(Hash(legacy)==legacyHash&&DataStore.MergeMissingLegacyTasks(current,legacy,Path.Combine(migration,"backups"))==0,"Legacy recovery is non-destructive and idempotent");
        string reminder=Path.Combine(root,"reminders");Directory.CreateDirectory(reminder);
        var rows=new[]{Row("due","todo",false,-5),Row("done","done",false,-5),Row("future","todo",false,60),Row("deleted","todo",true,-5)};
        File.WriteAllText(Path.Combine(reminder,"tasks.json"),JsonSerializer.Serialize(new{version=2,tasks=rows}));
        var data=new DataStore(reminder);var service=new TaskService(data);int count=0;
        service.CheckReminders((id,_)=>{count++;return false;});Check(count==1,"Only overdue unfinished tasks are eligible; rejected delivery is not marked");
        count=0;service.CheckReminders((id,_)=>{count++;return true;});service.CheckReminders((id,_)=>{count++;return true;});
        Check(count==1&&service.NotificationTaskIds.SequenceEqual(["due"]),"Accepted reminder is deduplicated");
        service.RetryNotification("due");count=0;service.CheckReminders((id,_)=>{count++;return true;});Check(count==1,"Failed asynchronous delivery can retry");
        service.Invoke("complete_task",new(){["id"]="due"});Check(!service.NotificationTaskIds.Any(),"Completing a task withdraws it from notification retention");
    }
    static JsonObject Row(string id,string status,bool deleted,int minutes)=>new(){["id"]=id,["title"]="通知检查 "+id,["status"]=status,["deleted"]=deleted,["quadrant"]=1,["created_at"]=DateParser.Format(DateTimeOffset.Now),["updated_at"]=DateParser.Format(DateTimeOffset.Now),["due_at"]=DateParser.Format(DateTimeOffset.Now.AddMinutes(minutes)),["order"]=1};
    static void Ui(string root)
    {
        string profile=Path.Combine(root,"ui-profile");Directory.CreateDirectory(profile);Environment.SetEnvironmentVariable("TODO_DATA_DIR",profile);
        File.WriteAllText(Path.Combine(profile,"settings.json"),JsonSerializer.Serialize(new{view="done",opacity=40,collapse_mode="desktop",last_briefing_date=DateTime.Today.ToString("yyyy-MM-dd")}));
        var row=Row("notification-test","todo",false,-1);row["reminded_for"]=row["due_at"]!.DeepClone();
        File.WriteAllText(Path.Combine(profile,"tasks.json"),new JsonObject{["version"]=2,["tasks"]=new JsonArray(row)}.ToJsonString());
        using var notifier=new WindowsNotifications(profile,"Todo.Diagnostic."+Environment.ProcessId,Guid.NewGuid());
        using var host=new MainForm(new DataStore(profile),false,notifier);
        Exception? failure=null;
        host.Shown+=async(_,_)=>
        {
            try
            {
                await Until(()=>Field<bool>(host,"ready"));var web=Field<CoreWebView2>(host,"web");
                for(int i=0;i<100;i++){if(await web.ExecuteScriptAsync("typeof window.todoCaptureState==='function' && document.fonts.status==='loaded'")=="true")break;await Task.Delay(20);}
                var font=JsonNode.Parse(await web.ExecuteScriptAsync("({font:getComputedStyle(document.body).fontFamily,faces:document.fonts.size,input:getComputedStyle(document.querySelector('#new-task')).fontFamily})"))!;
                Check(font["faces"]!.GetValue<int>()==0 && font["font"]!.GetValue<string>().Contains("Microsoft YaHei UI"),"Windows system font stack: "+font.ToJsonString());
                Check(notifier.LastError is null,"Windows notification COM registration succeeds");
                bool sent=notifier.ShowTask("notification-test","这是一条 Todo 系统通知检查（未完成待办）");Check(sent,"Windows accepts native notification submission: "+notifier.LastError);
                await Task.Delay(500);
                Check(ToastNotificationManager.History.GetHistory(notifier.AppId).Count==1,"Notification is present in Windows notification-center history");
                var start=new ProcessStartInfo(Environment.ProcessPath!){UseShellExecute=false,CreateNoWindow=true,WindowStyle=ProcessWindowStyle.Hidden};
                start.ArgumentList.Add("--activate");start.ArgumentList.Add(notifier.ActivatorId.ToString());start.ArgumentList.Add(notifier.AppId);
                using var child=Process.Start(start)!;await child.WaitForExitAsync();Check(child.ExitCode==0,"Native notification activation crosses the COM process boundary");
                await Task.Delay(150);
                string selected=await web.ExecuteScriptAsync("({view:window.todoCaptureState().view,selected:document.querySelector('#list [data-id=\"notification-test\"]')?.classList.contains('is-selected')})");
                var selection=JsonNode.Parse(selected)!;
                Check(selection["view"]!.GetValue<string>()=="todo"&&selection["selected"]!.GetValue<bool>(),"Notification activation switches to and selects the corresponding task");
                await web.ExecuteScriptAsync("window.__TAURI_INTERNALS__.invoke('complete_task',{id:'notification-test'})");await Task.Delay(100);
                Check(ToastNotificationManager.History.GetHistory(notifier.AppId).Count==0,"Completing the task removes the system notification");
                await web.ExecuteScriptAsync("document.querySelector('#settings-btn').click()");await Task.Delay(100);
                Check(await web.ExecuteScriptAsync("[...document.querySelectorAll('button')].some(b=>b.textContent==='安装更新包')")=="false","Settings has no package installation action");
                await web.ExecuteScriptAsync("document.querySelector('#settings-body').scrollTop=99999");
                using var screenshot=File.Create(Path.Combine(root,"settings-system-font.png"));await web.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,screenshot);
            }
            catch(Exception error){failure=error;}
            finally{host.GetType().GetField("quitting",Hidden)!.SetValue(host,true);host.Close();}
        };
        try{Application.Run(host);if(failure is not null)throw failure;}
        finally{notifier.RemoveDiagnosticRegistration();}
    }
    static string Hash(string file){using var stream=File.OpenRead(file);return Convert.ToHexString(System.Security.Cryptography.SHA256.HashData(stream));}
}
