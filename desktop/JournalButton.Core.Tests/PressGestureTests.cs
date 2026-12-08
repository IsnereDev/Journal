namespace JournalButton.Core.Tests;

public class PressGestureTests
{
    [Theory]
    [InlineData(100, 100, 100, 100)]
    [InlineData(100, 100, 102, 98)]
    public void A_press_that_barely_moves_is_a_click(double fromLeft, double fromTop, double toLeft, double toTop)
    {
        Assert.True(PressGesture.IsClick(new Position(fromLeft, fromTop), new Position(toLeft, toTop)));
    }

    [Theory]
    [InlineData(100, 100, 110, 100)]
    [InlineData(100, 100, 100, 90)]
    public void A_press_that_moves_the_button_is_a_drag(double fromLeft, double fromTop, double toLeft, double toTop)
    {
        Assert.False(PressGesture.IsClick(new Position(fromLeft, fromTop), new Position(toLeft, toTop)));
    }
}
