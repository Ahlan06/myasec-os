"""One-shot Plasma appearance selector. No resident process or root access."""
from pathlib import Path
import subprocess
import sys

THEMES = {"Eclipse": "Éclipse", "Azur": "Azur", "Aurore": "Aurore"}


def apply(name, wallpaper=True):
    if name not in THEMES:
        raise ValueError(name)
    package = "org.myasec." + name.lower() + ".desktop"
    subprocess.run(["plasma-apply-lookandfeel", "--apply", package], check=True, timeout=30)
    if wallpaper:
        image = f"/usr/share/wallpapers/Myasec{name}/contents/images/1672x941.png"
        subprocess.run(["plasma-apply-wallpaperimage", image], check=True, timeout=30)


def show():
    from PyQt6.QtCore import QLocale, QSize, Qt
    from PyQt6.QtGui import QIcon, QPainter, QPainterPath, QPixmap
    from PyQt6.QtWidgets import (QApplication, QCheckBox, QDialog, QHBoxLayout,
                                 QLabel, QMessageBox, QPushButton, QToolButton, QVBoxLayout)
    app = QApplication(sys.argv)
    app.setDesktopFileName("org.myasec.appearance")
    fr = QLocale.system().name().startswith("fr")
    dialog = QDialog()
    dialog.setWindowTitle("Apparence Myasec" if fr else "Myasec Appearance")
    dialog.setWindowIcon(QIcon.fromTheme("myasec"))
    layout = QVBoxLayout(dialog)
    layout.setContentsMargins(28, 22, 28, 22)
    dialog.setStyleSheet("""
        QPushButton { border-radius: 9px; background: palette(alternate-base); padding: 8px 18px; }
        QPushButton:hover { background: palette(midlight); }
        QPushButton:default { background: palette(highlight); color: palette(highlighted-text); font-weight: 600; }
        QPushButton:pressed { border: 1px solid palette(mid); }
    """)
    layout.setSpacing(16)
    heading = QLabel("Choisis un thème" if fr else "Choose a theme")
    heading.setStyleSheet("font-size: 21px; font-weight: 600;")
    layout.addWidget(heading)
    cards = QHBoxLayout()
    cards.setSpacing(10)
    layout.addLayout(cards)
    current = subprocess.check_output(["kreadconfig6", "--file", "kdeglobals",
                                       "--group", "KDE", "--key", "LookAndFeelPackage"], text=True).strip()
    options = {}
    for key, label in THEMES.items():
        card = QToolButton()
        card.setText(label)
        card.setCheckable(True)
        card.setAutoExclusive(True)
        card.setChecked(current == f"org.myasec.{key.lower()}.desktop")
        preview = QPixmap(str(Path(__file__).with_name(key + "-preview.png")))
        rounded = QPixmap(416, 234)
        rounded.fill(Qt.GlobalColor.transparent)
        painter = QPainter(rounded)
        painter.setRenderHint(QPainter.RenderHint.Antialiasing)
        painter.setRenderHint(QPainter.RenderHint.SmoothPixmapTransform)
        path = QPainterPath()
        path.addRoundedRect(0, 0, 416, 234, 21, 21)
        painter.setClipPath(path)
        painter.drawPixmap(rounded.rect(), preview)
        painter.end()
        card.setIcon(QIcon(rounded))
        card.setIconSize(QSize(208, 117))
        card.setToolButtonStyle(Qt.ToolButtonStyle.ToolButtonTextUnderIcon)
        card.setStyleSheet("QToolButton {padding: 7px; border: 2px solid transparent; border-radius: 17px; font-weight: 600;} "
                           "QToolButton:hover {background: palette(alternate-base);} "
                           "QToolButton:checked {border-color: palette(highlight);}")
        cards.addWidget(card)
        options[key] = card
    paper = QCheckBox("Changer aussi le fond d’écran" if fr else "Also change the wallpaper")
    paper.setChecked(True)
    layout.addWidget(paper)
    footer = QHBoxLayout()
    layout.addLayout(footer)
    settings = QPushButton("Thèmes globaux KDE" if fr else "KDE Global Themes")
    settings.clicked.connect(lambda: subprocess.Popen(["systemsettings", "kcm_lookandfeel"]))
    footer.addWidget(settings)
    footer.addStretch()
    confirm = QPushButton("Appliquer" if fr else "Apply")
    confirm.setDefault(True)
    footer.addWidget(confirm)

    def commit():
        selected = next((name for name, button in options.items() if button.isChecked()), None)
        if selected is None:
            return
        try:
            apply(selected, paper.isChecked())
        except (OSError, subprocess.SubprocessError) as error:
            QMessageBox.warning(dialog, "Myasec OS", str(error))
            return
        dialog.accept()

    confirm.clicked.connect(commit)
    dialog.exec()


if __name__ == "__main__":
    if len(sys.argv) == 3 and sys.argv[1] == "--apply":
        apply(sys.argv[2])
    else:
        show()
