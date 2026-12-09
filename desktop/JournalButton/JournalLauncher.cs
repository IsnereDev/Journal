using System.Diagnostics;
using System.IO;
using JournalButton.Core;
using Microsoft.Win32;

namespace JournalButton;

public static class JournalLauncher
{
    private const string AppPaths = @"SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths";

    private static readonly Dictionary<string, string> InstallFolders = new()
    {
        ["chrome"] = @"Google\Chrome\Application",
        ["msedge"] = @"Microsoft\Edge\Application",
    };

    public static void Open(Uri journal)
    {
        if (NativeWindows.FocusJournalWindow())
        {
            return;
        }

        var browser = JournalWindow.Browsers.Select(FindBrowser).FirstOrDefault(path => path is not null);
        var start = browser is null
            ? new ProcessStartInfo(journal.AbsoluteUri) { UseShellExecute = true }
            : new ProcessStartInfo(browser) { ArgumentList = { $"--app={journal.AbsoluteUri}" } };
        Process.Start(start)?.Dispose();
    }

    private static string? FindBrowser(string name)
    {
        foreach (var hive in new[] { Registry.CurrentUser, Registry.LocalMachine })
        {
            using var key = hive.OpenSubKey($@"{AppPaths}\{name}.exe");
            if (key?.GetValue(null) is string path && File.Exists(path))
            {
                return path;
            }
        }

        var roots = new[]
        {
            Environment.SpecialFolder.ProgramFiles,
            Environment.SpecialFolder.ProgramFilesX86,
            Environment.SpecialFolder.LocalApplicationData,
        };
        return roots
            .Select(root => Path.Combine(Environment.GetFolderPath(root), InstallFolders[name], $"{name}.exe"))
            .FirstOrDefault(File.Exists);
    }
}
