namespace TodoApp;

/// <summary>Classifies the current foreground window, never global notification state.</summary>
public static class WindowAvoidance
{
    public static bool IsFullscreen(Rectangle bounds,Rectangle monitor,bool visible,bool minimized,bool maximized,uint style)
    {
        if(!visible||minimized||bounds.Width<=0||bounds.Height<=0||monitor.Width<=0||monitor.Height<=0)return false;
        // A normal maximized app can reach the monitor edges when the taskbar
        // auto-hides. Its caption/sizing frame still makes it a windowed app.
        const uint caption=0x00c00000, sizingFrame=0x00040000;
        if(maximized&&(style&(caption|sizingFrame))!=0)return false;
        const int tolerance=2;
        return Math.Abs((long)bounds.Left-monitor.Left)<=tolerance
            && Math.Abs((long)bounds.Top-monitor.Top)<=tolerance
            && Math.Abs((long)bounds.Right-monitor.Right)<=tolerance
            && Math.Abs((long)bounds.Bottom-monitor.Bottom)<=tolerance;
    }
}
