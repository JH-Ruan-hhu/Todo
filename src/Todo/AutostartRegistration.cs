using System.Runtime.InteropServices;
using System.Security.Principal;
using System.Xml.Linq;
using Microsoft.Win32;

namespace TodoApp;

public sealed record AutostartStatus(bool Exists,bool Enabled,string Executable,string Arguments,string Xml);

// A per-user logon task delays the whole process, rather than making the app
// start a browser engine while Windows is still bringing up the desktop.
public static class AutostartRegistration
{
    public const int DelaySeconds=15;
    public static string TaskName=>"Todo.StartAtLogon."+WindowsIdentity.GetCurrent().User!.Value;
    const string RunPath=@"Software\Microsoft\Windows\CurrentVersion\Run";

    sealed class Session:IDisposable
    {
        readonly List<object> owned=[];
        public dynamic Service {get;}
        public dynamic Folder {get;}
        public Session(){Service=Own(Activator.CreateInstance(Type.GetTypeFromProgID("Schedule.Service",true)!)!);Service.Connect();Folder=Own(Service.GetFolder(@"\"));}
        public dynamic Own(object value){owned.Add(value);return value;}
        public dynamic? Find(string name){try{return Own(Folder.GetTask(name));}catch(Exception e) when(e.HResult==unchecked((int)0x80070002)){return null;}}
        public void Dispose(){for(int i=owned.Count-1;i>=0;i--)if(Marshal.IsComObject(owned[i]))Marshal.ReleaseComObject(owned[i]);}
    }
    public static AutostartStatus Read(string? name=null)
    {
        using var session=new Session();dynamic? task=session.Find(name??TaskName);
        if(task is null)return new(false,false,"","","");
        string xml=task.Xml;var document=XDocument.Parse(xml);XNamespace ns=document.Root!.Name.Namespace;
        var exec=document.Root.Element(ns+"Actions")?.Element(ns+"Exec");
        return new(true,(bool)task.Enabled,(string?)exec?.Element(ns+"Command")??"",(string?)exec?.Element(ns+"Arguments")??"",xml);
    }
    public static void Register(string executable,bool enabled=true,string? name=null,string arguments="--autostart")
    {
        executable=Path.GetFullPath(executable);if(!File.Exists(executable))throw new FileNotFoundException("开机启动程序不存在。",executable);
        using var session=new Session();dynamic definition=session.Own(session.Service.NewTask(0));
        dynamic info=session.Own(definition.RegistrationInfo);info.Author="Todo";info.Description="Todo：当前用户登录后延迟 15 秒启动。";
        string sid=WindowsIdentity.GetCurrent().User!.Value;
        dynamic principal=session.Own(definition.Principal);principal.UserId=sid;principal.LogonType=3;principal.RunLevel=0;
        dynamic settings=session.Own(definition.Settings);settings.Enabled=enabled;settings.StartWhenAvailable=true;settings.DisallowStartIfOnBatteries=false;settings.StopIfGoingOnBatteries=false;settings.ExecutionTimeLimit="PT0S";settings.MultipleInstances=2;
        dynamic triggers=session.Own(definition.Triggers),trigger=session.Own(triggers.Create(9));trigger.Id="TodoLogon";trigger.UserId=sid;trigger.Delay="PT15S";trigger.Enabled=true;
        dynamic actions=session.Own(definition.Actions),action=session.Own(actions.Create(0));action.Path=executable;action.Arguments=arguments;action.WorkingDirectory=Path.GetDirectoryName(executable)!;
        session.Own(session.Folder.RegisterTaskDefinition(name??TaskName,definition,6,sid,null,3,null));
        var saved=Read(name);if(!saved.Exists||saved.Enabled!=enabled||!saved.Executable.Equals(executable,StringComparison.OrdinalIgnoreCase))throw new IOException("开机启动设置未能保存。");
    }
    public static void Remove(string? name=null)
    {
        using var session=new Session();if(session.Find(name??TaskName) is not null)session.Folder.DeleteTask(name??TaskName,0);
    }
    public static void RunForCheck(string name){using var session=new Session();dynamic? task=session.Find(name);if(task is null)throw new InvalidOperationException("检查启动项不存在。");session.Own(task.Run(null));}
    public static bool HasLegacyEntry()
    {
        using var key=Registry.CurrentUser.OpenSubKey(RunPath);
        return key?.GetValue("Todo") is string todo&&Owned(todo)||key?.GetValue("Mist Todo") is string mist&&Owned(mist);
    }
    static bool Owned(string value)=>value.Contains("todo",StringComparison.OrdinalIgnoreCase)&&value.Contains("--autostart",StringComparison.OrdinalIgnoreCase);
    static bool LegacyEnabled()
    {
        using var run=Registry.CurrentUser.OpenSubKey(RunPath);
        using var approved=Registry.CurrentUser.OpenSubKey(@"Software\Microsoft\Windows\CurrentVersion\Explorer\StartupApproved\Run");
        foreach(string name in new[]{"Todo","Mist Todo"})if(run?.GetValue(name) is string command&&Owned(command)&&approved?.GetValue(name) is byte[] bytes&&bytes.Length>0&&bytes[0] is 3 or 7)return false;
        return true;
    }
    public static void RemoveLegacyEntries()
    {
        using var key=Registry.CurrentUser.OpenSubKey(RunPath,true);
        foreach(string name in new[]{"Todo","Mist Todo"})if(key?.GetValue(name) is string value&&Owned(value))key.DeleteValue(name,false);
    }
    public static void Repair(DataStore data,string executable)
    {
        var current=Read();bool wanted=data.Get("autostart_wanted",false)||HasLegacyEntry()||current.Exists;
        if(data.Settings["autostart_wanted"] is System.Text.Json.Nodes.JsonValue explicitChoice&&explicitChoice.TryGetValue<bool>(out bool on)&&!on){Remove();RemoveLegacyEntries();return;}
        if(!wanted)return;
        // Preserve a user-disabled task while repairing a moved executable.
        if(!current.Exists||!current.Executable.Equals(Path.GetFullPath(executable),StringComparison.OrdinalIgnoreCase)||current.Arguments!="--autostart")
        {
            data.CreateBackup("before-startup-repair");
            using(var legacy=Registry.CurrentUser.OpenSubKey(RunPath))if(legacy?.GetValue("Todo") is string command&&Owned(command))data.Set("legacy_autostart_command",System.Text.Json.Nodes.JsonValue.Create(command));
            Register(executable,current.Exists?current.Enabled:LegacyEnabled());
        }
        RemoveLegacyEntries();data.Set("autostart_wanted",System.Text.Json.Nodes.JsonValue.Create(true));
    }
}
