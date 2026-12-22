const $ = id => document.getElementById(id);
const config = JSON.parse($("data").textContent), live = config.live;
const root = document.documentElement, dialog = $("dialog");
let fr = config.french, backend, controls, data = {}, page = "points", busy = true;
const t = (en, french) => fr ? french : en;
const escapeText = s => String(s).replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";");
Object.assign(icons,{
  history:"M3 11a9 9 0 1 1 2.4 7.1M3 5v6h6M12 7v5l3 2",
  disk:"M3 13l3-9h12l3 9v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2ZM3 13h18M7 16.5h.2M11 16.5h.2",
  save:"M12 3v18M3 12h18", rescue:"M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18M12 8a4 4 0 1 0 0 8 4 4 0 1 0 0-8M6 6l3 3m6 6 3 3M6 18l3-3m6-6 3-3"
});
function row(symbol,title,note="",action="",cls="") {
  return '<div class="row"><span class="symbol '+cls+'">'+icon(symbol)+'</span><div class="copy"><b>'+
    escapeText(title)+'</b>'+(note?'<small>'+escapeText(note)+'</small>':'')+'</div>'+action+'</div>';
}
const group = (title,rows,note="")=>'<section><h2>'+title+'</h2><div class="rows">'+rows+'</div>'+
  (note?'<p class="note">'+note+'</p>':'')+'</section>';
function stamp(key) {
  const d=key.slice(0,16).replace(/^(....)(..)(..)T(..)(..)(..)Z$/, "$1-$2-$3T$4:$5:$6Z");
  return new Date(d).toLocaleString(fr?"fr-FR":"en-GB",{dateStyle:"medium",timeStyle:"medium",timeZone:"UTC"})+" UTC";
}
function kind(key) {
  return key.endsWith("-update") ? t("Before package changes","Avant modification des paquets") :
    key.endsWith("-previous") ? t("Before system restore","Avant restauration") : t("Manual recovery point","Point de restauration manuel");
}
function explain(code) {
  const errors = {
    disk:t("Attach a single Myasec OS virtual disk, then refresh.","Connectez un seul disque virtuel Myasec OS, puis actualisez."),
    mounted:t("Eject mounted disk partitions in Dolphin, then refresh.","Démontez les partitions du disque dans Dolphin, puis actualisez."),
    layout:t("A Myasec OS installation with separate home and recovery volumes is required.","Une installation Myasec OS avec des volumes distincts pour les fichiers personnels et la restauration est nécessaire."),
    space:t("Free at least 2 GiB and try again.","Libérez au moins 2 Gio avant de réessayer."),
    authorization:t("Administrator approval is required.","Une autorisation administrateur est nécessaire."),
    kernel:live ? t("No matching kernel and module index in this point. Choose another point.","Ce point ne contient pas de noyau avec un index de modules correspondant. Choisissez un autre point.") :
      t("Check /boot/vmlinuz-linux and its module files in /usr/lib/modules before trying again.","Vérifiez /boot/vmlinuz-linux et ses modules dans /usr/lib/modules avant de réessayer."),
    incomplete:live ? t("This point is missing boot files. Choose another point.","Ce point est incomplet. Choisissez un autre point.") :
      t("Check the boot files and /etc/fstab before trying again.","Vérifiez les fichiers de démarrage et /etc/fstab avant de réessayer."),
    busy:t("An installation or update is in progress.","Une installation ou une mise à jour est en cours."),
    activated:t("System restored. The previous state could not be archived. Shut down and remove the ISO.","Système restauré. L’état précédent n’a pas pu être archivé. Éteignez la VM et retirez l’ISO.")
  };
  return errors[code] || t("Check the attached disk and refresh before trying again.","Vérifiez le disque connecté et actualisez avant de réessayer.");
}
function instructions() {
  return group(t("Restore from the live ISO","Restaurer depuis l’ISO Live"),
    row("disk",t("Boot the Myasec OS live ISO","Démarrer sur l’ISO Live de Myasec OS"),t("Leave only the installed virtual disk attached.","Gardez uniquement le disque virtuel installé."))+
    row("history",t("Open Myasec Recovery","Ouvrir Myasec Recovery"),t("Select a point and confirm the system restore.","Sélectionnez un point et confirmez la restauration."))+
    row("repeat",t("Boot from disk","Démarrer sur le disque"),t("Shut down, remove the ISO and start the VM again.","Éteignez la VM, retirez l’ISO et rallumez la VM.")))+
    group(t("What changes","Ce qui change"),
    row("layers",t("System, applications and kernel","Système, applications et noyau"),t("Reverted to the selected date.","Rétablis à la date sélectionnée."))+
    row("folder",t("Personal files","Fichiers personnels"),t("Your home folder keeps its current contents.","Votre dossier personnel conserve son contenu actuel.")),
    t("Keep a separate backup. Recovery points share the same disk.","Gardez une sauvegarde externe. Les points sont sur le même disque."));
}
function history() {
  if(busy)return group(t("Recovery","Restauration"),row("repeat",t("Working…","Opération en cours…"),t("Keep this window open.","Gardez cette fenêtre ouverte."),"","spinner"));
  if(data.restored)return group(t("Restore complete","Restauration terminée"),
    row("check",t("System restored","Système restauré"),stamp(data.restored),"","accent")+
    row("folder",t("Personal files preserved","Fichiers personnels conservés"),t("Your home folder was left untouched.","Le dossier personnel est resté intact."))+
    row("repeat",t("Next start","Prochain démarrage"),t("Shut down the VM, remove the ISO and boot from disk.","Éteignez la VM, retirez l’ISO et démarrez sur le disque.")),
    t("Your previous system has been kept as another recovery point.","L’état précédent du système a été conservé dans un nouveau point."));
  if(data.error)return group(t("Recovery","Restauration"),
    row("info",data.error==="activated"?t("Restore complete","Restauration terminée"):t("Check required","Vérification nécessaire"),explain(data.error),
    '<button class="open" data-action="refresh">'+t("Refresh","Actualiser")+'</button>'));
  const free = (data.free/1073741824).toLocaleString(fr?"fr-FR":"en-GB",{maximumFractionDigits:1})+t(" GiB free"," Gio libres");
  const target = live ? data.device : t("Startup disk","Disque de démarrage");
  const create = live ? "" : '<button id="create" aria-keyshortcuts="Control+N" title="Ctrl+N" class="primary" data-action="create">'+t("Create a point","Créer un point")+'</button>';
  const list = (data.points||[]).filter(key=>[stamp(key),kind(key)].join(" ").toLowerCase().includes($("query").value.trim().toLowerCase()));
  const restore = key => live ? '<button class="open" data-point="'+escapeText(key)+'">'+t("Restore…","Restaurer…")+'</button>' : "";
  return group(t("Myasec OS","Myasec OS"),row("disk",target,"Btrfs · "+free,create)+
    row("folder",t("Personal files","Fichiers personnels"),t("Home folders are excluded from system restores.","Les dossiers personnels sont exclus de la restauration."),"","accent"))+
    group(t("Recovery points","Points de restauration"),
      list.map(key=>row(key.endsWith("-update")?"box":"history",stamp(key),kind(key),restore(key))).join("")||
      row("history",$("query").value?t("No results","Aucun résultat"):t("No recovery points yet","Aucun point pour le moment")),
      live?t("Check the date before restoring. This replaces the installed system.","Vérifiez la date avant de remplacer le système installé."):
      t("A point is created before package upgrades and removals. Boot from the live ISO to restore.","Un point est créé avant la mise à jour ou le retrait de paquets. Pour restaurer, démarrez sur l’ISO Live."));
}
function render() {
  root.lang=fr?"fr":"en";
  const points=t("Recovery points","Points de restauration"), guide=t("How to restore","Guide de restauration");
  $("title").textContent=page==="points"?points:guide;
  $("list").setAttribute("aria-pressed",!fr); $("grid").setAttribute("aria-pressed",fr);
  $("nav").innerHTML='<h2>Myasec Recovery</h2>'+[["points","history",points],["guide","rescue",guide]].map(([key,symbol,label])=>
    '<button data-page="'+key+'"'+(key===page?' aria-current="page"':'')+'>'+icon(symbol)+label+'</button>').join("");
  $("tour").innerHTML=icon("repeat")+t("Refresh","Actualiser"); $("tour").disabled=busy;
  $("searchbar").hidden=page!=="points"||Boolean(data.restored);
  $("query").placeholder=t("Search","Rechercher");
  $("view").innerHTML=page==="guide"?instructions():history();
  $("session").textContent="Myasec OS · 0.6.1 Alpha";
  $("count").textContent=live?t("Live ISO","ISO Live"):t("Installed system","Système installé");
  $("sidebar-toggle").title=t("Toggle sidebar","Afficher ou masquer la barre latérale");
  document.querySelectorAll("[data-window]").forEach((el,i)=>el.title=fr?["Fermer","Réduire","Agrandir"][i]:["Close","Minimize","Maximize"][i]);
}
function refresh() { if(!busy){busy=true;page="points";render();backend.refresh()} }
function confirmRestore(key) {
  if(!live||busy||!data.points?.includes(key))return;
  dialog.innerHTML='<span class="symbol">'+icon("history")+'</span><h2>'+t("Restore Myasec OS?","Restaurer Myasec OS ?")+'</h2><p></p><div class="actions"><button id="cancel" class="open" autofocus>'+t("Cancel","Annuler")+'</button><button id="confirm" class="primary">'+t("Restore","Restaurer")+'</button></div>';
  dialog.querySelector("p").textContent=data.device+" · "+stamp(key)+"\n\n"+t("System files and applications will return to this point. Personal files in /home will stay as they are.","Le système et les applications reviendront à cette date. Vos fichiers dans /home resteront inchangés.");
  $("cancel").onclick=()=>dialog.close();
  $("confirm").onclick=()=>{dialog.close();busy=true;render();backend.restore(key)};
  dialog.showModal();
  $("cancel").focus();
}
root.classList.add("native");root.classList.toggle("light",!config.dark);root.classList.toggle("fallback",!config.blur);
new QWebChannel(qt.webChannelTransport,channel=>{
  backend=channel.objects.recovery;controls=channel.objects.controls;
  bindFrame(controls);
  backend.changed.connect(result=>{busy=false;data=result;render()});
  $("back").hidden=$("forward").hidden=true;
  $("lens").innerHTML=icon("search");
  $("list").textContent="EN"; $("grid").textContent="FR";
  $("list").onclick=()=>{fr=false;render()};$("grid").onclick=()=>{fr=true;render()};
  $("tour").onclick=refresh;$("query").oninput=render;
  $("sidebar-toggle").innerHTML=icon("side");
  $("sidebar-toggle").onclick=()=>$("frame").classList.toggle("hidden-side");
  for(const node of [$("header"),$("toolbar")]){
    node.ondblclick=e=>{if(!e.target.closest("button,input,label"))controls.windowAction("maximize")};
    node.onpointerdown=e=>{if(!e.target.closest("button,input,label")&&e.button===0)controls.windowAction("move")};
  }
  document.querySelectorAll("[data-window]").forEach(el=>{
    el.innerHTML=icon(el.dataset.window);el.onclick=()=>controls.windowAction(el.dataset.window);
  });
  document.addEventListener("click",event=>{
    const button=event.target.closest("button");if(!button||dialog.open)return;
    const d=button.dataset;
    if(d.page){page=d.page;render();$("view").scrollTop=0}
    if(d.action==="refresh")refresh();
    if(d.action==="create"&&!busy){busy=true;render();backend.create()}
    if(d.point)confirmRestore(d.point);
  });
  document.addEventListener("keydown",event=>{
    if(dialog.open)return;
    if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==="l"){event.preventDefault();fr=!fr;render()}
    if(event.ctrlKey&&!event.altKey&&!event.shiftKey&&event.key.toLowerCase()==="n"&&$("create")){
      event.preventDefault();
      if(!busy&&!event.repeat)$("create").click();
    }
    if(event.key==="Escape"){if($("query").value){$("query").value="";render()}else if(!busy)controls.windowAction("close")}
    if(event.key==="Enter"&&event.target===document.body&&live&&!busy){
      const button=$("view").querySelector("[data-point]");
      if(button){event.preventDefault();button.focus();button.click()}
    }
  });
  render();backend.refresh();
});
