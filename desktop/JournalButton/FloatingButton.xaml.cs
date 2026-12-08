using System.ComponentModel;
using System.Windows;
using System.Windows.Input;
using System.Windows.Media;
using System.Windows.Media.Animation;
using JournalButton.Core;

namespace JournalButton;

public partial class FloatingButton : Window
{
    private readonly SettingsStore _store;
    private Settings _settings;
    private Position? _pressedAt;
    private Position _windowAtPress;
    private bool _isDragging;

    public FloatingButton(SettingsStore store, Settings settings)
    {
        InitializeComponent();
        _store = store;
        _settings = settings;
        StartWithWindows.IsChecked = StartupRegistration.IsEnabled();
        MoveInsideScreen();
        SystemParameters.StaticPropertyChanged += (_, _) => MoveInsideScreen();
    }

    private Position CurrentPosition => new(Left, Top);

    private void MoveInsideScreen()
    {
        var screens = new Area(
            SystemParameters.VirtualScreenLeft,
            SystemParameters.VirtualScreenTop,
            SystemParameters.VirtualScreenWidth,
            SystemParameters.VirtualScreenHeight);
        var workArea = SystemParameters.WorkArea;
        var position = ScreenPlacement.Place(
            _settings.Position,
            Width,
            screens,
            new Area(workArea.Left, workArea.Top, workArea.Width, workArea.Height));
        Left = position.Left;
        Top = position.Top;
    }

    private void OnSourceInitialized(object? sender, EventArgs e)
    {
        NativeWindows.HideFromAltTab(this);
    }

    private void OnPress(object sender, MouseButtonEventArgs e)
    {
        _pressedAt = PointerOnScreen(e);
        _windowAtPress = CurrentPosition;
        _isDragging = false;
        CaptureMouse();
        e.Handled = true;
    }

    private void OnMove(object sender, MouseEventArgs e)
    {
        if (_pressedAt is not { } start || !IsMouseCaptured)
        {
            return;
        }

        var pointer = PointerOnScreen(e);
        _isDragging = _isDragging || !PressGesture.IsClick(start, pointer);
        if (_isDragging)
        {
            Left = _windowAtPress.Left + pointer.Left - start.Left;
            Top = _windowAtPress.Top + pointer.Top - start.Top;
        }
    }

    private void OnRelease(object sender, MouseButtonEventArgs e)
    {
        if (_pressedAt is null)
        {
            return;
        }

        _pressedAt = null;
        ReleaseMouseCapture();
        if (_isDragging)
        {
            RememberPosition(CurrentPosition);
            return;
        }

        OpenJournal();
    }

    private Position PointerOnScreen(MouseEventArgs e)
    {
        var device = PointToScreen(e.GetPosition(this));
        var toScreenUnits = PresentationSource.FromVisual(this)?.CompositionTarget?.TransformFromDevice ?? Matrix.Identity;
        var point = toScreenUnits.Transform(device);
        return new Position(point.X, point.Y);
    }

    private void RememberPosition(Position position)
    {
        _settings = _settings with { Position = position };
        MoveInsideScreen();
        _settings = _settings with { Position = CurrentPosition };
        _store.Save(_settings);
    }

    private void OpenJournal()
    {
        if (AppAddress.Parse(_settings.Address) is not { } journal)
        {
            return;
        }

        try
        {
            JournalLauncher.Open(journal);
        }
        catch (Win32Exception)
        {
            MessageBox.Show(
                "No se pudo abrir Journal. Revisa que Microsoft Edge esté instalado.",
                "Journal",
                MessageBoxButton.OK,
                MessageBoxImage.Warning);
        }
    }

    private void OnOpen(object sender, RoutedEventArgs e) => OpenJournal();

    private void OnToggleStartup(object sender, RoutedEventArgs e)
    {
        StartupRegistration.Set(StartWithWindows.IsChecked);
        StartWithWindows.IsChecked = StartupRegistration.IsEnabled();
    }

    private void OnChangeAddress(object sender, RoutedEventArgs e)
    {
        var address = AddressWindow.Ask(_settings.Address);
        if (address is null)
        {
            return;
        }

        _settings = _settings with { Address = address.AbsoluteUri };
        _store.Save(_settings);
    }

    private void OnClose(object sender, RoutedEventArgs e) => Application.Current.Shutdown();

    private void OnHover(object sender, MouseEventArgs e) => Animate(1, 1.06);

    private void OnLeave(object sender, MouseEventArgs e) => Animate(0.9, 1);

    private void Animate(double opacity, double scale)
    {
        var duration = TimeSpan.FromMilliseconds(140);
        Face.BeginAnimation(OpacityProperty, new DoubleAnimation(opacity, duration));
        Zoom.BeginAnimation(ScaleTransform.ScaleXProperty, new DoubleAnimation(scale, duration));
        Zoom.BeginAnimation(ScaleTransform.ScaleYProperty, new DoubleAnimation(scale, duration));
    }
}
