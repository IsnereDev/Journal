namespace JournalButton.Core.Tests;

public class JournalWindowTests
{
    [Theory]
    [InlineData("Journal")]
    [InlineData("Hoy · Journal")]
    [InlineData("Notas · Journal")]
    public void Recognizes_the_app_window(string title)
    {
        Assert.True(JournalWindow.IsJournalTitle(title));
    }

    [Theory]
    [InlineData("")]
    [InlineData("Hoy · Journal - Personal: Microsoft Edge")]
    [InlineData("My Journal")]
    [InlineData("Journal de viaje")]
    public void Ignores_browser_tabs_and_other_windows(string title)
    {
        Assert.False(JournalWindow.IsJournalTitle(title));
    }
}
