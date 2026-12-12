using System.Drawing;

namespace TodoApp;

internal static class EdgeClip
{
    internal static Rectangle? Region(Rectangle window, Rectangle work, ReadOnlySpan<Rectangle> displays)
    {
        foreach (Rectangle display in displays)
        {
            Rectangle visible = Rectangle.Intersect(window, display);
            if (visible.Width <= 0 || visible.Height <= 0 || work.Contains(visible)) continue;
            Rectangle allowed = Rectangle.Intersect(window, work);
            if (allowed.Width <= 0 || allowed.Height <= 0) return Rectangle.Empty;
            allowed.Offset(-window.X, -window.Y);
            return allowed;
        }
        return null;
    }
}
