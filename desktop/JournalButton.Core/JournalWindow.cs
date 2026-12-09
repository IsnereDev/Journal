namespace JournalButton.Core;

public static class JournalWindow
{
    private const string AppName = "Journal";

    public static IReadOnlyList<string> Browsers { get; } = ["chrome", "msedge"];

    public static bool IsJournalTitle(string title) =>
        title == AppName || title.EndsWith($" · {AppName}", StringComparison.Ordinal);

    public static bool IsFromBrowser(string processName) =>
        Browsers.Contains(processName, StringComparer.OrdinalIgnoreCase);
}
