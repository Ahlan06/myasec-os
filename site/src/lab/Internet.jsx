import { useEffect, useRef, useState } from "react";
import { useLanguage } from "../i18n.jsx";
import { wiki } from "./net.js";
import { receive } from "./tools.js";

// Pages known to accept being shown inside another page.
const PLACES = t => [
  [`https://${t("en", "fr")}.wikipedia.org/`, t("Wikipedia", "Wikipédia")],
  ["https://www.openstreetmap.org/export/embed.html?bbox=2.25%2C48.81%2C2.42%2C48.91&layer=mapnik", "OpenStreetMap"],
  ["https://example.com/", "example.com"]
];
export const outside = words => `https://duckduckgo.com/?q=${encodeURIComponent(words)}`;

export function address(text) {
  const value = text.trim();
  if (!value) return null;
  if (/\s/.test(value) || (!/^https?:\/\//i.test(value) && !/^[\w-]+(\.[\w-]+)+(:\d+)?([/?#]|$)/.test(value))) return { words: value };
  try {
    // A secure page may only show secure pages.
    const url = new URL(/^https?:\/\//i.test(value) ? value.replace(/^http:/i, "https:") : `https://${value}`);
    return { url: url.href, host: url.host };
  } catch { return { words: value }; }
}

export default function Internet() {
  const { t, lang } = useLanguage();
  const [trail, setTrail] = useState([null]), [at, setAt] = useState(0), [value, setValue] = useState(""), [turn, setTurn] = useState(0);
  const field = useRef(null);
  const page = trail[at];
  const go = next => { setTrail(all => [...all.slice(0, at + 1), next]); setAt(at + 1); };
  const visit = text => { const next = address(text); if (next) go(next); };
  const latest = useRef(visit);
  latest.current = visit;
  useEffect(() => receive("internet", text => latest.current(text)), []);
  useEffect(() => { setValue(page?.url ?? page?.words ?? ""); }, [page]);
  const own = page?.url && page.host === location.host;
  const away = page && (page.url ?? outside(page.words));

  return (
    <div className="web">
      <form className="tools" onSubmit={event => { event.preventDefault(); visit(value); field.current.blur(); }}>
        <div className="arrows">
          <button type="button" disabled={!at} onClick={() => setAt(at - 1)} aria-label={t("Back", "Précédent")}><Chevron /></button>
          <button type="button" disabled={at === trail.length - 1} onClick={() => setAt(at + 1)} aria-label={t("Forward", "Suivant")}><Chevron flip /></button>
        </div>
        <input ref={field} className="field" value={value} onChange={event => setValue(event.target.value)} onFocus={event => event.target.select()} aria-label={t("Address or search", "Adresse ou recherche")}
          placeholder={t("Search or type an address", "Rechercher ou saisir une adresse")} inputMode="url" enterKeyHint="go" autoCapitalize="off" autoCorrect="off" autoComplete="off" spellCheck={false} />
        {away && <a className="button" href={away} target="_blank" rel="noopener noreferrer">{t("Open in a new tab", "Ouvrir dans un onglet")}</a>}
      </form>
      {!page && (
        <div className="content start">
          <h2>{t("Where to?", "Où aller\u00a0?")}</h2>
          <p>{t("Search Wikipedia or type the address of a site.", "Cherchez sur Wikipédia ou tapez l’adresse d’un site.")}</p>
          <ul>{PLACES(t).map(([url, name]) => <li key={name}><button className="button" onClick={() => visit(url)}>{name}</button></li>)}</ul>
          <p className="small">{t("Many sites, such as Google or YouTube, refuse to open inside another page. They open in a new tab. In Myasec OS this limit does not exist.",
            "Beaucoup de sites, comme Google ou YouTube, refusent de s’ouvrir dans une autre page. Ils s’ouvrent dans un onglet. Dans Myasec OS, cette limite n’existe pas.")}</p>
        </div>
      )}
      {page?.words && <Results key={page.words + lang} words={page.words} lang={lang} open={visit} />}
      {own && <div className="content"><h2>{t("You are already here", "Vous y êtes déjà")}</h2><p>{t("This is the site you are visiting.", "C’est le site que vous visitez.")}</p></div>}
      {page?.url && !own && (
        <>
          <iframe key={page.url + at + turn} src={page.url} title={page.host} sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox" referrerPolicy="no-referrer" />
          <div className="foot"><span>{t(`Empty page? ${page.host} refuses to be shown here.`, `Page vide\u00a0? ${page.host} refuse de s’afficher ici.`)}</span><button className="button" onClick={() => setTurn(turn + 1)}>{t("Reload", "Recharger")}</button></div>
        </>
      )}
    </div>
  );
}

const Chevron = ({ flip }) => <svg className="glyph" viewBox="0 0 24 24" aria-hidden="true"><path d={flip ? "m9 5 7 7-7 7" : "m15 5-7 7 7 7"} /></svg>;

function Results({ words, lang, open }) {
  const { t } = useLanguage();
  const [found, setFound] = useState(null), [failed, setFailed] = useState(false);
  useEffect(() => {
    const task = new AbortController();
    wiki(words, lang, task.signal).then(setFound, () => !task.signal.aborted && setFailed(true));
    return () => task.abort();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="content results" aria-busy={!found && !failed}>
      <p className="beyond"><a href={outside(words)} target="_blank" rel="noopener noreferrer">{t("Search the whole web on DuckDuckGo", "Chercher sur tout le web avec DuckDuckGo")}</a></p>
      {failed && <p role="alert">{t("Wikipedia did not answer. Check your connection and try again.", "Wikipédia n’a pas répondu. Vérifiez votre connexion et réessayez.")}</p>}
      {found?.length === 0 && <p>{t("Wikipedia has nothing on this.", "Wikipédia n’a rien à ce sujet.")}</p>}
      <ol>{found?.map(item => <li key={item.url}><button className="link" onClick={() => open(item.url)}>{item.title}</button><p>{item.text}…</p></li>)}</ol>
    </div>
  );
}
