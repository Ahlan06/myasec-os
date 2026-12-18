# Live image

The next milestone adds an Archiso profile here. No build command is available yet.

Start from a recorded upstream profile on a disposable Arch Linux x86-64 build host. Keep package selection, boot entries and live filesystem changes under version control. Separate temporary live credentials and autologin from installed accounts. Build outside the source tree and record the Archiso version, Git revision, package manifest and image digest.

Run [A01](../tests/README.md) before adding Plasma or Calamares. Do not commit generated images.
