using System.Diagnostics;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Text.Json;
using System.Text.Json.Nodes;
using Microsoft.Web.WebView2.Core;

namespace TodoApp;

public sealed class MainForm : Form
{
    private readonly DataStore data;
    private readonly TaskService tasks;
    private CoreWebView2Controller? webController;
    private CoreWebView2? web;
    private readonly NotifyIcon tray = new();
    private readonly System.Windows.Forms.Timer geometryTimer = new() { Interval = 350 };
    private readonly System.Windows.Forms.Timer reminderTimer = new();
    private readonly Icon appIcon;
    private readonly Lazy<AppFonts> fonts;
    private readonly WindowsNotifications? notifications;
    private string? pendingNotificationTask;
    private EdgeWindow? edge;
    private bool ready, quitting, closing, hotkeyOk, hideFromAltTab, rendererConcealed, navigatingNotification;
    private CancellationTokenSource? rendererSleep;
    private Task rendererSuspendWork=Task.CompletedTask;
    private bool resourcesDisposed;
    private readonly Dictionary<string,object?> deferredRendererEvents=[];
    internal Func<Task<bool>>? SuspendAttempt = null;
    internal int SuspendAttempts {get;private set;}
    private DateTimeOffset remindersPausedUntil, retryAfter;
    private bool dispatching;
    private void ScheduleReminder()
    {
        if (!ready || closing || resourcesDisposed || dispatching) return;
        reminderTimer.Stop();
        var now = DateTimeOffset.Now;
        DateTimeOffset wake = DateTime.Today.AddDays(1);
        if (edge?.Suppressed != true && notifications is not null && tasks.NextReminder is { } due)
        {
            if (due < remindersPausedUntil) due = remindersPausedUntil;
            if (due < retryAfter) due = retryAfter;
            if (due < wake) wake = due;
        }
        reminderTimer.Interval = (int)Math.Clamp(Math.Ceiling((wake-now).TotalMilliseconds),1,int.MaxValue);
        reminderTimer.Start();
    }

    private void RunReminders()
    {
        reminderTimer.Stop();
        if (!ready || closing || dispatching) return;
        dispatching = true;
        try
        {
            tasks.Maintain();
            var now = DateTimeOffset.Now;
            if (notifications is null || edge?.Suppressed == true || now < remindersPausedUntil || now < retryAfter) return;
            bool failed = false;
            tasks.CheckReminders((id,title) =>
            {
                bool ok = notifications.ShowTask(id,title,tasks.DueStamp(id));
                failed |= !ok;
                return ok;
            });
            if (failed) retryAfter = DateTimeOffset.Now.AddMinutes(1);
        }
        catch (Exception error) when (error is IOException or UnauthorizedAccessException)
        {
            Trace.TraceError(error.ToString());
            retryAfter = DateTimeOffset.Now.AddMinutes(1);
        }
        finally { dispatching = false; ScheduleReminder(); }
    }
    private static readonly uint ShowMessage = RegisterWindowMessage("Todo.Desktop.Show.v1");
    protected override bool ShowWithoutActivation => true;
    protected override CreateParams CreateParams { get { var value=base.CreateParams;value.Style=(value.Style & ~0x00c00000)|0x40000;if(hideFromAltTab)value.ExStyle=(value.ExStyle & ~0x40000)|0x80;return value; } }
    protected override void OnPaintBackground(PaintEventArgs e)
    {
        // The original transparent native host does not paint a client fill.
    }

    public MainForm(DataStore store, bool autostart, WindowsNotifications? notifications = null)
    {
        data = store; fonts=new(()=>new AppFonts(Path.Combine(data.DirectoryPath,"fonts")));hideFromAltTab = data.Get("hide_from_alt_tab",false); tasks = new TaskService(data); this.notifications = notifications;
        if (notifications is not null) { notifications.TaskActivated += NotificationActivated;notifications.DeliveryFailed+=NotificationFailed;if(notifications.TakePendingTask() is string pending)pendingNotificationTask=pending; }
        Text = "Todo"; FormBorderStyle = FormBorderStyle.None; ShowInTaskbar = false;
        AutoScaleMode = AutoScaleMode.Dpi; StartPosition = FormStartPosition.Manual;
        // DWM needs a zero-alpha (black GDI) client surface below WebView2.
        // An opaque WinForms background hides the desktop behind every CSS alpha.
        MinimumSize = new Size(280, 260); Size = new Size(360, 380); BackColor = Color.Black;
        var work = Screen.PrimaryScreen!.WorkingArea; Location = new Point(work.Right - Width - 36, work.Top + 64);
        RestoreGeometry();
        using var iconStream = Assembly.GetExecutingAssembly().GetManifestResourceStream("app.ico")!;
        appIcon = new Icon(iconStream); Icon = appIcon;
        SizeChanged += (_,_) => {if(webController is not null)webController.Bounds=ClientRectangle;};
        LocationChanged += (_,_) => webController?.NotifyParentWindowPositionChanged();
        VisibleChanged += (_,_) => {if(Visible&&edge?.IsConcealed!=true)WakeRenderer();else ConcealRenderer();};
        geometryTimer.Tick += (_, _) => { geometryTimer.Stop(); SaveGeometry(); };
        edge = new EdgeWindow(this, Emit, () => { if(!closing) {geometryTimer.Stop();geometryTimer.Start();} });
        edge.Configure(data.Settings);
        tasks.Changed += () => Emit("tasks-changed",null);
        tasks.RowChanged += delta => Emit("tasks-changed",delta);
        tasks.ScheduleChanged += ScheduleReminder;
        tasks.BulkChanged += () => notifications?.KeepTasks(tasks.NotificationTaskIds);
        tasks.Withdraw += id => notifications?.WithdrawTask(id);
        tray.Icon = appIcon; tray.Text = "Todo v1.3.2";
        tray.DoubleClick += (_, _) => ShowManual();
        tray.ContextMenuStrip = BuildTray(); tray.Visible = true;
        MigrateAutostart();
        Shown += async (_, _) => { if (Environment.GetCommandLineArgs().Contains("--notification-activation")) Hide();
            else if (autostart && data.Get("collapse_mode","desktop") != "desktop") edge.Hide();await InitializeWeb(); };
        FormClosing += OnFormClosingAsync;
        reminderTimer.Tick += (_,_) => RunReminders();
        HandleCreated += (_, _) => RegisterKeys();
        if (IsHandleCreated) RegisterKeys();
    }

    private ContextMenuStrip BuildTray()
    {
        var menu = new ContextMenuStrip();
        menu.Items.Add("显示 Todo", null, (_,_) => ShowManual());
        menu.Items.Add("隐藏", null, (_,_) => edge!.Hide());
        menu.Items.Add("新建任务", null, (_,_) => {ShowManual();Emit("focus-new-task",null);});
        menu.Items.Add("设置…", null, (_,_) => {ShowManual();Emit("open-settings",null);});
        menu.Items.Add(new ToolStripSeparator());
        var pin = new ToolStripMenuItem("固定在最上层") { CheckOnClick = true, Checked=data.Get("pinned",false) };
        pin.Click += (_,_) => {data.Set("pinned",JsonValue.Create(pin.Checked));edge!.Configure(data.Settings);Emit("pinned-changed",pin.Checked);};menu.Items.Add(pin);
        var quiet = new ToolStripMenuItem("勿扰模式") {CheckOnClick=true,Checked=data.Get("dnd",false)};
        quiet.Click += (_,_) => SetDnd(quiet.Checked);menu.Items.Add(quiet);
        menu.Opening += (_,_) => {menu.Font=fonts.Value.Menu;pin.Checked=data.Get("pinned",false);quiet.Checked=data.Get("dnd",false);};
        menu.Items.Add("暂停提醒 1 小时",null,(_,_) => { remindersPausedUntil=DateTimeOffset.Now.AddHours(1); ScheduleReminder(); });
        menu.Items.Add("打开数据文件夹",null,(_,_) => Process.Start(new ProcessStartInfo("explorer.exe",data.DirectoryPath){UseShellExecute=true}));
        menu.Items.Add(new ToolStripSeparator());
        menu.Items.Add("退出 Todo",null,(_,_) => {quitting=true;Close();});
        return menu;
    }

    private async Task InitializeWeb()
    {
        try
        {
            string? debugPort=Environment.GetEnvironmentVariable("TODO_DEBUG_PORT");
            var options = new CoreWebView2EnvironmentOptions(string.IsNullOrWhiteSpace(debugPort)?"":$"--remote-debugging-port={int.Parse(debugPort)}");
            var environment = await CoreWebView2Environment.CreateAsync(null,Path.Combine(data.DirectoryPath,"WebView2"),options);
            if(closing||IsDisposed)return;
            // Parent the native controller directly to the glass HWND, as the
            // recovered Tauri/Wry host does. A WinForms child Control inserts
            // another opaque paint surface below transparent web content.
            var controllerOptions=environment.CreateCoreWebView2ControllerOptions();
            controllerOptions.DefaultBackgroundColor=Color.FromArgb(0,0,0,0);
            var createdController=await environment.CreateCoreWebView2ControllerAsync(Handle,controllerOptions);
            if(closing||IsDisposed){createdController.Close();return;}webController=createdController;
            webController.DefaultBackgroundColor=Color.FromArgb(0,0,0,0);
            webController.Bounds=ClientRectangle;webController.IsVisible=Visible&&!rendererConcealed;
            web=webController.CoreWebView2;
            var core=web;
            var assembly=Assembly.GetExecutingAssembly();
            var resources=assembly.GetManifestResourceNames().ToDictionary(name=>name.Replace('\\','/'),name=>name,StringComparer.Ordinal);
            core.Settings.AreDefaultContextMenusEnabled=false;core.Settings.AreDevToolsEnabled=!string.IsNullOrWhiteSpace(debugPort);core.Settings.IsStatusBarEnabled=false;core.Settings.IsZoomControlEnabled=false;
            core.AddWebResourceRequestedFilter("*",CoreWebView2WebResourceContext.All);
            core.WebResourceRequested += (_,e) => {
                var uri=new Uri(e.Request.Uri);
                if(uri.Host!="todo.local") {e.Response=core.Environment.CreateWebResourceResponse(null,403,"Blocked","");return;}
                string relative=uri.AbsolutePath=="/"?"index.html":Uri.UnescapeDataString(uri.AbsolutePath.TrimStart('/'));
                if(relative.Contains("..")){e.Response=core.Environment.CreateWebResourceResponse(null,403,"Blocked","");return;}
                var resourceKey="web/"+relative.Replace('\\','/');
                var stream=resources.TryGetValue(resourceKey,out string? resourceName)?assembly.GetManifestResourceStream(resourceName):null;
                string type=Path.GetExtension(relative) switch {".html"=>"text/html; charset=utf-8",".js"=>"text/javascript; charset=utf-8",".css"=>"text/css; charset=utf-8",".woff2"=>"font/woff2",".otf"=>"font/otf",_=>"application/octet-stream"};
                string cache=type.StartsWith("font/",StringComparison.Ordinal)?"public, max-age=31536000, immutable":"no-store";
                e.Response=core.Environment.CreateWebResourceResponse(stream,stream is null?404:200,stream is null?"Not Found":"OK","Content-Type: "+type+"\r\nCache-Control: "+cache);
            };
            core.NavigationStarting += (_,e) => {if(new Uri(e.Uri).Host!="todo.local")e.Cancel=true;};
            core.NewWindowRequested += (_,e) => e.Handled=true;
            using(var reader=new StreamReader(Assembly.GetExecutingAssembly().GetManifestResourceStream("bridge.js")!))
                await core.AddScriptToExecuteOnDocumentCreatedAsync(await reader.ReadToEndAsync());
            core.WebMessageReceived += MessageReceived;
            core.NavigationCompleted += (_,_) => {if(closing||IsDisposed)return; ready=true;ScheduleReminder();if(rendererConcealed)ConcealRenderer(); if(pendingNotificationTask is string id){pendingNotificationTask=null;OpenNotificationTask(id);} };
            core.Navigate("https://todo.local/");
        }
        catch(Exception ex) { if(closing||IsDisposed)return;MessageBox.Show("界面启动失败："+ex.Message,"Todo",MessageBoxButtons.OK,MessageBoxIcon.Error);quitting=true;Close(); }
    }

    private void MessageReceived(object? sender,CoreWebView2WebMessageReceivedEventArgs e)
    {
        if(closing||resourcesDisposed||web is null)return;
        int id=0;
        try
        {
            var message=JsonNode.Parse(e.WebMessageAsJson)!.AsObject(); id=message["id"]!.GetValue<int>();
            string command=message["command"]!.GetValue<string>();var args=message["args"] as JsonObject??new();
            object? result=InvokeCommand(command,args);
            web!.PostWebMessageAsJson(JsonSerializer.Serialize(new{id,result}));
        }
        catch(Exception ex) { web!.PostWebMessageAsJson(JsonSerializer.Serialize(new{id,error=ex.Message})); }
    }

    private object? InvokeCommand(string command,JsonObject args)
    {
        string S(string key,string fallback="")=>args[key]?.GetValue<string>()??fallback;
        bool B(string key)=>args[key]?.GetValue<bool>()??false;
        object? Set(string key,JsonNode? value){data.Set(key,value);edge!.Configure(data.Settings);return data.Settings.DeepClone();}
        switch(command)
        {
            case "get_settings":return data.Settings.DeepClone();
            case "get_data_directory":return data.DirectoryPath;
            case "open_data_directory":Process.Start(new ProcessStartInfo("explorer.exe",data.DirectoryPath){UseShellExecute=true});return null;
            case "get_browser_state":return data.Settings["browser_state"]?.DeepClone()??new JsonObject();
            case "save_browser_state":data.Set("browser_state",args["state"]);return null;
            case "get_window_mode":return edge!.BackdropMode;
            case "get_glass_off":return edge!.GlassOff;
            case "take_startup_notice":return data.RecoveryNotice;
            case "set_view":data.Set("view",args["view"]);return null;
            case "set_quadrant_names":data.Set("quadrant_names",args["names"]);return args["names"]?.DeepClone();
            case "set_grain":data.Set("grain",args["grain"]);return S("grain");
            case "set_pinned":Set("pinned",args["pinned"]);Emit("pinned-changed",B("pinned"));return B("pinned");
            case "set_opacity":
                int opacity=Math.Clamp(args["opacity"]?.GetValue<int>()??100,0,100);
                edge!.SetBackgroundOpacity(opacity);
                if(B("save"))data.Set("opacity",JsonValue.Create(opacity));return opacity;
            case "set_collapse_mode":Set("collapse_mode",args["mode"]);return S("mode");
            case "hide_window":edge!.Hide();return null;
            case "edge_reveal":edge!.Reveal(false);return null;
            case "start_drag":edge!.StartDrag();return null;
            case "resize_window":edge!.StartResize(args["hit"]!.GetValue<int>());return null;
            case "set_edge_hold":edge!.SetHold(B("hold"));return null;
            case "set_click_away_hold":edge!.SetClickAwayHold(B("hold"));return null;
            case "set_dnd":return SetDnd(B("on"));
            case "set_hide_from_alt_tab":
                bool previousAltTab=hideFromAltTab;
                try { SetAltTabHidden(B("on"));data.Set("hide_from_alt_tab",JsonValue.Create(hideFromAltTab)); }
                catch { SetAltTabHidden(previousAltTab);throw; }
                return hideFromAltTab;
            case "set_setting":
                string key=S("key");if(key is not ("fullscreen_avoid" or "app_blacklist" or "edge_reveal_delay_ms" or "edge_hide_delay_ms" or "edge_animation_ms"))throw new InvalidOperationException("不支持的设置");
                int[]? allowed=key switch {"edge_reveal_delay_ms"=>[0,50,100,200],"edge_hide_delay_ms"=>[0,300,500,1000,2000,3000],"edge_animation_ms"=>[-1,0,80,120,160,180,200],_=>null};
                if(allowed is not null && (args["value"] is not JsonValue option || !option.TryGetValue<int>(out int edgeCandidate) || !allowed.Contains(edgeCandidate)))throw new InvalidOperationException("无效的贴边设置");
                return Set(key,args["value"]);
            case "get_autostart":return AutostartEnabled();
            case "set_autostart":SetAutostart(B("on"));return B("on");
            case "get_autostart_problem":return AutostartProblem();
            case "hotkey_registered":return hotkeyOk;
            case "pause_hotkey":UnregisterHotKey(Handle,1);return null;
            case "resume_hotkey":RegisterKeys();return null;
            case "set_hotkey":
                string old=data.Get("hotkey","Alt+Shift+T"),candidate=S("hotkey");
                if(!TryRegisterKey(candidate,1)){TryRegisterKey(old,1);throw new InvalidOperationException("快捷键被占用或无效");}
                data.Set("hotkey",JsonValue.Create(candidate));hotkeyOk=true;return candidate;
            default: return tasks.Invoke(command,args);
        }
    }

    public void Emit(string name,object? payload)
    {
        if(name=="suppression-changed") ScheduleReminder();
        if(name=="focus-new-task"&&navigatingNotification)return;
        if(name is "window-revealing" or "window-revealed")WakeRenderer();
        if(name=="window-hidden")ConcealRenderer();
        if(IsDisposed||web is null)return;
        if(rendererConcealed&&(name is "tasks-changed" or "dnd-changed" or "pinned-changed" or "backdrop-changed" or "suppression-changed"))
        {
            // A pending full refresh supersedes all row edits. Otherwise keep
            // the latest notification action per parent while WebView sleeps.
            if (name=="tasks-changed" && payload is JsonObject delta)
            {
                if (!deferredRendererEvents.TryGetValue(name,out var saved))
                    deferredRendererEvents[name] = saved = new Dictionary<string,JsonObject>();
                if (saved is Dictionary<string,JsonObject> rows)
                {
                    rows[delta["taskDelta"]!["id"]!.GetValue<string>()] = delta;
                    if (rows.Count > 64) deferredRendererEvents[name] = null;
                }
            }
            else deferredRendererEvents[name]=payload;
            return;
        }
        web.PostWebMessageAsJson(JsonSerializer.Serialize(new{ @event=name,payload }));
    }
    private void WakeRenderer()
    {
        rendererConcealed=false;rendererSleep?.Cancel();rendererSleep?.Dispose();rendererSleep=null;
        if(webController is null||closing)return;
        web?.Resume();webController.IsVisible=Visible;
        if(web is not null && deferredRendererEvents.Count>0)
        {
            var pending=deferredRendererEvents.ToArray();
            deferredRendererEvents.Clear();
            foreach(var (name,value) in pending)
            {
                object? payload = value is Dictionary<string,JsonObject> rows ? rows.Values.ToArray() : value;
                web.PostWebMessageAsJson(JsonSerializer.Serialize(new{@event=name,payload}));
            }
        }
    }
    private void ConcealRenderer()
    {
        if(rendererConcealed&&rendererSleep is not null&&!rendererSleep.IsCancellationRequested)return;
        rendererConcealed=true;rendererSleep?.Cancel();rendererSleep?.Dispose();rendererSleep=null;
        if(webController is null||!ready||closing)return;
        webController.IsVisible=false;
        rendererSleep=new CancellationTokenSource();rendererSuspendWork=SleepRenderer(rendererSuspendWork,rendererSleep.Token);
    }
    private async Task SleepRenderer(Task previous,CancellationToken token)
    {
        try
        {
            // Let the existing draft/browser-state debounces finish. No
            // repeating memory timer, forced GC or working-set trimming.
            await Task.Delay(1200,token);
            await previous;token.ThrowIfCancellationRequested();
            var core=web;if(core is null||closing||!rendererConcealed||core.IsSuspended)return;
            try{await CaptureRendererState(core,token);}
            catch(Exception error) when(error is IOException or JsonException){/* Keep the last saved state; suspension can still proceed. */}
            for(int attempt=0;attempt<4;attempt++)
            {
                token.ThrowIfCancellationRequested();if(closing||!rendererConcealed)return;
                if(attempt>0)await Task.Delay(attempt switch{1=>300,2=>1000,_=>3000},token);
                token.ThrowIfCancellationRequested();if(closing||!rendererConcealed)return;
                if(webController is not null)webController.IsVisible=false;
                SuspendAttempts++;bool success=await (SuspendAttempt?.Invoke()??core.TrySuspendAsync());
                // Never let an obsolete request wake a newer hidden state.
                if(!closing&&!rendererConcealed){core.Resume();if(webController is not null)webController.IsVisible=Visible;return;}
                if(success&&core.IsSuspended)return;
            }
        }
        catch(OperationCanceledException){}
        catch(Exception error) when(error is COMException or InvalidOperationException or IOException or JsonException){/* Keep the last state and retry at the next hide. */}
    }
    private async Task CaptureRendererState(CoreWebView2 core,CancellationToken token=default)
    {
        string json=await core.ExecuteScriptAsync("window.todoSnapshotState?.() ?? {browser:window.todoCaptureState?.() ?? null}");token.ThrowIfCancellationRequested();
        if(JsonNode.Parse(json) is not JsonObject state)return;
        if(state["browser"] is JsonObject browser&&!JsonNode.DeepEquals(browser,data.Settings["browser_state"]))data.Set("browser_state",browser);
        if(state["draft"] is JsonObject draft){
            var saved=tasks.Invoke("load_draft",new()) as JsonObject;
            if(draft.Count==0){if(saved is not null)tasks.Invoke("clear_draft",new());}
            else{var merged=(JsonObject)(saved?.DeepClone()??new JsonObject());foreach(var pair in draft)merged[pair.Key]=pair.Value?.DeepClone();if(!JsonNode.DeepEquals(saved,merged))tasks.Invoke("save_draft",new JsonObject{["draft"]=merged});}
        }
    }
    private bool SetDnd(bool on)
    {
        data.Set("dnd",JsonValue.Create(on));edge!.SetDnd(on);Emit("dnd-changed",on);tray.Text=on?"Todo v1.3.2 · 勿扰":"Todo v1.3.2";return on;
    }
    private void SetAltTabHidden(bool hidden)
    {
        if(IsHandleCreated)
        {
            int previous=GetWindowLong(Handle,-20),next=hidden?(previous&~0x40000)|0x80:previous&~0x80;
            if(next!=previous)
            {
                bool visible=IsWindowVisible(Handle),focused=GetForegroundWindow()==Handle;
                edge!.UpdatePresentation(()=>{
                    // Shell removes the existing switcher registration only
                    // while the old style still applies. FRAMECHANGED alone
                    // leaves a stale thumbnail, and can add a duplicate on undo.
                    if(visible)ShowWindow(Handle,0);
                    try
                    {
                        Marshal.SetLastPInvokeError(0);
                        if(SetWindowLong(Handle,-20,next)==0&&Marshal.GetLastPInvokeError()!=0)throw new System.ComponentModel.Win32Exception(Marshal.GetLastPInvokeError());
                        if(!SetWindowPos(Handle,IntPtr.Zero,0,0,0,0,0x20|0x10|0x4|0x2|0x1))throw new System.ComponentModel.Win32Exception(Marshal.GetLastPInvokeError());
                    }
                    catch { SetWindowLong(Handle,-20,previous);throw; }
                    finally
                    {
                        if(visible){ShowWindow(Handle,8);if(focused)SetForegroundWindow(Handle);}
                    }
                });
            }
        }
        hideFromAltTab=hidden;
    }
    private void ShowManual(){edge!.Reveal(true);webController?.MoveFocus(CoreWebView2MoveFocusReason.Programmatic);}
    private void NotificationActivated(string id)
    {
        if (IsDisposed || closing) return;
        if (!IsHandleCreated) { Interlocked.Exchange(ref pendingNotificationTask,id); return; }
        try { BeginInvoke((Action)(()=>OpenNotificationTask(id))); } catch(InvalidOperationException) { }
    }
    private void NotificationFailed(string id)
    {
        if(IsDisposed||closing||!IsHandleCreated)return;
        try{BeginInvoke((Action)(()=>{if(!closing){
            retryAfter=DateTimeOffset.Now.AddMinutes(1);
            try { tasks.RetryNotification(id); }
            catch(Exception error) when(error is IOException or UnauthorizedAccessException){Trace.TraceError(error.ToString());}
            ScheduleReminder();
        }}));}catch(InvalidOperationException){}
    }
    private void OpenNotificationTask(string id)
    {
        if(!ready){pendingNotificationTask=id;return;}
        if (id.StartsWith("task=",StringComparison.Ordinal))
        {
            var parts=id.Split('&');
            if (parts.Length!=3 || !parts[1].StartsWith("do=") || !parts[2].StartsWith("due=")) return;
            id=Uri.UnescapeDataString(parts[0][5..]);
            string verb=parts[1][3..], stamp=Uri.UnescapeDataString(parts[2][4..]);
            try
            {
                if (tasks.ApplyNotification(id,verb,stamp)) return;
                if (verb!="done" || tasks.DueStamp(id)!=stamp || !tasks.NotificationTaskIds.Contains(id)) return;
                // Preserve confirmation for a parent with incomplete children.
                if (MessageBox.Show("还有未完成的子任务，仍要完成主任务吗？","Todo",
                    MessageBoxButtons.YesNo,MessageBoxIcon.Question,MessageBoxDefaultButton.Button2)==DialogResult.Yes
                    && tasks.DueStamp(id)==stamp && tasks.NotificationTaskIds.Contains(id))
                {
                    tasks.PublishNotificationResult(tasks.Invoke("complete_task",new(){["id"]=id,["confirm_subtasks"]=true}));
                }
            }
            catch(Exception ex) { MessageBox.Show("通知操作未保存。"+ex.Message,"Todo",MessageBoxButtons.OK,MessageBoxIcon.Warning); }
            return;
        }
        var target=tasks.NotificationTarget(id);
        navigatingNotification=true;try{ShowManual();}finally{navigatingNotification=false;}
        Emit("notification-open-task",new { id=target.Id,subtaskId=target.SubtaskId });
    }
    private void RegisterKeys(){hotkeyOk=TryRegisterKey(data.Get("hotkey","Alt+Shift+T"),1);TryRegisterKey("Ctrl+Alt+D",2);}
    private bool TryRegisterKey(string text,int id)
    {
        UnregisterHotKey(Handle,id);uint modifiers=0x4000;Keys key=Keys.None;
        foreach(string part in text.Split('+',StringSplitOptions.TrimEntries|StringSplitOptions.RemoveEmptyEntries))
        {
            switch(part.ToLowerInvariant()) {case "ctrl":case "control":modifiers|=2;break;case "alt":modifiers|=1;break;case "shift":modifiers|=4;break;case "win":case "meta":modifiers|=8;break;default:if(!Enum.TryParse(part,true,out key))return false;break;}
        }
        return key!=Keys.None&&RegisterHotKey(Handle,id,modifiers,(uint)key);
    }
    private bool IsIsolated=>!string.IsNullOrWhiteSpace(Environment.GetEnvironmentVariable("TODO_DATA_DIR"));
    private bool AutostartEnabled()
    {
        if(IsIsolated)return false;try{return AutostartRegistration.Read().Enabled;}catch(COMException){return false;}
    }
    private string? AutostartProblem()
    {
        if(IsIsolated)return null;
        try{var state=AutostartRegistration.Read();return state.Exists?(!File.Exists(state.Executable)?"removed":!state.Enabled?"disabled":null):data.Get("autostart_wanted",false)?"removed":null;}
        catch(COMException){return data.Get("autostart_wanted",false)?"removed":null;}
    }
    private void SetAutostart(bool on)
    {
        if(IsIsolated)return;
        if(on)AutostartRegistration.Register(Environment.ProcessPath!);else AutostartRegistration.Remove();
        AutostartRegistration.RemoveLegacyEntries();
        data.Set("autostart_wanted",JsonValue.Create(on));
    }
    private void MigrateAutostart()
    {
        if(IsIsolated)return;
        try {
            AutostartRegistration.Repair(data,Environment.ProcessPath!);
        } catch(Exception error) when(error is System.Security.SecurityException or UnauthorizedAccessException or COMException or IOException) { }
    }
    private void RestoreGeometry()
    {
        if(data.Settings["window"] is not JsonObject w)return;
        int Read(string key,int fallback)=>w[key] is JsonValue v&&v.TryGetValue<int>(out var n)?n:fallback;
        Bounds=new Rectangle(Read("x",Left),Read("y",Top),Math.Max(MinimumSize.Width,Read("width",Width)),Math.Max(MinimumSize.Height,Read("height",Height)));
    }
    private void SaveGeometry()
    {
        if(edge is null||closing)return;var b=edge.ExpandedBounds;
        data.Set("window",new JsonObject{["x"]=b.X,["y"]=b.Y,["width"]=b.Width,["height"]=b.Height});
    }
    private async void OnFormClosingAsync(object? sender,FormClosingEventArgs e)
    {
        if(closing)return;
        e.Cancel=true;
        if(!quitting&&e.CloseReason==CloseReason.UserClosing){edge!.Hide();return;}
        geometryTimer.Stop();reminderTimer.Stop();SaveGeometry();closing=true;rendererSleep?.Cancel();rendererSleep?.Dispose();rendererSleep=null;
        try
        {
            if(ready&&web is not null&&!web.IsSuspended)await CaptureRendererState(web);
        }
        catch { /* Existing browser state remains intact if renderer is closing. */ }
        DisposeResources();
        Close();
    }
    private void DisposeResources()
    {
        if(resourcesDisposed)return;resourcesDisposed=true;closing=true;
        rendererSleep?.Cancel();rendererSleep?.Dispose();rendererSleep=null;
        if(IsHandleCreated){UnregisterHotKey(Handle,1);UnregisterHotKey(Handle,2);}
        edge?.Dispose();webController?.Close();webController=null;web=null;ready=false;deferredRendererEvents.Clear();tray.Visible=false;tray.ContextMenuStrip?.Dispose();tray.Dispose();appIcon.Dispose();geometryTimer.Dispose();reminderTimer.Dispose();
        if(notifications is not null){notifications.TaskActivated-=NotificationActivated;notifications.DeliveryFailed-=NotificationFailed;}
        try { tasks.Flush(); }
        catch(Exception error) when(error is IOException or UnauthorizedAccessException)
        { Trace.TraceError(error.ToString()); } // The pending file remains durable.
        if(fonts.IsValueCreated)fonts.Value.Dispose();
    }
    protected override void Dispose(bool disposing){if(disposing)DisposeResources();base.Dispose(disposing);}
    protected override void WndProc(ref Message m)
    {
        // Both NCCALCSIZE forms must keep the whole HWND as client area.
        // Focus changes can use wParam=FALSE; passing that form to DefWindowProc
        // restores the standard caption/insets over the transparent WebView.
        if(m.Msg==0x83){m.Result=IntPtr.Zero;return;}
        if(m.Msg==0x85 || m.Msg==0xae || m.Msg==0xaf){m.Result=IntPtr.Zero;return;}
        if(m.Msg==0x86){m.LParam=new IntPtr(-1);base.WndProc(ref m);return;}
        if(m.Msg==0x14){m.Result=new IntPtr(1);return;}
        // WM_TIMECHANGE and resume broadcasts invalidate wall-clock waits.
        if (ready && !closing && (m.Msg == 0x1E || (m.Msg == 0x218 && m.WParam.ToInt32() is 7 or 18)))
        {
            retryAfter = default;
            if (!rendererConcealed) Emit("clock-changed",null);
            reminderTimer.Stop();
            reminderTimer.Interval = 100;
            reminderTimer.Start();
        }
        if(m.Msg==0x312){if(m.WParam.ToInt32()==1)ShowManual();else if(m.WParam.ToInt32()==2)SetDnd(!data.Get("dnd",false));}
        if((uint)m.Msg==ShowMessage&&edge is not null)ShowManual();
        if((uint)m.Msg==Installation.ExitMessage){quitting=true;Close();m.Result=IntPtr.Zero;return;}
        base.WndProc(ref m);
    }
    public static void NotifyExisting()=>PostMessage(new IntPtr(0xffff),ShowMessage,IntPtr.Zero,IntPtr.Zero);
    [DllImport("user32.dll",CharSet=CharSet.Unicode)]static extern uint RegisterWindowMessage(string name);
    [DllImport("user32.dll")]static extern bool PostMessage(IntPtr window,uint message,IntPtr w,IntPtr l);
    [DllImport("user32.dll")]static extern bool RegisterHotKey(IntPtr window,int id,uint modifiers,uint key);
    [DllImport("user32.dll")]static extern bool UnregisterHotKey(IntPtr window,int id);
    [DllImport("user32.dll",EntryPoint="GetWindowLongW")]static extern int GetWindowLong(IntPtr window,int index);
    [DllImport("user32.dll",EntryPoint="SetWindowLongW",SetLastError=true)]static extern int SetWindowLong(IntPtr window,int index,int value);
    [DllImport("user32.dll",SetLastError=true)]static extern bool SetWindowPos(IntPtr window,IntPtr after,int x,int y,int width,int height,uint flags);
    [DllImport("user32.dll")]static extern bool IsWindowVisible(IntPtr window);
    [DllImport("user32.dll")]static extern bool ShowWindow(IntPtr window,int command);
    [DllImport("user32.dll")]static extern IntPtr GetForegroundWindow();
    [DllImport("user32.dll")]static extern bool SetForegroundWindow(IntPtr window);
}
