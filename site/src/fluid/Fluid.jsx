import { useEffect, useRef } from "react";
import { burst, createDrops, keep, MOST, moveDrops } from "./drops.js";

// Each drop only reaches as far as its own light, so most of them cost a pixel nothing.
const FRAGMENT = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 size; uniform vec3 ink; uniform int count; uniform vec4 drops[${MOST}]; uniform vec2 radius[${MOST}];
void main() {
  vec2 p = (gl_FragCoord.xy - size * .5) / size.y, slope = vec2(0.); float field = 0.;
  for (int i = 0; i < ${MOST}; i++) {
    if (i >= count) break;
    vec4 d = drops[i]; vec2 q = p - d.xy;
    // A fast drop is longer along its way and thinner across it.
    float along = dot(q, d.zw), pull = radius[i].y;
    q = q - d.zw * along * pull; q *= 1. + pull * .35;
    float r = radius[i].x, near = 1. - dot(q, q) / (r * r);
    if (near > 0.) { field += near * near * near; slope -= 6. * near * near * q / (r * r); }
  }
  float edge = max(length(slope) / size.y, 1e-4), alpha = clamp((field - .35) / edge + .5, 0., 1.);
  gl_FragColor = vec4(ink * alpha, alpha);
}`;

export default function Fluid({ dark }) {
  const ref = useRef(null), theme = useRef(dark), redraw = useRef(null);
  theme.current = dark;
  useEffect(() => { redraw.current?.(); }, [dark]);

  useEffect(() => {
    const canvas = ref.current, gl = canvas.getContext("webgl", { alpha: true, antialias: false, depth: false, premultipliedAlpha: true });
    if (!gl) return;
    const program = gl.createProgram();
    for (const [kind, source] of [[gl.VERTEX_SHADER, "attribute vec2 at; void main() { gl_Position = vec4(at, 0., 1.); }"], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
      const shader = gl.createShader(kind);
      gl.shaderSource(shader, source); gl.compileShader(shader); gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const at = gl.getAttribLocation(program, "at"); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    const spot = Object.fromEntries(["size", "ink", "count", "drops", "radius"].map(name => [name, gl.getUniformLocation(program, name)]));

    const still = matchMedia("(prefers-reduced-motion:reduce)").matches, small = matchMedia("(max-width:760px)").matches, drops = createDrops(small ? 10 : 15, small ? 1 : 1.28);
    const places = new Float32Array(MOST * 4), sizes = new Float32Array(MOST * 2), hand = { x: 0, y: 0, vx: 0, vy: 0, r: small ? .1 : .128, swell: 0 };
    let pointer = null, time = 0, last = 0, frame = 0, seen = false, sharp = Math.min(devicePixelRatio || 1, 1.75), slowFrames = 0, half = 1;

    const put = (d, i, r) => {
      const speed = Math.hypot(d.vx, d.vy), n = speed || 1;
      places.set([d.x, d.y, d.vx / n, d.vy / n], i * 4); sizes.set([r / .54, Math.min(.3, speed * .3)], i * 2);
    };
    const paint = () => {
      drops.forEach((d, i) => put(d, i, d.r * Math.min(1, .2 + time * 1.2))); put(hand, drops.length, hand.r * (1 + hand.swell));
      gl.uniform2f(spot.size, canvas.width, canvas.height); gl.uniform3fv(spot.ink, theme.current ? [1, 1, 1] : [0, 0, 0]); gl.uniform1i(spot.count, drops.length + 1);
      gl.uniform4fv(spot.drops, places); gl.uniform2fv(spot.radius, sizes); gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const resize = () => {
      canvas.width = Math.max(1, canvas.clientWidth * sharp); canvas.height = Math.max(1, canvas.clientHeight * sharp);
      half = canvas.width / canvas.height / 2; gl.viewport(0, 0, canvas.width, canvas.height); paint();
    };
    const step = dt => {
      time += dt; moveDrops(drops, time, dt, half, pointer);
      const wantX = pointer?.x ?? Math.cos(time * .3) * half * .3, wantY = pointer?.y ?? Math.sin(time * .41) * .18, follow = 1 - Math.exp(-(pointer ? 9 : 2) * dt), x = hand.x, y = hand.y;
      hand.x += (wantX - x) * follow; hand.y += (wantY - y) * follow; keep(hand, half); hand.vx = (hand.x - x) / dt; hand.vy = (hand.y - y) / dt; hand.swell *= Math.exp(-5 * dt);
    };
    const loop = now => {
      frame = requestAnimationFrame(loop);
      const gap = now - last, dt = Math.min(.033, Math.max(.001, gap / 1000)); last = now;
      // A slow computer gets a softer picture rather than a jerky one.
      if (gap > 24 && gap < 200) slowFrames++; else slowFrames = Math.max(0, slowFrames - .5);
      if (slowFrames > 20 && sharp > .6) { sharp = Math.max(.6, sharp * .75); slowFrames = 0; resize(); }
      step(dt); paint();
    };
    const run = () => { cancelAnimationFrame(frame); if (!still && seen && !document.hidden) { last = performance.now(); frame = requestAnimationFrame(loop); } };
    const place = event => { const box = canvas.getBoundingClientRect(); return { x: (event.clientX - box.left - box.width / 2) / box.height, y: -(event.clientY - box.top - box.height / 2) / box.height }; };
    const move = event => { pointer = place(event); }, leave = () => { pointer = null; };
    const press = event => { if (event.target.closest("a, button")) return; pointer = place(event); burst(drops, pointer.x, pointer.y); hand.swell = .5; };
    const lift = event => { if (event.pointerType !== "mouse") pointer = null; };
    const area = canvas.parentElement, listeners = still ? [] : [["pointermove", move], ["pointerleave", leave], ["pointerdown", press], ["pointerup", lift], ["pointercancel", leave]];
    listeners.forEach(([name, act]) => area.addEventListener(name, act, { passive: true }));
    document.addEventListener("visibilitychange", run);
    if (still) for (let i = 0; i < 240; i++) step(1 / 60);
    const resized = new ResizeObserver(resize), watched = new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; run(); });
    redraw.current = paint; resized.observe(canvas); watched.observe(canvas);
    return () => {
      cancelAnimationFrame(frame); resized.disconnect(); watched.disconnect(); redraw.current = null; document.removeEventListener("visibilitychange", run);
      listeners.forEach(([name, act]) => area.removeEventListener(name, act));
    };
  }, []);
  return <canvas ref={ref} aria-hidden="true" />;
}
