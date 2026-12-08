namespace JournalButton.Core;

public readonly record struct Position(double Left, double Top);

public readonly record struct Area(double Left, double Top, double Width, double Height)
{
    public double Right => Left + Width;
    public double Bottom => Top + Height;
}
