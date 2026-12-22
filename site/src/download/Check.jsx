import { useEffect, useRef, useState } from "react";
import { RELEASE } from "../data/release.js";
import { useT } from "../i18n.jsx";
import CheckWorker from "./check.worker.js?worker&inline";

// The archive has a known checksum. An ISO taken out of it is compared with the SHA256SUMS file found next to it.
async function expected(files) {
  const list = [...files], sums = list.find(file => /^SHA256SUMS/i.test(file.name)), file = list.find(item => item !== sums);
  if (!file) return { state: "alone" };
  if (/\.zip$/i.test(file.name)) return file.size === RELEASE.bytes ? { file, wanted: RELEASE.digest } : { file, state: "size" };
  if (!/\.iso$/i.test(file.name)) return { file, state: "other" };
  if (!sums) return { file, state: "sums" };
  const wanted = (await sums.slice(0, 4096).text()).match(/^([0-9a-f]{64})\s+\*?(\S+\.iso)\s*$/im);
  return wanted ? { file, wanted: wanted[1].toLowerCase() } : { file, state: "sums" };
}

export default function Check() {
  const t = useT();
  const [state, setState] = useState("ready"), [done, setDone] = useState(0), [name, setName] = useState(""), [over, setOver] = useState(false);
  const worker = useRef(null), input = useRef(null), turn = useRef(0);
  const stop = () => { worker.current?.terminate(); worker.current = null; };
  useEffect(() => stop, []);

  const start = async files => {
    setOver(false);
    if (!files.length) return;
    stop();
    const mine = ++turn.current, found = await expected(files);
    if (mine !== turn.current) return;
    setName(found.file?.name ?? ""); setDone(0);
    if (found.state) return setState(found.state);
    setState("busy");
    worker.current = new CheckWorker();
    worker.current.onmessage = ({ data }) => {
      if (data.done !== undefined) return setDone(data.done);
      setState(data.failed ? "failed" : data.digest === found.wanted ? "good" : "bad");
      stop();
    };
    worker.current.postMessage(found.file);
  };
  const says = {
    ready: [t("Drop your file here", "Déposez votre fichier ici"), t("The ZIP you downloaded, or the ISO together with SHA256SUMS.", "Le ZIP téléchargé, ou l’ISO avec le fichier SHA256SUMS.")],
    busy: [t("Checking…", "Vérification…"), t("This takes a few seconds, up to a minute on an older computer.", "Comptez quelques secondes, jusqu’à une minute sur un ancien ordinateur.")],
    good: [t("Your file is complete.", "Votre fichier est complet."), t("Its checksum is the expected one. You can start the installation.", "Son empreinte est bien celle attendue. Vous pouvez passer à l’installation.")],
    bad: [t("This file is damaged.", "Ce fichier est abîmé."), t("Do not start it. Delete it and download it again.", "Ne le démarrez pas. Supprimez-le et téléchargez-le de nouveau.")],
    size: [t("This is not the expected file.", "Ce n’est pas le fichier attendu."), t(`The size differs: the download was cut, or it is not version ${RELEASE.version}.`, `La taille est différente\u00a0: le téléchargement a été coupé, ou ce n’est pas la version ${RELEASE.version}.`)],
    sums: [t("SHA256SUMS is missing.", "Il manque SHA256SUMS."), t("It is in the same folder as the ISO. Select both files together.", "Il est dans le même dossier que l’ISO. Sélectionnez les deux fichiers ensemble.")],
    alone: [t("The ISO is missing.", "Il manque l’ISO."), t("Select the ISO and SHA256SUMS together.", "Sélectionnez l’ISO et SHA256SUMS ensemble.")],
    other: [t("This is not a Myasec OS image.", "Ce n’est pas une image de Myasec OS."), t(`Choose ${RELEASE.file}.`, `Choisissez ${RELEASE.file}.`)],
    failed: [t("The file could not be read.", "Le fichier n’a pas pu être lu."), t("Check that it is not on a disconnected drive, then try again.", "Vérifiez qu’il n’est pas sur un disque débranché, puis réessayez.")]
  }[state];
  return (
    <div className={over ? "check over" : "check"} data-state={state} onDragOver={event => { event.preventDefault(); setOver(true); }} onDragLeave={event => !event.currentTarget.contains(event.relatedTarget) && setOver(false)}
      onDrop={event => { event.preventDefault(); start(event.dataTransfer.files); }}>
      <div role="status">
        <h3>{says[0]}</h3>
        <p>{says[1]}</p>
        {name && state !== "ready" && <p className="fine">{name}</p>}
      </div>
      {state === "busy" ? <progress value={done} aria-label={t("Progress", "Progression")} /> : <button className="cta" onClick={() => input.current.click()}>{state === "ready" ? t("Choose the file", "Choisir le fichier") : t("Choose another file", "Choisir un autre fichier")}</button>}
      <input ref={input} type="file" multiple hidden onChange={event => { start([...event.target.files]); event.target.value = ""; }} />
    </div>
  );
}
