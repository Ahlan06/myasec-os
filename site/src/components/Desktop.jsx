import Icon from "./Icon.jsx";
import Logo from "./Logo.jsx";
import { REPO } from "../data/content.js";

const DOCK = [
  ["#outils", "Outils", "toolbox", "#0a7cff"],
  ["#obtenir", "Obtenir", "get", "#28a04a"],
  ["#actualites", "Actualités", "news", "#e0453a"],
  ["#documentation", "Documentation", "docs", "#e07a10"],
  ["#communaute", "Communauté", "people", "#8944ab"],
  [REPO, "GitHub", "code", "#3a3a3e"]
];

// A Myasec desktop: menu bar, wallpaper, windows and, optionally, the Dock.
export default function Desktop({ wallpaper, app, dock, className = "", children }) {
  return (
    <div className={`desktop ${className}`} style={{ backgroundImage: `url(${wallpaper})` }}>
      <div className="menubar" aria-hidden="true">
        <Logo size={13} /><b>{app}</b><span>Présentation</span><span>Aide</span>
        <time>lun. 21 déc.&ensp;16:42</time>
      </div>
      <div className="stage">{children}</div>
      {dock && (
        <nav className="dock" aria-label="Dock">
          {DOCK.map(([href, label, icon, color]) => (
            <a key={label} href={href} aria-label={label}>
              <span className="tip">{label}</span><Icon name={icon} color={color} />
            </a>
          ))}
        </nav>
      )}
    </div>
  );
}
