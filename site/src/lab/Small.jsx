import { useEffect, useMemo, useRef, useState } from "react";
import { useLanguage, useT } from "../i18n.jsx";
import * as disk from "./files.js";
import { inspect } from "./metadata.js";
import { receive } from "./tools.js";

const SETS = [["abcdefghijklmnopqrstuvwxyz", ["Lowercase", "Minuscules"]], ["ABCDEFGHIJKLMNOPQRSTUVWXYZ", ["Capitals", "Majuscules"]], ["0123456789", ["Digits", "Chiffres"]], ["!#$%&()*+,-./:;<=>?@[]^_{|}~", ["Symbols", "Symboles"]]];

// Every character is equally likely: values that would favour the first ones are thrown away.
export function password(length, letters) {
  const most = 256 - 256 % letters.length;
  let word = "";
  while (word.length < length) for (const byte of crypto.getRandomValues(new Uint8Array(64))) if (byte < most && word.length < length) word += letters[byte % letters.length];
  return word;
}

export function Passwords() {
  const t = useT();
  const [length, setLength] = useState(20), [on, setOn] = useState([true, true, true, true]), [turn, setTurn] = useState(0), [copied, setCopied] = useState(false);
  const letters = SETS.filter((set, index) => on[index]).map(set => set[0]).join("");
  const word = useMemo(() => password(length, letters), [length, letters, turn]);
  const bits = Math.floor(length * Math.log2(letters.length));
  useEffect(() => setCopied(false), [word]);
  const level = bits < 50 ? ["Weak", "Faible"] : bits < 75 ? ["Fair", "Correct"] : bits < 100 ? ["Strong", "Fort"] : ["Very strong", "Très fort"];
  return (
    <div className="content keys">
      <output className="word" aria-label={t("Password", "Mot de passe")}>{word}</output>
      <div className="line"><meter min="0" max="128" low="50" high="75" optimum="128" value={Math.min(bits, 128)} aria-label={t("Strength", "Robustesse")} /><span>{t(...level)}, {bits} bits</span></div>
      <label className="line"><span>{t("Length", "Longueur")}</span><input type="range" min="8" max="64" value={length} onChange={event => setLength(+event.target.value)} /><b>{length}</b></label>
      <div className="sets">{SETS.map(([, name], index) => (
        <label key={index}><input type="checkbox" checked={on[index]} disabled={on[index] && on.filter(Boolean).length === 1} onChange={() => setOn(on.map((value, i) => (i === index ? !value : value)))} /> {t(...name)}</label>
      ))}</div>
      <div className="after">
        <button className="primary" onClick={() => navigator.clipboard?.writeText(word).then(() => setCopied(true), () => {})}>{copied ? t("Copied", "Copié") : t("Copy", "Copier")}</button>
        <button className="button" onClick={() => setTurn(turn + 1)}>{t("Generate another", "En générer un autre")}</button>
      </div>
      <p className="small">{t("Made by your browser and never sent. In Myasec OS, KeePassXC also keeps them in an encrypted database.", "Créé par votre navigateur et jamais envoyé. Dans Myasec OS, KeePassXC les garde aussi dans une base chiffrée.")}</p>
    </div>
  );
}

export function Metadata({ run }) {
  const { t, lang } = useLanguage();
  const [file, setFile] = useState(null), [over, setOver] = useState(false);
  const input = useRef(null);
  const load = async chosen => {
    setOver(false);
    if (!chosen) return;
    if (chosen.size > 200e6) return setFile({ name: chosen.name, big: true });
    const data = new Uint8Array(await chosen.arrayBuffer());
    const hash = crypto.subtle && [...new Uint8Array(await crypto.subtle.digest("SHA-256", data))].map(b => b.toString(16).padStart(2, "0")).join("");
    setFile({ name: chosen.name, size: chosen.size, changed: chosen.lastModified, hash, ...inspect(data) });
  };
  const map = file?.place && `https://www.openstreetmap.org/export/embed.html?bbox=${[file.place[1] - .01, file.place[0] - .006, file.place[1] + .01, file.place[0] + .006].map(n => n.toFixed(5)).join("%2C")}&layer=mapnik&marker=${file.place.join("%2C")}`;
  const rows = file && [
    [t("Type", "Type"), file.type ?? t("Not recognised", "Non reconnu")], [t("Size", "Taille"), `${file.size?.toLocaleString(lang)} ${t("bytes", "octets")}`],
    [t("Dimensions", "Dimensions"), file.width && `${file.width} × ${file.height}`], [t("Taken on", "Prise le"), file.date], [t("Device", "Appareil"), [file.make, file.model].filter(Boolean).join(" ")],
    [t("Lens", "Objectif"), file.lens], [t("Software", "Logiciel"), file.software], [t("Author", "Auteur"), file.artist], ...(file.notes ?? []).slice(0, 8), ["SHA-256", file.hash]
  ].filter(row => row[1]);
  return (
    <div className="content meta">
      <div className={over ? "drop over" : "drop"} onDragOver={event => { event.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={event => { event.preventDefault(); load(event.dataTransfer.files[0]); }}>
        <h2>{file ? file.name : t("What does your photo say about you?", "Que dit votre photo sur vous\u00a0?")}</h2>
        {!file && <p>{t("A photo can hold the place, the date and the phone that took it. Choose one, or drop any file here.", "Une photo peut contenir le lieu, la date et le téléphone utilisé. Choisissez-en une, ou déposez ici n’importe quel fichier.")}</p>}
        <button className="primary" onClick={() => input.current.click()}>{file ? t("Choose another file", "Choisir un autre fichier") : t("Choose a file", "Choisir un fichier")}</button>
        <input ref={input} type="file" hidden onChange={event => { load(event.target.files[0]); event.target.value = ""; }} />
      </div>
      {file?.big ? <p role="alert">{t("Choose a file under 200 MB.", "Choisissez un fichier de moins de 200 Mo.")}</p> : file && (
        <>
          {file.place ? <p className="found"><b>{t("This photo gives a place:", "Cette photo donne un lieu\u00a0:")}</b> {file.place.join(", ")} <button className="link" onClick={() => run("internet", map)}>{t("Show it on OpenStreetMap", "L’afficher sur OpenStreetMap")}</button></p>
            : ["JPEG", "PNG"].includes(file.type) && <p className="found">{t("No place was found in this picture.", "Aucun lieu trouvé dans cette image.")}</p>}
          <dl className="rows">{rows.map(([name, value], index) => <div key={index}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>
        </>
      )}
      <p className="small">{t("The file is read in your browser and never sent. ExifTool in Myasec OS reads many more formats.", "Le fichier est lu dans votre navigateur et jamais envoyé. ExifTool dans Myasec OS lit bien plus de formats.")}</p>
    </div>
  );
}

export function Kate() {
  const t = useT();
  const texts = () => disk.names().filter(name => typeof disk.read(name) === "string");
  const [names, setNames] = useState(texts), [name, setName] = useState("README.txt"), [value, setValue] = useState(() => disk.read("README.txt") ?? ""), [state, setState] = useState("");
  const open = next => { setName(next); setValue(disk.read(next) ?? ""); setState(""); };
  useEffect(() => disk.watch(() => setNames(texts())), []);
  useEffect(() => receive("kate", next => next && typeof (disk.read(next) ?? "") === "string" && open(next)), []);
  const save = () => {
    try { disk.write(name.trim(), value); setName(name.trim()); setState("saved"); } catch { setState("refused"); }
  };
  return (
    <form className="kate" onSubmit={event => { event.preventDefault(); save(); }} onKeyDown={event => { if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") { event.preventDefault(); save(); } }}>
      <div className="tools">
        <select className="field" value={names.includes(name) ? name : ""} onChange={event => open(event.target.value)} aria-label={t("Open a file", "Ouvrir un fichier")}>{!names.includes(name) && <option value="">{t("New file", "Nouveau fichier")}</option>}{names.map(item => <option key={item}>{item}</option>)}</select>
        <input className="field" value={name} onChange={event => { setName(event.target.value); setState(""); }} aria-label={t("File name", "Nom du fichier")} autoCapitalize="off" autoComplete="off" spellCheck={false} />
        <button type="button" className="button" onClick={() => { setName("notes.txt"); setValue(""); setState(""); }}>{t("New", "Nouveau")}</button>
        <button className="primary">{t("Save", "Enregistrer")}</button>
      </div>
      <textarea value={value} onChange={event => { setValue(event.target.value); setState(""); }} aria-label={t("Text", "Texte")} spellCheck={false} />
      <div className="foot"><span role="status">{state === "saved" ? t("Saved in this browser. Read it in the terminal with cat.", "Enregistré dans ce navigateur. Lisez-le dans le terminal avec cat.")
        : state === "refused" ? t("Choose a simple name, such as notes.txt.", "Choisissez un nom simple, comme notes.txt.") : t("Your files stay in this browser.", "Vos fichiers restent dans ce navigateur.")}</span></div>
    </form>
  );
}
