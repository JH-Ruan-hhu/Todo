namespace TodoApp;

internal static class Program
{
    [STAThread]
    static void Main(string[] args)
    {
        if(Installation.TryHandle(args,out int installCode)){Environment.ExitCode=installCode;return;}
        Application.SetHighDpiMode(HighDpiMode.PerMonitorV2);
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        bool isolated = !string.IsNullOrWhiteSpace(Environment.GetEnvironmentVariable("TODO_DATA_DIR"));
        using var mutex = new Mutex(true, isolated ? "Todo.Isolated."+Environment.ProcessId : @"Local\Todo.Desktop.v1", out bool first);
        if (!first) { if (!args.Contains("--notification-activation")) MainForm.NotifyExisting(); return; }
        try
        {
            var dir = Environment.GetEnvironmentVariable("TODO_DATA_DIR") ?? Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData), "Todo");
            var data = new DataStore(dir);
            Installation.RetireFontCache(dir);
            using var notifications = isolated ? null : new WindowsNotifications(dir);
            Application.Run(new MainForm(data, args.Contains("--autostart"),notifications));
        }
        catch(Exception ex) { MessageBox.Show(ex.Message,"Todo",MessageBoxButtons.OK,MessageBoxIcon.Error); }
    }
}
