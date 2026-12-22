import { useEffect, useRef, useState } from "react";
import { Mark } from "./Mark.jsx";
import { PARTS, points, step } from "./shape.js";

const VERTEX = `
attribute vec3 at; attribute vec2 look; uniform vec2 scale; uniform float dpr; varying float light; varying float side;
void main() {
  float near = 3.4 / (3.4 - at.z);
  gl_Position = vec4(at.xy * near * scale, 0., 1.);
  gl_PointSize = look.x * near * dpr;
  light = look.y * clamp(.62 + at.z * 1.3, .3, 1.); side = clamp(at.x * .42 - at.y * .34 + .5, 0., 1.);
}`;
const FRAGMENT = `
precision mediump float; uniform vec3 a; uniform vec3 b; uniform vec3 c; varying float light; varying float side;
void main() {
  float d = length(gl_PointCoord - .5) * 2.; if (d > 1.) discard;
  vec3 color = side < .5 ? mix(a, b, side * 2.) : mix(b, c, side * 2. - 1.);
  float alpha = light * (1. - d * d * .6); gl_FragColor = vec4(color * alpha, alpha);
}`;
const COLORS = {
  dark: [[1, 1, 1], [.42, .72, 1], [.5, .36, 1]],
  light: [[.07, .1, .2], [0, .4, .9], [.36, .2, .86]]
};

function build(canvas) {
  const gl = canvas.getContext("webgl", { alpha: true, antialias: false, premultipliedAlpha: true });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [kind, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
    const shader = gl.createShader(kind);
    gl.shaderSource(shader, source); gl.compileShader(shader); gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program); gl.enable(gl.BLEND);
  const spot = name => gl.getUniformLocation(program, name);
  const bind = (name, size) => {
    const buffer = gl.createBuffer(), place = gl.getAttribLocation(program, name);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.enableVertexAttribArray(place); gl.vertexAttribPointer(place, size, gl.FLOAT, false, 0, 0);
    return buffer;
  };
  return { gl, at: bind("at", 3), look: bind("look", 2), scale: spot("scale"), dpr: spot("dpr"), colors: ["a", "b", "c"].map(spot) };
}

// The logo as thousands of points. It leans towards the pointer, opens under it, and a press sends a wave.
export default function LivingLogo({ dark, label }) {
  const ref = useRef(null), theme = useRef(dark), redraw = useRef(null);
  const [plain, setPlain] = useState(false);
  theme.current = dark;
  useEffect(() => { redraw.current?.(); }, [dark]);

  useEffect(() => {
    const canvas = ref.current, tools = build(canvas);
    if (!tools) { setPlain(true); return; }
    const { gl } = tools, still = matchMedia("(prefers-reduced-motion:reduce)").matches;
    const count = matchMedia("(max-width:900px)").matches ? 9000 : 17000;
    const base = points(count), homes = new Float32Array(count * 3), move = new Float32Array(count * 6), shown = new Float32Array(count * 3), look = new Float32Array(count * 2);
    for (let i = 0; i < count; i++) { look[i * 2] = base[i * PARTS + 3]; look[i * 2 + 1] = base[i * PARTS + 4]; }
    // Points arrive from all around.
    if (!still) for (let i = 0; i < count; i++) { const angle = Math.random() * 6.283, far = .5 + Math.random() * 1.5; move[i * 6] = Math.cos(angle) * far; move[i * 6 + 1] = Math.sin(angle) * far; move[i * 6 + 2] = Math.random() * 1.6 - .8; }
    gl.bindBuffer(gl.ARRAY_BUFFER, tools.look); gl.bufferData(gl.ARRAY_BUFFER, look, gl.STATIC_DRAW);

    let pointer = null, wave = null, leanX = 0, leanY = 0, time = 0, last = 0, frame = 0, seen = true, unit = 1, box;
    const place = event => { box = canvas.getBoundingClientRect(); return { x: (event.clientX - box.left - box.width / 2) / unit, y: -(event.clientY - box.top - box.height / 2) / unit }; };
    const size = () => {
      const { clientWidth: w, clientHeight: h } = canvas, dpr = Math.min(devicePixelRatio || 1, 2);
      canvas.width = w * dpr; canvas.height = h * dpr; unit = Math.min(w, h) / 2 / 1.2;
      gl.viewport(0, 0, canvas.width, canvas.height); gl.uniform2f(tools.scale, unit * 2 / w, unit * 2 / h); gl.uniform1f(tools.dpr, dpr * Math.max(.85, Math.min(1.25, unit / 260)));
      if (still) draw(0);
    };
    const draw = dt => {
      time += dt;
      const ease = 1 - Math.exp(-4 * dt), wantX = pointer ? Math.max(-1, Math.min(1, pointer.x)) * .42 : Math.sin(time * .45) * .2, wantY = pointer ? Math.max(-1, Math.min(1, pointer.y)) * -.32 : Math.cos(time * .37) * .09;
      if (dt) { leanX += (wantX - leanX) * ease; leanY += (wantY - leanY) * ease; }
      const cx = Math.cos(leanX), sx = Math.sin(leanX), cy = Math.cos(leanY), sy = Math.sin(leanY);
      for (let i = 0; i < count; i++) {
        const p = i * PARTS, h = i * 3, turn = base[p + 5] * time, c = turn ? Math.cos(turn) : 1, s = turn ? Math.sin(turn) : 0;
        const x = base[p] * c - base[p + 1] * s, y = base[p] * s + base[p + 1] * c, z = base[p + 2], tilted = z * cx - x * sx;
        homes[h] = x * cx + z * sx; homes[h + 1] = y * cy - tilted * sy; homes[h + 2] = tilted * cy + y * sy;
      }
      if (wave && (wave.age += dt) > 1.4) wave = null;
      if (dt) step(homes, move, dt, pointer, wave);
      for (let i = 0; i < count; i++) for (let k = 0; k < 3; k++) shown[i * 3 + k] = homes[i * 3 + k] + move[i * 6 + k];
      const night = theme.current;
      gl.blendFunc(gl.ONE, night ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA);
      COLORS[night ? "dark" : "light"].forEach((color, i) => gl.uniform3fv(tools.colors[i], color));
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.bindBuffer(gl.ARRAY_BUFFER, tools.at); gl.bufferData(gl.ARRAY_BUFFER, shown, gl.DYNAMIC_DRAW); gl.drawArrays(gl.POINTS, 0, count);
    };
    const loop = now => { frame = requestAnimationFrame(loop); const dt = Math.min(.033, (now - last) / 1000 || .016); last = now; draw(dt); };
    const run = () => { cancelAnimationFrame(frame); if (!still && seen && !document.hidden) { last = performance.now(); frame = requestAnimationFrame(loop); } };

    const area = canvas.closest("section") ?? canvas;
    const onMove = event => { pointer = place(event); };
    const onLeave = () => { pointer = null; };
    const onDown = event => { if (event.target.closest("a, button")) return; const at = place(event); pointer = at; if (Math.hypot(at.x, at.y) < 1.4) wave = { ...at, age: 0 }; };
    const onUp = event => { if (event.pointerType !== "mouse") pointer = null; };
    const lost = event => { event.preventDefault(); cancelAnimationFrame(frame); setPlain(true); };
    const listeners = still ? [] : [["pointermove", onMove], ["pointerleave", onLeave], ["pointerdown", onDown], ["pointerup", onUp], ["pointercancel", onLeave]];
    listeners.forEach(([name, act]) => area.addEventListener(name, act));
    canvas.addEventListener("webglcontextlost", lost);
    document.addEventListener("visibilitychange", run);
    const resized = new ResizeObserver(size), watched = new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; run(); });
    redraw.current = () => still && draw(0);
    size(); resized.observe(canvas); watched.observe(canvas); run();
    return () => {
      cancelAnimationFrame(frame); resized.disconnect(); watched.disconnect(); redraw.current = null;
      listeners.forEach(([name, act]) => area.removeEventListener(name, act));
      canvas.removeEventListener("webglcontextlost", lost); document.removeEventListener("visibilitychange", run);
    };
  }, []);

  if (plain) return <div className="living" role="img" aria-label={label}><Mark /></div>;
  return <canvas className="living" ref={ref} role="img" aria-label={label} />;
}
