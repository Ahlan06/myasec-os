import { useEffect, useRef, useState } from "react";
import { useLanguage } from "../i18n.jsx";
import { createShell } from "./shell.js";
import { receive } from "./tools.js";

const TRY = ["help", "dig example.com", "whois example.com", "curl https://api.ipify.org", "tshark -r example.pcap", "mission", "fastfetch"];
const past = [];

export default function Terminal({ run, close }) {
  const { t, lang } = useLanguage();
  const spoken = useRef(lang);
  spoken.current = lang;
  const [lines, setLines] = useState([]);
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const field = useRef(null), screen = useRef(null), place = useRef(past.length), task = useRef(null), queue = useRef(Promise.resolve());
  const [shell] = useState(() => createShell({ french: () => spoken.current === "fr", open: (id, what) => (id === "close" ? close() : run(id, what)) }));

  const execute = line => {
    queue.current = queue.current.then(async () => {
      if (line.trim() && past.at(-1) !== line) past.push(line);
      place.current = past.length;
      if (line.trim() === "clear") return setLines([]);
      const key = performance.now() + Math.random();
      setLines(all => [...all.slice(-150), { key, line }]);
      if (!line.trim()) return;
      if (line.trim() === "history") return setLines(all => all.map(item => (item.key === key ? { ...item, text: past.map((old, i) => `${String(i + 1).padStart(4)}  ${old}`).join("\n") } : item)));
      task.current = new AbortController();
      setBusy(true);
      const result = await shell.run(line, AbortSignal.any([task.current.signal, AbortSignal.timeout(20000)]));
      setBusy(false);
      setLines(all => all.map(item => (item.key === key ? { ...item, ...result } : item)));
    });
  };
  useEffect(() => receive("terminal", execute), []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => task.current?.abort(), []);
  useEffect(() => { screen.current.scrollTop = screen.current.scrollHeight; }, [lines]);
  useEffect(() => { if (matchMedia("(hover:hover)").matches) setTimeout(() => field.current?.focus({ preventScroll: true })); }, []);

  const key = event => {
    if (event.key === "Enter") { if (!busy) { execute(value); setValue(""); } } else if (event.key === "Tab" && !event.shiftKey && value) {
      event.preventDefault();
      const found = shell.complete(value);
      setValue(found.line);
      if (found.line === value && found.all.length) setLines(all => [...all, { key: performance.now(), line: value, text: found.all.slice(0, 60).join("  "), good: true }]);
    } else if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      event.preventDefault();
      place.current = Math.min(past.length, Math.max(0, place.current + (event.key === "ArrowUp" ? -1 : 1)));
      setValue(past[place.current] ?? "");
    } else if (event.ctrlKey && event.key.toLowerCase() === "l") { event.preventDefault(); setLines([]); } else if (event.ctrlKey && event.key.toLowerCase() === "c" && !String(getSelection())) {
      if (busy) task.current?.abort(); else setValue("");
    } else if (event.key === "Escape") event.stopPropagation();
  };
  const prompt = <b className="prompt">live@myasec <i>~</i> $</b>;
  return (
    <div className="term">
      <div className="screen" ref={screen} onClick={() => !String(getSelection()) && field.current.focus()}>
        <p className="hello">{t("This terminal runs in your browser. dig, whois and curl really use the Internet. Type help to see everything.",
          "Ce terminal tourne dans votre navigateur. dig, whois et curl utilisent vraiment Internet. Tapez help pour tout voir.")}</p>
        <div role="log">{lines.map(item => (
          <div key={item.key}><div>{prompt} {item.line}</div>{item.text && <pre className={item.good === false ? "bad" : undefined}>{item.text}</pre>}</div>
        ))}</div>
        <label className={busy ? "ask busy" : "ask"}>{prompt}
          <input ref={field} value={value} onChange={event => setValue(event.target.value)} onKeyDown={key} aria-label={t("Command", "Commande")}
            autoCapitalize="off" autoCorrect="off" autoComplete="off" spellCheck={false} enterKeyHint="go" />
        </label>
      </div>
      <div className="try" role="group" aria-label={t("Commands to try", "Commandes à essayer")}>{TRY.map(line => <button key={line} disabled={busy} onClick={() => execute(line)}>{line}</button>)}</div>
    </div>
  );
}
