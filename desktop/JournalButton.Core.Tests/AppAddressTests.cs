namespace JournalButton.Core.Tests;

public class AppAddressTests
{
    [Theory]
    [InlineData("https://journal.example.com", "https://journal.example.com/")]
    [InlineData("  https://journal.example.com/hoy  ", "https://journal.example.com/hoy")]
    [InlineData("journal.example.com", "https://journal.example.com/")]
    [InlineData("http://localhost:3000", "http://localhost:3000/")]
    public void Accepts_secure_addresses_and_local_development(string text, string expected)
    {
        Assert.Equal(expected, AppAddress.Parse(text)?.AbsoluteUri);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    [InlineData("http://journal.example.com")]
    [InlineData("ftp://journal.example.com")]
    [InlineData("javascript:alert(1)")]
    [InlineData("https://")]
    [InlineData("https://user:secret@journal.example.com")]
    public void Rejects_anything_else(string? text)
    {
        Assert.Null(AppAddress.Parse(text));
    }
}
