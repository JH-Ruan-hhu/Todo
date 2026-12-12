using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Text.Json;

namespace TodoApp;

// Installer hooks only. User data stays outside the installed file manifest.
internal static class Installation
{
    internal static readonly uint ExitMessage=RegisterWindowMessage("Todo.Desktop.Exit.v1");
    internal static bool TryHandle(string[] args,out int code)
    {
        code=0;if(args.Length==0)return false;
        try
        {
            switch(args[0])
            {
                case "--prepare-install":code=Prepare(args.ElementAtOrDefault(1));return true;
                case "--register-install":
                    if(!Isolated){var data=new DataStore(DataDirectory);AutostartRegistration.Repair(data,Environment.ProcessPath!);}return true;
                case "--unregister-install":
                    if(!Isolated){AutostartRegistration.Remove();AutostartRegistration.RemoveLegacyEntries();}return true;
                default:return false;
            }
        }
        catch(Exception error) when(error is IOException or UnauthorizedAccessException or COMException or System.Security.SecurityException)
        {
            try{Directory.CreateDirectory(DataDirectory);File.WriteAllText(Path.Combine(DataDirectory,"installation-error.txt"),error.Message);}catch(IOException){}code=3;return true;
        }
    }
    static bool Isolated=>!string.IsNullOrWhiteSpace(Environment.GetEnvironmentVariable("TODO_DATA_DIR"));
    static string DataDirectory=>Environment.GetEnvironmentVariable("TODO_DATA_DIR")??Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData),"Todo");
    static int Prepare(string? installDirectory)
    {
        string? target=installDirectory is null?null:Path.GetFullPath(installDirectory).TrimEnd(Path.DirectorySeparatorChar)+Path.DirectorySeparatorChar;
        if(Isolated&&target is null)return 2;
        using var self=Process.GetCurrentProcess();var running=new List<Process>();
        try
        {
            foreach(var process in Process.GetProcesses())
            {
                bool keep=false;
                try
                {
                    if(process.Id==self.Id||process.SessionId!=self.SessionId||!process.ProcessName.StartsWith("Todo",StringComparison.OrdinalIgnoreCase))continue;
                    string? file=process.MainModule?.FileName;
                    if(file is null)continue;
                    var identity=FileVersionInfo.GetVersionInfo(file);
                    // NSIS also has ProductName=Todo. Only the desktop host
                    // has this description; never wait for our own installer.
                    if(identity.ProductName!="Todo"||identity.FileDescription!="Todo"||Isolated&&!file.StartsWith(target!,StringComparison.OrdinalIgnoreCase))continue;
                    keep=true;running.Add(process);
                }
                catch(Exception error) when(error is System.ComponentModel.Win32Exception or InvalidOperationException or FileNotFoundException){}
                finally{if(!keep)process.Dispose();}
            }
            foreach(var process in running)EnumWindows((window,_)=>{GetWindowThreadProcessId(window,out uint pid);if(pid==process.Id)PostMessage(window,ExitMessage,IntPtr.Zero,IntPtr.Zero);return true;},IntPtr.Zero);
            var watch=Stopwatch.StartNew();foreach(var process in running)if(!process.WaitForExit(Math.Max(0,10000-(int)watch.ElapsedMilliseconds)))return 2;
            BackupData();return 0;
        }
        finally{foreach(var process in running)process.Dispose();}
    }
    // Only the private copy written by older Todo builds, never a system font.
    internal static void RetireFontCache(string dataDirectory)
    {
        try
        {
            var dir = new DirectoryInfo(Path.Combine(dataDirectory,"fonts"));
            if (!dir.Exists || dir.Attributes.HasFlag(FileAttributes.ReparsePoint)) return;
            var file = new FileInfo(Path.Combine(dir.FullName,"MiSans-Regular.otf"));
            if (!file.Exists || file.Attributes.HasFlag(FileAttributes.ReparsePoint) || file.Length != 6569336) return;
            const string oldFont = "8E9CAA6F34F27C6BAAD1ECF0058CC13E1801EFFF698BC23E6E0B095D9A9ED9CB";
            using (var stream = file.OpenRead())
                if (Convert.ToHexString(System.Security.Cryptography.SHA256.HashData(stream)) != oldFont) return;
            file.Delete();
        }
        catch (Exception e) when (e is IOException or UnauthorizedAccessException or System.Security.SecurityException)
        {
            // A locked cache must never block startup.
        }
    }
    static void BackupData()
    {
        string source=DataDirectory;if(!Directory.Exists(source))return;
        var files=Directory.EnumerateFiles(source).Where(file=>file.EndsWith(".json",StringComparison.OrdinalIgnoreCase)||file.EndsWith(".json.bak",StringComparison.OrdinalIgnoreCase)||Path.GetFileName(file)=="migration-complete").ToArray();
        if(files.Length==0)return;
        string backup=Path.Combine(source,"installation-backups",DateTime.Now.ToString("yyyyMMdd-HHmmssfff"));Directory.CreateDirectory(backup);
        foreach(string file in files)File.Copy(file,Path.Combine(backup,Path.GetFileName(file)));
        File.WriteAllText(Path.Combine(backup,"backup-manifest.json"),JsonSerializer.Serialize(new{version=typeof(Installation).Assembly.GetName().Version?.ToString(),files=files.Select(Path.GetFileName)}));
    }
    delegate bool EnumCallback(IntPtr window,IntPtr data);
    [DllImport("user32.dll",CharSet=CharSet.Unicode)]static extern uint RegisterWindowMessage(string name);
    [DllImport("user32.dll")]static extern bool EnumWindows(EnumCallback callback,IntPtr data);
    [DllImport("user32.dll")]static extern uint GetWindowThreadProcessId(IntPtr window,out uint pid);
    [DllImport("user32.dll")]static extern bool PostMessage(IntPtr window,uint message,IntPtr w,IntPtr l);
}
