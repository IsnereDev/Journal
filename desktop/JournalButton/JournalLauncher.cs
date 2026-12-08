using System.Diagnostics;
using System.IO;
using Microsoft.Win32;

namespace JournalButton;

public static class JournalLauncher
{
    private const string EdgeAppPath = @"SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\msedge.exe";

    public static void Open(Uri journal)
    {
        if (NativeWindows.FocusJournalWindow())
        {
            return;
        }

        var edge = FindEdge();
        var start = edge is null
            ? new ProcessStartInfo(journal.AbsoluteUri) { UseShellExecute = true }
            : new ProcessStartInfo(edge) { ArgumentList = { $"--app={journal.AbsoluteUri}" } };
        Process.Start(start)?.Dispose();
    }

    private static string? FindEdge()
    {
        foreach (var hive in new[] { Registry.CurrentUser, Registry.LocalMachine })
        {
            using var key = hive.OpenSubKey(EdgeAppPath);
            if (key?.GetValue(null) is string path && File.Exists(path))
            {
                return path;
            }
        }

        var installed = Path.Combine(
            Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86),
            @"Microsoft\Edge\Application\msedge.exe");
        return File.Exists(installed) ? installed : null;
    }
}
