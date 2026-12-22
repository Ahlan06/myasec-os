import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useT } from "../i18n.jsx";
import { example, filter, mission as makeMission, read } from "./capture.js";
import * as mission from "./mission.js";

const SAMPLES = { "mission.pcap": makeMission, "example.pcap": example };
const SHOWN = 1500;
const ERRORS = {
  empty: ["This capture holds no packet.", "Cette capture ne contient aucun paquet."], size: ["Choose a file under 60 MB.", "Choisissez un fichier de moins de 60 Mo."],
  format: ["This file is not a pcap or pcapng capture.", "Ce fichier n’est pas une capture pcap ou pcapng."]
};
const tint = p => (p.fields["tcp.flags.reset"]?.[0] ? "RST" : p.protocol);

function Case({ apply, install }) {
  const t = useT();
  const { step, solved, wrong } = useSyncExternalStore(mission.watch, mission.snapshot);
  const [value, setValue] = useState(""), [hint, setHint] = useState(false);
  const current = mission.STEPS[step], last = mission.STEPS[solved.at(-1)];
  useEffect(() => { setValue(""); setHint(false); }, [step]);
  const rule = current && t(...current.hint).match(/(arp|tcp|http)\.\S+ == \S+( && \S+ == \d+)?/)?.[0].replace(/,$/, "");
  return (
    <section className="case" aria-label={t("Case", "Enquête")}>
      <div aria-live="polite">
        {last && <p className="learn">{t(...last.learn)}</p>}
        {current ? <p><b>{t(`Question ${step + 1} of ${mission.STEPS.length}`, `Question ${step + 1} sur ${mission.STEPS.length}`)}</b> {t(...current.ask)}</p>
          : <p><b>{t("Case solved.", "Enquête résolue.")}</b> {t("In Myasec OS, Wireshark is installed and works on your own network.", "Dans Myasec OS, Wireshark est installé et fonctionne sur votre propre réseau.")}</p>}
        {hint && current && <p className="small">{t(...current.hint)} <button className="link" onClick={() => apply(rule)}>{t("Use this filter", "Utiliser ce filtre")}</button></p>}
      </div>
      {current ? (
        <form onSubmit={event => { event.preventDefault(); mission.answer(value); }}>
          <input className="field" value={value} onChange={event => setValue(event.target.value)} aria-invalid={wrong || undefined} aria-label={t("Your answer", "Votre réponse")} placeholder={t("Your answer", "Votre réponse")} autoCapitalize="off" autoComplete="off" spellCheck={false} />
          <button className="primary" disabled={!value.trim()}>{t("Check", "Vérifier")}</button>
          {!hint && <button type="button" className="button" onClick={() => setHint(true)}>{t("Hint", "Indice")}</button>}
          {wrong && <span role="alert">{t("Not that one.", "Ce n’est pas ça.")}</span>}
        </form>
      ) : <div className="after"><button className="primary" onClick={install}>{t("Install Myasec OS", "Installer Myasec OS")}</button><button className="button" onClick={mission.restart}>{t("Start again", "Recommencer")}</button></div>}
    </section>
  );
}

export default function Wireshark({ run }) {
  const t = useT();
  const [file, setFile] = useState(() => ({ name: "mission.pcap", packets: read(makeMission()) }));
  const [query, setQuery] = useState(""), [active, setActive] = useState(""), [picked, setPicked] = useState(null), [span, setSpan] = useState(null), [error, setError] = useState("");
  const input = useRef(null), table = useRef(null);
  const test = useMemo(() => { try { return filter(query); } catch { return null; } }, [query]);
  const shown = useMemo(() => file.packets.filter(filter(active)), [file, active]);
  const packet = shown.includes(picked) ? picked : null;
  const apply = rule => { setQuery(rule); setActive(rule); setPicked(null); setSpan(null); };
  const open = (name, data) => {
    try { setFile({ name, packets: read(data) }); setError(""); apply(""); } catch (problem) {
      setError(problem.message === "empty" ? "empty" : "format");
    }
  };
  const load = async chosen => {
    if (!chosen) return;
    if (chosen.size > 60e6) return setError("size");
    open(chosen.name, await chosen.arrayBuffer());
  };
  const choose = row => { setPicked(row); setSpan(null); };
  const keys = event => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = shown[Math.min(shown.length - 1, SHOWN - 1, Math.max(0, shown.indexOf(packet) + step))];
    if (next) { choose(next); table.current.querySelector(`[data-no="${next.no}"]`)?.focus(); }
  };
  return (
    <div className="shark" onDragOver={event => event.preventDefault()} onDrop={event => { event.preventDefault(); load(event.dataTransfer.files[0]); }}>
      <form className="tools" onSubmit={event => { event.preventDefault(); if (test) apply(query); }}>
        <input className={`field code ${test ? "" : "wrong"}`} value={query} onChange={event => { setQuery(event.target.value); if (!event.target.value) apply(""); }} aria-label={t("Display filter", "Filtre d’affichage")}
          placeholder={t("Filter: http, dns, ip.addr == 192.0.2.10", "Filtre\u00a0: http, dns, ip.addr == 192.0.2.10")} aria-invalid={!test} autoCapitalize="off" autoCorrect="off" autoComplete="off" spellCheck={false} />
        <button className="primary" disabled={!test}>{t("Filter", "Filtrer")}</button>
        <select className="field" value={file.name in SAMPLES ? file.name : ""} aria-label={t("Capture", "Capture")} onChange={event => open(event.target.value, SAMPLES[event.target.value]())}>
          {!(file.name in SAMPLES) && <option value="">{file.name}</option>}
          {Object.keys(SAMPLES).map(name => <option key={name}>{name}</option>)}
        </select>
        <button type="button" className="button" onClick={() => input.current.click()}>{t("Open a file", "Ouvrir un fichier")}</button>
        <input ref={input} type="file" accept=".pcap,.pcapng,.cap" hidden onChange={event => { load(event.target.files[0]); event.target.value = ""; }} />
      </form>
      {error && <p className="error" role="alert">{t(...ERRORS[error])}</p>}
      {file.name === "mission.pcap" && <Case apply={apply} install={() => run("obtenir")} />}
      <div className="packets" ref={table} onKeyDown={keys}>
        <table>
          <thead><tr>{["No.", t("Time", "Temps"), "Source", t("Destination", "Destination"), t("Protocol", "Protocole"), t("Length", "Taille"), "Info"].map(name => <th key={name} scope="col">{name}</th>)}</tr></thead>
          <tbody>{shown.slice(0, SHOWN).map((p, index) => (
            <tr key={p.no} data-no={p.no} data-kind={tint(p)} aria-selected={p === packet} tabIndex={p === packet || (!packet && !index) ? 0 : -1} onClick={() => choose(p)} onFocus={() => p !== packet && choose(p)}>
              <td>{p.no}</td><td>{p.time.toFixed(6)}</td><td>{p.src}</td><td>{p.dst}</td><td>{p.protocol}</td><td>{p.length}</td><td>{p.info}</td>
            </tr>
          ))}</tbody>
        </table>
        {!shown.length && <p className="none">{t("No packet matches this filter.", "Aucun paquet ne correspond à ce filtre.")}</p>}
      </div>
      {packet && (
        <div className="detail">
          <div className="layers">{packet.layers.map(layer => (
            <details key={layer.name} open={layer === packet.layers.at(-1)}>
              <summary onClick={() => setSpan([layer.start, layer.end])}>{layer.name}</summary>
              {layer.rows.map(([name, value, start, end], index) => <button key={index} aria-pressed={span?.[0] === start && span?.[1] === end} onClick={() => setSpan([start, end])}>{name}: <span>{String(value)}</span></button>)}
            </details>
          ))}</div>
          <Hex data={packet.frame} span={span} />
        </div>
      )}
      <div className="foot"><span>{t(`${shown.length} of ${file.packets.length} packets`, `${shown.length} paquets sur ${file.packets.length}`)}{shown.length > SHOWN && t(`, first ${SHOWN} shown`, `, ${SHOWN} premiers affichés`)}</span>
        <span className="note">{t("A small web version. Your files are never sent.", "Une petite version web. Vos fichiers ne sont jamais envoyés.")}</span></div>
    </div>
  );
}

function Hex({ data, span }) {
  const rows = [];
  for (let at = 0; at < Math.min(data.length, 1600); at += 16) rows.push(at);
  const on = at => (span && at >= span[0] && at < span[1] ? "on" : undefined);
  return (
    <div className="hex">{rows.map(row => {
      const line = [...data.subarray(row, row + 16)];
      return <div key={row}><i>{row.toString(16).padStart(4, "0")}</i><span>{line.map((b, i) => <b key={i} className={on(row + i)}>{b.toString(16).padStart(2, "0")}</b>)}</span><span className="ascii">{line.map((b, i) => <b key={i} className={on(row + i)}>{b > 31 && b < 127 ? String.fromCharCode(b) : "."}</b>)}</span></div>;
    })}</div>
  );
}
