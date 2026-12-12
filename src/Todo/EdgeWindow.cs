using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Text;
using System.Text.Json.Nodes;
using Microsoft.Win32;

namespace TodoApp;

// Native presentation is deliberately independent of the task data and WebView.
public sealed class EdgeWindow : IDisposable
{
    enum Side { None, Left, Right, Top, Bottom }
    readonly Form form;
    readonly Action<string, object?> emit;
    readonly Action geometryChanged;
    readonly FrameClock frames = new();
    readonly System.Windows.Forms.Timer maintenance = new() { Interval = 1000 };
    readonly PointerObserver pointer;
    readonly WindowMessages messages;
    readonly WinEventProc foregroundChanged;
    IntPtr foregroundHook, foregroundLocationHook;
    bool foregroundRefreshQueued;
    Rectangle expanded, monitorWork, destination;
    Rectangle[] displayBounds = [];
    EdgeMotion motion;
    double motionVelocity, lastMotionElapsed;
    Rectangle? appliedRegion;
    bool regionKnown;
    internal Action<string, object>? Trace { get; set; }
    string? monitorName;
    Side side;
    string mode = "desktop";
    bool disposed, positioning, tucked, sliding, closing, dragging, held, clickHeld;
    bool pinned, dnd, avoidFullscreen = true, manualHidden, suppressionHidden;
    bool suppressed, temporaryRaised, wasOurs, pendingDeactivate, manualRevealHeld, presentationChanging;
    string[] blacklist = [];
    Point dragCursor, dragOrigin;
    long hideAt = -1, revealAt = -1, started;
    int animationMs = -1, revealDelayMs, hideDelayMs = 300, strip = 2;
    bool dragCrossedEdge;
    int backgroundOpacity = 100;
    public bool Suppressed => suppressed;
    public bool IsConcealed => !form.Visible || manualHidden || suppressionHidden || tucked&&!sliding;
    public string BackdropMode { get; private set; } = "solid";
    public string? GlassOff { get; private set; }
    public Rectangle ExpandedBounds => tucked || sliding ? expanded : form.Bounds;

    public EdgeWindow(Form form, Action<string, object?> emit, Action geometryChanged)
    {
        this.form = form; this.emit = emit; this.geometryChanged = geometryChanged;
        expanded = form.Bounds;
        pointer = new PointerObserver();
        messages = new WindowMessages(this);
        foregroundChanged = (_, eventId, window, objectId, childId, _, _) => {
            if(!Ready || foregroundRefreshQueued)return;
            if(eventId==0x800b && (objectId!=0||childId!=0||window!=GetForegroundWindow()||Owns(window)))return;
            foregroundRefreshQueued=true;
            Queue(()=>{foregroundRefreshQueued=false;RefreshSuppression();CheckDeactivation();ProcessPointer();});
        };
        maintenance.Tick += (_, _) => Maintain();
        form.HandleCreated += HandleCreated;
        form.HandleDestroyed += HandleDestroyed;
        form.LocationChanged += GeometryChanged;
        form.SizeChanged += GeometryChanged;
        form.VisibleChanged += VisibilityChanged;
        form.Activated += Activated;
        form.Deactivate += Deactivated;
        form.DpiChanged += DpiChanged;
        SystemEvents.DisplaySettingsChanged += DisplayChanged;
        SystemEvents.PowerModeChanged += PowerChanged;
        if (form.IsHandleCreated) Initialize();
    }

    bool Ready => !disposed && !form.IsDisposed && form.IsHandleCreated;
    int Scale(int n) => Math.Max(1, (int)Math.Round(n * form.DeviceDpi / 96.0));
    public void Configure(JsonObject settings)
    {
        string nextMode = Read(settings, "collapse_mode", "desktop");
        if (nextMode is not ("desktop" or "edge" or "click_away")) nextMode = "desktop";
        bool modeChanged = nextMode != mode;
        if (modeChanged) ResetSlide();
        mode = nextMode;
        pinned = Read(settings, "pinned", false);
        dnd = Read(settings, "dnd", false);
        avoidFullscreen = Read(settings, "fullscreen_avoid", true);
        animationMs = Choice(settings, "edge_animation_ms", -1, -1, 0, 80, 120, 160, 180, 200);
        revealDelayMs = Choice(settings, "edge_reveal_delay_ms", 0, 0, 50, 100, 200);
        hideDelayMs = Choice(settings, "edge_hide_delay_ms", 300, 0, 300, 500, 1000, 2000, 3000);
        strip = Math.Clamp(Read(settings, "edge_trigger_px", 2), 1, 5);
        blacklist = settings["app_blacklist"] is JsonArray list
            ? list.Select(n => n is JsonValue v && v.TryGetValue<string>(out var s) ? s : n is JsonObject o ? (string?)(o["exe"] ?? o["path"] ?? o["name"]) ?? "" : "")
                .Select(s => s.Trim().Trim('"')).Where(s => s.Length > 0).ToArray() : [];
        SetBackgroundOpacity(Read(settings, "opacity", 100));
        hideAt = revealAt = -1;
        if (!Ready) return;
        ApplyBackdrop();
        if (pinned && (tucked || closing)) Slide(false, false);
        DetectDock();
        RefreshSuppression();
        ZOrder(); Watch();
        if (modeChanged && !manualHidden && !suppressed) ShowWithoutFocus();
        ProcessPointer(); ScheduleFrame();
    }

    static T Read<T>(JsonObject settings, string key, T fallback) => settings[key] is JsonValue v && v.TryGetValue<T>(out var result) ? result : fallback;
    static int Choice(JsonObject settings,string key,int fallback,params int[] allowed){int value=Read(settings,key,fallback);return allowed.Contains(value)?value:fallback;}
    public void SetBackgroundOpacity(int value)
    {
        int next = Math.Clamp(value, 0, 100);
        if(next == backgroundOpacity)return;
        backgroundOpacity = next;
        if (Ready) ApplyBackdrop();
    }
    public void SetHold(bool value)
    {
        held = value;
        if (value) { hideAt = -1; if (sliding && closing) Slide(false, false); }
        else ProcessPointer();
        Watch();ScheduleFrame();
    }
    public void SetClickAwayHold(bool value) { clickHeld = value; if (!value && pendingDeactivate) CheckDeactivation(); }
    public void SetDnd(bool value) { dnd = value; RefreshSuppression(); }
    public void UpdatePresentation(Action change)
    {
        presentationChanging=true;
        try { change(); }
        finally { presentationChanging=false; Watch(); ProcessPointer(); ScheduleFrame(); }
    }

    public void Reveal(bool focus)
    {
        if (!Ready) return;
        if (!focus) { RefreshSuppression(); if (suppressed) return; }
        manualHidden = false; suppressionHidden = false; hideAt = revealAt = -1;
        // A keyboard/tray reveal must not depend on the pointer already being
        // over an offscreen window. Hand back to hover once the pointer visits
        // the open window, or release on a real foreground change below.
        if (focus) manualRevealHeld = true;
        if (!tucked && !sliding) EnsureOnScreen();
        temporaryRaised = focus;
        if (!form.Visible) ShowWithoutFocus();
        if (tucked || sliding) Slide(false, focus);
        else { ZOrder(); if (focus) Focus(); emit("window-revealed", new { focus }); }
        Watch();
    }

    public void Hide()
    {
        if (!Ready) return;
        hideAt = revealAt = -1; temporaryRaised = false; manualRevealHeld = false;
        if (mode == "edge" && !pinned && side != Side.None && Exterior()) Slide(true, false);
        else
        {
            emit("window-hiding", null);
            ResetSlide(); manualHidden = true; form.Hide(); Watch();
            emit("window-hidden", null); emit("window-away", null);
        }
    }

    public void StartDrag()
    {
        if (!Ready || !GetCursorPos(out var cursor)) return;
        ResetSlide(); dragging = true; hideAt = -1;
        dragCursor = cursor; dragOrigin = form.Location;
        temporaryRaised = true; side = Side.None;
        ZOrder(); Watch(); ScheduleFrame();
    }

    public void StartResize(int hitTest)
    {
        if (!Ready || hitTest is < 10 or > 17 || tucked || sliding) return;
        hideAt = -1; held = true;
        try {
            GetCursorPos(out var cursor);
            var coordinates=new IntPtr(unchecked((cursor.Y << 16) | (cursor.X & 0xffff)));
            ReleaseCapture(); SendMessage(form.Handle, 0x00A1, new IntPtr(hitTest), coordinates);
        }
        finally { held = false; expanded = form.Bounds; DetectDock(); geometryChanged(); ProcessPointer(); }
    }

    public int HitTest(Point screen)
    {
        if (!Ready || tucked || sliding || dragging) return 1;
        Rectangle b = form.Bounds;
        int border = Scale(6);
        bool left = screen.X < b.Left + border, right = screen.X >= b.Right - border;
        bool top = screen.Y < b.Top + border, bottom = screen.Y >= b.Bottom - border;
        return top && left ? 13 : top && right ? 14 : bottom && left ? 16 : bottom && right ? 17
            : left ? 10 : right ? 11 : top ? 12 : bottom ? 15 : 1;
    }

    public void EnsureOnScreen()
    {
        if (!Ready) return;
        Rectangle b = ExpandedBounds;
        Screen[] displays = Screen.AllScreens;
        displayBounds = displays.Select(s => s.Bounds).ToArray();
        Screen display = displays.FirstOrDefault(s => s.DeviceName == monitorName)
            ?? displays.OrderByDescending(s => Area(Rectangle.Intersect(s.WorkingArea, b))).First();
        if (!displays.Any(s => s.WorkingArea.IntersectsWith(b))) display = Screen.FromPoint(Cursor.Position);
        Rectangle w = display.WorkingArea;
        int width = Math.Min(Math.Max(Scale(260), b.Width), w.Width);
        int height = Math.Min(Math.Max(Scale(260), b.Height), w.Height);
        expanded = new Rectangle(Math.Clamp(b.X, w.Left, w.Right - width), Math.Clamp(b.Y, w.Top, w.Bottom - height), width, height);
        monitorName = display.DeviceName; monitorWork = w;
        bool wasTucked = tucked;
        sliding = false; motionVelocity = 0;
        if (wasTucked && mode == "edge" && side != Side.None && Exterior())
        {
            AlignDock(); Place(TuckedBounds(), true);
        }
        else { tucked = false; Place(expanded, false); DetectDock(); geometryChanged(); }
        Watch(); ScheduleFrame();
    }
    static long Area(Rectangle r) => (long)r.Width * r.Height;
    void HandleCreated(object? s, EventArgs e) => Initialize();
    void HandleDestroyed(object? s, EventArgs e)
    {
        pointer.Target = IntPtr.Zero; messages.Release(); frames.Stop(); frames.Acknowledge(); maintenance.Stop(); regionKnown = false;
        if (foregroundHook != IntPtr.Zero) UnhookWinEvent(foregroundHook);
        if (foregroundLocationHook != IntPtr.Zero) UnhookWinEvent(foregroundLocationHook);
        foregroundHook = foregroundLocationHook = IntPtr.Zero;foregroundRefreshQueued=false;
    }
    void Initialize()
    {
        if (!Ready) return;
        messages.Attach(form.Handle); pointer.Target = form.Handle; pointer.Start();
        foregroundHook = SetWinEventHook(3, 3, IntPtr.Zero, foregroundChanged, 0, 0, 0);
        foregroundLocationHook = SetWinEventHook(0x800b, 0x800b, IntPtr.Zero, foregroundChanged, 0, 0, 0);
        maintenance.Interval=foregroundHook==IntPtr.Zero||foregroundLocationHook==IntPtr.Zero?250:1000;
        ApplyBackdrop(); EnsureOnScreen(); RefreshSuppression(); ZOrder(); maintenance.Start();
    }
    void GeometryChanged(object? s, EventArgs e)
    {
        if (!Ready || positioning || tucked || sliding || dragging) return;
        expanded = form.Bounds; DetectDock(); Watch(); geometryChanged();
    }
    void VisibilityChanged(object? s, EventArgs e) { Watch(); }
    void Activated(object? s, EventArgs e)
    {
        if(presentationChanging)return;
        wasOurs = true; pendingDeactivate = false;
        // Alt+Tab/taskbar activation does not go through Reveal(true). Treat
        // activation with the pointer away as a manual reveal as well.
        if(mode=="edge"&&(tucked||closing||manualHidden||!GetCursorPos(out var cursor)||!RetentionBounds().Contains(cursor)))
        {
            manualRevealHeld=true;manualHidden=suppressionHidden=false;
            hideAt=revealAt=-1;temporaryRaised=true;
        }
        if (tucked || closing) Slide(false, false);
        if (mode == "desktop") { temporaryRaised = true; ZOrder(); }
    }
    void Deactivated(object? s, EventArgs e) { if(presentationChanging)return;pendingDeactivate = true; CheckDeactivation(); }
    void CheckDeactivation()
    {
        if (!Ready || presentationChanging || Owns(GetForegroundWindow()) || dragging || clickHeld) return;
        if (pendingDeactivate || wasOurs)
        {
            pendingDeactivate = false; wasOurs = false; temporaryRaised = false; manualRevealHeld = false;
            if (mode == "click_away" && !pinned)
            {
                emit("window-hiding", null); manualHidden = true; form.Hide(); emit("window-hidden", null);
            }
            emit("window-away", null); ZOrder(); Watch(); ProcessPointer(); ScheduleFrame();
        }
    }
    void DpiChanged(object? s, DpiChangedEventArgs e) => Queue(EnsureOnScreen);
    void DisplayChanged(object? s, EventArgs e) => Queue(() => { frames.InvalidateDisplay(); EnsureOnScreen(); });
    void PowerChanged(object s, PowerModeChangedEventArgs e) { if (e.Mode == PowerModes.Resume) Queue(() => { frames.InvalidateDisplay(); EnsureOnScreen(); RefreshSuppression(); }); }
    void Queue(Action action)
    {
        if (!Ready) return;
        try { form.BeginInvoke((Action)(() => { if (Ready) action(); })); } catch (InvalidOperationException) { }
    }

    void PointerMessage()
    {
        pointer.Acknowledge();
        Trace?.Invoke("pointer", new { tick = Stopwatch.GetTimestamp(), input_tick = pointer.LastInputTick });
        ProcessPointer(); ScheduleFrame();
    }
    [StructLayout(LayoutKind.Sequential)]
    struct GuiState
    {
        public uint Size, Flags;
        public IntPtr Active, Focus, Capture, MenuOwner, MoveSize, Caret;
        public int Left, Top, Right, Bottom;
    }
    [DllImport("user32.dll")] static extern bool GetGUIThreadInfo(uint thread, ref GuiState info);
    static bool IsExternalDrag()
    {
        if (((GetAsyncKeyState(1) | GetAsyncKeyState(2) | GetAsyncKeyState(4)) & 0x8000) != 0) return true;
        var info = new GuiState { Size = (uint)Marshal.SizeOf<GuiState>() };
        return GetGUIThreadInfo(0,ref info) && (info.Flags & 2) != 0; // GUI_INMOVESIZE
    }
    void ProcessPointer()
    {
        if (!Ready || presentationChanging || !form.Visible || manualHidden || !GetCursorPos(out var cursor)) return;
        if (dragging)
        {
            if ((GetAsyncKeyState(1) & 0x8000) == 0) { FinishDrag(); return; }
            MoveDrag(cursor); return;
        }
        if (suppressed || mode != "edge" || pinned || side == Side.None || !Exterior()) { hideAt = revealAt = -1; return; }
        if (manualRevealHeld)
        {
            if (!sliding && !tucked && RetentionBounds().Contains(cursor)) manualRevealHeld = false;
            else { hideAt = revealAt = -1; return; }
        }
        bool inside = expanded.Contains(cursor);
        bool trigger = TriggerBounds().Contains(cursor);
        if (!trigger) dragCrossedEdge = false;
        if ((sliding && closing) || (tucked && !sliding))
        {
            if (trigger || (sliding && inside))
            {
                // A drop on the edge must not pop the panel on button-up.
                if (IsExternalDrag()) dragCrossedEdge = true;
                if (dragCrossedEdge) { revealAt = -1; return; }
                RefreshSuppression();
                if (!suppressed) {
                    hideAt = -1;
                    // Re-entering during a closing slide always reverses now.
                    // Configured dwell applies only to an already tucked window.
                    long now = Environment.TickCount64;
                    if (!sliding)
                    {
                        // Only fast motion along (not toward) the edge needs dwell.
                        long quiet = pointer.QuietUntil(side is Side.Left or Side.Right);
                        if (revealAt < 0) revealAt = now + revealDelayMs;
                        if (quiet > revealAt) revealAt = quiet;
                        if (now < revealAt) { ScheduleFrame(); return; }
                    }
                    revealAt = -1;
                    Slide(false,false);
                }
            }
            else revealAt=-1;
            return;
        }
        revealAt=-1;
        if (held || clickHeld || RetentionBounds().Contains(cursor) || (GetAsyncKeyState(1) & 0x8000) != 0 || (GetAsyncKeyState(2) & 0x8000) != 0)
        { hideAt = -1; return; }
        if (hideAt < 0) hideAt = Environment.TickCount64 + hideDelayMs;
        if (Environment.TickCount64 >= hideAt) Slide(true, false);
        else ScheduleFrame();
    }
    void MoveDrag(Point cursor)
    {
        Rectangle b = new(dragOrigin.X + cursor.X - dragCursor.X, dragOrigin.Y + cursor.Y - dragCursor.Y, form.Width, form.Height);
        Screen display = Screen.FromPoint(cursor); monitorName = display.DeviceName; monitorWork = display.WorkingArea;
        int snap = Scale(12);
        var edges = new List<string>();
        if (Math.Abs(b.Left - monitorWork.Left) <= snap) { b.X = monitorWork.Left; edges.Add("left"); }
        else if (Math.Abs(b.Right - monitorWork.Right) <= snap) { b.X = monitorWork.Right - b.Width; edges.Add("right"); }
        if (Math.Abs(b.Top - monitorWork.Top) <= snap) { b.Y = monitorWork.Top; edges.Add("top"); }
        else if (Math.Abs(b.Bottom - monitorWork.Bottom) <= snap) { b.Y = monitorWork.Bottom - b.Height; edges.Add("bottom"); }
        Side old = side; expanded = b; Place(b, false); DetectDock();
        if (old != side && edges.Count > 0) emit("snap-flash", edges.ToArray());
    }
    void FinishDrag()
    {
        dragging = false; expanded = form.Bounds; EnsureOnScreen(); DetectDock();
        if (mode == "edge" && side != Side.None)
        {
            if (!Exterior()) emit("edge-no-tuck", null);
            else if (pinned) emit("edge-pinned", null);
        }
        Watch(); ZOrder(); geometryChanged(); ProcessPointer();
    }
    void Frame()
    {
        frames.Acknowledge();
        if (!Ready) { frames.Stop(); return; }
        long previousStart = started;
        ProcessPointer();
        if (sliding && started == previousStart) Draw();
        ScheduleFrame();
    }
    void ScheduleFrame()
    {
        if (!Ready || !form.Visible || manualHidden || suppressed) { frames.Stop(); return; }
        bool fallback = mode == "edge" && tucked && !pointer.Available;
        long due = hideAt < 0 ? revealAt : revealAt < 0 ? hideAt : Math.Min(hideAt, revealAt);
        frames.Schedule(form.Handle, monitorName, sliding || dragging || fallback, due);
    }
    void Maintain()
    {
        if (!Ready) return;
        RefreshSuppression(); CheckDeactivation();
        Screen display = Screen.AllScreens.FirstOrDefault(s => s.DeviceName == monitorName) ?? Screen.FromRectangle(expanded);
        if (display.DeviceName != monitorName || display.WorkingArea != monitorWork) EnsureOnScreen();
        // Recover a stationary/outside pointer when the initial mouse movement
        // preceded hook installation, without using the maintenance timer for wakeup.
        ProcessPointer(); ScheduleFrame();
    }
    void Slide(bool collapse, bool focus)
    {
        if (!Ready || (collapse && (pinned || held || dragging || side == Side.None || !Exterior()))) return;
        if (sliding && closing == collapse) return;
        if (!sliding && tucked == collapse) { if (focus) Focus(); return; }
        if (!tucked && !sliding) expanded = form.Bounds;
        bool interrupted = sliding;
        hideAt = revealAt = -1;
        Rectangle from = form.Bounds;
        destination = collapse ? TuckedBounds() : expanded;
        closing = collapse; sliding = true; lastMotionElapsed = 0; started = Stopwatch.GetTimestamp();
        Rectangle closed = TuckedBounds();
        double position = closed.X != expanded.X ? (from.X - closed.X) / (double)(expanded.X - closed.X)
            : (from.Y - closed.Y) / (double)Math.Max(1, Math.Abs(expanded.Y - closed.Y)) * Math.Sign(expanded.Y - closed.Y);
        int milliseconds = animationMs < 0 ? (collapse ? 167 : 133) : animationMs;
        motion = new EdgeMotion(position, collapse, motionVelocity, milliseconds, interrupted);
        Trace?.Invoke("start", new { tick = started, closing, interrupted, position, velocity = motionVelocity, duration_ms = motion.DurationMs, milliseconds });
        temporaryRaised |= focus; ZOrder(); Watch();
        if (collapse) emit("window-hiding", new { edge = true });
        else emit("window-revealing",new {focus,edge=true});
        if (focus) Focus();
        if (milliseconds == 0 || from == destination) Complete();
        else { Draw(true); ScheduleFrame(); }
    }
    void Draw(bool first = false)
    {
        double elapsed = Math.Max(lastMotionElapsed, Stopwatch.GetElapsedTime(started).TotalMilliseconds);
        if (first) elapsed = Math.Max(1, elapsed);
        lastMotionElapsed = elapsed;
        if (motion.Finished(elapsed)) Complete();
        else
        {
            MotionState state = motion.At(elapsed);
            motionVelocity = state.Velocity;
            Rectangle closed = TuckedBounds();
            Place(new Rectangle((int)Math.Round(closed.X + (expanded.X - closed.X) * state.Position),
                (int)Math.Round(closed.Y + (expanded.Y - closed.Y) * state.Position), expanded.Width, expanded.Height), true);
        }
        Trace?.Invoke("frame", new { tick = Stopwatch.GetTimestamp(), elapsed, closing, first, sliding, x = form.Left, y = form.Top, width = form.Width, height = form.Height, velocity = motionVelocity, backend = frames.Backend, hz = frames.RefreshHz, thread = Environment.CurrentManagedThreadId });
    }
    void Complete()
    {
        tucked = closing; sliding = false; motionVelocity = 0; Place(destination, tucked);
        if (tucked) { temporaryRaised = false; emit("window-away", null); emit("window-hidden", new { edge = true }); }
        else emit("window-revealed", new { focus = false, edge = true });
        Watch(); ZOrder();
    }
    void ResetSlide()
    {
        if (Ready && (tucked || sliding)) Place(expanded, false);
        tucked = sliding = closing = manualRevealHeld = false; motionVelocity = 0; hideAt = revealAt = -1; ScheduleFrame();
    }
    void DetectDock()
    {
        if (!Ready || tucked || sliding) return;
        expanded = form.Bounds;
        Screen display = Screen.FromRectangle(expanded); monitorName = display.DeviceName; monitorWork = display.WorkingArea;
        int epsilon = Scale(2);
        side = Math.Abs(expanded.Left - monitorWork.Left) <= epsilon ? Side.Left
            : Math.Abs(expanded.Right - monitorWork.Right) <= epsilon ? Side.Right
            : Math.Abs(expanded.Top - monitorWork.Top) <= epsilon ? Side.Top
            : Math.Abs(expanded.Bottom - monitorWork.Bottom) <= epsilon ? Side.Bottom : Side.None;
        Watch();
    }
    void AlignDock()
    {
        expanded = side switch
        {
            Side.Left => expanded with { X = monitorWork.Left }, Side.Right => expanded with { X = monitorWork.Right - expanded.Width },
            Side.Top => expanded with { Y = monitorWork.Top }, Side.Bottom => expanded with { Y = monitorWork.Bottom - expanded.Height }, _ => expanded
        };
    }
    Rectangle TuckedBounds() => side switch
    {
        Side.Left => expanded with { X = monitorWork.Left - expanded.Width + strip },
        Side.Right => expanded with { X = monitorWork.Right - strip },
        Side.Top => expanded with { Y = monitorWork.Top - expanded.Height + strip },
        Side.Bottom => expanded with { Y = monitorWork.Bottom - strip }, _ => expanded
    };
    Rectangle TriggerBounds() => side switch
    {
        Side.Left => new(monitorWork.Left, expanded.Top, strip, expanded.Height),
        Side.Right => new(monitorWork.Right - strip, expanded.Top, strip, expanded.Height),
        Side.Top => new(expanded.Left, monitorWork.Top, expanded.Width, strip),
        Side.Bottom => new(expanded.Left, monitorWork.Bottom - strip, expanded.Width, strip), _ => Rectangle.Empty
    };
    // Hysteresis applies only to leaving an open window. The tucked trigger
    // stays narrow, and re-entering the window still reverses a closing slide.
    Rectangle RetentionBounds() => Rectangle.Inflate(expanded, Scale(10), Scale(10));
    bool Exterior()
    {
        if (side == Side.None) return false;
        Rectangle b = Screen.AllScreens.FirstOrDefault(s => s.DeviceName == monitorName)?.Bounds ?? monitorWork;
        Rectangle adjacent = side switch
        {
            Side.Left => new(b.Left - 1, expanded.Top, 1, expanded.Height), Side.Right => new(b.Right, expanded.Top, 1, expanded.Height),
            Side.Top => new(expanded.Left, b.Top - 1, expanded.Width, 1), Side.Bottom => new(expanded.Left, b.Bottom, expanded.Width, 1), _ => Rectangle.Empty
        };
        return !Screen.AllScreens.Any(s => s.DeviceName != monitorName && s.Bounds.IntersectsWith(adjacent));
    }
    void Place(Rectangle b, bool clip)
    {
        if (!Ready) return;
        positioning = true;
        try
        {
            bool moved = b != form.Bounds;
            if (moved)
            {
                uint flags = 0x4 | 0x10;
                if (b.Size == form.Size) flags |= 1;
                SetWindowPos(form.Handle, IntPtr.Zero, b.X, b.Y, b.Width, b.Height, flags);
            }
            // Off the physical desktop there are no pixels to clip. Explicit
            // regions are needed only over a taskbar, another display, or a
            // display beyond a gap. This also preserves native round corners.
            Rectangle? wanted = clip ? EdgeClip.Region(b, monitorWork, displayBounds) : null;
            bool changed = !regionKnown || wanted != appliedRegion;
            if (changed)
            {
                IntPtr region = wanted is Rectangle r ? CreateRectRgn(r.Left, r.Top, r.Right, r.Bottom) : IntPtr.Zero;
                if (SetWindowRgn(form.Handle, region, true) != 0) { regionKnown = true; appliedRegion = wanted; }
                else if (region != IntPtr.Zero) DeleteObject(region);
            }
            Trace?.Invoke("place", new { tick = Stopwatch.GetTimestamp(), x = b.X, y = b.Y, moved, region_changed = changed, clipped = wanted.HasValue });
        }
        finally { positioning = false; }
    }
    void ZOrder()
    {
        if (!Ready || !form.Visible) return;
        bool top = pinned || temporaryRaised || mode is "edge" or "click_away";
        SetWindowPos(form.Handle, top ? new IntPtr(-1) : new IntPtr(1), 0, 0, 0, 0, 1 | 2 | 0x10);
    }
    void ApplyBackdrop()
    {
        if (!Ready) return;
        GlassOff = SystemInformation.HighContrast ? "high_contrast" : SystemInformation.TerminalServerSession ? "remote" : null;
        try
        {
            if ((int?)Registry.GetValue(@"HKEY_CURRENT_USER\Software\Microsoft\Windows\CurrentVersion\Themes\Personalize", "EnableTransparency", 1) == 0) GlassOff = "transparency_off";
        }
        catch (System.Security.SecurityException) { }
        int round = 2;
        try { DwmSetWindowAttribute(form.Handle, 33, ref round, sizeof(int)); } catch (EntryPointNotFoundException) { }
        // The original Tauri/tao transparent HWND also enables DWM alpha
        // compositing with an empty blur region before applying acrylic.
        IntPtr glassRegion=CreateRectRgn(0,0,-1,-1);
        try {
            var glass=new BlurBehind{Flags=3,Enable=1,Region=glassRegion};
            DwmEnableBlurBehindWindow(form.Handle,ref glass);
        }finally{if(glassRegion!=IntPtr.Zero)DeleteObject(glassRegion);}
        // Let the original web veil and grain supply the material tint. The
        // native layer only blurs; a second acrylic luminosity layer would
        // impose a near-white opacity floor regardless of the slider value.
        var accent = new Accent { State = GlassOff == null ? 3 : 0, Flags = 0, Color = 0 };
        IntPtr memory = Marshal.AllocHGlobal(Marshal.SizeOf<Accent>());
        bool acrylic = false;
        try
        {
            Marshal.StructureToPtr(accent, memory, false);
            var data = new Composition { Attribute = 19, Data = memory, Size = Marshal.SizeOf<Accent>() };
            acrylic = SetWindowCompositionAttribute(form.Handle, ref data) != 0 && GlassOff == null;
        }
        catch (EntryPointNotFoundException) { }
        finally { Marshal.FreeHGlobal(memory); }
        BackdropMode = acrylic ? "acrylic" : "solid";
        emit("backdrop-changed", new { mode = BackdropMode, glass_off = GlassOff });
    }
    void ShowWithoutFocus() { form.Show(); ShowWindow(form.Handle, 4); ZOrder(); }
    void Focus() { ShowWindow(form.Handle, 5); SetForegroundWindow(form.Handle); form.Activate(); emit("focus-new-task", null); }
    bool Owns(IntPtr window) => Ready && window != IntPtr.Zero && (window == form.Handle || IsChild(form.Handle, window) || GetAncestor(window, 3) == form.Handle);
    uint checkedPid;
    string checkedProcess = "";
    void RefreshSuppression()
    {
        if (!Ready) return;
        IntPtr foreground = GetForegroundWindow();
        bool previous = suppressed;
        suppressed = dnd;
        if (!suppressed && foreground != IntPtr.Zero && !Owns(foreground) && !Desktop(foreground))
        {
            if (avoidFullscreen) suppressed = Fullscreen(foreground);
            if (!suppressed && blacklist.Length > 0)
            {
                GetWindowThreadProcessId(foreground, out uint pid);
                if (pid != checkedPid) { checkedPid = pid; checkedProcess = ProcessPath(pid); }
                string name = Path.GetFileName(checkedProcess), shortName = Path.GetFileNameWithoutExtension(name);
                suppressed = blacklist.Any(entry => entry.Equals(checkedProcess, StringComparison.OrdinalIgnoreCase)
                    || entry.Equals(name, StringComparison.OrdinalIgnoreCase) || entry.Equals(shortName, StringComparison.OrdinalIgnoreCase));
            }
        }
        if (suppressed && form.Visible && !Owns(foreground))
        {
            emit("window-hiding", null); hideAt = revealAt = -1; sliding = false; motionVelocity = 0; temporaryRaised = false; manualRevealHeld = false;
            suppressionHidden = true; form.Hide();
            if (mode == "edge" && side != Side.None) { tucked = true; Place(TuckedBounds(), true); }
            else { tucked = false; Place(expanded, false); }
            emit("window-hidden", null); emit("window-away", null); ScheduleFrame();
        }
        else if (!suppressed && suppressionHidden)
        {
            suppressionHidden = false;
            if (!manualHidden) {ShowWithoutFocus();Watch();}
        }
        if (previous != suppressed) { Watch(); emit("suppression-changed", new { suppressed, manual = dnd }); }
    }
    static bool Desktop(IntPtr window)
    {
        var cls = new StringBuilder(128); GetClassName(window, cls, cls.Capacity);
        return cls.ToString() is "Progman" or "WorkerW" or "Shell_TrayWnd" or "Shell_SecondaryTrayWnd";
    }
    static bool Fullscreen(IntPtr window)
    {
        bool visible=IsWindowVisible(window), minimized=IsIconic(window), maximized=IsZoomed(window);
        if(!visible||minimized)return false;
        if (DwmGetWindowAttribute(window, 9, out Rect r, Marshal.SizeOf<Rect>()) < 0 && !GetWindowRect(window, out r)) return false;
        Rectangle display = Screen.FromHandle(window).Bounds;
        return WindowAvoidance.IsFullscreen(Rectangle.FromLTRB(r.Left,r.Top,r.Right,r.Bottom),display,
            visible,minimized,maximized,unchecked((uint)GetWindowLong(window,-16)));
    }
    static string ProcessPath(uint pid)
    {
        IntPtr process = OpenProcess(0x1000, false, pid);
        if (process == IntPtr.Zero) return "";
        try { var buffer = new StringBuilder(32768); int n = buffer.Capacity; return QueryFullProcessImageName(process, 0, buffer, ref n) ? buffer.ToString() : ""; }
        finally { CloseHandle(process); }
    }
    void Watch()
    {
        if(Ready){if(manualHidden&&!suppressionHidden)maintenance.Stop();else if(!maintenance.Enabled)maintenance.Start();}
        bool enabled = Ready && form.Visible && !manualHidden && !suppressed;
        Rectangle region = enabled && mode == "edge" && !pinned && (!held||tucked||sliding) && side != Side.None
            ? (tucked && !sliding ? TriggerBounds() : sliding && closing ? expanded : RetentionBounds())
            : Rectangle.Empty;
        pointer.Watch(region, enabled && dragging);
    }
    public void Dispose()
    {
        if (disposed) return;
        disposed = true; frames.Dispose(); maintenance.Dispose(); pointer.Dispose(); messages.Release();
        if (foregroundHook != IntPtr.Zero) UnhookWinEvent(foregroundHook);
        if (foregroundLocationHook != IntPtr.Zero) UnhookWinEvent(foregroundLocationHook);
        form.HandleCreated -= HandleCreated; form.HandleDestroyed -= HandleDestroyed;
        form.LocationChanged -= GeometryChanged; form.SizeChanged -= GeometryChanged; form.VisibleChanged -= VisibilityChanged;
        form.Activated -= Activated; form.Deactivate -= Deactivated; form.DpiChanged -= DpiChanged;
        SystemEvents.DisplaySettingsChanged -= DisplayChanged; SystemEvents.PowerModeChanged -= PowerChanged;
    }

    sealed class WindowMessages(EdgeWindow owner) : NativeWindow
    {
        public void Attach(IntPtr handle) { Release(); AssignHandle(handle); }
        public void Release() { if (Handle != IntPtr.Zero) ReleaseHandle(); }
        protected override void WndProc(ref Message m)
        {
            if ((uint)m.Msg == PointerObserver.Message) { owner.PointerMessage(); m.Result = IntPtr.Zero; return; }
            if ((uint)m.Msg == FrameClock.Message) { owner.Frame(); m.Result = IntPtr.Zero; return; }
            base.WndProc(ref m);
        }
    }
    // Constant-size callback on its own message-loop thread; no task or WebView
    // work runs in the system input hook, and no input is blocked or injected.
    sealed class PointerObserver : IDisposable
    {
        public static readonly uint Message = RegisterWindowMessage("Todo.EdgePointer.1");
        readonly HookProc callback;
        Thread? thread;
        IntPtr hook, target;
        int threadId, queued;
        const uint WatchMessage=0x8051;
        long lastInputTick;
        volatile bool stopping;
        sealed record Region(Rectangle Bounds, bool Dragging);
        Region watch = new(Rectangle.Empty, false);
        Region? lastWatch;
        bool inside;
        int sampleX,sampleY;
        long sampleTime, horizontalUntil,verticalUntil;
        public long QuietUntil(bool verticalEdge) => verticalEdge
            ? Interlocked.Read(ref verticalUntil) : Interlocked.Read(ref horizontalUntil);
        void Sample(int x,int y)
        {
            long now = Environment.TickCount64;
            long dt = Math.Max(1,now-sampleTime);
            if (sampleTime != 0 && dt <= 48)
            {
                int dx = Math.Abs(x-sampleX), dy = Math.Abs(y-sampleY);
                if (dy > dx*2 && dy >= dt && dy >= 3) Interlocked.Exchange(ref verticalUntil,now+48);
                if (dx > dy*2 && dx >= dt && dx >= 3) Interlocked.Exchange(ref horizontalUntil,now+48);
            }
            sampleTime=now; sampleX=x; sampleY=y;
        }
        public PointerObserver() { callback = OnMouse; }
        public IntPtr Target { set => Interlocked.Exchange(ref target, value); }
        public bool Available => Interlocked.CompareExchange(ref hook, IntPtr.Zero, IntPtr.Zero) != IntPtr.Zero;
        public long LastInputTick => Interlocked.Read(ref lastInputTick);
        public void Acknowledge() => Interlocked.Exchange(ref queued, 0);
        public void Watch(Rectangle bounds, bool dragging)
        {
            var old = Volatile.Read(ref watch);
            if (old.Bounds != bounds || old.Dragging != dragging){Volatile.Write(ref watch, new(bounds, dragging));int id=Volatile.Read(ref threadId);if(id!=0)PostThreadMessage((uint)id,WatchMessage,IntPtr.Zero,IntPtr.Zero);}
        }
        public void Start()
        {
            if (thread != null || stopping) return;
            thread = new Thread(Run) { IsBackground = true, Name = "Todo pointer observer" }; thread.Start();
        }
        void Run()
        {
            threadId = (int)GetCurrentThreadId(); PeekMessage(out _, IntPtr.Zero, 0, 0, 0);
            if (stopping) return;
            UpdateHook();
            try { while (!stopping && GetMessage(out var msg, IntPtr.Zero, 0, 0) > 0) {if(msg.Id==WatchMessage){UpdateHook();continue;}TranslateMessage(ref msg); DispatchMessage(ref msg); } }
            finally { var h = Interlocked.Exchange(ref hook, IntPtr.Zero); if (h != IntPtr.Zero) UnhookWindowsHookEx(h); }
        }
        void UpdateHook()
        {
            var region=Volatile.Read(ref watch);bool needed=!region.Bounds.IsEmpty||region.Dragging;
            if(needed&&!Available)Interlocked.Exchange(ref hook,SetWindowsHookEx(14,callback,GetModuleHandle(null),0));
            else if(!needed&&Available){var old=Interlocked.Exchange(ref hook,IntPtr.Zero);UnhookWindowsHookEx(old);inside=false;lastWatch=null;}
        }
        IntPtr OnMouse(int code, IntPtr kind, IntPtr data)
        {
            if (code >= 0 && !stopping)
            {
                var region = Volatile.Read(ref watch);
                int x = Marshal.ReadInt32(data), y = Marshal.ReadInt32(data,4);
                if (kind.ToInt32()==0x200) Sample(x,y);
                bool nowInside = region.Bounds.Contains(x,y);
                bool send = region.Dragging || nowInside != inside || region != lastWatch || (nowInside && kind.ToInt32() != 0x200);
                inside = nowInside; lastWatch = region;
                var handle = Interlocked.CompareExchange(ref target, IntPtr.Zero, IntPtr.Zero);
                if (send && handle != IntPtr.Zero && Interlocked.Exchange(ref queued, 1) == 0)
                {
                    Interlocked.Exchange(ref lastInputTick, Stopwatch.GetTimestamp());
                    if (!PostMessage(handle, Message, IntPtr.Zero, IntPtr.Zero)) Interlocked.Exchange(ref queued, 0);
                }
            }
            return CallNextHookEx(IntPtr.Zero, code, kind, data);
        }
        public void Dispose()
        {
            stopping = true; Target = IntPtr.Zero;
            if (threadId != 0) PostThreadMessage((uint)threadId, 0x12, IntPtr.Zero, IntPtr.Zero);
            if (thread is { IsAlive: true } && thread != Thread.CurrentThread) thread.Join(300);
        }
    }

    delegate IntPtr HookProc(int code, IntPtr kind, IntPtr data);
    delegate void WinEventProc(IntPtr hook, uint eventId, IntPtr window, int objectId, int childId, uint thread, uint time);
    [StructLayout(LayoutKind.Sequential)] struct Rect { public int Left, Top, Right, Bottom; }
    [StructLayout(LayoutKind.Sequential)] struct Accent { public int State, Flags, Color, Animation; }
    [StructLayout(LayoutKind.Sequential)] struct Composition { public int Attribute; public IntPtr Data; public int Size; }
    [StructLayout(LayoutKind.Sequential)] struct BlurBehind { public uint Flags;public int Enable;public IntPtr Region;public int Transition; }
    [StructLayout(LayoutKind.Sequential)] struct NativeMessage { public IntPtr Window; public uint Id; public UIntPtr W; public IntPtr L; public uint Time; public Point Position; public uint Private; }
    [DllImport("user32.dll")] static extern bool GetCursorPos(out Point point);
    [DllImport("user32.dll")] static extern short GetAsyncKeyState(int key);
    [DllImport("user32.dll")] static extern bool SetWindowPos(IntPtr window, IntPtr after, int x, int y, int width, int height, uint flags);
    [DllImport("user32.dll")] static extern bool ShowWindow(IntPtr window, int command);
    [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr window);
    [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
    [DllImport("user32.dll")] static extern bool IsChild(IntPtr parent, IntPtr child);
    [DllImport("user32.dll")] static extern IntPtr GetAncestor(IntPtr window, uint flag);
    [DllImport("user32.dll")] static extern bool IsIconic(IntPtr window);
    [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr window);
    [DllImport("user32.dll")] static extern bool IsZoomed(IntPtr window);
    [DllImport("user32.dll",EntryPoint="GetWindowLongW")] static extern int GetWindowLong(IntPtr window,int index);
    [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr window, out Rect rect);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetClassName(IntPtr window, StringBuilder buffer, int count);
    [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr window, out uint process);
    [DllImport("dwmapi.dll")] static extern int DwmGetWindowAttribute(IntPtr window, int attribute, out Rect value, int bytes);
    [DllImport("dwmapi.dll")] static extern int DwmSetWindowAttribute(IntPtr window, int attribute, ref int value, int bytes);
    [DllImport("dwmapi.dll")] static extern int DwmEnableBlurBehindWindow(IntPtr window,ref BlurBehind blur);
    [DllImport("user32.dll")] static extern int SetWindowCompositionAttribute(IntPtr window, ref Composition data);
    [DllImport("user32.dll")] static extern bool ReleaseCapture();
    [DllImport("user32.dll")] static extern IntPtr SendMessage(IntPtr window, uint message, IntPtr w, IntPtr l);
    [DllImport("user32.dll")] static extern IntPtr SetWinEventHook(uint first, uint last, IntPtr module, WinEventProc callback, uint process, uint thread, uint flags);
    [DllImport("user32.dll")] static extern bool UnhookWinEvent(IntPtr hook);
    [DllImport("kernel32.dll")] static extern IntPtr OpenProcess(uint access, bool inherit, uint process);
    [DllImport("kernel32.dll", CharSet = CharSet.Unicode)] static extern bool QueryFullProcessImageName(IntPtr process, uint flags, StringBuilder path, ref int size);
    [DllImport("kernel32.dll")] static extern bool CloseHandle(IntPtr handle);
    [DllImport("gdi32.dll")] static extern IntPtr CreateRectRgn(int left, int top, int right, int bottom);
    [DllImport("gdi32.dll")] static extern bool DeleteObject(IntPtr handle);
    [DllImport("user32.dll")] static extern int SetWindowRgn(IntPtr window, IntPtr region, bool redraw);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern uint RegisterWindowMessage(string value);
    [DllImport("user32.dll")] static extern bool PostMessage(IntPtr window, uint message, IntPtr w, IntPtr l);
    [DllImport("user32.dll")] static extern bool PostThreadMessage(uint thread, uint message, IntPtr w, IntPtr l);
    [DllImport("kernel32.dll")] static extern uint GetCurrentThreadId();
    [DllImport("kernel32.dll", CharSet = CharSet.Unicode)] static extern IntPtr GetModuleHandle(string? name);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern IntPtr SetWindowsHookEx(int kind, HookProc callback, IntPtr module, uint thread);
    [DllImport("user32.dll")] static extern bool UnhookWindowsHookEx(IntPtr hook);
    [DllImport("user32.dll")] static extern IntPtr CallNextHookEx(IntPtr hook, int code, IntPtr kind, IntPtr data);
    [DllImport("user32.dll")] static extern bool PeekMessage(out NativeMessage message, IntPtr window, uint min, uint max, uint remove);
    [DllImport("user32.dll")] static extern int GetMessage(out NativeMessage message, IntPtr window, uint min, uint max);
    [DllImport("user32.dll")] static extern bool TranslateMessage(ref NativeMessage message);
    [DllImport("user32.dll")] static extern IntPtr DispatchMessage(ref NativeMessage message);
}
