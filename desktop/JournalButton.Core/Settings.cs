using System.Text.Json;

namespace JournalButton.Core;

public sealed record Settings(string? Address = null, Position? Position = null);

public sealed class SettingsStore(string filePath)
{
    private static readonly JsonSerializerOptions Format = new() { WriteIndented = true };

    public static SettingsStore ForCurrentUser() =>
        new(Path.Combine(
            Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData),
            "JournalButton",
            "settings.json"));

    public Settings Load()
    {
        try
        {
            var settings = JsonSerializer.Deserialize<Settings>(File.ReadAllText(filePath)) ?? new Settings();
            return settings with { Address = AppAddress.Parse(settings.Address)?.AbsoluteUri };
        }
        catch (Exception error) when (error is IOException or JsonException or UnauthorizedAccessException)
        {
            return new Settings();
        }
    }

    public void Save(Settings settings)
    {
        Directory.CreateDirectory(Path.GetDirectoryName(filePath)!);
        var draft = $"{filePath}.tmp";
        File.WriteAllText(draft, JsonSerializer.Serialize(settings, Format));
        File.Move(draft, filePath, overwrite: true);
    }
}
