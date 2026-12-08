namespace JournalButton.Core;

public static class ScreenPlacement
{
    private const double CornerMargin = 24;

    public static Position Place(Position? saved, double size, Area screens, Area workArea)
    {
        if (saved is not { } position)
        {
            return new Position(workArea.Right - size - CornerMargin, workArea.Bottom - size - CornerMargin);
        }

        return new Position(
            Math.Clamp(position.Left, screens.Left, screens.Right - size),
            Math.Clamp(position.Top, screens.Top, screens.Bottom - size));
    }
}
