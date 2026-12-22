import eclipse from "../assets/eclipse.jpg";
import azur from "../assets/azur.jpg";
import aurore from "../assets/aurore.jpg";
import eclipseMini from "../assets/eclipse-mini.webp";
import azurMini from "../assets/azur-mini.webp";
import auroreMini from "../assets/aurore-mini.webp";

// Keys are the names used by Welcome and by desktop/appearance.py.
export const THEMES = {
  Azur: { name: "Azur", wallpaper: azur, mini: azurMini, dark: false },
  Aurore: { name: "Aurore", wallpaper: aurore, mini: auroreMini, dark: false },
  Eclipse: { name: "Éclipse", wallpaper: eclipse, mini: eclipseMini, dark: true }
};
