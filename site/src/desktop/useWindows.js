import { useCallback, useState } from "react";

export const BAR = 30;
const DOCK = 92;
const MIN = [420, 300];
const phone = () => matchMedia("(max-width:760px)").matches;

function place(id, [width, height], count) {
  const w = Math.min(width, innerWidth - 32);
  const h = Math.min(height, innerHeight - BAR - DOCK - 16);
  const room = [innerWidth - w, innerHeight - BAR - DOCK - h];
  // The two windows open on arrival have a chosen spot. The others are centred, then stepped.
  if (id === "accueil") return { w, h, x: Math.max(16, innerWidth * .055), y: BAR + room[1] * .92 };
  if (id === "outils") return { w, h, x: room[0] * .8, y: BAR + Math.max(8, room[1] * .22) };
  const step = (count % 5) * 26;
  return { w, h, x: Math.min(room[0], room[0] / 2 - 40 + step), y: BAR + Math.min(room[1], room[1] / 3 + step) };
}

export function useWindows(sizes, first) {
  const add = (list, id) => {
    const found = list.find(item => item.id === id);
    const item = found ? { ...found, min: false, closing: false } : { id, ...place(id, sizes[id], list.length) };
    return [...list.filter(other => other.id !== id), item];
  };
  const [list, setList] = useState(() => {
    // A shared link opens its own window only.
    const start = first === "accueil" && !phone() ? ["outils", "accueil"] : [first];
    return start.reduce(add, []);
  });

  // The last window of the list is in front.
  const open = useCallback(id => setList(all => (all.at(-1)?.id === id && !all.at(-1).min ? all : add(all, id))), []);
  const change = useCallback((id, patch) => setList(all => all.map(item => (item.id === id ? { ...item, ...patch } : item))), []);
  const close = useCallback(id => {
    change(id, { closing: true });
    setTimeout(() => setList(all => all.filter(item => item.id !== id || !item.closing)), 170);
  }, []);
  const move = useCallback((id, from, dx, dy) => change(id, {
    x: Math.min(innerWidth - 80, Math.max(80 - from.w, from.x + dx)),
    y: Math.min(innerHeight - 70, Math.max(BAR, from.y + dy))
  }), []);
  const resize = useCallback((id, from, ex, ey, dx, dy) => {
    const w = ex ? Math.max(MIN[0], from.w + ex * dx) : from.w;
    const h = ey ? Math.max(MIN[1], from.h + ey * dy) : from.h;
    change(id, { w, h, x: ex < 0 ? from.x + from.w - w : from.x, y: ey < 0 ? Math.max(BAR, from.y + from.h - h) : from.y });
  }, []);

  const front = list.filter(item => !item.min && !item.closing).at(-1)?.id;
  return { list, front, open, close, change, move, resize };
}
