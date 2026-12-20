"use strict";
const $ = id => document.getElementById(id);
const config = JSON.parse($("data").textContent);
const {native, live, groups, tools} = config;
const small = matchMedia("(max-width:720px)");
const escape = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let fr = config.french, bridge, grid = false, page = config.page, stack = [page], index = 0;
const t = (en, french) => fr ? french : en;
const words = {
  all:["All tools","Tous les outils"], favorites:["Favorites","Favoris"],
  cyber:["Cybersecurity","Cybersécurité"], devops:["DevOps","DevOps"], cloud:["Cloud","Cloud"],
  workspace:["Workspace","Espace de travail"], base:["Included packages","Paquets inclus"],
  profiles:["Profiles","Profils"], network:["Network analysis","Analyse réseau"],
  protection:["Security & access","Sécurité et accès"], containers:["Containers & clusters","Conteneurs et clusters"],
  infra:["Infrastructure & delivery","Infrastructure et livraison"], providers:["Cloud providers","Fournisseurs cloud"],
  storage:["Storage","Stockage"], editor:["Development","Développement"], system:["Monitoring","Supervision"],
  blue:["Blue Team","Blue Team"], devsecops:["DevSecOps","DevSecOps"], developer:["Developer","Développement"],
  lab:["Home Lab","Home Lab"], tour:["Myasec Tour","Découvrir Myasec OS"]
};
const label = key => t(...words[key]);
const nav = [["all","all"],["favorites","star"],["cyber","cyber"],["devops","devops"],
             ["cloud","cloud"],["workspace","workspace"],["base","box"],["profiles","profiles"]];
const validTools = new Set(tools.map(row => row[2]));
const readSaved = () => {
  try { return JSON.parse(localStorage.getItem("myasec-favorites") || "[]") } catch { return [] }
};
let favorites = new Set((native ? config.favorites : readSaved()).filter(x => validTools.has(x)));
let status = config.status;
const profileMode = () => page === "profiles";
const browsing = () => page !== "base" && !profileMode();
function buttonText(node,key,text) {
  node.innerHTML = icon(key);
  node.title = text;
  node.setAttribute("aria-label",text);
}
function formatNumber(x) { return x.toLocaleString(fr ? "fr-FR":"en-US",{maximumFractionDigits:1}) }
function find(text,q) { return text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").includes(q) }
function setup() {
  document.documentElement.lang = fr ? "fr" : "en";
  for (const [id,key,en,french] of [
    ["back","left","Back","Précédent"],["forward","right","Forward","Suivant"],
    ["sidebar-toggle","side","Toggle sidebar","Afficher ou masquer la barre latérale"],
    ["list","list","List view","Liste"],["grid","all","Icon view","Icônes"]
  ]) buttonText($(id),key,t(en,french));
  for (const button of document.querySelectorAll("[data-window]")) {
    const key = button.dataset.window;
    buttonText(button,key,({close:t("Close","Fermer"),minimize:t("Minimize","Réduire"),maximize:t("Zoom","Agrandir")})[key]);
    button.onclick = () => windowCommand(key);
  }
  $("lens").innerHTML=icon("search");
  $("tour").innerHTML=icon("tour")+label("tour");
  $("session").textContent = "Myasec Toolbox  ·  0.5.1 Alpha  ·  " + (!native ? t("Preview","Aperçu") : live ? "Live" : t("Installed","Installé"));
  $("mode").setAttribute("aria-label",t("View","Affichage"));
  if (!native) menuBar();
  render();
}
function sidebar() {
  const sections = {all:t("Library","Bibliothèque"),cyber:t("Categories","Catégories"),base:t("Manage","Gestion")};
  $("nav").innerHTML = nav.map(([key,symbol]) => {
    const count = key === "favorites" ? favorites.size : key === "profiles" ? status.selected.length : 0;
    return (sections[key] ? '<h2>'+sections[key]+'</h2>' : '')+
      '<button data-page="'+key+'" '+(page===key ? 'aria-current="page"' : '')+'>'+icon(symbol)+label(key)+
      (count ? '<span class="badge">'+count+'</span>' : '')+'</button>';
  }).join("");
}
function toolRow([category,section,name,symbol,en,french]) {
  const fav = favorites.has(name);
  const title = fav ? t("Remove from Favorites","Retirer des favoris") : t("Add to Favorites","Ajouter aux favoris");
  return '<div class="row tool"><span class="symbol">'+icon(symbol)+'</span><div class="copy"><b>'+escape(name)+'</b><small>'+
    escape(t(en,french))+'</small></div><button class="fav" data-star="'+escape(name)+'" title="'+title+'" aria-label="'+
    title+' · '+escape(name)+'" aria-pressed="'+fav+'">'+icon("star")+'</button><button class="open" data-open="'+escape(name)+
    '" aria-label="'+t("Open ","Ouvrir ")+escape(name)+'">'+t("Open","Ouvrir")+'</button></div>';
}
function render() {
  const q = $("query").value.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");
  const global = browsing() && !!q;
  sidebar();
  $("title").textContent = global ? t("Search","Recherche") : label(page);
  $("back").disabled = index === 0;
  $("forward").disabled = index === stack.length-1;
  $("mode").hidden = !browsing();
  $("grid").setAttribute("aria-pressed",grid);
  $("list").setAttribute("aria-pressed",!grid);
  $("view").classList.toggle("grid",grid && browsing());
  $("query").placeholder = t("Search","Rechercher");
  $("query").setAttribute("aria-label",browsing() ? t("Search all tools","Rechercher dans tous les outils") : label(page));
  $("plan").hidden = !profileMode();
  let n = 0, content = "";
  if (browsing()) {
    const sections = new Map();
    for (const row of tools) {
      const [category,section,name] = row;
      if (global ? !find(name+" "+label(category)+" "+label(section)+" "+t(row[4],row[5]),q) :
          page==="favorites" ? !favorites.has(name) : page!=="all" && page!==category) continue;
      const title = global || page==="all" || page==="favorites" ? category : section;
      if (!sections.has(title)) sections.set(title,[]);
      sections.get(title).push(toolRow(row));
      n++;
    }
    for (const [key,items] of sections) content+='<section><h2>'+label(key)+'</h2><div class="rows tools">'+items.join("")+'</div></section>';
  } else if (page==="base") {
    for (const [key,packages] of Object.entries(groups.base)) {
      const items=packages.filter(p=>find(p+" "+label(key),q));
      n+=items.length;
      if (items.length) content+='<section><h2>'+label(key)+'</h2><div class="rows">'+items.map(p=>
        '<div class="row package">'+icon("box")+'<span class="grow">'+escape(p)+'</span><small>'+t("Included","Inclus")+'</small></div>').join("")+'</div></section>';
    }
  } else {
    const rows=[];
    for (const [key,packages] of Object.entries(groups.profiles)) {
      if (!find(label(key)+" "+packages.join(" "),q)) continue;
      const done = status.complete.includes(key);
      rows.push('<label class="row profile"><input type="checkbox" data-profile="'+key+'" '+(status.selected.includes(key)||done?"checked ":"")+
        (done?"disabled":"")+'><span class="copy"><b>'+label(key)+(done?t(" · Installed"," · Installé"):"")+'</b><small>'+
        packages.map(escape).join(" · ")+'</small></span></label>');
      n++;
    }
    content='<p class="description">'+(live ? t("Preview profiles here. Install them after booting from disk.",
      "Comparez les profils ici. Installez-les après le démarrage sur disque.") : t("Review the full system update and downloads in Konsole.",
      "Vérifiez la mise à jour du système et les téléchargements dans Konsole."))+'</p><div class="rows">'+rows.join("")+'</div>';
    const [download,disk] = status.sizes;
    let summary=status.missing.length+t(" packages"," paquets");
    if (native) summary+=' · ~'+formatNumber(download)+t(" MiB download"," Mio à télécharger")+' · ~'+formatNumber(disk)+t(" MiB on disk"," Mio sur disque");
    $("plan").innerHTML='<span>'+summary+'<br>'+t("Excludes dependencies and updates","Hors dépendances et mises à jour")+
      '</span><button class="primary" id="install" '+(live || !native || !status.missing.length ? "disabled":"")+'>'+t("Review in Konsole","Vérifier dans Konsole")+'</button>';
    $("install").onclick=()=>bridge.install();
  }
  if (!n) {
    const emptyFav=page==="favorites" && !q;
    content='<div class="empty">'+icon(emptyFav?"star":"search")+'<b>'+(emptyFav?t("No favorites yet","Aucun favori"):t("No results","Aucun résultat"))+'</b>'+
      (emptyFav?t("Select the star next to a tool.","Cliquez sur l’étoile d’un outil."):t("Try another search.","Essayez une autre recherche."))+'</div>';
  }
  const noun=browsing()?t("tool","outil"):profileMode()?t("profile","profil"):t("package","paquet");
  $("count").textContent=n+" "+noun+(n===1?"":"s");
  $("view").innerHTML=content;
}
function go(next,record=true) {
  if (record && next!==page) { stack=stack.slice(0,index+1); stack.push(next); index++ }
  page=next;
  $("query").value="";
  if (small.matches) $("frame").classList.add("hidden-side");
  render();
  $("view").scrollTop=0;
}
function refresh(newState) {
  const scroll=$("view").scrollTop;
  const focused=document.activeElement?.dataset.profile;
  status=newState;
  render();
  $("view").scrollTop=scroll;
  if (focused) document.querySelector('[data-profile="'+focused+'"]')?.focus({preventScroll:true});
}
function explain(title,copy) {
  $("dialog").querySelector("h2").textContent=title;
  $("dialog").querySelector("p").textContent=copy;
  $("dialog").showModal();
}
function openTool(name) {
  if (native) {
    bridge.launch(name, ok => {if (!ok) explain(name,t("Unable to open the application.","Impossible d’ouvrir l’application."))});
    return;
  }
  if (name==="tour") return explain(label("tour"),t("Browse the categories, search all tools and star your favorites. On Myasec OS, open Myasec Tour to try the themes and shortcuts.",
    "Parcourez les catégories, cherchez un outil et ajoutez-le à vos favoris. Dans Myasec OS, ouvrez la visite pour essayer les thèmes et les raccourcis."));
  const row=tools.find(item=>item[2]===name);
  if (row) explain(name,t(row[4],row[5])+".\n\n"+t("Web preview. Open Toolbox in Myasec OS to launch this tool.",
    "Aperçu web. Ouvrez Toolbox dans Myasec OS pour lancer cet outil."));
}
$("nav").onclick=e=>{ const key=e.target.closest("[data-page]")?.dataset.page; if (key) go(key) };
$("view").onclick=e=>{
  const button=e.target.closest("button");
  if (!button) return;
  const {star,open}=button.dataset;
  if (open) openTool(open);
  if (star) {
    if (favorites.has(star)) favorites.delete(star); else favorites.add(star);
    if (native) bridge.saveFavorites([...favorites]);
    else try { localStorage.setItem("myasec-favorites",JSON.stringify([...favorites])) } catch {}
    const scroll=$("view").scrollTop;
    render();
    $("view").scrollTop=scroll;
    document.querySelector('[data-star="'+CSS.escape(star)+'"]')?.focus({preventScroll:true});
  }
};
$("view").onchange=e=>{
  const key=e.target.dataset.profile;
  if (!key) return;
  if (native) bridge.toggle(key,refresh);
  else {
    const selected=new Set(status.selected);
    if (selected.has(key)) selected.delete(key); else selected.add(key);
    refresh({...status,selected:[...selected],missing:[...new Set([...selected].flatMap(k=>groups.profiles[k]))]});
  }
};
$("back").onclick=()=>{ if (index>0) go(stack[--index],false) };
$("forward").onclick=()=>{ if (index<stack.length-1) go(stack[++index],false) };
$("grid").onclick=()=>{grid=true;render()};
$("list").onclick=()=>{grid=false;render()};
$("tour").onclick=()=>openTool("tour");
$("sidebar-toggle").onclick=()=>{
  const hidden=$("frame").classList.toggle("hidden-side");
  $("sidebar-toggle").setAttribute("aria-expanded",!hidden);
};
$("query").oninput=()=>{render();$("view").scrollTop=0};
$("dialog").querySelector("button").onclick=()=>$("dialog").close();
function toggleLanguage() { fr=!fr; setup() }
document.addEventListener("keydown",event=>{
  if ($("dialog").open) return;
  const meta=event.ctrlKey||event.metaKey, k=event.key.toLowerCase();
  if (meta && k==="f") { event.preventDefault();$("query").focus();$("query").select() }
  if (meta && k==="l" && native) { event.preventDefault();toggleLanguage() }
  if (meta && k==="b") { event.preventDefault();$("sidebar-toggle").click() }
  if (meta && /^[1-4]$/.test(k)) { event.preventDefault();go(nav[Number(k)+1][0]) }
  if (event.key==="Escape") {
    if ($("query").value) { $("query").value="";render() }
    else if (small.matches) $("frame").classList.add("hidden-side");
  }
  if (event.key==="Enter" && event.target===$("query")) $("view").querySelector("[data-open]")?.click();
});
function windowCommand(cmd) {
  if (native) { bridge.windowAction(cmd);return }
  if (cmd==="maximize") {
    $("frame").style.translate="";
    $("frame").classList.toggle("full");
  } else {
    $("frame").hidden=true;
    $("restore").hidden=false;
  }
}
$("restore").onclick=()=>{$("frame").hidden=false;$("restore").hidden=true};
for (const node of [$("header"),$("toolbar")]) {
  const free=e=>!e.target.closest("button,input,label,#lights");
  node.ondblclick=e=>{ if(free(e))windowCommand("maximize") };
  node.onpointerdown=e=>{
    if (!free(e)||e.button!==0) return;
    if (native) {if (bridge) bridge.windowAction("move");return}
    if ($("frame").classList.contains("full")) return;
    const rect=$("frame").getBoundingClientRect();
    const [dx,dy]=[e.clientX-rect.left,e.clientY-rect.top];
    node.setPointerCapture(e.pointerId);
    node.onpointermove=p=>{
      const x=Math.min(innerWidth-rect.width,Math.max(0,p.clientX-dx));
      const y=Math.min(innerHeight-48,Math.max(26,p.clientY-dy));
      $("frame").style.translate=(x-$("frame").offsetLeft)+"px "+(y-$("frame").offsetTop)+"px";
    };
    node.onlostpointercapture=()=>node.onpointermove=null;
  };
}
function clock() {
  const time=$("menubar").querySelector("time");
  if (time) time.textContent=new Date().toLocaleString(fr?"fr-FR":"en-GB",{weekday:"short",day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"});
}
function menuBar() {
  const menu=$("menubar");
  menu.innerHTML='<button data-cmd="about" class="brand">'+icon("logo")+' Myasec Toolbox</button>'+
    '<details><summary>'+t("View","Présentation")+'</summary><div class="menu"><button data-cmd="side">'+t("Toggle sidebar","Barre latérale")+
    '</button><button data-cmd="mode">'+t("Switch view","Changer de vue")+'</button><button data-cmd="zoom">Zoom</button></div></details>'+
    '<button data-cmd="tour">'+t("Help","Aide")+'</button><span class="grow"></span><button data-cmd="language">'+(fr?"EN":"FR")+
    '</button><button data-cmd="theme">'+icon("sun")+'</button><button data-cmd="search">'+icon("search")+'</button><time></time>';
  menu.querySelector('[data-cmd="theme"]').ariaLabel=t("Switch appearance","Changer d’apparence");
  menu.querySelector('[data-cmd="search"]').ariaLabel=t("Search","Rechercher");
  menu.onclick=e=>{
    const cmd=e.target.closest("button")?.dataset.cmd;
    if (!cmd) return;
    menu.querySelector("details").open=false;
    const commands={about:()=>explain("Myasec Toolbox",t("Web preview · 0.5.1 Alpha","Aperçu web · 0.5.1 Alpha")),
      mode:()=>{go(browsing()?page:"all");grid=!grid;render()},side:()=>$("sidebar-toggle").click(),
      language:toggleLanguage,theme:()=>document.documentElement.classList.toggle("light"),
      search:()=>{$("restore").click();$("query").focus()},tour:()=>openTool("tour"),zoom:()=>windowCommand("maximize")};
    commands[cmd]();
  };
  clock();
}
document.addEventListener("pointerdown",e=>{ if (!e.target.closest("details")) document.querySelectorAll("details[open]").forEach(node=>node.open=false) });
document.documentElement.classList.toggle("light",!config.dark);
$("frame").classList.toggle("hidden-side",small.matches);
small.onchange=e=>$("frame").classList.toggle("hidden-side",e.matches);
if (native) {
  document.documentElement.classList.add("native");
  function edge(e) {
    const x = e.clientX < 14 ? -1 : e.clientX > innerWidth-14 ? 1 : 0;
    const y = e.clientY < 14 ? -1 : e.clientY > innerHeight-14 ? 1 : 0;
    return $("frame").classList.contains("full") ? [0,0] : [x,y];
  }
  document.addEventListener("pointermove", e=>{
    const [x,y] = edge(e);
    document.body.style.cursor = !x && !y ? "" : x && y ? (x===y ? "nwse-resize" : "nesw-resize") : x ? "ew-resize" : "ns-resize";
  });
  document.addEventListener("pointerdown",e=>{
    const [x,y] = edge(e);
    if (bridge && e.button===0 && (x||y)) {
      e.stopPropagation();
      bridge.resizeEdge(x,y);
    }
  },true);
  document.documentElement.classList.toggle("fallback",!config.blur);
  new QWebChannel(qt.webChannelTransport, channel=>{
    bridge=channel.objects.toolbox;
    bridge.updated.connect(refresh);
    bridge.maximized.connect(state=>$("frame").classList.toggle("full",state));
    setup();
    bridge.ready();
  });
} else {
  setup();setInterval(clock,30000);
}
