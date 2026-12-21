"use strict";
const $ = id => document.getElementById(id);
const config = JSON.parse($("data").textContent);
const {initial, catalog, hardware, routes, zones, maps, preview} = config;
const state = {...initial};
const t = (en,fr) => state.french ? fr : en;
const escape = s => String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const small = matchMedia("(max-width:720px)");
const steps = () => routes[state.mode];
const custom = () => state.mode==="custom";
const complete = () => state.page==="ready";
const visitedSteps = new Set(steps().slice(0,steps().indexOf(state.page)));
const root = document.documentElement;
const view = $("view");
const order = ["cyber","blue","devops","cloud","devsecops","developer","lab"];
const names = {cyber:["Cybersecurity","Cybersécurité"], blue:["Blue Team","Blue Team"],
  devops:["DevOps","DevOps"],cloud:["Cloud","Cloud"],devsecops:["DevSecOps","DevSecOps"],
  developer:["Development","Développement"],lab:["Home Lab","Home Lab"]};
const labels = {
  mode:["Welcome","Bienvenue"],basics:["Language & Keyboard","Langue et clavier"],
  access:["Accessibility","Accessibilité"],region:["Region & Time","Région et heure"],
  network:["Network","Réseau"],hardware:["Your Computer","Votre ordinateur"],
  profiles:["Profiles","Profils"],theme:["Appearance","Apparence"],
  privacy:["Privacy","Confidentialité"],review:["Summary","Récapitulatif"],ready:["All set","Configuration terminée"]
};
Object.assign(icons,{
  world:"M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM2 12h20M12 2q-9 10 0 20 9-10 0-20Z",
  wifi:"M2 8q10-8 20 0M5 11.5q7-6 14 0M8.4 15q3.6-3 7.2 0M12 18.5h.1",
  person:"M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM6.5 9.5h11M12 10v4m-3 4 3-5 3 5M13 6.5a1 1 0 1 1-2 0 1 1 0 1 1 2 0Z",
  clock:"M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 6v6l4 2",
  fast:"M13 2 4 14h7l-1 8 10-13h-8Z",
  keyboard:"M3 5h18q1 0 1 1v12q0 1-1 1H3q-1 0-1-1V6q0-1 1-1ZM6 9h.1m3.9 0h.1m3.9 0h.1m3.9 0h.1M6 12h.1m3.9 0h.1m3.9 0h.1m3.9 0h.1M8 15h8"
});
const symbols = {mode:"logo", basics:"keyboard", access:"person", region:"world", network:"wifi",
  hardware:"monitor", profiles:"profiles", theme:"sun", privacy:"lock", review:"file", ready:"check"};
const themes = Object.keys(config.previews);
const name = k => t(...(labels[k] || names[k]));
const keep = () => t("Current settings","Réglages actuels");
const keyboard = () => state.keyboard==="keep" ? keep() : state.keyboard==="fr" ? "Français · AZERTY" : "US · QWERTY";
const appearance = k => k==="keep" ? keep() : k==="Eclipse" ? "Éclipse" : k;
const zoneName = key => key==="system" ? t("System time","Heure du système") : key.replaceAll("_"," ") || keep();
const format = () => state.region || (state.french?"fr_FR":"en_US");
const normalize = text => text.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replaceAll("_"," ");
let backend, controls, busy=false, connected=false, networks=[], problem="", revision=0;

function values() {
  const {mode,page,french,keyboard,theme,profiles,large,contrast,motion,remember,zone,region}=state;
  const data={mode,page,french,keyboard,theme,profiles};
  if(custom()) Object.assign(data,{large,contrast,motion,remember,zone,region});
  return data;
}
function status(text="") {
  problem=text;
  $("session").classList.toggle("error",!!problem);
  $("session").textContent=problem || (preview?t("Live preview","Aperçu Live"):"");
}
function persist(later=false) {
  if(busy||complete()) return;
  const id=++revision;
  backend.checkpoint(values(),later,ok=>{
    if(id!==revision)return;
    status(ok?"":t("Could not save your choices.","Échec de l’enregistrement."));
    if(ok&&later)controls.windowAction("close");
  });
}
function launch(key) {
  backend.launch(key,ok=>{
    if(!ok)status(t("Could not open this app.","Impossible d’ouvrir cette application."));
    else if(complete())controls.windowAction("close");
  });
}
function go(page) {
  if(busy||complete()||!steps().includes(page))return;
  visitedSteps.add(state.page);
  state.page=page;
  $("query").value="";
  if(small.matches)$("frame").classList.add("hidden-side");
  render();
  view.scrollTop=0;
  view.focus();
  persist();
  refresh();
}
function move(direction) {
  if(!busy&&!complete())go(steps()[steps().indexOf(state.page)+direction]);
}
function next() {
  if(busy)return;
  if(complete()||(preview&&state.page==="review"))return controls.windowAction("close");
  if(state.page!=="review")return move(1);
  busy=true;
  ++revision;
  status();
  render();
  backend.finish(values());
}
function changeLanguage(fr) {
  if(busy||complete())return;
  state.french=fr;
  setup();
  persist();
}
function choose(index) {
  if(busy||complete())return;
  switch(state.page) {
    case "mode": if(index>1)return;state.mode=index?"custom":"express";break;
    case "basics":
      if(index>1 && !(index===2&&initial.keyboard==="keep"))return;
      state.keyboard=["us","fr","keep"][index];break;
    case "access": {
      const field=["large","contrast","motion"][index];
      if(!field)return;
      state[field]=!state[field];break;
    }
    case "region": if(index>1)return;state.region=index?"fr_FR":"en_US";break;
    case "privacy": if(index!==0)return;state.remember=!state.remember;break;
    case "profiles": {
      const id=order[index];
      if(!id)return;
      state.profiles=state.profiles.includes(id)?state.profiles.filter(k=>k!==id):state.profiles.concat(id);
      break;
    }
    case "theme":
      if(index>=themes.length && !(index===themes.length && initial.theme==="keep"))return;
      state.theme=themes[index]||"keep";break;
    default:return;
  }
  const old=view.scrollTop;
  const focus=document.activeElement?.dataset.choose;
  render();
  view.scrollTop=old;
  if(focus!==undefined)view.querySelector(`[data-choose="${focus}"]`)?.focus({preventScroll:true});
  persist();
}

function row(symbol,title,description="",end="",attrs="") {
  const tag=attrs?"button":"div";
  return `<${tag} class="row" ${attrs}><span class="symbol" data-tint="${escape(symbol)}">${icon(symbol)}</span>
    <div class="copy"><b>${escape(title)}</b>${description?`<small>${escape(description)}</small>`:""}</div>${end}</${tag}>`;
}
const section=(heading,rows,extra="")=>`<section><h2>${escape(heading)}</h2><div class="rows">${rows}</div>${extra}</section>`;
const value=text=>`<span class="value">${escape(text)}</span>`;
const detail=(symbol,title,text)=>row(symbol,title,"",value(text));
const link=(key,text)=>`<button class="link" data-launch="${key}">${escape(text)} ${icon("up")}</button>`;
const action=(key,text)=>`<button class="open" data-launch="${key}">${escape(text)}</button>`;
function choice(i,symbol,title,desc,active,style="") {
  const mark=style==="toggle"?'<span class="toggle"></span>':
    `<span class="select ${style}">${active?icon("check"):""}</span>`;
  return row(symbol,title,desc,mark,`data-choose="${i}" aria-pressed="${active}"`);
}
function options(attr,items,current) {
  return '<div class="options">'+items.map(([id,text])=>`<button class="open" ${attr}="${id}" aria-pressed="${id===current}">${escape(text)}</button>`).join("")+'</div>';
}
function startPage() {
  return section(t("Set up your computer","Configurer votre ordinateur"),
    choice(0,"fast",t("Express setup","Configuration express"),
      t("Language, keyboard, profiles and appearance","Langue, clavier, profils et apparence"),!custom())+
    choice(1,"profiles",t("Custom setup","Configuration personnalisée"),
      t("Also choose accessibility, region, network and privacy settings","Ajoutez l’accessibilité, la région, le réseau et la confidentialité"),custom()))+
    section(t("Current settings","Réglages actuels"),
      detail("world",t("Language","Langue"),state.french?"Français":"English")+
      detail("keyboard",t("Keyboard","Clavier"),keyboard())+
      detail("sun",name("theme"),appearance(state.theme)));
}
function basicsPage() {
  const layouts=[[0,"US · QWERTY"],[1,"Français · AZERTY"]];
  if(initial.keyboard==="keep")layouts.push([2,keep()]);
  return section(t("Language and input","Langue et saisie"),
    row("world",t("Language","Langue"),"",options("data-language",[["en","English"],["fr","Français"]],state.french?"fr":"en"))+
    row("keyboard",t("Keyboard layout","Disposition du clavier"),"",options("data-choose",layouts,["us","fr","keep"].indexOf(state.keyboard))))+
    `<section><h2>${t("Try your keyboard","Tester le clavier")}</h2><input class="field" id="sample" autocomplete="off" spellcheck="false" maxlength="96" placeholder="${t("Type here","Écrivez ici")}">
    <p class="description">${t("The new layout takes effect at next sign-in. The login screen keeps the keyboard chosen at installation.",
    "Le clavier change à la prochaine session. L’écran de connexion garde celui choisi à l’installation.")}</p></section>`+
    (custom()?"":section(name("network"),row("wifi",t("Wi-Fi and Ethernet","Wi-Fi et Ethernet"),t("Optional","Facultatif"),action("network",t("Settings…","Réglages…")))));
}
function accessPage() {
  return section(t("Display and motion","Affichage et animations"),
    choice(0,"pen",t("Larger text","Agrandir le texte"),"Myasec Welcome",state.large,"toggle")+
    choice(1,"sun",t("Increase contrast","Augmenter le contraste"),"Myasec Welcome",state.contrast,"toggle")+
    choice(2,"layers",t("Reduce motion","Réduire les animations"),"Myasec Welcome · KDE Plasma",state.motion,"toggle"),
    link("access",t("More accessibility settings","Autres réglages d’accessibilité")));
}
function regionPage() {
  return `<section><h2>${t("Time zone","Fuseau horaire")}</h2><input class="field" id="city" type="search" spellcheck="false" autocomplete="off" placeholder="${t("Search for a city or time zone","Rechercher une ville ou un fuseau horaire")}"><div id="cities" class="rows"></div></section>`+
    section(t("Time and formats","Heure et formats"),
      row("clock",zoneName(state.zone),"",'<span id="local-time" class="value"></span>')+
      row("world",t("Regional formats","Formats régionaux"),"",options("data-choose",[[0,t("US","États-Unis")],[1,"France"]],format()==="fr_FR"?1:0)));
}
function fillZones() {
  const query=normalize($("city").value);
  const items=query?zones.filter(z=>normalize(z).includes(query)):
    [...new Set([state.zone,"","system","Europe/Paris","Europe/London","America/Montreal","UTC"])].filter(z=>!z||z==="system"||zones.includes(z));
  $("cities").innerHTML=items.map(z=>`<button data-zone="${escape(z)}" aria-pressed="${z===state.zone}">${escape(zoneName(z))}</button>`).join("")||
      `<small>${t("No matching time zone","Aucun fuseau correspondant")}</small>`;
  $("cities").scrollTop=0;
}
function updateClock() {
  if(!$("local-time"))return;
  backend.clock(state.zone,format(),text=>{if($("local-time"))$("local-time").textContent=text});
}
function networkPage() {
  return section(t("Connection","Connexion"),row("network","Wi-Fi / Ethernet",
    connected?t("Local network connected","Connexion au réseau local active"):t("You can continue offline.","Vous pouvez continuer hors ligne."),
    action("network",t("Settings…","Réglages…"))))+
    section(t("Wi-Fi networks","Réseaux Wi-Fi"),
    row("wifi","Wi-Fi",networks.length?"":t("No Wi-Fi networks detected","Aucun réseau Wi-Fi détecté"),
      `<button class="open" id="refresh">${t("Refresh","Actualiser")}</button>`)+
    networks.map(n=>detail("wifi",n.name,n.signal+" %")).join(""));
}
function hardwarePage() {
  const h=hardware, unit=t(" GiB"," Gio"),unknown=t("Unavailable","Non disponible");
  return section(t("System information","Informations système"),
    detail("monitor",t("Environment","Environnement"),h.vm||t("Local system","Système local"))+
    detail("layers",t("Processor","Processeur"),(h.cpu||"CPU")+" × "+h.cores)+
    detail("wave",t("Memory","Mémoire"),h.ram+unit)+
    detail("database",t("Free storage","Espace libre"),h.disk+unit)+
    detail("monitor",t("Graphics","Graphismes"),h.gpu||unknown),link("display",t("Display settings","Réglages de l’affichage")));
}
function profilesPage() {
  const badges=["cyber","lock","devops","cloud","git","terminal","monitor"];
  return `<p class="description">${t("Choose your profiles now. You can download them later in Toolbox.","Choisissez vos profils maintenant. Vous pourrez les télécharger plus tard dans Toolbox.")}</p>`+
      section(t("Optional profiles","Profils facultatifs"),order.map((k,i)=>choice(i,badges[i],name(k),catalog[k].slice(0,2).join(" · "),state.profiles.includes(k),"multi")).join(""));
}
function themePage() {
  return `<section><h2>${t("Desktop theme","Thème du bureau")}</h2><div class="themes">`+
    themes.map((k,i)=>`<button data-choose="${i}" aria-pressed="${state.theme===k}"><img alt="" src="${config.previews[k]}">${appearance(k)}</button>`).join("")+"</div>"+
    (initial.theme==="keep"?`<button class="open" data-choose="3" aria-pressed="${state.theme==='keep'}">${keep()}</button>`:"")+
    `</section><section><h2>${t("Selection","Sélection")}</h2><div class="rows">${row("sun",appearance(state.theme),preview?t("Preview only","Aperçu uniquement"):t("Applied when you finish setup.","Le thème sera appliqué à la fin de la configuration."))}</div></section>`;
}
function privacyPage() {
  return section(t("Setup data","Données de configuration"),
    choice(0,"folder",t("Keep a local copy of my choices","Conserver une copie locale de mes choix"),
    state.remember?t("Welcome will remember your choices.","Welcome retrouvera vos préférences."):
    t("After setup, only the completion status is retained.","À la fin, Welcome conserve uniquement l’état « terminé »."),state.remember,"toggle")+
    row("lock",t("Your privacy","Confidentialité des données"),t("Welcome sends no data. Drafts are stored on this device only.","Welcome n’envoie aucune donnée. Le brouillon reste sur cet ordinateur.")),
    link("privacy",t("Recent files settings","Réglages des fichiers récents")));
}
function reviewPage() {
  const rows=detail("world",t("Language","Langue"),state.french?"Français":"English")+
    detail("keyboard",t("Keyboard","Clavier"),keyboard())+
    detail("profiles",name("profiles"),state.profiles.map(name).join(", ")||t("None","Aucun"))+
    detail("sun",name("theme"),appearance(state.theme));
  const extra=custom()?detail("clock",name("region"),zoneName(state.zone)+" · "+(format()==="fr_FR"?"France":t("US","États-Unis")))+
    detail("layers",t("Motion","Animations"),state.motion?t("Reduced","Réduites"):t("Standard","Standard"))+
    detail("lock",t("Welcome history","Choix Welcome"),state.remember?t("Keep a copy","Copie locale"):t("Clear on finish","Effacés à la fin")):"";
  return section(t("Review your settings","Vérifiez vos réglages"),rows+extra)+
    `<p class="description">${preview?t("No settings will be saved in the live session.","Aucun choix ne sera enregistré dans la session Live."):
    t("Language and keyboard take effect at next sign-in.","La langue et le clavier changent à la prochaine connexion.")}</p>`;
}
function readyPage() {
  return section(t("Myasec OS is ready","Myasec OS est prêt"),
    row("check",t("Settings saved","Réglages enregistrés"),t("Sign in again to use all your settings.","Reconnectez-vous pour profiter de tous vos réglages."))+
    row("tour","Myasec Tour",t("Explore your desktop","Découvrir votre bureau"),action("tour",t("Open","Ouvrir")))+
    (state.profiles.length?row("profiles","Myasec Toolbox",state.profiles.map(name).join(", "),action("profiles",t("Open","Ouvrir"))):""));
}
const pages={mode:startPage,basics:basicsPage,access:accessPage,region:regionPage,network:networkPage,
  hardware:hardwarePage,profiles:profilesPage,theme:themePage,privacy:privacyPage,review:reviewPage,ready:readyPage};


function navButton(key) {
  const active=state.page===key;
  const visited=visitedSteps.has(key)&&!active;
  return `<button data-page="${key}" ${active?'aria-current="page"':''}>${icon(symbols[key])}${name(key)}
    ${visited?'<span class="badge">'+icon("check")+'</span>':""}</button>`;
}
function sidebar() {
  const sections={mode:t("Getting started","Premiers pas"),region:t("System","Système"),
    profiles:t("Personalization","Personnalisation"),review:t("Finish","Finalisation")};
  $("nav").innerHTML=complete()?navButton("ready"):steps().map(key=>
    (sections[key]?`<h2>${sections[key]}</h2>`:"")+navButton(key)).join("");
  $("tour").hidden=complete()||preview;
  $("tour").innerHTML=icon("clock")+t("Set Up Later","Configurer plus tard");
}
function footer() {
  const position=steps().indexOf(state.page);
  $("count").textContent=complete()?"Myasec Welcome":t(`Step ${position+1} of ${steps().length}`,`Étape ${position+1} sur ${steps().length}`);
  $("previous").hidden=complete()||position===0;
  $("previous").textContent=t("Back","Retour");
  $("next").textContent=busy?t("Applying…","Application…"):complete()?t("Done","Terminé"):
    state.page==="review"?(preview?t("Close","Fermer"):t("Apply & Finish","Appliquer et terminer")):
    state.page==="network"&&!connected?t("Continue offline","Continuer hors ligne"):t("Continue","Continuer");
  $("back").disabled=busy||position<=0;
  $("forward").disabled=busy||complete()||position===steps().length-1;
  status(problem);
}
function render() {
  root.lang=state.french?"fr":"en";
  root.classList.toggle("contrast",custom()&&state.contrast);
  root.classList.toggle("large",custom()&&state.large);
  root.classList.toggle("reduced",custom()?state.motion:config.reduceMotion);
  $("list").setAttribute("aria-pressed",!state.french);
  $("grid").setAttribute("aria-pressed",state.french);
  $("mode").hidden=$("searchbar").hidden=complete();
  $("title").textContent=state.page==="mode"?t("Welcome to Myasec OS","Bienvenue sur Myasec OS"):name(state.page);
  $("nav").inert=$("tour").disabled=$("mode").inert=$("query").disabled=busy;
  $("next").disabled=$("previous").disabled=view.inert=busy;
  sidebar();
  footer();
  const search=normalize($("query").value);
  $("next").disabled=busy||!!search;
  if(search) {
    const found=steps().filter(k=>normalize(name(k)).includes(search));
    $("title").textContent=t("Search","Recherche");
    view.innerHTML=found.length?section(t("Setup steps","Étapes de configuration"),found.map(k=>
      row(symbols[k],name(k),"",icon("right"),`data-page="${k}"`)).join("")):
      `<div class="empty">${icon("search")}${t("No results","Aucun résultat")}</div>`;
    return;
  }
  view.classList.toggle("compact",["profiles","review"].includes(state.page));
  view.innerHTML=pages[state.page]();
  if($("city")) {
    $("city").oninput=fillZones;
    fillZones();
    updateClock();
  }
}
function refresh() {
  if(state.page==="network"||state.page==="basics")backend.refresh();
  if(state.page==="network")backend.scan(false);
}
function setup() {
  for(const [id,k,text] of [["back","left",t("Back","Retour")],["forward","right",t("Next","Suivant")],
       ["sidebar-toggle","side",t("Toggle sidebar","Afficher ou masquer la barre latérale")]]) {
    $(id).innerHTML=icon(k);
    $(id).title=text;
    $(id).setAttribute("aria-label",text);
  }
  for(const b of document.querySelectorAll("[data-window]")) {
    const k=b.dataset.window;
    b.innerHTML=icon(k);
    b.title=({close:t("Close","Fermer"),minimize:t("Minimize","Réduire"),maximize:t("Zoom","Agrandir")})[k];
    b.setAttribute("aria-label",b.title);
    b.onclick=()=>{if(!busy||k!=="close")controls.windowAction(k)};
  }
  $("query").placeholder=t("Search","Rechercher");
  $("query").setAttribute("aria-label",t("Search setup steps","Rechercher une étape"));
  $("mode").setAttribute("aria-label",t("Language","Langue"));
  render();
}
function selectZone(z) {
  state.zone=z;
  render();
  view.focus();
  persist();
}
// Match physical DOM key positions to the XKB keycodes used by devices.keymap.
// A trial layout is scoped to the sample field only.
const positions = new Map();
for(const [start,keys] of [
  [10,"Digit1 Digit2 Digit3 Digit4 Digit5 Digit6 Digit7 Digit8 Digit9 Digit0 Minus Equal"],
  [24,"KeyQ KeyW KeyE KeyR KeyT KeyY KeyU KeyI KeyO KeyP BracketLeft BracketRight"],
  [38,"KeyA KeyS KeyD KeyF KeyG KeyH KeyJ KeyK KeyL Semicolon Quote Backquote"],
  [51,"Backslash KeyZ KeyX KeyC KeyV KeyB KeyN KeyM Comma Period Slash"],
  [65,"Space"],[94,"IntlBackslash"]
]) keys.split(" ").forEach((key,i)=>positions.set(key,start+i));

function sampleKey(field,event) {
  const altGr=event.getModifierState("AltGraph");
  if(event.metaKey||((event.ctrlKey||event.altKey)&&!altGr))return;
  const level=Number(event.shiftKey)+(altGr?2:0);
  const glyph=maps[state.keyboard]?.[positions.get(event.code)+":"+level];
  if(!glyph)return;
  event.preventDefault();
  if(field.value.length-field.selectionEnd+field.selectionStart+glyph.length<=field.maxLength)
    field.setRangeText(glyph,field.selectionStart,field.selectionEnd,"end");
}
function wire() {
  $("lens").innerHTML=icon("search");
  $("list").textContent="EN"; $("list").dataset.language="en";
  $("grid").textContent="FR"; $("grid").dataset.language="fr";
  $("session").insertAdjacentHTML("afterend",'<button id="previous" class="open"></button><button id="next" class="primary"></button>');
  $("previous").onclick=$("back").onclick=()=>move(-1);
  $("forward").onclick=()=>move(1);
  $("next").onclick=next;
  $("tour").onclick=()=>persist(true);
  $("query").oninput=()=>{render();view.scrollTop=0};
  $("sidebar-toggle").onclick=()=>{
    const hide=$("frame").classList.toggle("hidden-side");
    $("sidebar-toggle").setAttribute("aria-expanded",!hide);
  };
  for(const node of [$("header"),$("toolbar")]) {
    const free=e=>!e.target.closest("button,input,label,#lights");
    node.ondblclick=e=>{if(free(e))controls.windowAction("maximize")};
    node.onpointerdown=e=>{if(free(e)&&e.button===0)controls.windowAction("move")};
  }
  $("frame").classList.toggle("hidden-side",small.matches);
  small.onchange=e=>$("frame").classList.toggle("hidden-side",e.matches);
  document.addEventListener("click",event=>{
    const button=event.target.closest("button");
    if(!button||busy)return;
    const d=button.dataset;
    if(d.page)go(d.page);
    else if(d.language)changeLanguage(d.language==="fr");
    else if(d.choose!==undefined)choose(Number(d.choose));
    else if(d.zone!==undefined)selectZone(d.zone);
    else if(d.launch)launch(d.launch);
    else if(button.id==="refresh"){backend.refresh();backend.scan(true)}
  });
  document.addEventListener("keydown",event=>{
    if(busy)return;
    const meta=event.ctrlKey||event.metaKey, k=event.key.toLowerCase();
    if(meta&&k==="l"){event.preventDefault();changeLanguage(!state.french);return}
    if(meta&&k==="b"){event.preventDefault();$("sidebar-toggle").click();return}
    if(meta&&k==="t"&&$("sample")){event.preventDefault();$("sample").focus();return}
    if(meta&&k==="f"&&!complete()){event.preventDefault();($("city")||$("query")).focus();return}
    const field=event.target.closest("input");
    if(k==="escape"){
      event.preventDefault();
      if(field||$("query").value) {
        if($("query").value){$("query").value="";render()}
        view.focus();
      } else controls.windowAction("close");
      return;
    }
    if(field) {
      if(field.id==="sample")sampleKey(field,event);
      if(k==="enter"){
        event.preventDefault();
        if(field.id==="city")$("cities").querySelector("button")?.click();
        else if(field.id==="query")view.querySelector("[data-page]")?.click();
        else view.focus();
      }
      return;
    }
    if(meta||event.altKey||$("query").value)return;
    if(k==="arrowleft"||k==="arrowright"){event.preventDefault();move(k==="arrowleft"?-1:1)}
    if(k==="enter"&&!event.target.closest("button")){event.preventDefault();next()}
    const digit=/^(?:Digit|Numpad)([1-7])$/.exec(event.code)?.[1]??(/^[1-7]$/.test(k)?k:null);
    if(digit)choose(Number(digit)-1);
  });
}
root.classList.add("native");
root.classList.toggle("light",!config.dark);
root.classList.toggle("fallback",!config.blur);
new QWebChannel(qt.webChannelTransport,channel=>{
  backend=channel.objects.welcome;
  controls=channel.objects.controls;
  bindFrame(controls);
  backend.finished.connect(ok=>{
    busy=false;
    if(ok){state.page="ready";$("query").value="";view.scrollTop=0}
    else status(t("Setup incomplete. Please try again.","Configuration incomplète. Réessayez."));
    render();view.focus();
  });
  backend.connection.connect(ok=>{
    if(connected===ok)return;
    connected=ok;
    if(state.page==="network")render();
  });
  backend.wifi.connect(list=>{
    if(JSON.stringify(networks)===JSON.stringify(list))return;
    networks=list;
    if(state.page==="network")render();
  });
  wire();
  setup();
  persist();
  refresh();
  setInterval(refresh,4500);
  setInterval(updateClock,30000);
  view.focus();
});
