import { ANSWERS } from "./capture.js";

// The same progress in the terminal and in Wireshark.
export const STEPS = [
  {
    ask: ["Someone is looking for every machine on this network. What is their address?", "Quelqu’un cherche toutes les machines de ce réseau. Quelle est son adresse\u00a0?"],
    hint: ["Filter with arp.opcode == 1 and see who asks again and again.", "Filtrez avec arp.opcode == 1 et regardez qui demande sans arrêt."],
    learn: ["An ARP scan: 40 questions in under a second. It often comes before an attack.", "Un balayage ARP\u00a0: 40 questions en moins d’une seconde. Il précède souvent une attaque."]
  },
  {
    ask: ["They then tried 14 ports of 192.0.2.20. Which two were open?", "Il a ensuite essayé 14 ports de 192.0.2.20. Lesquels étaient ouverts\u00a0? Il y en a deux."],
    hint: ["An open port answers SYN, ACK: tcp.flags.syn == 1 && tcp.flags.ack == 1", "Un port ouvert répond SYN, ACK\u00a0: tcp.flags.syn == 1 && tcp.flags.ack == 1"],
    learn: ["SSH and an unencrypted website. Myasec OS denies incoming connections by default.", "SSH et un site web non chiffré. Myasec OS refuse par défaut les connexions entrantes."]
  },
  {
    ask: ["One password was accepted by the website. Which one?", "Un mot de passe a été accepté par le site. Lequel\u00a0?"],
    hint: ["Look at http.request.method == POST, then at the server’s reply just after each one.", "Regardez http.request.method == POST, puis la réponse du serveur juste après."],
    learn: ["Anyone on this network could read it, because the site uses HTTP. HTTPS hides it.", "Tout le réseau pouvait le lire, car le site utilise HTTP. Avec HTTPS, il est caché."]
  }
];

let state = { step: 0, solved: [], wrong: false };
const watchers = new Set();
const set = next => { state = next; watchers.forEach(tell => tell()); };
export const snapshot = () => state;
export const watch = tell => { watchers.add(tell); return () => watchers.delete(tell); };
export const restart = () => set({ step: 0, solved: [], wrong: false });

export function answer(text) {
  const wanted = ANSWERS[state.step];
  if (!wanted) return false;
  const given = text.trim().toLowerCase().split(/[\s,;/&]+|\band\b|\bet\b/).filter(Boolean);
  const right = Array.isArray(wanted) ? given.length === wanted.length && wanted.every(value => given.includes(value)) : given.join(" ") === wanted;
  set(right ? { step: state.step + 1, solved: [...state.solved, state.step], wrong: false } : { ...state, wrong: true });
  return right;
}
