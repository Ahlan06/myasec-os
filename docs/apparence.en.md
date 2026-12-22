[Français](apparence.md) · **English**

# Myasec OS 0.5.1 Alpha appearance

To compare the three desktops without changing theme, open [Myasec Tour](interface.en.md) and select **Themes**.

In the application menu, search for **Myasec Appearance**. The shortcut is also pinned to the dock. Choose a card, then click **Apply**. Untick **Also change the wallpaper** to keep your own image.

| Theme | Palette | Wallpaper |
| --- | --- | --- |
| Éclipse | Dark indigo, violet and blue | Glass ribbons |
| Azur | Ice blue and turquoise | Alpine lake |
| Aurore | Ivory, peach and deep red | Dunes at sunrise |

Éclipse is the initial theme for new accounts. Each user has their own choice. In live mode, choices disappear at shutdown. To keep them, [install the system on a new virtual disk](installation-vm.en.md).

## Customize each element

- **System Settings → Colors & Themes → Global Theme** offers the three KDE themes. To keep your panels, leave the desktop layout option unticked. The Myasec selector never asks to reset the layout.
- **Colors** and **Icons** let you combine palettes independently. Changing the global theme may replace these choices.
- To set the wallpaper on its own, right-click the desktop and choose the desktop and wallpaper settings.
- Plasma's edit mode lets you move or remove the **Myasec Pulse** widget, add components and change the dock. To restore the initial layout, explicitly select the global theme's layout. This replaces your panels and widgets.

## Technical choices

The floating dock, the running app indicators and the top bar use a Myasec Plasma style. The dock also gives access to Gwenview and KCalc. The desktop font is Inter. Dock and folder icons come from MacTahoe. The launcher keeps the Myasec logo. Breeze and hicolor fill in missing icons.

**Myasec Appearance** uses GTK 3 and coordinates the GTK 3, GTK 4 and Qt themes. Éclipse enables MacTahoe Dark and the two other themes use MacTahoe Light. Qt Widgets apps such as Dolphin use Kvantum's MacTahoe style. Choosing directly in KDE's global themes only syncs the KDE part. To sync GTK too, use Myasec Appearance. An app that imposes its own style, notably with libadwaita, may keep its look.

Myasec's Aurorae decorations show three buttons on the left of the active window. Red closes the window, yellow minimizes it and green maximizes or restores it. Their symbols appear on hover. Apps that draw their own title bar may keep their own buttons. The three wallpapers are still images derived from the mockups. Previews are reduced to 480 pixels wide for the selector, which closes after applying.

Pulse's two tiles show the date and time, then readings from KDE's local sensors. The outer circle is processor activity and the inner circle is memory used. Processor and memory refresh at most once every three seconds. No weather download, location service or continuous wallpaper refraction is needed. Windows stay readable with software rendering.

The [MacTahoe revisions and licenses](../desktop/tahoe/README.md) ship with the resources. No external install script is run. Pulse is inspired by [Liquid Glass KDE Widgets](https://github.com/jaxparrow07/liquidglass-kde-widgets/tree/3d8e15c) and uses its own QML components, without the Apple fonts or icons shipped with that project.

## Control center

Click the two switches next to the clock, or press **Meta + Shift + C**. **Escape** closes the panel. The magnifier opens KRunner, also available with **Alt + Space**.

- Click Wi-Fi or Bluetooth to turn the adapter on or off. The arrow opens its settings. Without an adapter, the row opens the settings directly.
- **Focus** pauses ordinary notifications for one hour. Click again to stop earlier.
- **Appearance** opens the choice of the three themes. The other buttons start the overview and a region screenshot.
- The brightness slider drives the first screen that PowerDevil recognizes. Without an available setting, the panel offers the display settings. Volume follows the default audio output. Playback buttons follow the active MPRIS media player.
- Network controls go through NetworkManager and BlueZ. Boot tests use a VM without a network card. During installation tests, leave the network disconnected.

After installation, SDDM shows the Éclipse background before you sign in. The desktop then uses the account's choice. [Sources and adaptations](../desktop/credits/SOURCES.md).
