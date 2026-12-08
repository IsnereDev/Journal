namespace JournalButton.Core.Tests;

public sealed class SettingsStoreTests : IDisposable
{
    private readonly string _folder = Path.Combine(Path.GetTempPath(), $"journal-button-{Guid.NewGuid():N}");
    private string FilePath => Path.Combine(_folder, "settings.json");

    [Fact]
    public void Starts_empty_when_nothing_was_saved()
    {
        Assert.Equal(new Settings(), new SettingsStore(FilePath).Load());
    }

    [Fact]
    public void Remembers_the_address_and_the_position()
    {
        var store = new SettingsStore(FilePath);
        var settings = new Settings("https://journal.example.com/", new Position(120, 340));

        store.Save(settings);

        Assert.Equal(settings, new SettingsStore(FilePath).Load());
    }

    [Fact]
    public void Starts_empty_when_the_file_is_damaged()
    {
        Directory.CreateDirectory(_folder);
        File.WriteAllText(FilePath, "{ not json");

        Assert.Equal(new Settings(), new SettingsStore(FilePath).Load());
    }

    [Fact]
    public void Ignores_a_saved_address_that_is_no_longer_valid()
    {
        Directory.CreateDirectory(_folder);
        File.WriteAllText(FilePath, """{ "Address": "http://journal.example.com" }""");

        Assert.Null(new SettingsStore(FilePath).Load().Address);
    }

    public void Dispose()
    {
        if (Directory.Exists(_folder))
        {
            Directory.Delete(_folder, recursive: true);
        }
    }
}
