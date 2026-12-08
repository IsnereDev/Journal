using System.Windows;
using System.Windows.Controls;
using JournalButton.Core;

namespace JournalButton;

public partial class AddressWindow : Window
{
    private Uri? _address;

    private AddressWindow(string? current)
    {
        InitializeComponent();
        AddressBox.Text = current ?? string.Empty;
        Loaded += (_, _) =>
        {
            AddressBox.Focus();
            AddressBox.SelectAll();
        };
    }

    public static Uri? Ask(string? current)
    {
        var window = new AddressWindow(current);
        return window.ShowDialog() == true ? window._address : null;
    }

    private void OnSave(object sender, RoutedEventArgs e)
    {
        _address = AppAddress.Parse(AddressBox.Text);
        if (_address is null)
        {
            ErrorText.Visibility = Visibility.Visible;
            return;
        }

        DialogResult = true;
    }

    private void OnTextChanged(object sender, TextChangedEventArgs e)
    {
        ErrorText.Visibility = Visibility.Collapsed;
    }
}
