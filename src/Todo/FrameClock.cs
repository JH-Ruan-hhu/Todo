using System.Diagnostics;
using System.Runtime.InteropServices;

namespace TodoApp;

// Only PostMessage runs off the UI thread. At most one frame is pending:
// a busy UI skips obsolete frames instead of replaying a backlog.
internal sealed class FrameClock : IDisposable
{
    internal static readonly uint Message = RegisterWindowMessage("Todo.AnimationFrame.2");
    readonly AutoResetEvent changed = new(false);
    readonly object gate = new();
    readonly double cadence;
    Thread? worker;
    IntPtr target;
    string display = "";
    bool animate, stopping;
    long deadline = -1;
    int queued, revision;
    internal string Backend { get; private set; } = "idle";
    internal double RefreshHz { get; private set; } = 60;
    // An explicit cadence uses the same timer fallback, useful for hosts that
    // cannot consume a physical display's vblank. Todo normally leaves it zero.
    internal FrameClock(double cadence = 0) { this.cadence = cadence is >= 24 and <= 1000 ? cadence : 0; }

    public void Schedule(IntPtr window, string? device, bool animation, long due)
    {
        lock (gate)
        {
            if (stopping) return;
            string next = device ?? "";
            if (target == window && display == next && animate == animation && deadline == due) return;
            if (display != next) revision++;
            target = window; display = next; animate = animation; deadline = due;
            worker ??= StartWorker(); changed.Set();
        }
    }
    Thread StartWorker()
    {
        var thread = new Thread(Run) { IsBackground = true, Name = "Todo display frames" };
        thread.Start(); return thread;
    }
    public void Acknowledge() => Interlocked.Exchange(ref queued, 0);
    public void Stop() => Schedule(IntPtr.Zero, display, false, -1);
    public void InvalidateDisplay() { lock (gate) { revision++; if (!stopping) changed.Set(); } }
    void Post(IntPtr window)
    {
        if (window != IntPtr.Zero && Interlocked.Exchange(ref queued, 1) == 0 && !PostMessage(window, Message, IntPtr.Zero, IntPtr.Zero))
            Interlocked.Exchange(ref queued, 0);
    }
    void Run()
    {
        uint adapter = 0, source = 0;
        int openedRevision = -1, quickReturns = 0;
        IntPtr timer = CreateWaitableTimerEx(IntPtr.Zero, null, 2, 0x1f0003);
        if (timer == IntPtr.Zero) timer = CreateWaitableTimerEx(IntPtr.Zero, null, 0, 0x1f0003);
        long nextTick = 0;
        try
        {
            while (true)
            {
                IntPtr window; string device; bool run; long due; int currentRevision;
                lock (gate) { if (stopping) break; window = target; device = display; run = animate; due = deadline; currentRevision = revision; }
                if (!run)
                {
                    Backend = "idle"; nextTick = 0;
                    int delay = due < 0 ? Timeout.Infinite : (int)Math.Clamp(due - Environment.TickCount64, 0, int.MaxValue);
                    if (delay != 0) { changed.WaitOne(delay); continue; }
                    lock (gate) { if (deadline != due || animate) continue; deadline = -1; }
                    Post(window); continue;
                }
                if (openedRevision != currentRevision)
                {
                    if (adapter != 0) { D3DKMTCloseAdapter(ref adapter); adapter = 0; }
                    IntPtr dc = CreateDC("DISPLAY", device, null, IntPtr.Zero);
                    if (dc != IntPtr.Zero)
                    {
                        try
                        {
                            int hz = GetDeviceCaps(dc, 116); RefreshHz = cadence > 0 ? cadence : hz is >= 24 and <= 1000 ? hz : 60;
                            var open = new OpenAdapter { Dc = dc };
                            if (cadence <= 0 && D3DKMTOpenAdapterFromHdc(ref open) >= 0) { adapter = open.Adapter; source = open.Source; }
                        }
                        finally { DeleteDC(dc); }
                    }
                    openedRevision = currentRevision; nextTick = 0; quickReturns = 0;
                }
                long before = Stopwatch.GetTimestamp();
                bool synced = false;
                if (adapter != 0)
                {
                    var wait = new VerticalBlank { Adapter = adapter, Source = source };
                    synced = D3DKMTWaitForVerticalBlankEvent(ref wait) >= 0;
                    if (!synced) { D3DKMTCloseAdapter(ref adapter); adapter = 0; }
                }
                double interval = 1000 / RefreshHz;
                // The first wait can legitimately begin just before vblank.
                // Only repeated immediate returns indicate an unusable source.
                quickReturns = synced && Stopwatch.GetElapsedTime(before).TotalMilliseconds < interval * .25 ? quickReturns + 1 : 0;
                if (!synced || quickReturns >= 2)
                {
                    Backend = "high-resolution timer";
                    long now = Stopwatch.GetTimestamp(), period = (long)(Stopwatch.Frequency / RefreshHz);
                    if (nextTick <= now || nextTick > now + period * 2) nextTick = now + period;
                    long due100ns = -Math.Max(1, (long)((nextTick - now) * (10000000.0 / Stopwatch.Frequency)));
                    if (timer != IntPtr.Zero && SetWaitableTimerEx(timer, ref due100ns, 0, IntPtr.Zero, IntPtr.Zero, IntPtr.Zero, 0))
                        WaitForSingleObject(timer, 100);
                    else changed.WaitOne(Math.Max(1, (int)Math.Round(interval)));
                    nextTick += period;
                }
                else { Backend = "display vblank"; nextTick = 0; }
                lock (gate) { if (stopping) break; if (!animate || target != window || revision != currentRevision) continue; }
                Post(window);
            }
        }
        finally
        {
            if (adapter != 0) D3DKMTCloseAdapter(ref adapter);
            if (timer != IntPtr.Zero) CloseHandle(timer);
            changed.Dispose();
        }
    }
    public void Dispose()
    {
        lock (gate) { if (stopping) return; stopping = true; target = IntPtr.Zero; changed.Set(); }
        // Never wait for a display driver on the UI thread.
        if (worker == null) changed.Dispose();
    }
    [StructLayout(LayoutKind.Sequential)] struct OpenAdapter { public IntPtr Dc; public uint Adapter, LuidLow; public int LuidHigh; public uint Source; }
    [StructLayout(LayoutKind.Sequential)] struct VerticalBlank { public uint Adapter, Device, Source; }
    [DllImport("gdi32.dll")] static extern int D3DKMTOpenAdapterFromHdc(ref OpenAdapter open);
    [DllImport("gdi32.dll")] static extern int D3DKMTWaitForVerticalBlankEvent(ref VerticalBlank wait);
    [DllImport("gdi32.dll")] static extern int D3DKMTCloseAdapter(ref uint adapter);
    [DllImport("gdi32.dll", CharSet = CharSet.Unicode, EntryPoint = "CreateDCW")] static extern IntPtr CreateDC(string driver, string device, string? output, IntPtr mode);
    [DllImport("gdi32.dll")] static extern bool DeleteDC(IntPtr dc);
    [DllImport("gdi32.dll")] static extern int GetDeviceCaps(IntPtr dc, int index);
    [DllImport("user32.dll", CharSet = CharSet.Unicode, EntryPoint = "RegisterWindowMessageW")] static extern uint RegisterWindowMessage(string name);
    [DllImport("user32.dll", EntryPoint = "PostMessageW")] static extern bool PostMessage(IntPtr window, uint message, IntPtr w, IntPtr l);
    [DllImport("kernel32.dll", CharSet = CharSet.Unicode, EntryPoint = "CreateWaitableTimerExW")] static extern IntPtr CreateWaitableTimerEx(IntPtr attributes, string? name, uint flags, uint access);
    [DllImport("kernel32.dll")] static extern bool SetWaitableTimerEx(IntPtr timer, ref long due, int period, IntPtr callback, IntPtr argument, IntPtr context, uint tolerance);
    [DllImport("kernel32.dll")] static extern uint WaitForSingleObject(IntPtr handle, uint milliseconds);
    [DllImport("kernel32.dll")] static extern bool CloseHandle(IntPtr handle);
}
