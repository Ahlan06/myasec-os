import { useEffect, useRef } from "react";
import "./veil.css";

// Slow curtains of light: a few waves that bend each other. A grain finer than the eye hides the steps between dark tones.
const FRAGMENT = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 size; uniform float time; uniform float night;
void main() {
  vec2 uv = gl_FragCoord.xy / size, p = vec2((uv.x - .5) * size.x / size.y, uv.y);
  float a = sin(p.x * 1.7 + time * .11 + sin(p.y * 2.1 - time * .07) * .9);
  float b = sin(p.x * 2.9 - time * .08 + p.y * 1.3 + a * 1.2);
  float fold = pow(.5 + .5 * sin(p.x * 4.6 + a * 2.1 + b * 1.1 - p.y * .9), 2.6);
  float wide = .5 + .5 * sin(p.x * 1.1 - b * .9 + time * .05);
  float high = smoothstep(.02, 1.05, uv.y + a * .1);
  float light = high * (fold * .8 + wide * .16);
  vec3 blue = vec3(.05, .2, .62), violet = vec3(.34, .13, .74), color = mix(violet, blue, wide * .4 + b * .32 + .1) * light;
  float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5;
  vec3 dark = color * .56, day = vec3(1.) - (vec3(1.) - mix(vec3(.72, .7, 1.), vec3(.66, .83, 1.), wide)) * light * .42;
  gl_FragColor = vec4(mix(day, dark, night) + grain / 200., 1.);
}`;
const PACE = 1000 / 30;

export default function Veil({ dark }) {
  const ref = useRef(null), theme = useRef(dark), redraw = useRef(null);
  theme.current = dark;
  useEffect(() => { redraw.current?.(); }, [dark]);
  useEffect(() => {
    const canvas = ref.current, gl = canvas.getContext("webgl", { alpha: false, antialias: false, depth: false, powerPreference: "low-power" });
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
    const spot = Object.fromEntries(["size", "time", "night"].map(name => [name, gl.getUniformLocation(program, name)]));
    const still = matchMedia("(prefers-reduced-motion:reduce)").matches;
    let frame = 0, last = 0, time = 20;
    const paint = () => { gl.uniform2f(spot.size, canvas.width, canvas.height); gl.uniform1f(spot.time, time); gl.uniform1f(spot.night, theme.current ? 1 : 0); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    // A third of the screen's points is enough for something this soft.
    const resize = () => { canvas.width = Math.max(1, Math.round(canvas.clientWidth / 3)); canvas.height = Math.max(1, Math.round(canvas.clientHeight / 3)); gl.viewport(0, 0, canvas.width, canvas.height); paint(); };
    const loop = now => { frame = requestAnimationFrame(loop); const gap = now - last; if (gap < PACE - 2) return; last = now; time += Math.min(gap, 100) / 1000; paint(); };
    const run = () => { cancelAnimationFrame(frame); if (!still && !document.hidden) { last = performance.now(); frame = requestAnimationFrame(loop); } };
    const resized = new ResizeObserver(resize);
    redraw.current = paint; resized.observe(canvas); document.addEventListener("visibilitychange", run); run();
    return () => { cancelAnimationFrame(frame); resized.disconnect(); document.removeEventListener("visibilitychange", run); redraw.current = null; };
  }, []);
  return <canvas className="veil" ref={ref} aria-hidden="true" />;
}
