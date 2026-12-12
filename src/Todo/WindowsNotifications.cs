using System.Reflection;
using System.Runtime.InteropServices;
using System.Security.Cryptography;
using System.Text;
using System.Xml.Linq;
using Microsoft.Win32;
using Windows.Data.Xml.Dom;
using Windows.UI.Notifications;
using Windows.Foundation;

namespace TodoApp;

// Windows notification-center toasts, not NotifyIcon/Shell_NotifyIcon balloons.
// Stable identity keeps notification preferences intact across portable updates.
public sealed class WindowsNotifications : IDisposable
{
    public const string DefaultAppId = "Todo.Desktop";
    public static readonly Guid DefaultActivator = new("a9516420-b663-4abd-9f13-71bb425e589b");
    readonly string appId, logPath, iconPath;
    readonly Guid activatorId;
    string? shortcut;
    readonly NotificationFactory factory;
    readonly Dictionary<string, LiveToast> live = [];
    readonly object liveGate=new();
    sealed class LiveToast(ToastNotification toast)
    {
        internal readonly ToastNotification Toast=toast;
        internal TypedEventHandler<ToastNotification,ToastFailedEventArgs> Failed=null!;
        internal TypedEventHandler<ToastNotification,ToastDismissedEventArgs> Dismissed=null!;
        internal readonly DateTimeOffset Expires=DateTimeOffset.Now.AddDays(3);
        internal void Detach(){try{Toast.Failed-=Failed;}catch(COMException){}try{Toast.Dismissed-=Dismissed;}catch(COMException){}}
    }
    void ReleaseToast(string id,LiveToast? expected=null)
    {
        LiveToast? removed=null;lock(liveGate){if(live.TryGetValue(id,out var current)&&(expected is null||ReferenceEquals(expected,current))){live.Remove(id);removed=current;}}
        removed?.Detach();
    }
    void TrackToast(string id,ToastNotification toast)
    {
        ReleaseToast(id);var entry=new LiveToast(toast);
        entry.Failed=(_,error)=>{ReleaseToast(id,entry);Error(error.ErrorCode.Message);DeliveryFailed?.Invoke(id);};
        entry.Dismissed=(_,_)=>ReleaseToast(id,entry);
        try{toast.Failed+=entry.Failed;toast.Dismissed+=entry.Dismissed;}catch{entry.Detach();throw;}
        LiveToast? evicted=null;lock(liveGate){if(live.Count>=128){var oldest=live.First();live.Remove(oldest.Key);evicted=oldest.Value;}live[id]=entry;}evicted?.Detach();
    }
    uint registration;
    bool disposed, initializedCom;
    string? lastError;
    public event Action<string>? TaskActivated;
    public event Action<string>? DeliveryFailed;
    string? pendingTask;
    public string? TakePendingTask()=>Interlocked.Exchange(ref pendingTask,null);
    public string AppId => appId;
    public Guid ActivatorId => activatorId;
    public string? LastError => lastError;

    public WindowsNotifications(string dataDirectory, string appId = DefaultAppId, Guid? activatorId = null)
    {
        this.appId = appId; this.activatorId = activatorId ?? DefaultActivator;
        string directory = Path.Combine(dataDirectory, "notifications"); Directory.CreateDirectory(directory);
        logPath = Path.Combine(directory, "notification-error.txt"); iconPath = Path.Combine(directory, "Todo.png");
        factory = new NotificationFactory(Activated);
        try
        {
            int init = CoInitializeEx(IntPtr.Zero, 2); initializedCom = init >= 0;
            if (init < 0 && init != unchecked((int)0x80010106)) Marshal.ThrowExceptionForHR(init);
            if (!File.Exists(iconPath))
            {
                using var source = Assembly.GetExecutingAssembly().GetManifestResourceStream("app.ico")!;
                using var icon = new Icon(source, 64, 64); using var bitmap = icon.ToBitmap();
                bitmap.Save(iconPath, System.Drawing.Imaging.ImageFormat.Png);
            }
            using (var identity = Registry.CurrentUser.CreateSubKey(@"Software\Classes\AppUserModelId\" + appId))
            {
                identity.SetValue("DisplayName", "Todo"); identity.SetValue("IconUri", iconPath);
                identity.SetValue("CustomActivator", this.activatorId.ToString("B"));
            }
            using (var server = Registry.CurrentUser.CreateSubKey(@"Software\Classes\CLSID\" + this.activatorId.ToString("B") + @"\LocalServer32"))
                server.SetValue(null, '"' + Environment.ProcessPath + "\" --notification-activation");
            shortcut=NotificationIdentity.Register(appId,this.activatorId,Environment.ProcessPath!);
            Guid id = this.activatorId;
            Marshal.ThrowExceptionForHR(CoRegisterClassObject(ref id, factory, 4, 1, out registration));
        }
        catch (Exception error) when (error is COMException or UnauthorizedAccessException or System.Security.SecurityException or IOException)
        { Error(error.Message); }
    }

    internal static string Tag(string taskId) => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(taskId)))[..32];
    internal string Content(string taskId, string title, string? stamp = null)
    {
        string launch = "task=" + Uri.EscapeDataString(taskId);
        XElement Action(string label,string verb) => new("action",new XAttribute("content",label),
            new XAttribute("arguments",launch+"&do="+verb+"&due="+Uri.EscapeDataString(stamp ?? "")),
            new XAttribute("activationType","foreground"));
        return new XElement("toast", new XAttribute("launch", launch),
            new XElement("visual", new XElement("binding", new XAttribute("template", "ToastGeneric"),
                new XElement("text", "待办未完成"), new XElement("text", title),
                new XElement("text", new XAttribute("placement", "attribution"), "Todo · 已到提醒时间"),
                new XElement("image", new XAttribute("placement", "appLogoOverride"), new XAttribute("src", new Uri(iconPath).AbsoluteUri)))),
            new XElement("actions",Action("完成","done"),Action("10 分钟后","10"),
                Action("1 小时后","60"),Action("明天提醒","tomorrow"))).ToString(SaveOptions.DisableFormatting);
    }
    public bool ShowTask(string taskId, string title) => ShowTask(taskId,title,null);
    public bool ShowTask(string taskId, string title, string? stamp)
    {
        if (disposed || registration == 0) return false;
        string step="create-notifier";
        try
        {
            var notifier = ToastNotificationManager.CreateToastNotifier(appId);
            step="notification-setting";
            NotificationSetting setting;
            try{setting=notifier.Setting;}
            // A newly registered unpackaged sender has no notification-settings
            // record until its first submission. Other permission errors fail.
            catch(COMException error) when(error.HResult==unchecked((int)0x80070490)){setting=NotificationSetting.Enabled;}
            if (setting != NotificationSetting.Enabled) { Error("Windows 通知当前已关闭：" + setting); return false; }
            step="toast-content";
            var xml = new XmlDocument(); xml.LoadXml(Content(taskId, title, stamp));
            var toast = new ToastNotification(xml) { Tag = Tag(taskId), Group = "tasks", ExpirationTime = DateTimeOffset.Now.AddDays(3) };
            TrackToast(taskId,toast);step="show";notifier.Show(toast); lastError = null;
            return true;
        }
        catch (Exception error) when (error is COMException or InvalidOperationException or ArgumentException)
        { ReleaseToast(taskId);Error(step+": "+error+" (0x"+error.HResult.ToString("X8")+")"); return false; }
    }
    internal void WithdrawTask(string id)
    {
        if (disposed || registration == 0) return;
        ReleaseToast(id);
        try { ToastNotificationManager.History.Remove(Tag(id),"tasks",appId); }
        catch (COMException error) { Error(error.Message); }
    }

    public void KeepTasks(IEnumerable<string> taskIds)
    {
        if (disposed || registration == 0) return;
        var keep = taskIds.Select(Tag).ToHashSet(StringComparer.Ordinal);
        try
        {
            foreach (var toast in ToastNotificationManager.History.GetHistory(appId))
                if (toast.Group == "tasks" && !keep.Contains(toast.Tag)) ToastNotificationManager.History.Remove(toast.Tag, "tasks", appId);
        }
        catch (COMException error) { Error(error.Message); }
        string[] remove;lock(liveGate)remove=live.Where(pair=>!keep.Contains(Tag(pair.Key))||pair.Value.Expires<=DateTimeOffset.Now).Select(pair=>pair.Key).ToArray();
        foreach(string id in remove)ReleaseToast(id);
    }
    void Activated(string source, string arguments)
    {
        if (disposed || source != appId || !arguments.StartsWith("task=", StringComparison.Ordinal)) return;
        try
        {
            if (arguments.Length > 2048) return;
            string token = arguments.Contains("&do=",StringComparison.Ordinal)
                ? arguments : Uri.UnescapeDataString(arguments[5..]);
            if (token.Length==0) return;
            if (TaskActivated is { } callback) callback(token);
            else Interlocked.Exchange(ref pendingTask,token);
        }
        catch (UriFormatException) { }
    }
    void Error(string message)
    {
        if (message == lastError) return; lastError = message;
        try { File.WriteAllText(logPath, DateTimeOffset.Now + Environment.NewLine + message); } catch (IOException) { } catch (UnauthorizedAccessException) { }
    }
    public void Dispose()
    {
        if (disposed) return; disposed = true;
        if (registration != 0) CoRevokeClassObject(registration);
        LiveToast[] remaining;lock(liveGate){remaining=live.Values.ToArray();live.Clear();}foreach(var entry in remaining)entry.Detach();GC.KeepAlive(factory);
        if (initializedCom) CoUninitialize();
    }
    // Used only by isolated diagnostic identities, never on normal app exit.
    public void RemoveDiagnosticRegistration()
    {
        if (appId == DefaultAppId || activatorId == DefaultActivator) throw new InvalidOperationException("不能删除正常通知注册");
        ToastNotificationManager.History.Clear(appId);
        Registry.CurrentUser.DeleteSubKeyTree(@"Software\Classes\AppUserModelId\" + appId, false);
        Registry.CurrentUser.DeleteSubKeyTree(@"Software\Classes\CLSID\" + activatorId.ToString("B"), false);
        Registry.CurrentUser.DeleteSubKeyTree(@"Software\Microsoft\Windows\CurrentVersion\Notifications\Settings\"+appId,false);
        if(shortcut is not null)File.Delete(shortcut);
    }
    [DllImport("ole32.dll")] static extern int CoInitializeEx(IntPtr reserved, uint concurrency);
    [DllImport("ole32.dll")] static extern void CoUninitialize();
    [DllImport("ole32.dll")] static extern int CoRegisterClassObject(ref Guid clsid, [MarshalAs(UnmanagedType.Interface)] INotificationFactory factory, uint context, uint flags, out uint registration);
    [DllImport("ole32.dll")] static extern int CoRevokeClassObject(uint registration);
}

[ComVisible(true), Guid("53E31837-6600-4A81-9395-75CFFE746F94"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
public interface INotificationActivation
{
    void Activate([MarshalAs(UnmanagedType.LPWStr)] string appId, [MarshalAs(UnmanagedType.LPWStr)] string arguments, IntPtr userInput, uint count);
}
[ComVisible(true), ClassInterface(ClassInterfaceType.None), ComDefaultInterface(typeof(INotificationActivation))]
public sealed class NotificationActivation(Action<string, string> callback) : INotificationActivation
{
    public void Activate(string appId, string arguments, IntPtr userInput, uint count) => callback(appId, arguments);
}
[ComVisible(true), Guid("00000001-0000-0000-C000-000000000046"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
public interface INotificationFactory
{
    [PreserveSig] int CreateInstance(IntPtr outer, ref Guid iid, out IntPtr instance);
    [PreserveSig] int LockServer([MarshalAs(UnmanagedType.Bool)] bool locked);
}
[ComVisible(true), ClassInterface(ClassInterfaceType.None)]
public sealed class NotificationFactory(Action<string, string> callback) : INotificationFactory
{
    public int CreateInstance(IntPtr outer, ref Guid iid, out IntPtr instance)
    {
        instance = IntPtr.Zero;
        if (outer != IntPtr.Zero) return unchecked((int)0x80040110);
        IntPtr unknown = Marshal.GetIUnknownForObject(new NotificationActivation(callback));
        try { return Marshal.QueryInterface(unknown, in iid, out instance); }
        finally { Marshal.Release(unknown); }
    }
    public int LockServer(bool locked) => 0;
}
