import { useState } from "react";
import { useT } from "../i18n.jsx";

// The three frames of example.pcap, built by sample() in packages/stage.py. Padding is left out.
const frame = last => `ff ff ff ff ff ff 02 00 00 00 00 01 08 06 00 01 08 00 06 04 00 01 02 00 00 00 00 01 c0 00 02 01 00 00 00 00 00 00 c0 00 02 0${last}`.split(" ");
const FRAMES = [2, 3, 4];
const FIELDS = [
  ["to", ["To the whole network", "À tout le réseau"], 0, 6], ["type", ["ARP type", "Type ARP"], 12, 14],
  ["from", ["Asked by 192.0.2.1", "Demandé par 192.0.2.1"], 28, 32], ["who", ["Address wanted", "Adresse cherchée"], 38, 42]
];

export default function Packets() {
  const t = useT();
  const [last, setLast] = useState(2);
  const [field, setField] = useState("who");
  const [, , start, end] = FIELDS.find(([key]) => key === field);
  return (
    <div className="packets">
      <ul>
        {FRAMES.map((n, index) => (
          <li key={n}>
            <button aria-pressed={n === last} onClick={() => setLast(n)}>
              <span>{index + 1}</span><span>ARP</span><span>{t(`Who has 192.0.2.${n}?`, `Qui a 192.0.2.${n}\u00a0?`)}</span>
            </button>
          </li>
        ))}
      </ul>
      <div className="reading">
        <div className="fields">
          {FIELDS.map(([key, name]) => (
            <button key={key} aria-pressed={key === field} onClick={() => setField(key)} onPointerEnter={e => e.pointerType === "mouse" && setField(key)}>
              {t(...name)}{key === "who" && `, 192.0.2.${last}`}
            </button>
          ))}
        </div>
        <code>{frame(last).map((byte, i) => <span key={i} className={i >= start && i < end ? "on" : undefined}>{byte}</span>)}</code>
      </div>
    </div>
  );
}
