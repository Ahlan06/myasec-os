import { useEffect, useRef } from "react";
import "./veil.css";

// Two pictures, one for each theme, both slow and quiet.
// Dark: curtains of light, a few waves that bend each other. Light: shot silk, lit from the top left.
// A grain finer than the eye hides the steps between close tones.
const FRAGMENT = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 size; uniform float time; uniform float night;
float cloth(vec2 p) {
  vec2 q = vec2(p.x * .8 + p.y * .6, p.y * .8 - p.x * .6);
  q.x += sin(q.y * 1.7 + time * .08) * .3 + sin(q.y * 3.1 - time * .05) * .07;
  float broad = sin(q.x * 4.2 + sin(q.y * 1.1 + time * .06) * 1.1);
  // Rounded on one side and sharp on the other, like cloth that falls over itself.
  float fold = sin(q.x * 9.5 + broad * 1.5 - time * .07);
  return broad * .34 + (fold + .32 * cos(q.x * 19. + broad * 3. - time * .14)) * .13;
}
vec3 silk(vec2 uv, vec2 p) {
  float e = .006, h = cloth(p), dx = (cloth(p + vec2(e, 0.)) - h) / e, dy = (cloth(p + vec2(0., e)) - h) / e;
  float lit = dot(normalize(vec3(-dx * .3, -dy * .3, 1.)), normalize(vec3(-.5, .55, .9))), shade = smoothstep(.86, .2, lit);
  // Shot silk: blue, violet and a touch of pink trade places along the cloth. Each value is the light it keeps.
  float turn = p.x * 1.5 - p.y * .8 + sin(p.y * 2.2 + time * .06) * .5 + time * .05;
  vec3 blue = vec3(.42, .12, 0.), violet = vec3(.25, .22, 0.), pink = vec3(0., .21, .13);
  vec3 tint = mix(mix(blue, violet, .42 + .42 * sin(turn)), pink, smoothstep(.35, 1., sin(turn * .8 + 2.1)) * .85);
  return vec3(1.) - tint * (.14 + shade * .86) * smoothstep(-.1, .9, uv.y);
}
void main() {
  vec2 uv = gl_FragCoord.xy / size, p = vec2((uv.x - .5) * size.x / size.y, uv.y);
  float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5;
  vec3 color;
  if (night > .5) {
    float a = sin(p.x * 1.7 + time * .11 + sin(p.y * 2.1 - time * .07) * .9), b = sin(p.x * 2.9 - time * .08 + p.y * 1.3 + a * 1.2);
    float fold = pow(.5 + .5 * sin(p.x * 4.6 + a * 2.1 + b * 1.1 - p.y * .9), 2.6), wide = .5 + .5 * sin(p.x * 1.1 - b * .9 + time * .05);
    color = mix(vec3(.34, .13, .74), vec3(.05, .2, .62), wide * .4 + b * .32 + .1) * smoothstep(.02, 1.05, uv.y + a * .1) * (fold * .8 + wide * .16) * .56;
  } else color = silk(uv, p);
  gl_FragColor = vec4(color + grain / 200., 1.);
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
