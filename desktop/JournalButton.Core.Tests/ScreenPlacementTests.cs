namespace JournalButton.Core.Tests;

public class ScreenPlacementTests
{
    private static readonly Area Screen = new(0, 0, 1920, 1080);
    private static readonly Area WorkArea = new(0, 0, 1920, 1032);
    private const double Size = 60;

    [Fact]
    public void Starts_at_the_bottom_right_corner_above_the_taskbar()
    {
        var position = ScreenPlacement.Place(null, Size, Screen, WorkArea);

        Assert.Equal(new Position(1920 - 60 - 24, 1032 - 60 - 24), position);
    }

    [Fact]
    public void Keeps_a_saved_position_that_is_visible()
    {
        var position = ScreenPlacement.Place(new Position(300, 400), Size, Screen, WorkArea);

        Assert.Equal(new Position(300, 400), position);
    }

    [Fact]
    public void Pulls_back_a_position_left_outside_the_screen()
    {
        var position = ScreenPlacement.Place(new Position(5000, -200), Size, Screen, WorkArea);

        Assert.Equal(new Position(1920 - 60, 0), position);
    }

    [Fact]
    public void Respects_monitors_to_the_left_of_the_main_one()
    {
        var screens = new Area(-1920, 0, 3840, 1080);

        var position = ScreenPlacement.Place(new Position(-1000, 500), Size, screens, WorkArea);

        Assert.Equal(new Position(-1000, 500), position);
    }
}
