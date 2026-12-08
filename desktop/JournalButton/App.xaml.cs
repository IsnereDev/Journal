using System.Windows;
using JournalButton.Core;

namespace JournalButton;

public partial class App : Application
{
    private Mutex? _singleInstance;

    private void OnStartup(object sender, StartupEventArgs e)
    {
        _singleInstance = new Mutex(true, @"Local\JournalButton", out var isFirstInstance);
        if (!isFirstInstance)
        {
            Shutdown();
            return;
        }

        var store = SettingsStore.ForCurrentUser();
        var settings = store.Load();
        if (settings.Address is null)
        {
            var address = AddressWindow.Ask(null);
            if (address is null)
            {
                Shutdown();
                return;
            }

            settings = settings with { Address = address.AbsoluteUri };
            store.Save(settings);
        }

        new FloatingButton(store, settings).Show();
    }

    private void OnExit(object sender, ExitEventArgs e)
    {
        _singleInstance?.Dispose();
    }
}
