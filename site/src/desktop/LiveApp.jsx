import { useEffect, useRef, useState } from "react";
import shell from "../../../apps/toolbox/web/index.html?raw";
import shellStyle from "../../../apps/toolbox/web/style.css?raw";
import icons from "../../../apps/toolbox/web/icons.js?raw";
import frame from "../../../apps/toolbox/web/frame.js?raw";
import toolbox from "../../../apps/toolbox/web/app.js?raw";
import welcome from "../../../apps/welcome/web/welcome.js?raw";
import welcomeStyle from "../../../apps/welcome/web/welcome.css?raw";
import recovery from "../../../apps/recovery/web/recovery.js?raw";
import recoveryStyle from "../../../apps/recovery/web/recovery.css?raw";
import tools from "../../../apps/toolbox/tools.json";
import groups from "../../../packages/toolbox.json";
import bridge from "./bridge.js?raw";
import { THEMES } from "../data/themes.js";
import { useLanguage } from "../i18n.jsx";

// The three applications of the OS, assembled like apps/toolbox/frontend.py does.
// bridge.js stands in for the Python side, with sample data.
const absolute = url => String(new URL(url, document.baseURI));

const zones = () => Intl.supportedValuesOf?.("timeZone") ?? ["Europe/Paris", "Europe/London", "UTC"];

const APPS = {
  outils: (theme, french) => ({
    script: `${toolbox}\nuseSiteWindow();`,
    config: {
      native: false, french, live: true, page: "cyber", groups, tools,
      status: { selected: [], complete: [], missing: [], sizes: [0, 0] }
    }
  }),
  welcome: (theme, french) => ({
    script: welcome, style: welcomeStyle,
    config: {
      initial: { mode: "express", page: "mode", french, keyboard: french ? "fr" : "us", theme, profiles: [],
        large: false, contrast: false, motion: false, zone: "", region: "", remember: false },
      // Same steps as ROUTES in apps/welcome/state.py.
      routes: {
        express: ["mode", "basics", "profiles", "theme", "review"],
        custom: ["mode", "basics", "access", "region", "network", "hardware", "profiles", "theme", "privacy", "review"]
      },
      catalog: groups.profiles, maps: {}, zones: zones(), preview: false, reduceMotion: false,
      hardware: { cpu: "Intel Core", ram: 3.8, cores: 2, disk: 29.2, gpu: "Virtio GPU", vm: "KVM" },
      previews: Object.fromEntries(["Eclipse", "Azur", "Aurore"].map(key => [key, absolute(THEMES[key].mini)]))
    }
  }),
  recovery: (theme, french) => ({ script: recovery, style: recoveryStyle, config: { live: false, french } })
};

// The site draws the window, its shadow and the glass. The application fills it.
const FILL = `
html, body, #frame { background:transparent }
#menubar, #desktop, #glass, #frame::after { display:none !important }
#frame, #frame.full, .native #frame { width:100vw; height:100vh; margin:0; border-radius:0; box-shadow:none; background:none; backdrop-filter:none; -webkit-backdrop-filter:none }
@media (max-width:720px) { #frame:not(.hidden-side) #side { inset:54px auto 0 0 } }
`;

function build(id, theme, french) {
  const { script, style = "", config } = APPS[id](theme, french);
  const origin = location.protocol === "file:" ? "file:" : location.origin;
  const parts = {
    "/*STYLE*/": shellStyle + style + FILL,
    "/*APP*/": [icons, frame, script].join("\n"),
    "<!--CHANNEL-->": `<script>${bridge}</script>`,
    "/*CONFIG*/": JSON.stringify({ dark: THEMES[theme].dark, blur: true, ...config }).replaceAll("<", "\\u003c"),
    "img-src data:": `img-src data: ${origin}`
  };
  return Object.entries(parts).reduce((html, [mark, value]) => html.replace(mark, () => value), shell);
}

export default function LiveApp({ id, title, theme, site }) {
  const ref = useRef(null);
  const { lang } = useLanguage();
  const [html] = useState(() => build(id, theme, lang === "fr"));
  const { dark } = THEMES[theme];

  const paint = () => ref.current?.contentDocument?.documentElement?.classList.toggle("light", !dark);
  useEffect(() => { paint(); }, [dark]);

  // Each application has its own switch: use it, so nothing typed or chosen is lost.
  const speak = () => {
    const page = ref.current?.contentDocument;
    if (!page?.getElementById("nav")?.childElementCount || page.documentElement.lang === lang) return;
    if (id === "outils") ref.current.contentWindow.toggleLanguage();
    else page.getElementById(lang === "fr" ? "grid" : "list").click();
  };
  useEffect(() => { speak(); }, [lang]);

  const load = () => {
    paint();
    const page = ref.current.contentDocument;
    if (matchMedia("(max-width:760px)").matches) page.getElementById("frame").classList.add("hidden-side");
    page.addEventListener("pointerdown", () => ref.current?.site.focus?.(), true);
  };
  const attach = node => {
    ref.current = node;
    if (node) node.site = site;
  };
  // Matching colour schemes keep the frame see-through.
  return <iframe ref={attach} title={title} srcDoc={html} onLoad={load} style={{ colorScheme: dark ? "dark" : "light" }} />;
}
