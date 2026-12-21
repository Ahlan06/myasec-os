import eclipse from "../assets/eclipse.webp";
import azur from "../assets/azur.webp";
import aurore from "../assets/aurore.webp";
import eclipseMini from "../assets/eclipse-mini.webp";
import azurMini from "../assets/azur-mini.webp";
import auroreMini from "../assets/aurore-mini.webp";

// The three desktop themes of the OS. Page colours live in styles.css, under [data-theme].
export const THEMES = {
  azur: { name: "Azur", wallpaper: azur, mini: azurMini, dark: false },
  aurore: { name: "Aurore", wallpaper: aurore, mini: auroreMini, dark: false },
  eclipse: { name: "Éclipse", wallpaper: eclipse, mini: eclipseMini, dark: true }
};
