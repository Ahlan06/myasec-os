import { useEffect, useMemo, useRef } from "react";
import shell from "../../../apps/toolbox/web/index.html?raw";
import style from "../../../apps/toolbox/web/style.css?raw";
import icons from "../../../apps/toolbox/web/icons.js?raw";
import frame from "../../../apps/toolbox/web/frame.js?raw";
import app from "../../../apps/toolbox/web/app.js?raw";
import tools from "../../../apps/toolbox/tools.json";
import groups from "../../../packages/toolbox.json";

// The application shipped in the OS, assembled like apps/toolbox/frontend.py does.
// Only the wallpaper differs: the site shows it in full colour.
function build() {
  const config = {
    native: false, dark: false, french: true, live: true, page: "cyber", groups, tools,
    status: { selected: [], complete: [], missing: [], sizes: [0, 0] }
  };
  const parts = {
    "/*STYLE*/": `${style}\n#desktop::after { display:none }`,
    "/*APP*/": [icons, frame, app].join("\n"),
    "<!--CHANNEL-->": "",
    "/*CONFIG*/": JSON.stringify(config).replaceAll("<", "\\u003c"),
    "img-src data:": `img-src data: ${location.protocol === "file:" ? "file:" : location.origin}`
  };
  return Object.entries(parts).reduce((html, [mark, value]) => html.replace(mark, () => value), shell);
}

export default function Toolbox({ theme }) {
  const ref = useRef(null);
  const html = useMemo(build, []);

  const paint = () => {
    const doc = ref.current?.contentDocument;
    const desktop = doc?.getElementById("desktop");
    if (!desktop) return;
    desktop.style.backgroundImage = `url("${new URL(theme.wallpaper, document.baseURI)}")`;
    doc.documentElement.classList.toggle("light", !theme.dark);
  };
  useEffect(paint, [theme]);

  return <iframe ref={ref} className="desktop" title="Myasec Toolbox, version utilisable" srcDoc={html} onLoad={paint} />;
}
