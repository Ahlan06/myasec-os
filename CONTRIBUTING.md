# Contributing

Use English for code, commits and technical notes. Update the French requirements when changing user-facing behavior. Include both English and French strings for new interface text.

Open a focused pull request with the affected milestone, rationale, test environment, results and known limitations. Link relevant [acceptance cases](tests/README.md). Mark untested cases explicitly. Run git diff --check and verify local documentation links.

Never commit credentials, private keys, disk images or personal logs. Report security issues privately to the maintainers and omit sensitive details from public issues.

## Desktop interface

Use the [shared components](apps/ui) in native QML applications. Toolbox uses [local web styles](apps/toolbox/web/style.css) in Qt WebEngine and in the browser preview. [Myasec Tour](apps/tour/Main.qml) illustrates a presentation and [Toolbox](apps/toolbox/web/index.html) illustrates a utility. Keep daily tasks direct. Reserve large headings and product imagery for introductions and previews.

- Import the sibling directory with `import "../ui" as UI`. Create one `UI.Style` per window, supply the effective light or dark palette and use its font, text, surface, accent and spacing roles. Keep body text readable on flat software-rendered backgrounds.
- Use `UI.Pill` for actions. Use one prominent action per view, a link for optional navigation, and a visible focus outline. Pair a preview with an explicit confirmation before applying changes.
- Use `UI.DisplayFrame` for 16∶10 desktop previews and `UI.Showcase` for the three-theme composition. Supply real guest captures, remove personal content and document their origin. Never require downloads, accounts, autoplay or a GPU for introductions.
- Respect reduced motion, keep keyboard controls available and let people stop timed sequences. Keep controls reachable in English and French with the smallest supported window. Test both palettes and a software-rendered VM.
- Keep unprivileged views separate from narrowly scoped helpers. Launch named local actions with argument arrays. Do not execute arbitrary text supplied by a view.

The shared source lives in [apps/ui](apps/ui). The [desktop staging script](desktop/install.py) preserves that relative directory under the installed Myasec share. For a new application, add its launcher and explicitly stage its own directory.

With Python 3 and PySide6 installed, run the following command at the repository root. It stages the real components in a temporary directory, substitutes a harmless backend, renders eight views and checks the optional playback cycle.

```sh
python3 tests/ui/tour.py --playback
```

Check the images under `out/tour` for clipping, contrast, correct chapter order and legible text. The [VM tests](tests/README.md) exercise the production application and its shortcuts.
