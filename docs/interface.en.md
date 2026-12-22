[Français](interface.md) · **English**

# Myasec Tour and visual identity

![The tour during the VM test](screens/tour-en.png)

[Capture of the 0.4 Alpha live session in QEMU](https://github.com/Ahlan06/myasec-os/actions/runs/50549761717).

## First login

[Myasec Welcome](welcome.en.md) offers an express route and a custom route. Both let you test the keyboard, choose a theme and prepare profiles for Toolbox. The second adds regional settings, accessibility, network details, a hardware overview and privacy. The desktop tour stays available at any time. Welcome and Toolbox share the same Qt WebEngine window and styles. Myasec Tour uses Qt Quick.

## Take the desktop tour

In Plasma, open search with **Alt + Space** and type **Myasec Tour**. The link is also at the bottom of the Myasec Toolbox sidebar. The tour is available on the ISO and after installation. It never opens by itself and works offline.

| Chapter | What you can do |
| --- | --- |
| Overview | See the three desktops, start the tour or open Toolbox |
| Themes | Compare Éclipse, Azur and Aurore. Only **Apply theme** changes the desktop and its wallpaper |
| Shortcuts | Try **Meta + Shift + C** for the control center and **Alt + Space** for search |
| Tools | Open three sample frames in Wireshark or look at the profiles in Toolbox |

Click **FR** or **EN** to change the tour's language. The system language stays the same. The left and right arrows change chapter. **Home** and **End** go to the first and last screen. **Ctrl + L** changes the language. In **Themes**, keys **1**, **2** and **3** preview the three moods. To keep your own wallpaper, use [Myasec Appearance](apparence.en.md).

The play button starts automatic scrolling. You can pause, resume or replay. It stops when the window loses focus. **Escape** and **Done** close the tour. Changes made in the live session disappear at shutdown.

## Visual direction

The first view shows the product. One sentence says what it is for. One button lets you try the feature shown. The following views pair a concrete action with a short explanation and a capture that matches the result. The control center, dock and top bar are still Plasma's.

The presentation borrows its layout from [iPhone-clone](https://github.com/baibhavsagar/iPhone-clone/tree/a90f7e1bfd26766eeda4110d0bf6f234cd8c71b3/src). The opening shows three Myasec desktops. Product finishes become KDE themes and the demos open local apps. The five images come from [the Myasec 0.4 VM](https://github.com/Ahlan06/myasec-os/actions/runs/50547517083). They are still previews. The buttons act on the current session.

## The Myasec Toolbox window

![Myasec Toolbox in Plasma](screens/toolbox-en.png)

[VM capture and HTML preview in the alpha-evidence artifact](https://github.com/Ahlan06/myasec-os/actions/runs/50605300784).

Toolbox uses one HTML and CSS interface both in the Plasma session and in the web preview. The sidebar, search and shortcuts work without any remote service. The [getting started instructions](logiciels-0.4.en.md) describe the actions and shortcuts.

On the ISO, Plasma's menu bar is 28 logical pixels high. The window asks KWin for background blur. When that service is unavailable, it combines a blurred preview of the Myasec wallpaper with a stronger tint to keep labels readable. In a browser, the menu bar is 26 pixels high. The font stack uses the system font on macOS and Inter on Myasec. The icons are local SVG paths.

The design is inspired by the [macOS-react menu bar](https://github.com/gianlucajahn/macOS-react/blob/849af2a3a8e1dc133c6fa3573a1c46cf429b16ea/weather-forecast/src/components/NavBar/NavBar.scss), the [MacScape window controls](https://github.com/Dragon-Born/MacScape/blob/b0e6a682990e661b3fde100a7632712770f021f4/src/components/Window/WindowHeader.tsx) and the [navigation of MacOS Web Simulator](https://github.com/LikhithSP/MacOS-Web-Simulator/blob/9f3000cb8370463353806dfb784de8402be58e4a/src/app/Finder.jsx). Toolbox's code and icons are Myasec's own.

Future apps can reuse [the Qt Quick components](../apps/ui) and follow [the contribution guide](../CONTRIBUTING.md). The [source sheet](../desktop/credits/SOURCES.md) records where the visuals and code come from.
