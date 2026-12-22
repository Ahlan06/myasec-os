import { M } from "./shape.js";

const path = "M" + M.map(([x, y]) => `${(32 + x * 27).toFixed(2)} ${(32 - y * 27).toFixed(2)}`).join("L") + "Z";

// The same mark, still. For small sizes and for browsers without WebGL.
export const Mark = props => (
  <svg className="logo" viewBox="0 0 64 64" aria-hidden="true" {...props}>
    <circle cx="32" cy="32" r="29" fill="none" stroke="currentColor" strokeWidth="4" /><path fill="currentColor" d={path} />
  </svg>
);
