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
    [InlineData("Hoy · Journal - Google Chrome")]
    [InlineData("My Journal")]
    [InlineData("Journal de viaje")]
    public void Ignores_browser_tabs_and_other_windows(string title)
    {
        Assert.False(JournalWindow.IsJournalTitle(title));
    }

    [Theory]
    [InlineData("chrome")]
    [InlineData("msedge")]
    [InlineData("MSEDGE")]
    public void Belongs_to_the_browsers_that_open_journal(string process)
    {
        Assert.True(JournalWindow.IsFromBrowser(process));
    }

    [Theory]
    [InlineData("firefox")]
    [InlineData("JournalButton")]
    [InlineData("notepad")]
    public void Does_not_belong_to_other_programs(string process)
    {
        Assert.False(JournalWindow.IsFromBrowser(process));
    }

    [Fact]
    public void Prefers_chrome_and_then_edge()
    {
        Assert.Equal(["chrome", "msedge"], JournalWindow.Browsers);
    }
}
