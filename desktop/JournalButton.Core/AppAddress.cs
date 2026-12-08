namespace JournalButton.Core;

public static class AppAddress
{
    public static Uri? Parse(string? text)
    {
        if (string.IsNullOrWhiteSpace(text))
        {
            return null;
        }

        var candidate = text.Trim();
        if (!candidate.Contains("://", StringComparison.Ordinal))
        {
            candidate = $"https://{candidate}";
        }

        if (!Uri.TryCreate(candidate, UriKind.Absolute, out var address) || address.UserInfo.Length > 0)
        {
            return null;
        }

        var isSecure = address.Scheme == Uri.UriSchemeHttps;
        var isLocalDevelopment = address.Scheme == Uri.UriSchemeHttp && address.IsLoopback;
        return isSecure || isLocalDevelopment ? address : null;
    }
}
