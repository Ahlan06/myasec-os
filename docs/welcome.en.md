[Français](welcome.md) · **English**

# Myasec Welcome · 0.5.1 Alpha

![Myasec Welcome on the first login from disk in QEMU](screens/welcome-en.png)

Welcome uses the same window and sidebar as Toolbox. Pick a step in the sidebar, or use **Back** and **Continue**.

Myasec Welcome opens at your first Plasma login **after installation**. Both routes work offline. Press **Ctrl + L** to switch between English and French during setup.

## Try it from the ISO

In the live session, press **Alt + Space** and search for **Myasec Welcome**. **Live preview** appears at the bottom of the window. You can go all the way to the summary without saving your choices. KDE settings that you open separately do act on the current session.

## Express setup

The default route has five screens, from the choice of mode to the confirmation.

1. Select **Express setup** and click **Continue**.
2. Choose the language and keyboard separately. Try French AZERTY or US QWERTY in the test field. Connecting to a network is optional.
3. Tick the profiles you want among the seven offered, or leave them all empty. The 71 base packages are already included.
4. Preview Éclipse, Azur or Aurore. The theme and wallpaper change when you confirm.
5. Check the summary. Use **Back** to correct your choices, then **Apply & Finish** to save them.

The selected profiles are passed to [Myasec Toolbox](logiciels-0.4.en.md). To download software, open **Profiles** in Toolbox with the network on, check the packages and the proposed update, then confirm in Konsole.

## Custom setup

This route has the five steps above and five more screens.

- **Accessibility** enlarges text and increases contrast in Welcome. Reducing motion also applies to Plasma.
- **Region & Time** finds a time zone by city and sets French or US formats for dates, numbers and currency. The time zone applies to your account.
- **Network** lists the Wi-Fi networks detected. Use **Refresh**, then open KDE's Wi-Fi and Ethernet settings to connect, or continue offline. A local connection does not guarantee Internet access.
- **Your Computer** shows the type of environment, processor, memory, free storage and graphics. You can open KDE's display settings.
- **Privacy** lets you keep a local copy of your choices after you confirm. By default, the resume file only records that setup is finished.

![Europe/Paris time zone and French formats in the VM (French interface)](screens/welcome-region-fr.png)

The search field in the toolbar finds a step by its name.

## Leave or resume

- Close Welcome with **Escape** to resume the first setup at your next login. If the cursor is in a text field, press **Escape** twice.
- **Set Up Later** keeps the draft and turns off automatic opening. To resume, search for **Myasec Welcome** with **Alt + Space**.
- If the app fails while applying, your choices are kept so you can try again. Some settings may already have been applied.

Use **Tab** and **Space** to select an item, **←** and **→** to change step, and **Enter** to continue. Keys **1** to **7** select options in the order shown. **Ctrl + T** opens the keyboard test field and **Ctrl + F** moves the cursor to the city search.

## After setup

The last screen offers a tour of Myasec OS. If you selected profiles, you can also open them in Toolbox. Sign out and back in to use Plasma's new language, keyboard and regional settings. **The login screen keeps the keyboard chosen in the installer.**

![Azur desktop after the third login, calendar in French](screens/welcome-ready-fr.png)

The [QEMU test and the captures in the alpha-evidence artifact](https://github.com/Ahlan06/myasec-os/actions/runs/50779953813) cover the express route on a temporary copy of the disk, then the custom route on the original disk. Welcome resumes at the profiles step after an interruption, and gives way to the desktop at the login that follows confirmation.

## Local data

Each account's resume file is `$XDG_STATE_HOME/myasec/welcome.json`, by default `~/.local/state/myasec/welcome.json`. It keeps the current step and choices. Drafts from version 0.5 resume at the matching step of the custom route. Applied settings stay in Plasma and Toolbox after the draft is erased.

The keyboard test text, the network list and the hardware details are not saved in the draft. KDE and NetworkManager manage connections and network passwords.
