import { dump, filter, read as packets } from "./capture.js";
import * as disk from "./files.js";
import * as mission from "./mission.js";
import * as net from "./net.js";
import { RELEASE } from "../data/release.js";
import versions from "./versions.json" with { type: "json" };

const number = RELEASE.version.split(" ")[0];

// Commands whose name differs from their package.
const PACKAGE = {
  tshark: "wireshark-cli", wireshark: "wireshark-qt", dig: "bind", nslookup: "bind", host: "bind", http: "httpie", exiftool: "perl-image-exiftool", gpg: "gnupg",
  "keepassxc-cli": "keepassxc", wg: "wireguard-tools", ssh: "openssh", tofu: "opentofu", ansible: "ansible-core", gh: "github-cli", aws: "aws-cli-v2", az: "azure-cli",
  gcloud: "google-cloud-cli", nvim: "neovim", "brave-browser": "myasec-brave", brave: "myasec-brave", pipx: "python-pipx", python3: "python", rg: "ripgrep", sqlite3: "sqlite", mcli: "minio-client", netstat: "net-tools", kubens: "kubectx"
};
const packageOf = name => (Object.hasOwn(PACKAGE, name) ? PACKAGE[name] : Object.hasOwn(versions, name) ? name : null);

function tokens(line) {
  const found = [];
  let word = null, quote = "";
  const end = () => { if (word !== null) found.push({ word }); word = null; };
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (quote) { if (c === quote) quote = ""; else word += c; continue; }
    if (c === "'" || c === '"') { quote = c; word ??= ""; } else if (/\s/.test(c)) end();
    else if (c === "|" || c === ";" || c === ">" || (c === "&" && line[i + 1] === "&")) {
      end();
      const two = line[i + 1] === c;
      found.push({ sign: two && c !== ";" ? c + c : c });
      if (two && c !== ";") i++;
    } else word = (word ?? "") + c;
  }
  if (quote) throw new Error("bash: unexpected end of line, a quote is missing");
  end();
  return found;
}

export function createShell({ french = () => false, open = () => {} } = {}) {
  const t = (en, fr) => (french() ? fr : en);
  const fail = message => { throw new Error(message); };
  const option = (args, name) => { const at = args.indexOf(name); return at < 0 ? undefined : args.splice(at, 2)[1]; };
  const flag = (args, ...all) => { const at = args.findIndex(arg => all.includes(arg)); return at >= 0 && Boolean(args.splice(at, 1)); };
  const path = name => name.replace(/^(~|\/home\/live)\//, "").replace(/^\.\//, "");
  const load = (command, name) => disk.read(path(name)) ?? fail(`${command}: ${name}: ${t("No such file", "Fichier introuvable")}`);
  const input = (command, args, stdin) => (args.length ? args.map(name => load(command, name)) : stdin !== null ? [stdin] : fail(`${command}: ${t("missing file", "fichier manquant")}`));
  const text = data => (typeof data === "string" ? data : new TextDecoder("latin1").decode(data));
  const lines = data => { const all = text(data).split("\n"); if (all.at(-1) === "") all.pop(); return all; };
  const reach = (error, name, signal) => {
    if (signal.aborted) throw error;
    fail(error.status === 404 ? `${name}: ${t("not found", "introuvable")}` : error.status ? `${name}: ${error.message}`
      : `${name}: ${t("no answer. Check your connection.", "pas de réponse. Vérifiez votre connexion.")}`);
  };

  const lookup = async (args, signal) => {
    const reverse = option(args, "-x");
    const words = args.filter(arg => !/^[+@-]/.test(arg));
    const type = words.find(word => word.toUpperCase() in net.TYPES && words.length > 1)?.toUpperCase() ?? (reverse ? "PTR" : "A");
    const name = reverse ? /^\d+(\.\d+){3}$/.test(reverse) ? reverse.split(".").reverse().join(".") + ".in-addr.arpa" : fail(t("dig: only IPv4 addresses for -x here", "dig\u00a0: -x n’accepte ici que l’IPv4"))
      : words.find(word => word.toUpperCase() !== type || words.length === 1);
    if (!name || !/^[\w.-]{1,253}$/.test(name)) fail(t("Give a name: dig example.com", "Donnez un nom\u00a0: dig example.com"));
    const start = performance.now();
    try { return { name, type, ms: 0, ...await net.dns(name, type, signal), took: Math.round(performance.now() - start) }; } catch (error) { return reach(error, name, signal); }
  };
  const kindOf = number => Object.keys(net.TYPES).find(key => net.TYPES[key] === number) ?? `TYPE${number}`;

  const digest = size => async (args, stdin) => {
    if (!globalThis.crypto?.subtle) fail(t("Hashes need a secure page (HTTPS).", "Les empreintes demandent une page sécurisée (HTTPS)."));
    const found = [];
    for (const [index, data] of input(`sha${size}sum`, args, stdin).entries()) {
      const hash = await crypto.subtle.digest(`SHA-${size}`, disk.bytes(data));
      found.push(`${[...new Uint8Array(hash)].map(b => b.toString(16).padStart(2, "0")).join("")}  ${args[index] ?? "-"}`);
    }
    return found.join("\n");
  };

  const capture = (command, args, extra = "") => {
    const name = option(args, "-r") ?? fail(t(`This page cannot listen to your network. Read a file: ${command} -r mission.pcap`, `Cette page ne peut pas écouter votre réseau. Lisez un fichier\u00a0: ${command} -r mission.pcap`));
    const rule = option(args, "-Y") ?? extra, most = Number(option(args, "-c") ?? Infinity);
    let all;
    try { all = packets(disk.bytes(load(command, name))); } catch (error) { fail(["format", "empty"].includes(error.message) ? `${command}: ${name}: ${t("not a capture file", "ce n’est pas une capture")}` : error.message); }
    try { return all.filter(filter(rule)).slice(0, most); } catch { return fail(`${command}: ${t("this filter is not valid", "ce filtre n’est pas valide")}: ${rule}`); }
  };

  const commands = {
    help: () => t(`These commands really run in this page:

  Internet   dig  nslookup  host  whois  curl  http
  Captures   tshark  tcpdump  mission
  Files      ls  cat  head  tail  grep  sort  uniq  wc  xxd  strings  rm  echo … > file
  Data       jq  base64  sha256sum  sha512sum  openssl rand
  System     fastfetch  uname  date  whoami  history  clear

Join them with | ; && and >. The other tools of Myasec OS give their version: docker --version`,
`Ces commandes s’exécutent vraiment dans cette page\u00a0:

  Internet   dig  nslookup  host  whois  curl  http
  Captures   tshark  tcpdump  mission
  Fichiers   ls  cat  head  tail  grep  sort  uniq  wc  xxd  strings  rm  echo … > fichier
  Données    jq  base64  sha256sum  sha512sum  openssl rand
  Système    fastfetch  uname  date  whoami  history  clear

Reliez-les avec | ; && et >. Les autres outils de Myasec OS donnent leur version\u00a0: docker --version`),

    dig: async (args, stdin, signal) => {
      const short = flag(args, "+short"), found = await lookup(args, signal), answers = found.Answer ?? [];
      if (short) return answers.map(item => item.data).join("\n");
      const row = item => `${item.name.padEnd(30)} ${String(item.TTL ?? "").padEnd(7)} IN  ${kindOf(item.type).padEnd(6)} ${item.data ?? ""}`;
      return [`;; ->>HEADER<<- opcode: QUERY, status: ${net.CODES[found.Status] ?? found.Status}`, `;; flags: qr rd ra${found.AD ? " ad" : ""}; ANSWER: ${answers.length}`,
        "", ";; QUESTION SECTION:", `;${found.name.padEnd(29)}         IN  ${found.type}`, ...(answers.length ? ["", ";; ANSWER SECTION:", ...answers.map(row)] : []),
        ...(found.Authority && !answers.length ? ["", ";; AUTHORITY SECTION:", ...found.Authority.map(row)] : []), "",
        `;; Query time: ${found.took} msec`, `;; SERVER: ${found.server} (${t("DNS over HTTPS, from your browser", "DNS sur HTTPS, depuis votre navigateur")})`].join("\n");
    },
    nslookup: async (args, stdin, signal) => {
      const found = await lookup(args, signal);
      if (!found.Answer) return `** server can't find ${found.name}: ${net.CODES[found.Status] === "NOERROR" ? "No answer" : net.CODES[found.Status]}`;
      return [`Server:  ${found.server}`, "", ...found.Answer.map(item => `${item.name}  ${kindOf(item.type)}  ${item.data}`)].join("\n");
    },
    host: async (args, stdin, signal) => {
      const found = await lookup(args, signal);
      return (found.Answer ?? []).map(item => `${item.name.replace(/\.$/, "")} ${{ 1: "has address", 28: "has IPv6 address", 15: "mail is handled by", 5: "is an alias for" }[item.type] ?? kindOf(item.type)} ${item.data}`).join("\n")
        || `Host ${found.name} ${t("not found", "introuvable")}: ${net.CODES[found.Status]}`;
    },
    whois: async ([value], stdin, signal) => {
      if (!value || !/^[\w.:-]+$/.test(value)) fail(t("Give a domain or an address: whois example.com", "Donnez un domaine ou une adresse\u00a0: whois example.com"));
      const number = /^\d+(\.\d+){3}$|:/.test(value);
      let found;
      try { found = await net.rdap(number ? "ip" : "domain", value.toLowerCase(), signal); } catch (error) { reach(error, value, signal); }
      const person = role => (found.entities ?? []).filter(item => item.roles?.includes(role)).map(item => item.vcardArray?.[1]?.find(row => row[0] === "fn")?.[3] ?? item.handle).filter(Boolean).join(", ");
      const event = kind => found.events?.find(item => item.eventAction === kind)?.eventDate?.slice(0, 10);
      return [["Name", found.ldhName ?? found.name], ["Range", number && `${found.startAddress} - ${found.endAddress}`], ["Country", found.country], ["Registrar", person("registrar")], ["Holder", person("registrant")],
        ["Abuse contact", person("abuse")], ["Created", event("registration")], ["Changed", event("last changed")], ["Expires", event("expiration")], ["Status", found.status?.join(", ")],
        ["Name servers", found.nameservers?.map(item => item.ldhName?.toLowerCase()).join(", ")], ["DNSSEC", found.secureDNS && (found.secureDNS.delegationSigned ? "signed" : "unsigned")], ["Source", "RDAP, rdap.org"]]
        .filter(([, data]) => data).map(([label, data]) => `${(label + ":").padEnd(15)} ${data}`).join("\n");
    },
    curl: async (args, stdin, signal) => {
      const head = flag(args, "-I", "--head"), code = args.find(arg => !arg.startsWith("-"));
      if (!code) fail(t("Give an address: curl https://api.ipify.org", "Donnez une adresse\u00a0: curl https://api.ipify.org"));
      let url;
      try { url = new URL(/^[a-z]+:\/\//i.test(code) ? code : `https://${code}`); } catch { fail(`curl: (3) ${t("bad address", "adresse incorrecte")}`); }
      if (!/^https?:$/.test(url.protocol)) fail(`curl: (1) ${t("only http and https here", "http et https seulement ici")}`);
      let answer;
      try { answer = await fetch(url, { method: head ? "HEAD" : "GET", signal, credentials: "omit", referrerPolicy: "no-referrer" }); } catch (error) {
        if (signal.aborted) throw error;
        fail(t(`curl: ${url.host} did not answer, or does not let other web pages read it.\nThat is a rule of browsers. In the Myasec OS terminal, curl has no such limit.\nTry: curl https://api.ipify.org`,
          `curl: ${url.host} n’a pas répondu, ou refuse d’être lu par une autre page web.\nC’est une règle des navigateurs. Dans le terminal de Myasec OS, curl n’a pas cette limite.\nEssayez\u00a0: curl https://api.ipify.org`));
      }
      if (head) return [`HTTP ${answer.status}`, ...[...answer.headers].map(([key, value]) => `${key}: ${value}`)].join("\n");
      const body = await answer.text();
      return body.length > 60000 ? body.slice(0, 60000) + `\n… ${t("cut at 60,000 characters", "coupé à 60\u00a0000 caractères")}` : body;
    },
    http: (...all) => commands.curl(...all),

    tshark: args => {
      const fields = option(args, "-T") === "fields" ? args.flatMap((arg, i) => (arg === "-e" ? [args[i + 1]] : [])) : null;
      const first = capture("tshark", args);
      if (fields) return first.map(p => fields.map(key => (p.fields[key] ?? []).join(",")).join("\t")).join("\n");
      return first.map(p => `${String(p.no).padStart(5)} ${p.time.toFixed(6).padStart(10)} ${p.src} → ${p.dst} ${p.protocol} ${p.length} ${p.info}`).join("\n");
    },
    tcpdump: args => capture("tcpdump", args).map(p => `${p.time.toFixed(6)} ${p.protocol} ${p.src} > ${p.dst}: ${p.info}, length ${p.length}`).join("\n"),
    mission: () => {
      const { step } = mission.snapshot();
      if (step >= mission.STEPS.length) { mission.restart(); return `${t("Solved! Starting again.", "Résolue\u00a0! On recommence.")}\n\n${commands.mission()}`; }
      const { ask, hint } = mission.STEPS[step];
      return `${t("Case", "Enquête")} ${step + 1}/${mission.STEPS.length}  mission.pcap\n${t(...ask)}\n${t("Hint", "Indice")}: ${t(...hint)}\n\n  tshark -r mission.pcap -Y "…"\n  answer …`;
    },
    answer: args => {
      const { step } = mission.snapshot(), current = mission.STEPS[step];
      if (!current) return commands.mission();
      if (!args.length) fail(t("Give your answer: answer 192.0.2.1", "Donnez votre réponse\u00a0: answer 192.0.2.1"));
      if (!mission.answer(args.join(" "))) return t("Not that one. Type mission to read the question again.", "Ce n’est pas ça. Tapez mission pour relire la question.");
      const last = step + 1 === mission.STEPS.length;
      return `✔ ${t(...current.learn)}\n\n${last ? t("Case solved. These tools are waiting for you in Myasec OS, ready to use.", "Enquête résolue. Ces outils vous attendent dans Myasec OS, prêts à l’emploi.") : commands.mission()}`;
    },

    ls: args => {
      const long = args.some(arg => /^-\w*l/.test(arg)), all = disk.names();
      return long ? all.map(name => `-rw-r--r-- live live ${String(disk.bytes(disk.read(name)).length).padStart(7)} ${name}`).join("\n") : all.join("  ");
    },
    cat: (args, stdin) => input("cat", args, stdin).map(text).join(""),
    head: (args, stdin) => { const count = Number(option(args, "-n") ?? 10); return lines(input("head", args, stdin)[0]).slice(0, count).join("\n"); },
    tail: (args, stdin) => { const count = Number(option(args, "-n") ?? 10); return lines(input("tail", args, stdin)[0]).slice(-count).join("\n"); },
    grep: (args, stdin) => {
      const any = flag(args, "-i"), not = flag(args, "-v"), count = flag(args, "-c"), only = flag(args, "-o");
      flag(args, "-E");
      const rule = args.shift() ?? fail(t("grep: missing pattern", "grep\u00a0: motif manquant"));
      let test;
      try { test = new RegExp(rule, any ? "i" : ""); } catch { fail(`grep: ${t("bad pattern", "motif incorrect")}`); }
      const found = lines(input("grep", args, stdin)[0]).filter(line => test.test(line) !== not);
      return count ? String(found.length) : only ? found.flatMap(line => line.match(new RegExp(rule, any ? "gi" : "g")) ?? []).join("\n") : found.join("\n");
    },
    sort: (args, stdin) => {
      const both = flag(args, "-rn", "-nr"), back = flag(args, "-r") || both, number = args.includes("-n") || both, rest = args.filter(arg => !arg.startsWith("-"));
      const all = lines(input("sort", rest, stdin)[0]).sort((a, b) => (number ? parseFloat(a) - parseFloat(b) || (a < b ? -1 : 1) : a < b ? -1 : a > b ? 1 : 0));
      return (back ? all.reverse() : all).join("\n");
    },
    uniq: (args, stdin) => {
      const count = flag(args, "-c"), found = [];
      for (const line of lines(input("uniq", args, stdin)[0])) { if (found.at(-1)?.[0] === line) found.at(-1)[1]++; else found.push([line, 1]); }
      return found.map(([line, times]) => (count ? `${String(times).padStart(7)} ${line}` : line)).join("\n");
    },
    wc: (args, stdin) => {
      const only = args.find(arg => /^-[lwc]$/.test(arg)), data = input("wc", args.filter(arg => arg !== only), stdin)[0], all = text(data);
      const found = { "-l": lines(data).length, "-w": all.split(/\s+/).filter(Boolean).length, "-c": disk.bytes(data).length };
      return only ? String(found[only]) : Object.values(found).map(n => String(n).padStart(7)).join("");
    },
    xxd: (args, stdin) => dump(disk.bytes(input("xxd", args, stdin)[0]).subarray(0, 4096)),
    strings: (args, stdin) => (text(input("strings", args, stdin)[0]).match(/[\x20-\x7e]{4,}/g) ?? []).join("\n"),
    rm: args => {
      const wanted = args.filter(arg => !arg.startsWith("-"));
      if (wanted.some(name => /^\/|^\*$|^~\/?$/.test(name))) {
        open("recovery");
        return t("Nothing was deleted: this is only a web page.\nIn Myasec OS, Recovery brings the system back after a mistake like this one.", "Rien n’a été supprimé\u00a0: ce n’est qu’une page web.\nDans Myasec OS, Recovery remet le système en état après une erreur pareille.");
      }
      for (const name of wanted) if (!disk.remove(path(name))) fail(`rm: ${name}: ${t("cannot be removed", "suppression impossible")}`);
      return "";
    },
    echo: args => args.join(" "),

    jq: (args, stdin) => {
      const raw = flag(args, "-r"), rule = args.shift() ?? ".";
      let values;
      try { values = [JSON.parse(text(input("jq", args, stdin)[0]))]; } catch (error) { fail(error instanceof SyntaxError ? `jq: ${t("this is not JSON", "ce n’est pas du JSON")}` : error.message); }
      for (const step of rule.split("|").map(part => part.trim())) {
        if (step === "keys") values = values.map(value => Object.keys(value ?? {}).sort());
        else if (step === "length") values = values.map(value => value?.length ?? Object.keys(value ?? {}).length);
        else {
          if (!/^\.?([\w-]+|\[\d*\]|\."[^"]+"|\.[\w-]+)*\.?$/.test(step)) fail(`jq: ${t("this page only knows paths such as .Answer[0].data, keys and length", "cette page ne connaît que les chemins comme .Answer[0].data, keys et length")}`);
          for (const [, name, quoted, index] of step.matchAll(/\.?(?:([\w-]+)|"([^"]+)"|\[(\d*)\])/g)) {
            values = index === "" ? values.flatMap(value => Object.values(value ?? {})) : values.map(value => value?.[index ?? name ?? quoted] ?? null);
          }
        }
      }
      return values.map(value => (raw && typeof value === "string" ? value : JSON.stringify(value, null, 2))).join("\n");
    },
    base64: (args, stdin) => {
      const back = flag(args, "-d", "--decode"), data = input("base64", args, stdin)[0];
      if (!back) return btoa(String.fromCharCode(...disk.bytes(data).subarray(0, 60000)));
      try { return new TextDecoder().decode(Uint8Array.from(atob(text(data).trim()), c => c.charCodeAt(0))); } catch { return fail(`base64: ${t("bad input", "entrée incorrecte")}`); }
    },
    sha256sum: digest(256), sha512sum: digest(512), sha1sum: digest(1),
    openssl: (args, stdin, signal) => {
      if (args[0] === "dgst") return digest(args.includes("-sha512") ? 512 : 256)(args.slice(1).filter(arg => !arg.startsWith("-")), stdin);
      if (args[0] !== "rand") return known("openssl", args);
      const data = crypto.getRandomValues(new Uint8Array(Math.min(4096, Math.max(1, Number(args.at(-1)) || 16))));
      return args.includes("-base64") ? btoa(String.fromCharCode(...data)) : [...data].map(b => b.toString(16).padStart(2, "0")).join("");
    },

    fastfetch: () => [`live@myasec-live`, `----------------`, `OS        Myasec OS ${RELEASE.version} x86_64`, `Kernel    Linux ${versions.linux}`, `Fallback  Linux LTS ${versions["linux-lts"]}`, `DE        KDE Plasma ${versions["plasma-desktop"]}`,
      `Shell     bash ${versions.bash}`, `Packages  ${t(`versions of the ${number} ISO`, `versions de l’ISO ${number}`)}`, "", t("You are in a web page. The real system runs in a virtual machine.", "Vous êtes dans une page web. Le vrai système tourne dans une machine virtuelle.")].join("\n"),
    pacman: args => {
      if (!args[0]?.startsWith("-Q")) return known("pacman", args);
      const wanted = args.slice(1);
      for (const name of wanted) if (!(name in versions)) fail(`${t("error: package", "erreur\u00a0: paquet")} '${name}' ${t("was not found in this list", "absent de cette liste")}`);
      return (wanted.length ? wanted : Object.keys(versions)).map(name => `${name} ${versions[name]}`).join("\n");
    },
    uname: args => (args.includes("-r") ? versions.linux.replace(".arch", "-arch") : args.length ? `Linux myasec-live ${versions.linux.replace(".arch", "-arch")} x86_64 GNU/Linux` : "Linux"),
    whoami: () => "live", hostname: () => "myasec-live", pwd: () => "/home/live", cd: () => "", date: () => new Date().toString(),
    ping: () => fail(t("A web page cannot send pings. Try dig or curl.", "Une page web ne peut pas envoyer de ping. Essayez dig ou curl.")),
    sudo: (args, ...rest) => (args.length ? run1(args, ...rest) : fail(t("sudo: give a command", "sudo\u00a0: donnez une commande"))),
    wireshark: () => { open("wireshark"); return ""; }, kate: ([name]) => { open("kate", name && path(name)); return ""; }, exit: () => { open("close"); return ""; }
  };

  const known = (name, args) => {
    const found = packageOf(name);
    if (!found) fail(`bash: ${name}: ${t("command not found. Type help.", "commande introuvable. Tapez help.")}`);
    const short = versions[found].replace(/^\d+:/, "");
    if (args.some(arg => /^(-v|-V|--version|version)$/.test(arg))) return `${name} ${short}  (${t(`package in the ${number} ISO`, `paquet de l’ISO ${number}`)})`;
    return fail(t(`${name} is installed in Myasec OS, but it cannot run in a web page.\nIts version there: ${short}`, `${name} est installé dans Myasec OS, mais ne peut pas tourner dans une page web.\nSa version là-bas\u00a0: ${short}`));
  };
  const run1 = ([name, ...args], stdin, signal) => {
    if (packageOf(name) && args.length === 1 && /^(-V|--version)$/.test(args[0])) return known(name, args);
    return Object.hasOwn(commands, name) ? commands[name](args, stdin, signal) : known(name, args);
  };

  return {
    complete(line) {
      const word = line.split(/\s+/).at(-1), first = !/\s/.test(line.trimStart());
      const all = (first ? [...Object.keys(commands), ...Object.keys(PACKAGE), ...Object.keys(versions)] : disk.names()).filter((name, i, list) => name.startsWith(word) && list.indexOf(name) === i);
      if (!word || !all.length) return { line, all: [] };
      let shared = all[0];
      for (const name of all) while (!name.startsWith(shared)) shared = shared.slice(0, -1);
      return { line: line.slice(0, line.length - word.length) + shared + (all.length === 1 ? " " : ""), all: all.length > 1 ? all : [] };
    },
    // Text for the screen, and whether the last command worked.
    async run(line, signal = new AbortController().signal) {
      const out = [];
      let good = true;
      try {
        const found = tokens(line), groups = [[[]]], joins = [";"];
        for (const item of found) {
          if (item.sign === ";" || item.sign === "&&") { groups.push([[]]); joins.push(item.sign); } else if (item.sign === "|") groups.at(-1).push([]);
          else if (item.sign === "||") fail(t("|| is not supported here", "|| n’existe pas ici")); else groups.at(-1).at(-1).push(item);
        }
        for (const [index, group] of groups.entries()) {
          if (joins[index] === "&&" && !good) continue;
          if (group.length === 1 && !group[0].length) continue;
          try {
            let data = null, target = null, add = false;
            for (const part of group) {
              const at = part.findIndex(item => item.sign);
              if (at >= 0) { target = part[at + 1]?.word ?? fail(t("bash: missing file name", "bash\u00a0: nom de fichier manquant")); add = part[at].sign === ">>"; part.length = at; }
              if (!part.length) fail(t("bash: missing command", "bash\u00a0: commande manquante"));
              data = await run1(part.map(item => item.word), data, signal);
            }
            if (target) {
              const name = path(target);
              try { disk.write(name, (add ? text(disk.read(name) ?? "") : "") + data + "\n"); } catch { fail(`bash: ${target}: ${t("cannot write this file", "écriture impossible")}`); }
            } else if (data) out.push(data);
            good = true;
          } catch (error) { if (signal.aborted) throw error; good = false; out.push(error.message); }
        }
      } catch (error) { good = false; out.push(signal.aborted ? "^C" : error.message); }
      return { text: out.join("\n"), good };
    }
  };
}
