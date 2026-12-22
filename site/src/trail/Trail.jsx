import { useEffect, useRef } from "react";
import { createTrail, follow, gather, SIZES } from "./drops.js";
import "./trail.css";

const SIDE = 340, COUNT = SIZES.length;
const FRAGMENT = `
precision mediump float; uniform float dpr; uniform vec3 drops[${COUNT}];
void main() {
  vec2 p = gl_FragCoord.xy / dpr - ${SIDE / 2}., slope = vec2(0.); float field = 0.;
  for (int i = 0; i < ${COUNT}; i++) {
    vec2 q = p - drops[i].xy; float r = max(drops[i].z, .01) / .54, near = 1. - dot(q / r, q / r);
    if (near > 0.) { field += near * near * near; slope -= 6. * near * near * q / r / r; }
  }
  float alpha = clamp((field - .35) / max(length(slope) / dpr, 1e-3) + .5, 0., 1.);
  gl_FragColor = vec4(alpha);
}`;

// Only for a mouse, only while it moves. Nothing is drawn the rest of the time.
export default function Trail() {
  const ref = useRef(null);
  useEffect(() => {
    if (!matchMedia("(hover:hover) and (pointer:fine)").matches || matchMedia("(prefers-reduced-motion:reduce)").matches) return;
    const canvas = ref.current, gl = canvas.getContext("webgl", { alpha: true, antialias: false, depth: false });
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
    const spot = { dpr: gl.getUniformLocation(program, "dpr"), drops: gl.getUniformLocation(program, "drops") };

    const drops = createTrail(), data = new Float32Array(COUNT * 3);
    let x = 0, y = 0, size = 0, moved = -1e9, last = 0, frame = 0, dpr = 0, hidden = false;
    const loop = now => {
      const dt = Math.min(.033, Math.max(.001, (now - last) / 1000)); last = now;
      const want = !hidden && now - moved < 90 ? 1 : 0;
      size += (want - size) * (1 - Math.exp(-(want ? 14 : 5) * dt));
      for (let i = 0; i < 2; i++) follow(drops, x, y, dt / 2);
      if (!want && size < .03) { size = 0; frame = 0; canvas.style.display = "none"; return; }
      if (dpr !== Math.min(devicePixelRatio || 1, 2)) { dpr = Math.min(devicePixelRatio || 1, 2); canvas.width = canvas.height = SIDE * dpr; gl.viewport(0, 0, canvas.width, canvas.height); gl.uniform1f(spot.dpr, dpr); }
      // The small canvas moves with the mouse instead of covering the page.
      const left = Math.round(x), top = Math.round(y);
      drops.forEach((d, i) => data.set([d.x - left, top - d.y, SIZES[i] * size], i * 3));
      gl.uniform3fv(spot.drops, data); gl.drawArrays(gl.TRIANGLES, 0, 3);
      canvas.style.transform = `translate3d(${left - SIDE / 2}px, ${top - SIDE / 2}px, 0)`;
      frame = requestAnimationFrame(loop);
    };
    const move = event => {
      if (event.pointerType !== "mouse") return;
      x = event.clientX; y = event.clientY; moved = performance.now();
      // Out of the way of buttons, links, pictures and working examples.
      hidden = Boolean(event.target.closest?.("a, button, input, select, textarea, summary, iframe, .stage, .world"));
      if (!frame && !hidden) { gather(drops, x, y); last = performance.now(); canvas.style.display = "block"; frame = requestAnimationFrame(loop); }
    };
    addEventListener("pointermove", move, { passive: true });
    return () => { cancelAnimationFrame(frame); removeEventListener("pointermove", move); };
  }, []);
  return <canvas className="trail" ref={ref} aria-hidden="true" />;
}
