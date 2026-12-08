namespace JournalButton.Core;

public static class PressGesture
{
    private const double DragThreshold = 4;

    public static bool IsClick(Position before, Position after)
    {
        var horizontal = after.Left - before.Left;
        var vertical = after.Top - before.Top;
        return Math.Sqrt(horizontal * horizontal + vertical * vertical) < DragThreshold;
    }
}
