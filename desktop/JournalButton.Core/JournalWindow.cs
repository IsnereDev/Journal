namespace JournalButton.Core;

public static class JournalWindow
{
    private const string AppName = "Journal";

    public static bool IsJournalTitle(string title) =>
        title == AppName || title.EndsWith($" · {AppName}", StringComparison.Ordinal);
}
