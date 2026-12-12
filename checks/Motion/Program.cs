using System.Diagnostics;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Text.Json;
using System.Text.Json.Nodes;
using Microsoft.Web.WebView2.Core;
using TodoApp;

internal static class MotionChecks
{
    const BindingFlags Private = BindingFlags.Instance | BindingFlags.NonPublic;
    static readonly List<string> checks = [];
    static readonly List<(string Kind, object Value, string Phase)> trace = [];
    static string phase = "physical-display";
    static readonly List<double> latency = [];
    static readonly List<double> jumps = [];
    static bool inputAvailable;
    static void Check(bool ok, string name) { if (!ok) throw new Exception(name); checks.Add(name); }
    static T Field<T>(object owner, string field) => (T)owner.GetType().GetField(field, Private)!.GetValue(owner)!;
    static async Task Until(Func<bool> condition, int timeout = 4000)
    {
        long start = Stopwatch.GetTimestamp();
        while (!condition()) { if (Stopwatch.GetElapsedTime(start).TotalMilliseconds > timeout) throw new Exception("Timed out"); await Task.Delay(2); }
    }
    [STAThread] static void Main(string[] args)
    {
        Application.SetHighDpiMode(HighDpiMode.PerMonitorV2); Application.EnableVisualStyles();
        string output = Path.GetFullPath(args[0]), profile = Path.Combine(Path.GetDirectoryName(output)!, "motion-profile");
        Directory.CreateDirectory(profile); Environment.SetEnvironmentVariable("TODO_DATA_DIR", profile);
        bool passed = false; object? browser = null; Point original = Cursor.Position;
        Rectangle work = Screen.AllScreens.OrderBy(s => s.Bounds.Right).Last().WorkingArea;
        checks.Add("Displays: " + JsonSerializer.Serialize(Screen.AllScreens.Select(s => new { s.DeviceName, s.Bounds, s.WorkingArea })));
        try
        {
            CheckMath();
            File.WriteAllText(Path.Combine(profile, "settings.json"), JsonSerializer.Serialize(new { view = "done", opacity = 40, collapse_mode = "desktop", edge_animation_ms = 120, edge_reveal_delay_ms = 0, edge_hide_delay_ms = 3000, fullscreen_avoid = true, last_briefing_date = DateTime.Today.ToString("yyyy-MM-dd"), window = new { x = work.Right - 360, y = work.Top + 60, width = 360, height = 380 } }));
            var tasks = Enumerable.Range(1, 70).Select(i => new { id = "motion-" + i, title = "动画位置检查 " + i, status = "done", quadrant = 1, created_at = "2026-12-06T09:00:00+08:00", completed_at = "2026-12-06T10:00:00+08:00", updated_at = "2026-12-06T10:00:00+08:00", deleted = false, order = i }).ToArray();
            File.WriteAllText(Path.Combine(profile, "tasks.json"), JsonSerializer.Serialize(new { version = 2, tasks }));
            var store = new DataStore(profile);
            Check(store.Get("edge_animation_ms", 120) == -1, "Former 120 ms default migrates to directional defaults");
            foreach (int choice in new[] { 0, 80, 200 })
            {
                string legacy = Path.Combine(profile, "legacy-" + choice); Directory.CreateDirectory(legacy);
                File.WriteAllText(Path.Combine(legacy, "settings.json"), JsonSerializer.Serialize(new { edge_animation_ms = choice, opacity = 13, browser_state = new { view = "done", top = 520 }, custom_field = "keep" }));
                var migrated = new DataStore(legacy);
                Check(migrated.Get("edge_animation_ms", -1) == choice && migrated.Get("opacity", 0) == 13 && migrated.Get("custom_field", "") == "keep" && migrated.Settings["browser_state"]!["top"]!.GetValue<int>() == 520, "Preserve animation choice and other settings: " + choice);
            }
            using var host = new MainForm(store, false);
            host.Shown += async (_, _) =>
            {
                try
                {
                    await Until(() => Field<bool>(host, "ready"), 20000);
                    var web = Field<CoreWebView2>(host, "web");
                    for (int i = 0; i < 50; i++) { if (await web.ExecuteScriptAsync("typeof window.todoCaptureState==='function'") == "true") break; await Task.Delay(30); }
                    await web.ExecuteScriptAsync("document.querySelector('#list').scrollTop=520");
                    await Task.Delay(100);
                    const string snapshot = "JSON.stringify((()=>{const e=document.querySelector('#list'),w=document.querySelector('.window');return {top:e.scrollTop,width:e.clientWidth,height:e.clientHeight,rows:e.querySelectorAll('[data-id]').length,radius:getComputedStyle(w).borderRadius,background:getComputedStyle(w).backgroundColor,opacity:getComputedStyle(w).opacity}})())";
                    var edge = Field<EdgeWindow>(host, "edge");
                    typeof(EdgeWindow).GetProperty("Trace", Private)!.SetValue(edge, (Action<string, object>)((kind, value) => trace.Add((kind, value, phase))));
                    Point outside = new(work.Right - 600, work.Top + 550), trigger = new(work.Right - 1, work.Top + 180);
                    Move(outside); await Task.Delay(30);
                    inputAvailable = Distance(Cursor.Position, outside) <= 3;
                    checks.Add("OS mouse injection available: " + inputAvailable + "; actual=" + Cursor.Position);
                    store.Set("collapse_mode", JsonValue.Create("edge")); edge.Configure(store.Settings);
                    host.Location = new Point(work.Right - host.Width, work.Top + 60); edge.EnsureOnScreen();
                    await Task.Delay(100);
                    int openX = edge.ExpandedBounds.X;
                    string before = await web.ExecuteScriptAsync(snapshot);
                    checks.Add("Native starting state: bounds=" + host.Bounds + "; side=" + Field<object>(edge,"side") + "; held=" + Field<bool>(edge,"held") + "; pinned=" + Field<bool>(edge,"pinned") + "; suppressed=" + edge.Suppressed);
                    if (!inputAvailable) edge.SetHold(true);
                    for (int i = 0; i < 6; i++)
                    {
                        if (inputAvailable) Move(outside); else edge.SetHold(false);
                        edge.Hide(); await Until(() => !Field<bool>(edge, "sliding"));
                        Check(Field<bool>(edge,"tucked"), "Native window tucks before trigger " + (i + 1));
                        int initial = host.Left; long start = Stopwatch.GetTimestamp(), first = 0;
                        void Moved(object? s, EventArgs e) { if (first == 0 && host.Left != initial) first = Stopwatch.GetTimestamp(); }
                        host.LocationChanged += Moved;
                        if (inputAvailable) Move(trigger); else { edge.SetHold(true); edge.Reveal(false); }
                        await Until(() => !Field<bool>(edge, "sliding") && host.Left == openX);
                        host.LocationChanged -= Moved;
                        Check(first != 0, "Opening produces a real native window move " + (i + 1));
                        latency.Add((first - start) * 1000.0 / Stopwatch.Frequency);
                        Check(GetForegroundWindow() != host.Handle, "Automatic reveal does not activate Todo " + (i + 1));
                    }
                    for (int i = 0; i < 12; i++)
                    {
                        bool close = i % 2 == 0;
                        if (inputAvailable) Move(close ? outside : trigger); else edge.SetHold(!close);
                        Point beforeMove = host.Location;
                        if (close) edge.Hide(); else edge.Reveal(false);
                        jumps.Add(Distance(host.Location, beforeMove));
                        await Task.Delay(38);
                    }
                    if (inputAvailable) Move(trigger); else edge.SetHold(true);
                    edge.Reveal(false); await Until(() => !Field<bool>(edge, "sliding"));
                    Check(jumps.Max() < 12, "Rapid reversals continue from the current native position");
                    string after = await web.ExecuteScriptAsync(snapshot); browser = new { before, after };
                    Check(before == after, "Scroll position, content layout, background, opacity and radius remain identical");
                    phase = "UI-stall-coalescing";
                    Move(outside); edge.Hide(); await Task.Delay(25);
                    Thread.Sleep(55);
                    Check(Field<int>(Field<object>(edge, "frames"), "queued") == 1, "UI stall leaves at most one pending frame, no replay backlog");
                    await Until(() => !Field<bool>(edge, "sliding")); Move(trigger);
                    await Until(() => !Field<bool>(edge, "sliding") && host.Left == openX);
                    // Keep the real desktop modes untouched. Exercise the same
                    // native window at an explicit 60 Hz fallback cadence.
                    ((IDisposable)Field<object>(edge, "frames")).Dispose();
                    var clockType = typeof(EdgeWindow).Assembly.GetType("TodoApp.FrameClock")!;
                    object clock60 = Activator.CreateInstance(clockType, Private | BindingFlags.Public, null, [60.0], null)!;
                    typeof(EdgeWindow).GetField("frames", Private)!.SetValue(edge, clock60);
                    phase = "60Hz-timer-cadence";
                    for (int i = 0; i < 4; i++)
                    {
                        Move(outside); edge.Hide(); await Until(() => !Field<bool>(edge, "sliding"));
                        Move(trigger); await Until(() => !Field<bool>(edge, "sliding") && host.Left == openX);
                    }
                    for (int i = 0; i < 8; i++)
                    {
                        Point current = host.Location;
                        if (i % 2 == 0) { Move(outside); edge.Hide(); } else { Move(trigger); edge.Reveal(false); }
                        jumps.Add(Distance(host.Location, current)); await Task.Delay(38);
                    }
                    Move(trigger); edge.Reveal(false); await Until(() => !Field<bool>(edge, "sliding"));
                    Check(jumps.Max() < 12, "Rapid reversal also remains continuous at 60 Hz cadence");
                    Check(await web.ExecuteScriptAsync(snapshot) == before, "60 Hz cadence also preserves content and scrolling");
                    int frameCount = trace.Count(e => e.Kind == "frame"); await Task.Delay(200);
                    Check(trace.Count(e => e.Kind == "frame") == frameCount, "Idle window stops animation frame updates");
                    await web.ExecuteScriptAsync("document.querySelector('#settings-btn').click()"); await Task.Delay(100);
                    string settings = await web.ExecuteScriptAsync("[...document.querySelectorAll('.todo-setting-select')].map(e=>e.value)");
                    Check(settings == "[\"0\",\"3000\",\"-1\"]", "Settings show zero reveal delay and the new default animation profile");
                    await web.ExecuteScriptAsync("document.querySelector('#settings-back').click()");
                    edge.SetHold(true);
                    store.Set("edge_animation_ms", JsonValue.Create(0)); edge.Configure(store.Settings);
                    edge.SetHold(false); if (inputAvailable) Move(outside); edge.Hide();
                    Check(!Field<bool>(edge, "sliding") && Field<bool>(edge, "tucked"), "Animation-off still tucks immediately");
                    if (inputAvailable) Move(trigger); edge.Reveal(false);
                    Check(!Field<bool>(edge, "sliding") && host.Left == openX, "Animation-off still reveals immediately");
                    Check(edge.HitTest(new(host.Right - 1, host.Bottom - 1)) == 17, "Native corner resizing remains available");
                    passed = true;
                }
                catch (Exception error) { checks.Add("FAIL: " + error); Environment.ExitCode = 1; }
                finally
                {
                    if (inputAvailable) Move(original);
                    host.GetType().GetField("quitting", Private)!.SetValue(host, true); host.Close();
                }
            };
            Application.Run(host);
        }
        catch (Exception error) { checks.Add("FAIL: " + error); Environment.ExitCode = 1; }
        var events = trace.Select(e => new { kind = e.Kind, phase = e.Phase, data = JsonSerializer.SerializeToNode(e.Value)!.AsObject() }).ToArray();
        var frames = events.Where(e => e.kind == "frame" && !e.data["first"]!.GetValue<bool>()).ToArray();
        var intervals = new List<double>(); var intervals60 = new List<double>();
        for (int i = 1; i < frames.Length; i++)
        {
            var a = frames[i - 1].data; var b = frames[i].data;
            if (frames[i].phase != frames[i - 1].phase) continue;
            if (frames[i].phase is not ("physical-display" or "60Hz-timer-cadence")) continue;
            if (b["elapsed"]!.GetValue<double>() <= a["elapsed"]!.GetValue<double>() || b["closing"]!.GetValue<bool>() != a["closing"]!.GetValue<bool>()) continue;
            (frames[i].phase == "60Hz-timer-cadence" ? intervals60 : intervals).Add((b["tick"]!.GetValue<long>() - a["tick"]!.GetValue<long>()) * 1000.0 / Stopwatch.Frequency);
        }
        var places = events.Where(e => e.kind == "place").ToArray();
        object Stats(IEnumerable<double> values) { var a = values.Order().ToArray(); return new { count = a.Length, min_ms = a.FirstOrDefault(), median_ms = a.ElementAtOrDefault(a.Length / 2), p95_ms = a.ElementAtOrDefault(Math.Max(0, (int)Math.Ceiling(a.Length * .95) - 1)), max_ms = a.LastOrDefault() }; }
        var result = new { passed, input_available = inputAvailable, timing_scope = "UI native window updates; not photodiode/panel presentation latency. Physical display mode unchanged; 60Hz is an actual software-paced window test, not physical 60Hz vblank.", frame_interval = Stats(intervals), frame_interval_60hz = Stats(intervals60), trigger_to_first_move = Stats(latency), trigger_method = inputAvailable ? "SendInput through native pointer hook" : "direct controller call; NOT a mouse latency measurement", rapid_max_immediate_jump_px = jumps.DefaultIfEmpty().Max(), frame_threads = frames.Select(f => f.data["thread"]!.GetValue<int>()).Distinct(), backends = frames.Select(f => f.data["backend"]!.GetValue<string>()).Distinct(), refresh_hz = frames.Select(f => f.data["hz"]!.GetValue<double>()).Distinct(), setwindowpos_calls = places.Count(p => p.data["moved"]!.GetValue<bool>()), setwindowrgn_calls = places.Count(p => p.data["region_changed"]!.GetValue<bool>()), browser, checks, events };
        Directory.CreateDirectory(Path.GetDirectoryName(output)!); File.WriteAllText(output, JsonSerializer.Serialize(result, new JsonSerializerOptions { WriteIndented = true }));
        Console.WriteLine(JsonSerializer.Serialize(new { passed, inputAvailable, checks, output }));
    }
    static void CheckMath()
    {
        foreach (int hz in new[] { 60, 120, 144 })
        {
            var open = new EdgeMotion(0, false, 0, 133, false); var close = new EdgeMotion(1, true, 0, 167, false);
            Check(open.At(0).Position == 0 && open.At(133).Position == 1 && close.At(167).Position == 0, "Exact endpoints at " + hz + " Hz sampling");
            foreach (var m in new[] { open, close })
                for (double t = 1000.0 / hz; t < m.DurationMs; t += 1000.0 / hz)
                {
                    MotionState s = m.At(t); var reversed = new EdgeMotion(s.Position, s.Velocity > 0, s.Velocity, 180, true);
                    MotionState initial = reversed.At(0);
                    if (Math.Abs(initial.Position - s.Position) > 1e-9 || Math.Abs(initial.Velocity - s.Velocity) > 1e-9) throw new Exception("Discontinuous reversal");
                    for (double r = 0; r <= reversed.DurationMs + 1; r += 1) { double p = reversed.At(r).Position; if (p < 0 || p > 1) throw new Exception("Overshoot"); }
                }
            checks.Add("Position/velocity continuity and bounded reversal at " + hz + " Hz sampling (simulation)");
        }
        Rectangle work = new(0, 0, 1920, 1040);
        Check(EdgeClip.Region(new(-300, 100, 360, 380), work, [new(0, 0, 1920, 1080)]) == null, "Physical offscreen motion requires no region");
        Check(EdgeClip.Region(new(-300, 100, 360, 380), work, [new(0, 0, 1920, 1080), new(-1920, 0, 1920, 1080)]).HasValue, "Adjacent display leakage is clipped");
        Check(EdgeClip.Region(new(-300, 100, 360, 380), work, [new(0, 0, 1920, 1080), new(-2020, 0, 1920, 1080)]).HasValue, "Display beyond a gap is clipped");
        Check(EdgeClip.Region(new(100, 1000, 360, 380), work, [new(0, 0, 1920, 1080)]).HasValue, "Taskbar boundary is clipped");
    }
    static double Distance(Point a, Point b) => Math.Sqrt((a.X - b.X) * (double)(a.X - b.X) + (a.Y - b.Y) * (double)(a.Y - b.Y));
    static void Move(Point point)
    {
        Rectangle desktop = SystemInformation.VirtualScreen;
        var input = new Input { Mouse = new Mouse { X = (int)((point.X - desktop.Left + .5) * 65536 / desktop.Width), Y = (int)((point.Y - desktop.Top + .5) * 65536 / desktop.Height), Flags = 0x8000 | 0x4000 | 0x2000 | 1 } };
        SendInput(1, [input], Marshal.SizeOf<Input>());
    }
    [StructLayout(LayoutKind.Sequential)] struct Mouse { public int X, Y; public uint Data, Flags, Time; public UIntPtr Extra; }
    [StructLayout(LayoutKind.Explicit, Size = 40)] struct Input { [FieldOffset(0)] public uint Type; [FieldOffset(8)] public Mouse Mouse; }
    [DllImport("user32.dll")] static extern uint SendInput(uint count, Input[] inputs, int size);
    [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
}
